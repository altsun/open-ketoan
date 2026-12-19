-- [2026-12-19 04:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4a (ADR-0040 D048-8 = A1, chữ chốt 17-THIET-KE-W3-W4 §2, §4): phiếu chuyển kho nhận nhiều lần,
--   phần chưa nhận ở hàng đang chuyển tới khi có biên bản; trạng thái receiving; lịch sử lần nhận / biên bản; đối chiếu nhóm lấy đủ các lần nhận
-- =============================================================================
-- 0256 chỉ CỘNG THÊM: không xoá cột, không đổi dữ liệu phiếu cũ, không chạm ledger_*.
--   M1  stock_transfer_docs_status_chk thêm 'receiving' (đã nhận ít nhất một lần, còn số chờ)
--   M2  stock_transfer_docs.receipts jsonb: các lần nhận / biên bản chênh lệch (mỗi lần một hoặc vài sự việc ở cửa nạp)
--   M3  bizcity_doc_sync_transfer(): receiving → in_progress; nối vai ledger tới mọi sự việc trong receipts
--   M4  chỉ mục accounting_events theo payload.extra.transferGroup (sự việc chuyển kho) — tra mọi đầu của một nhóm
--   M5  bizcity_transfer_reconciliation(): đầu của nhóm lấy theo transferGroup (đủ <nhóm>:in:<n>, <nhóm>:bb:<n>), giữ cách tra cũ cho sự việc không có nhóm
-- Rollback: migration mới trả hàm trigger / hàm đối chiếu về bản 0255, CHECK bỏ 'receiving' (khi không còn phiếu receiving); cột receipts và chỉ mục để lại vô hại.
-- =============================================================================

-- ── M1 · trạng thái receiving ───────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE stock_transfer_docs DROP CONSTRAINT IF EXISTS stock_transfer_docs_status_chk;
ALTER TABLE stock_transfer_docs ADD CONSTRAINT stock_transfer_docs_status_chk
  CHECK (status IN ('draft', 'shipped', 'receiving', 'received', 'rejected', 'cancelled'));
COMMENT ON CONSTRAINT stock_transfer_docs_status_chk ON stock_transfer_docs IS
  'draft nháp · shipped đã xuất, chờ nhận · receiving (0256) đã nhận ít nhất một lần, còn số chờ · received nhận + biên bản = số xuất · rejected bên nhận từ chối · cancelled đã huỷ.';

-- ── M2 · lịch sử lần nhận ──────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE stock_transfer_docs ADD COLUMN IF NOT EXISTS receipts jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN stock_transfer_docs.receipts IS
  'Các lần nhận / biên bản chênh lệch (0256, ADR-0040 D048-8): [{n, kind: receipt|settle, docKeys, date, by, at, note, lines: [{lineKey, qty, cause?, purposeCode?}]}]. Lần nhận 1 = sự việc in_doc_key, lần n ≥ 2 = <in_doc_key>:<n>. Rỗng = phiếu chưa nhận hoặc nhận một lần trước 0256 (đọc theo lines[].receivedQty).';

-- ── M3 · trigger chuyển kho ────────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_doc_sync_transfer() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_ref text := 'kho.transfer:' || NEW.id;
  v_key text;
BEGIN
  PERFORM bizcity_doc_put(NEW.tenant_id, v_ref, 'kho', 'inventory.transfer', NEW.doc_no, NEW.doc_date, NEW.from_branch_code, '',
    'Phiếu chuyển kho', 0, NEW.status,
    CASE NEW.status WHEN 'draft' THEN 'draft' WHEN 'shipped' THEN 'in_progress' WHEN 'receiving' THEN 'in_progress'
                    WHEN 'cancelled' THEN 'cancelled' WHEN 'rejected' THEN 'cancelled' ELSE 'done' END,
    to_jsonb(NEW) - ARRAY['status', 'received_date', 'received_by', 'received_note', 'out_doc_key', 'in_doc_key', 'created_at', 'updated_at', 'updated_by', 'einvoice'],
    jsonb_strip_nulls(jsonb_build_object('fromWarehouse', NULLIF(NEW.from_warehouse, ''), 'toBranch', NEW.to_branch_code,
      'toWarehouse', NULLIF(NEW.to_warehouse, ''), 'receivedDate', NEW.received_date, 'receivedBy', NULLIF(NEW.received_by, ''), 'reason', NULLIF(NEW.reason_code, ''))),
    COALESCE(NEW.created_by, NEW.updated_by, ''), NEW.created_at, NEW.updated_at, '', NULL);
  PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'ledger.event:' || NULLIF(NEW.out_doc_key, ''), 'ledger', NEW.created_by);
  IF NEW.status = 'received' AND jsonb_array_length(NEW.receipts) = 0 THEN
    PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'ledger.event:' || NULLIF(NEW.in_doc_key, ''), 'ledger', NEW.created_by);
  END IF;
  FOR v_key IN SELECT DISTINCT k FROM jsonb_array_elements(NEW.receipts) r CROSS JOIN LATERAL jsonb_array_elements_text(r -> 'docKeys') k LOOP
    PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'ledger.event:' || v_key, 'ledger', NEW.created_by);
  END LOOP;
  IF NEW.return_of_id IS NOT NULL THEN
    PERFORM bizcity_doc_link(NEW.tenant_id, v_ref, 'kho.transfer:' || NEW.return_of_id, 'returns', COALESCE(NEW.created_by, ''));
  END IF;
  RETURN NULL;
END $$;
COMMENT ON FUNCTION bizcity_doc_sync_transfer() IS
  'Phiếu chuyển kho → sổ chứng từ (0158/0166, 0255, 0256): receiving thuộc nhóm in_progress; rejected thuộc nhóm cancelled (status_raw giữ); nối ledger tới đầu xuất và mọi lần nhận / biên bản; phiếu trả nối returns về phiếu gốc.';

-- ── M4 · chỉ mục nhóm chuyển kho ───────────────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS accounting_events_transfer_group
  ON accounting_events (tenant_id, (payload #>> '{extra,transferGroup}')) WHERE doc_type = 'transfer';
COMMENT ON INDEX accounting_events_transfer_group IS
  'Tra mọi đầu của một nhóm chuyển kho (xuất, các lần nhận, biên bản) theo payload.extra.transferGroup — hàm bizcity_transfer_reconciliation (0256).';

-- ── M5 · đối chiếu chuyển kho ─────────────────────────────────────────────────────────────────────────────────────────
-- Giá trị: như 0255 (chỉ khi mọi dòng kho của nhóm có amount; còn lại value_basis = monthly_costing).
-- in_doc_key = khoá lớn nhất trong các đầu nhận (lần nhận / biên bản cuối theo thứ tự khoá); số lượng cộng đủ mọi đầu nhận còn hiệu lực.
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
      JOIN accounting_events e ON e.tenant_id = p_tenant AND e.doc_type = 'transfer' AND (e.payload #>> '{extra,transferGroup}') = g.grp
     WHERE e.status <> 'cancelled'
    UNION
    SELECT e.id, e.doc_key, e.payload ->> 'leg', g.grp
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
  'Đối chiếu chuyển kho (PHASE-048 M6 0255, sửa 0256): nhóm theo payload.extra.transferGroup (không có thì docKey), lấy nhóm có một đầu trong kỳ, bỏ sự việc đã huỷ; mọi đầu của nhóm tra theo chỉ mục transferGroup (đủ các lần nhận <nhóm>:in:<n> và biên bản <nhóm>:bb:<n>), sự việc không có nhóm tra theo doc_key <nhóm>:out / <nhóm>:in. Lượng từ inventory_movements. Giá trị chỉ khi mọi dòng kho của nhóm có amount (value_basis = movement_amount); còn lại NULL, value_basis = monthly_costing. Không dùng số hiệu tài khoản.';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT EXECUTE ON FUNCTION bizcity_transfer_reconciliation(bigint, date, date) TO ketoan_app;
  END IF;
END $$;
