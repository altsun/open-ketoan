-- [2026-12-18 09:18 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W1 Document Framework lean (ADR-0040, chữ chốt 03-DATABASE-DESIGN): line_key ở inventory_movements,
--   vai liên kết returns, trạng thái chuyển kho bị từ chối → cancelled, hàm đọc dòng theo phiên bản, hàm đối chiếu chuyển kho hai chân
-- =============================================================================
-- 0255 chỉ CỘNG THÊM: không xoá cột, không thêm bảng, không điền ngược bảng lớn, không chạm ledger_*.
--   M1–M2  inventory_movements.line_key + chỉ mục (Kernel ghi từ lineKey của khuôn nạp; dòng cũ để NULL)
--   M3     document_links.role thêm 'returns' (phiếu trả phần nhận thiếu → phiếu chuyển gốc)
--   M4     bizcity_doc_sync_transfer(): rejected → nhóm cancelled; nối returns; đồng bộ lại các phiếu liên quan
--   M5     bizcity_doc_lines(tenant, ref, version): dòng của một phiên bản chứng từ (ảnh chụp / payload), không bảng document_items
--   M6     bizcity_transfer_reconciliation(tenant, from, to): lượng xuất – nhận – còn treo theo nhóm chuyển kho; giá trị khi dòng kho đã có amount
-- Rollback: migration mới (DROP FUNCTION hai hàm, trả CHECK và hàm trigger về bản 0166/0179); cột line_key để lại vô hại.
-- =============================================================================

-- ── M1–M2 · line_key ─────────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS line_key text;
COMMENT ON COLUMN inventory_movements.line_key IS
  'Khoá dòng của chứng từ nguồn (lineKey của khuôn nạp, 0255 PHASE-048) — định danh dòng ổn định giữa phiên bản; line_no chỉ là thứ tự. NULL = dòng ghi trước 0255 (đọc qua payload của sự việc).';
CREATE INDEX IF NOT EXISTS inventory_movements_line_key
  ON inventory_movements (tenant_id, event_id, line_key) WHERE line_key IS NOT NULL;

-- ── M3 · vai returns ─────────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE document_links DROP CONSTRAINT IF EXISTS document_links_role_check;
ALTER TABLE document_links ADD CONSTRAINT document_links_role_check
  CHECK (role IN ('source', 'reverses', 'replaces', 'settles', 'attachesTo', 'ledger', 'applies', 'uses', 'adjusts', 'returns'));
COMMENT ON CONSTRAINT document_links_role_check ON document_links IS
  'Vai liên kết (bizcity_document@1 §3, §3.1): returns (0255) = phiếu trả lại phần lệch → phiếu gốc; khác reverses (đảo bút toán) và adjusts (hoá đơn điều chỉnh).';

-- ── M4 · trigger chuyển kho ──────────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_doc_sync_transfer() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_ref text := 'kho.transfer:' || NEW.id;
BEGIN
  PERFORM bizcity_doc_put(NEW.tenant_id, v_ref, 'kho', 'inventory.transfer', NEW.doc_no, NEW.doc_date, NEW.from_branch_code, '',
    'Phiếu chuyển kho', 0, NEW.status,
    CASE NEW.status WHEN 'draft' THEN 'draft' WHEN 'shipped' THEN 'in_progress' WHEN 'cancelled' THEN 'cancelled' WHEN 'rejected' THEN 'cancelled' ELSE 'done' END,
    to_jsonb(NEW) - ARRAY['status', 'received_date', 'received_by', 'received_note', 'out_doc_key', 'in_doc_key', 'created_at', 'updated_at', 'updated_by', 'einvoice'],
    jsonb_strip_nulls(jsonb_build_object('fromWarehouse', NULLIF(NEW.from_warehouse, ''), 'toBranch', NEW.to_branch_code,
      'toWarehouse', NULLIF(NEW.to_warehouse, ''), 'receivedDate', NEW.received_date, 'receivedBy', NULLIF(NEW.received_by, ''), 'reason', NULLIF(NEW.reason_code, ''))),
    COALESCE(NEW.created_by, NEW.updated_by, ''), NEW.created_at, NEW.updated_at, '', NULL);
  PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'ledger.event:' || NULLIF(NEW.out_doc_key, ''), 'ledger', NEW.created_by);
  IF NEW.status = 'received' THEN
    PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'ledger.event:' || NULLIF(NEW.in_doc_key, ''), 'ledger', NEW.created_by);
  END IF;
  IF NEW.return_of_id IS NOT NULL THEN
    PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'kho.transfer:' || NEW.return_of_id, 'returns', COALESCE(NEW.created_by, ''));
  END IF;
  RETURN NULL;
END $$;
COMMENT ON FUNCTION bizcity_doc_sync_transfer() IS
  'Phiếu chuyển kho → sổ chứng từ (0158/0166, 0255): rejected thuộc nhóm cancelled (status_raw giữ rejected); phiếu trả phần nhận thiếu nối returns về phiếu gốc.';

-- Đồng bộ lại đúng những phiếu bị ảnh hưởng (trigger AFTER UPDATE gọi lại hàm trên; không đổi dữ liệu phiếu).
UPDATE stock_transfer_docs SET updated_at = updated_at WHERE status = 'rejected' OR return_of_id IS NOT NULL;

-- ── M5 · dòng của một phiên bản chứng từ ─────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_doc_lines(p_tenant bigint, p_ref text, p_version integer DEFAULT NULL)
RETURNS TABLE(document_item_id text, line_no integer, line_key text, item_id text, sku text,
              qty numeric, unit text, amount numeric, line jsonb)
LANGUAGE sql STABLE AS $$
  WITH src AS (
    SELECT CASE WHEN p_version IS NULL OR p_version = e.version THEN e.payload
                ELSE (SELECT v.payload FROM accounting_event_versions v WHERE v.event_id = e.id AND v.version = p_version LIMIT 1) END AS body
      FROM accounting_events e
     WHERE p_ref LIKE 'ledger.event:%' AND e.tenant_id = p_tenant AND e.doc_key = substr(p_ref, 14)
    UNION ALL
    (SELECT d.snapshot FROM document_versions d
      WHERE p_ref NOT LIKE 'ledger.event:%' AND d.tenant_id = p_tenant AND d.doc_ref = p_ref
        AND (p_version IS NULL OR d.version = p_version)
      ORDER BY d.version DESC LIMIT 1)
  ), arr AS (
    SELECT COALESCE(CASE WHEN jsonb_typeof(body -> 'lines') = 'array' THEN body -> 'lines' END,
                    CASE WHEN jsonb_typeof(body -> 'items') = 'array' THEN body -> 'items' END,
                    '[]'::jsonb) AS a
      FROM src WHERE body IS NOT NULL
  )
  SELECT CASE WHEN k.key IS NOT NULL THEN p_ref || '#' || k.key END,
         x.n::integer,
         k.key,
         NULLIF(COALESCE(x.l ->> 'itemId', x.l ->> 'item_id'), ''),
         NULLIF(x.l ->> 'sku', ''),
         CASE WHEN jsonb_typeof(x.l -> 'qty') = 'number' THEN (x.l ->> 'qty')::numeric END,
         NULLIF(x.l ->> 'unit', ''),
         CASE WHEN jsonb_typeof(x.l -> 'amount') = 'number' THEN (x.l ->> 'amount')::numeric
              WHEN jsonb_typeof(x.l -> 'amountBeforeTax') = 'number' THEN (x.l ->> 'amountBeforeTax')::numeric END,
         x.l
    FROM arr
   CROSS JOIN LATERAL jsonb_array_elements(arr.a) WITH ORDINALITY AS x(l, n)
   CROSS JOIN LATERAL (SELECT NULLIF(COALESCE(x.l ->> 'lineKey', x.l ->> 'line_key'), '') AS key) k
   ORDER BY x.n
$$;
COMMENT ON FUNCTION bizcity_doc_lines(bigint, text, integer) IS
  'Dòng của một phiên bản chứng từ (PHASE-048 M5, ADR-0040 D048-2): ledger.event:<docKey> đọc payload sự việc (bản hiện hành hoặc accounting_event_versions); docRef khác đọc ảnh chụp document_versions (mới nhất khi p_version NULL). document_item_id = <ref>#<lineKey>; số chỉ ép khi giá trị JSON là số. SECURITY INVOKER: RLS bảng nguồn áp như thường.';

-- ── M6 · đối chiếu chuyển kho hai chân ───────────────────────────────────────────────────────────────────────────────────
-- Giá trị hàng chuyển KHÔNG nằm trên bút toán của từng phiếu: luật chuyển kho bỏ dòng 0 đồng, giá trị ghi ở phiếu giá vốn tháng
-- (costing.service, gộp theo mã hàng). Hàm không chép công thức đơn giá: giá trị chỉ trả khi mọi dòng kho của nhóm đã có amount
-- (nguồn gửi kèm); còn lại NULL, value_basis = 'monthly_costing' (đối chiếu giá trị ở cấp tháng × mã hàng: /api/v1/inventory/reconcile).
-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-15: đo ca C (500 chi nhánh, 12 tháng, 23.520 nhóm) thấy bản đầu quét mọi sự việc chuyển kho của
--   tenant để tìm đầu của nhóm (p50 một tháng 594 ms, tăng theo độ dài lịch sử). Bản này: lấy sự việc trong kỳ (chỉ mục type_date), rồi tra đầu còn lại
--   theo doc_key = <nhóm> | <nhóm>:out | <nhóm>:in (chỉ mục duy nhất) — khuôn khoá của phiếu chuyển kho hai chân; đầu khác khuôn vẫn được lấy khi nằm trong kỳ.
--   Kết quả trùng khít bản đầu trên ca C (tháng 6 và cả năm, 0 dòng khác); p50 một tháng 194 ms.
CREATE OR REPLACE FUNCTION bizcity_transfer_reconciliation(p_tenant bigint, p_from date, p_to date)
RETURNS TABLE(transfer_group text, out_doc_key text, in_doc_key text,
              qty_out numeric, qty_in numeric, value_out numeric, value_in numeric,
              pending_qty numeric, pending_value numeric, value_basis text)
LANGUAGE sql STABLE AS $$
  WITH g AS (
    SELECT DISTINCT COALESCE(NULLIF(e.payload #>> '{extra,transferGroup}', ''), e.doc_key) AS grp
      FROM accounting_events e
     WHERE e.tenant_id = p_tenant AND e.doc_type = 'transfer' AND e.doc_date BETWEEN p_from AND p_to AND e.status <> 'cancelled'
  ), legs AS (
    SELECT e.id, e.doc_key, e.payload ->> 'leg' AS leg, g.grp
      FROM g
      JOIN accounting_events e ON e.tenant_id = p_tenant AND e.doc_key IN (g.grp, g.grp || ':out', g.grp || ':in')
     WHERE e.doc_type = 'transfer' AND e.status <> 'cancelled'
       AND COALESCE(NULLIF(e.payload #>> '{extra,transferGroup}', ''), e.doc_key) = g.grp
    UNION
    SELECT e.id, e.doc_key, e.payload ->> 'leg', COALESCE(NULLIF(e.payload #>> '{extra,transferGroup}', ''), e.doc_key)
      FROM accounting_events e
     WHERE e.tenant_id = p_tenant AND e.doc_type = 'transfer' AND e.doc_date BETWEEN p_from AND p_to AND e.status <> 'cancelled'
  ), h AS (
    SELECT grp,
           max(doc_key) FILTER (WHERE leg IS DISTINCT FROM 'in') AS out_key,
           max(doc_key) FILTER (WHERE leg = 'in') AS in_key
      FROM legs GROUP BY grp
  ), q AS (
    SELECT l.grp,
           sum(CASE WHEN m.kind = 'transfer_out' THEN -m.qty ELSE 0 END) AS qty_out,
           sum(CASE WHEN m.kind = 'transfer_in' THEN m.qty ELSE 0 END) AS qty_in,
           sum(CASE WHEN m.kind = 'transfer_out' THEN -m.amount ELSE 0 END) AS value_out,
           sum(CASE WHEN m.kind = 'transfer_in' THEN m.amount ELSE 0 END) AS value_in,
           bool_and(m.amount IS NOT NULL) AS valued
      FROM legs l JOIN inventory_movements m ON m.tenant_id = p_tenant AND m.event_id = l.id
     WHERE m.kind IN ('transfer_out', 'transfer_in')
     GROUP BY l.grp
  )
  SELECT h.grp, h.out_key, h.in_key,
         COALESCE(q.qty_out, 0), COALESCE(q.qty_in, 0),
         CASE WHEN q.valued THEN q.value_out END,
         CASE WHEN q.valued THEN q.value_in END,
         COALESCE(q.qty_out, 0) - COALESCE(q.qty_in, 0),
         CASE WHEN q.valued THEN q.value_out - q.value_in END,
         CASE WHEN q.valued THEN 'movement_amount' ELSE 'monthly_costing' END
    FROM h LEFT JOIN q USING (grp)
   ORDER BY h.grp
$$;
COMMENT ON FUNCTION bizcity_transfer_reconciliation(bigint, date, date) IS
  'Đối chiếu chuyển kho hai chân (PHASE-048 M6): nhóm theo payload.extra.transferGroup (không có thì docKey), lấy nhóm có một đầu trong kỳ, bỏ sự việc đã huỷ; đầu ngoài kỳ tra theo doc_key <nhóm>:out / <nhóm>:in. Lượng từ inventory_movements (cộng theo nhóm trước khi ghép). Giá trị chỉ khi mọi dòng kho của nhóm có amount (value_basis = movement_amount); còn lại NULL, value_basis = monthly_costing — giá trị nằm ở phiếu giá vốn tháng, đối chiếu theo tháng × mã hàng. Không dùng số hiệu tài khoản.';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT EXECUTE ON FUNCTION bizcity_doc_lines(bigint, text, integer) TO ketoan_app;
    GRANT EXECUTE ON FUNCTION bizcity_transfer_reconciliation(bigint, date, date) TO ketoan_app;
  END IF;
END $$;
