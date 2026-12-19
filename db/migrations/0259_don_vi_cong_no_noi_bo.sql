-- [2026-12-19 07:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 tách đơn vị công nợ nội bộ khỏi nhóm giá vốn (thiết kế 19-THIET-KE-P0-DON-VI-NOI-BO)
-- [2026-12-19 10:11 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 đổi số 0258 → 0259 vì S048-9 (#2087) vào main trước
-- =============================================================================
-- 0259 KHÔNG đổi dữ liệu, KHÔNG đổi nghĩa accounting_unit_id (nhóm giá vốn GRP / CGRP giữ nguyên), KHÔNG chạm sổ.
--
-- M1  org_link_versions thêm phạm vi 'internal_unit': đơn vị (ref_id) thuộc ĐƠN VỊ CÔNG NỢ NỘI BỘ nào (parent_id = nút đại diện,
--     thường là chính nút tỉnh), có ngày hiệu lực. Dùng lại cơ chế lịch sử sẵn có của 0121 / 0174 (bizcity_put_link_version:
--     không ghi lùi trước phiên bản gần nhất, tự đóng phiên bản cũ; bizcity_link_at: đọc theo ngày). parent_id NULL = khai rõ
--     "không thuộc đơn vị nào" (chặn kế thừa). Không dựng cây thứ hai, không cột tra nhanh trên branches.
-- M2  Trigger chặn phiên bản 'internal_unit' trỏ đơn vị của tenant khác.
-- M3  bizcity_internal_unit_at(tenant, branch, ngày): tra trực tiếp rồi lên tổ tiên theo cha TẠI NGÀY (unit_parent), trả
--     đơn vị + căn cứ (direct / inherited / unmapped / none / cycle / not_found) + phiên bản ánh xạ.
-- M4  bizcity_internal_pair_classify(tenant, từ, tới, ngày): same / different / unresolved + lý do. Hai bên thiếu ánh xạ KHÔNG
--     bao giờ là "same".
-- M5  bizcity_internal_unit_audit(tenant, ngày): chỉ đọc — ánh xạ dự kiến từng đơn vị, nút ngoài cây, MST lệch với đơn vị công
--     nợ, đơn vị chưa gán, đơn vị công nợ khác nhóm giá vốn. Không tự chọn MST, không ghi gì.
-- M6  bizcity_internal_pair_detail(tenant, tới ngày, căn cứ): đối soát cặp CÓ CHIỀU (phải thu / phải trả tách riêng) — số thuần
--     bằng 0 không còn bị coi là đã tất toán; đọc đối tượng CN-<chi nhánh> cũ và DV-<đơn vị> mới.
-- M7  bizcity_internal_pair_exceptions(tenant, tới ngày, căn cứ): ngoại lệ theo chứng từ (khoá = transferGroup, không có thì
--     khoá chứng từ): nhóm chứng từ mà hai phía cộng lại ≠ 0 hoặc chỉ một phía — +5 / −5 hiện thành hai dòng.
--
-- Chính sách dùng ánh xạ hay nhóm giá vốn: khoá cài đặt bizcity.ke_toan.internal_unit_boundary (cost_group mặc định = như
-- cũ; mapping = theo M3). Mã đọc khoá theo ngày chứng từ; hàm SQL ở đây không đọc khoá.
-- Quay lui: hàm mới DROP được; phiên bản 'internal_unit' xoá được khi chưa đơn vị nào bật mapping (không bút toán nào dựa vào).
-- =============================================================================

-- ── M1 · phạm vi mới ────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE org_link_versions DROP CONSTRAINT IF EXISTS org_link_versions_scope_check;
ALTER TABLE org_link_versions ADD CONSTRAINT org_link_versions_scope_check CHECK (scope IN ('unit_parent', 'branch_parent', 'internal_unit'));
COMMENT ON TABLE org_link_versions IS 'Phiên bản liên kết theo ngày hiệu lực: unit_parent = đơn vị cha (0174), branch_parent = kho tổng mua hàng, internal_unit = đơn vị công nợ nội bộ của đơn vị (0259; parent_id NULL = không thuộc đơn vị nào).';

-- ── M2 · chặn trỏ chéo tenant ──────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_unit_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.scope <> 'internal_unit' THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM branches b WHERE b.id = NEW.ref_id AND b.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Đơn vị % không thuộc đơn vị sử dụng này', NEW.ref_id USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM branches b WHERE b.id = NEW.parent_id AND b.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Đơn vị công nợ % không thuộc đơn vị sử dụng này', NEW.parent_id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS org_link_versions_internal_unit_guard ON org_link_versions;
CREATE TRIGGER org_link_versions_internal_unit_guard BEFORE INSERT OR UPDATE ON org_link_versions
  FOR EACH ROW EXECUTE FUNCTION bizcity_internal_unit_guard();
COMMENT ON FUNCTION bizcity_internal_unit_guard() IS 'Phiên bản internal_unit chỉ trỏ đơn vị cùng tenant (0259).';

-- ── M3 · đơn vị công nợ của một đơn vị tại ngày ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_unit_at(p_tenant bigint, p_branch bigint, p_day date)
RETURNS TABLE(unit_id bigint, basis text, source_id bigint, version_id bigint)
LANGUAGE plpgsql STABLE SECURITY INVOKER AS $$
DECLARE
  b bigint := p_branch;
  seen bigint[] := '{}';
  v record;
  nxt bigint;
BEGIN
  IF p_branch IS NULL OR NOT EXISTS (SELECT 1 FROM branches x WHERE x.id = p_branch AND x.tenant_id = p_tenant) THEN
    RETURN QUERY SELECT NULL::bigint, 'not_found'::text, NULL::bigint, NULL::bigint; RETURN;
  END IF;
  WHILE b IS NOT NULL LOOP
    IF b = ANY (seen) OR cardinality(seen) >= 64 THEN
      RETURN QUERY SELECT NULL::bigint, 'cycle'::text, b, NULL::bigint; RETURN;
    END IF;
    seen := seen || b;
    SELECT o.id, o.parent_id INTO v FROM org_link_versions o
     WHERE o.tenant_id = p_tenant AND o.scope = 'internal_unit' AND o.ref_id = b
       AND o.valid_from <= p_day AND (o.valid_to IS NULL OR p_day < o.valid_to)
     ORDER BY o.valid_from DESC LIMIT 1;
    IF FOUND THEN
      RETURN QUERY SELECT v.parent_id,
        (CASE WHEN v.parent_id IS NULL THEN 'unmapped' WHEN b = p_branch THEN 'direct' ELSE 'inherited' END)::text, b, v.id;
      RETURN;
    END IF;
    -- Cha tại ngày theo lịch sử; đơn vị chưa có dòng lịch sử nào thì lấy cha hiện tại.
    IF EXISTS (SELECT 1 FROM org_link_versions o WHERE o.tenant_id = p_tenant AND o.scope = 'unit_parent' AND o.ref_id = b) THEN
      nxt := bizcity_link_at(p_tenant, 'unit_parent', b, p_day);
    ELSE
      SELECT x.unit_parent_id INTO nxt FROM branches x WHERE x.id = b AND x.tenant_id = p_tenant;
    END IF;
    b := nxt;
  END LOOP;
  RETURN QUERY SELECT NULL::bigint, 'none'::text, NULL::bigint, NULL::bigint;
END $$;
COMMENT ON FUNCTION bizcity_internal_unit_at(bigint, bigint, date) IS
  'Đơn vị công nợ nội bộ của đơn vị tại ngày (0259): phiên bản internal_unit trực tiếp, không có thì của tổ tiên gần nhất theo cha tại ngày. basis: direct | inherited | unmapped (khai rõ không thuộc) | none (không ai khai) | cycle | not_found. version_id = dòng org_link_versions đã dùng.';

-- ── M4 · phân loại một cặp ─────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_pair_classify(p_tenant bigint, p_from bigint, p_to bigint, p_day date)
RETURNS TABLE(state text, reason text, from_unit bigint, to_unit bigint, from_basis text, to_basis text, from_version bigint, to_version bigint)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH f AS (SELECT * FROM bizcity_internal_unit_at(p_tenant, p_from, p_day)),
       t AS (SELECT * FROM bizcity_internal_unit_at(p_tenant, p_to, p_day))
  SELECT CASE WHEN p_to IS NULL OR f.unit_id IS NULL OR t.unit_id IS NULL THEN 'unresolved'
              WHEN f.unit_id = t.unit_id THEN 'same' ELSE 'different' END,
         CASE WHEN p_to IS NULL THEN 'missing_counter'
              WHEN f.unit_id IS NULL THEN 'from_' || f.basis
              WHEN t.unit_id IS NULL THEN 'to_' || t.basis
              ELSE f.basis || '/' || t.basis END,
         f.unit_id, t.unit_id, f.basis, t.basis, f.version_id, t.version_id
    FROM f CROSS JOIN t
$$;
COMMENT ON FUNCTION bizcity_internal_pair_classify(bigint, bigint, bigint, date) IS
  'Phân loại cặp đơn vị tại ngày nghiệp vụ (0259): same | different | unresolved. Thiếu bên kia, thiếu ánh xạ một hoặc hai bên, vòng lặp → unresolved kèm lý do; không bao giờ coi hai bên trống là cùng đơn vị.';

-- ── M5 · kiểm kê chỉ đọc ──────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_unit_audit(p_tenant bigint, p_day date)
RETURNS TABLE(branch_code text, branch_name text, level_label text, is_root boolean, tax_id text, unit_code text, unit_basis text,
              unit_tax_id text, cost_group text, findings text[])
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH b AS (
    SELECT x.id, x.code, x.name, x.level_label, x.accounting_unit_id,
           bizcity_link_at(p_tenant, 'unit_parent', x.id, p_day) AS parent_at,
           bizcity_tax_id_at(p_tenant, x.id, NULL, p_day) AS tax_id
      FROM branches x WHERE x.tenant_id = p_tenant AND x.is_active
  ), u AS (
    SELECT b.*, r.unit_id, r.basis FROM b CROSS JOIN LATERAL bizcity_internal_unit_at(p_tenant, b.id, p_day) r
  ), roots AS (SELECT count(*) AS n FROM b WHERE b.parent_at IS NULL)
  SELECT u.code, u.name, u.level_label, u.parent_at IS NULL, u.tax_id, ub.code, u.basis,
         CASE WHEN ub.id IS NOT NULL THEN bizcity_tax_id_at(p_tenant, ub.id, NULL, p_day) END,
         COALESCE(au.code, ''),
         array_remove(ARRAY[
           CASE WHEN u.parent_at IS NULL AND (SELECT n FROM roots) > 1 THEN 'nhieu-goc' END,
           CASE WHEN u.unit_id IS NULL THEN 'chua-gan:' || u.basis END,
           CASE WHEN ub.id IS NOT NULL AND u.tax_id <> '' AND u.tax_id <> bizcity_tax_id_at(p_tenant, ub.id, NULL, p_day) THEN 'mst-khac-don-vi' END
         ], NULL)
    FROM u LEFT JOIN branches ub ON ub.id = u.unit_id LEFT JOIN accounting_units au ON au.id = u.accounting_unit_id
   ORDER BY u.code
$$;
COMMENT ON FUNCTION bizcity_internal_unit_audit(bigint, date) IS
  'Kiểm kê chỉ đọc trước khi bật ánh xạ đơn vị công nợ (0259): mỗi đơn vị đang dùng — MST tại ngày, đơn vị công nợ dự kiến và căn cứ, MST của đơn vị công nợ, nhóm giá vốn; phát hiện nhieu-goc (nút ngoài cây khi có hơn một gốc), chua-gan, mst-khac-don-vi. Không ghi, không chọn MST thay người.';

-- ── M6 · đối soát cặp có chiều ─────────────────────────────────────────────────────────────────────────────────────
-- Đơn vị của một dòng sổ: căn cứ 'mapping' = đơn vị công nợ tại ngày ghi sổ (mã nút đại diện); 'cost_group' = mã đơn vị hạch
-- toán (như 0257; '' khi chưa có). Đối tượng bên kia: CN-<mã chi nhánh> (sổ cũ) hoặc DV-<mã nút đơn vị> (đề xuất P1).
CREATE OR REPLACE FUNCTION bizcity_internal_lines(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(entry_id bigint, event_id bigint, posting_date date, account_code text, side text, amount numeric, unit_code text, counter_unit_code text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH acc AS (
    SELECT d.key, d.account_code AS code FROM posting_defaults d
     WHERE d.tenant_id = p_tenant AND d.key IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable') AND d.account_code <> ''
    UNION
    SELECT x ->> 'key', x ->> 'account_code' FROM posting_policy_versions v
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(v.snapshot -> 'defaults') = 'array' THEN v.snapshot -> 'defaults' ELSE '[]'::jsonb END) x
     WHERE v.tenant_id = p_tenant AND x ->> 'key' IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable')
       AND COALESCE(x ->> 'account_code', '') <> ''
  ), l AS (
    SELECT l.entry_id, e.event_id, l.posting_date, l.account_code, l.debit, l.credit, l.branch_id, p.code AS pcode,
           -- Tài khoản nằm trong cả khoá phải thu lẫn phải trả (cấu hình lạ) xếp phía phải thu.
           CASE WHEN bool_or(a.key LIKE 'internal_receivable%') THEN 'receivable' ELSE 'payable' END AS side
      FROM ledger_lines l
      JOIN ledger_entries e ON e.id = l.entry_id
      JOIN partners p ON p.id = l.partner_id AND p.tenant_id = p_tenant AND p.kind = 'internal'
      JOIN acc a ON l.account_code LIKE a.code || '%'
     WHERE l.tenant_id = p_tenant AND l.posting_date <= p_to
     GROUP BY l.id, l.entry_id, e.event_id, l.posting_date, l.account_code, l.debit, l.credit, l.branch_id, p.code
  ), c AS (
    SELECT l.*, cb.id AS cb_id, (left(l.pcode, 3) = 'DV-') AS is_unit_partner
      FROM l LEFT JOIN branches cb ON cb.tenant_id = p_tenant AND cb.code = substr(l.pcode, 4)
     WHERE left(l.pcode, 3) IN ('CN-', 'DV-')
  )
  SELECT c.entry_id, c.event_id, c.posting_date, c.account_code, c.side,
         CASE WHEN c.side = 'receivable' THEN c.debit - c.credit ELSE c.credit - c.debit END,
         CASE WHEN p_basis = 'mapping' THEN ou.code ELSE COALESCE(oa.code, '') END,
         CASE WHEN p_basis = 'mapping' THEN (CASE WHEN c.is_unit_partner THEN cbx.code ELSE cu.code END) WHEN c.cb_id IS NULL THEN NULL ELSE COALESCE(ca.code, '') END
    FROM c
    JOIN branches ob ON ob.id = c.branch_id
    LEFT JOIN accounting_units oa ON oa.id = ob.accounting_unit_id
    LEFT JOIN branches cbx ON cbx.id = c.cb_id
    LEFT JOIN accounting_units ca ON ca.id = cbx.accounting_unit_id
    LEFT JOIN LATERAL (SELECT bu.code FROM bizcity_internal_unit_at(p_tenant, c.branch_id, c.posting_date) r JOIN branches bu ON bu.id = r.unit_id) ou ON p_basis = 'mapping'
    LEFT JOIN LATERAL (SELECT bu.code FROM bizcity_internal_unit_at(p_tenant, c.cb_id, c.posting_date) r JOIN branches bu ON bu.id = r.unit_id) cu ON p_basis = 'mapping' AND NOT c.is_unit_partner
$$;
COMMENT ON FUNCTION bizcity_internal_lines(bigint, date, text) IS
  'Dòng sổ trên tài khoản nội bộ (khoá internal_receivable*, internal_payable ở mọi phiên bản chính sách) có đối tượng CN-* / DV-*, kèm phía (receivable: Nợ − Có; payable: Có − Nợ), đơn vị của dòng và đơn vị bên kia theo căn cứ mapping | cost_group (0259). Đơn vị NULL = chưa xác định được (căn cứ mapping).';

-- ── M7 · ngoại lệ theo chứng từ ────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_pair_exceptions(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(link_key text, unit_code text, counter_unit_code text, own_amount numeric, counter_amount numeric, diff numeric, first_date date, kind text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH x AS (
    SELECT COALESCE(NULLIF(ev.payload #>> '{extra,transferGroup}', ''), ev.doc_key) AS k, l.*,
           (l.amount * CASE WHEN l.side = 'receivable' THEN 1 ELSE -1 END) AS net
      FROM bizcity_internal_lines(p_tenant, p_to, p_basis) l
      JOIN accounting_events ev ON ev.id = l.event_id
     WHERE l.unit_code IS NOT NULL AND l.counter_unit_code IS NOT NULL AND l.unit_code <> l.counter_unit_code
  ), g AS (
    SELECT x.k, least(x.unit_code, x.counter_unit_code) AS a, greatest(x.unit_code, x.counter_unit_code) AS b,
           sum(x.net) FILTER (WHERE x.unit_code = least(x.unit_code, x.counter_unit_code)) AS na,
           sum(x.net) FILTER (WHERE x.unit_code = greatest(x.unit_code, x.counter_unit_code)) AS nb,
           min(x.posting_date) AS d
      FROM x GROUP BY 1, 2, 3
  )
  SELECT g.k, g.a, g.b, COALESCE(g.na, 0), COALESCE(g.nb, 0), COALESCE(g.na, 0) + COALESCE(g.nb, 0), g.d,
         CASE WHEN g.na IS NULL OR g.nb IS NULL THEN 'one_sided' ELSE 'mismatch' END
    FROM g
   WHERE COALESCE(g.na, 0) + COALESCE(g.nb, 0) <> 0
   ORDER BY g.d, g.k
$$;
COMMENT ON FUNCTION bizcity_internal_pair_exceptions(bigint, date, text) IS
  'Ngoại lệ đối soát nội bộ theo chứng từ (0259): nhóm theo transferGroup (không có thì khoá chứng từ); nhóm mà hai phía cộng lại ≠ 0 (mismatch) hoặc chỉ một phía (one_sided), kèm ngày đầu để tính tuổi. Dòng không ghép được (phiếu tay) thành nhóm riêng: chưa xác minh được chi tiết.';
CREATE OR REPLACE FUNCTION bizcity_internal_pair_detail(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(unit_code text, counter_unit_code text, receivable numeric, payable numeric, counter_receivable numeric, counter_payable numeric,
              net_diff numeric, state text, detail_state text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH g AS (
    SELECT x.unit_code AS u, x.counter_unit_code AS cu,
           sum(x.amount) FILTER (WHERE x.side = 'receivable') AS rec,
           sum(x.amount) FILTER (WHERE x.side = 'payable') AS pay
      FROM bizcity_internal_lines(p_tenant, p_to, p_basis) x
     WHERE x.unit_code IS NOT NULL AND x.counter_unit_code IS NOT NULL AND x.unit_code <> x.counter_unit_code
     GROUP BY 1, 2
  ), pairs AS (SELECT DISTINCT least(u, cu) AS a, greatest(u, cu) AS b FROM g)
  SELECT p.a, p.b, COALESCE(x.rec, 0), COALESCE(x.pay, 0), COALESCE(y.rec, 0), COALESCE(y.pay, 0),
         (COALESCE(x.rec, 0) - COALESCE(x.pay, 0)) + (COALESCE(y.rec, 0) - COALESCE(y.pay, 0)),
         CASE WHEN COALESCE(x.rec, 0) = 0 AND COALESCE(x.pay, 0) = 0 AND COALESCE(y.rec, 0) = 0 AND COALESCE(y.pay, 0) = 0 THEN 'matched_settled'
              WHEN x.u IS NULL OR y.u IS NULL THEN 'one_sided'
              WHEN (COALESCE(x.rec, 0) - COALESCE(x.pay, 0)) + (COALESCE(y.rec, 0) - COALESCE(y.pay, 0)) <> 0 THEN 'mismatch'
              ELSE 'matched_open' END,
         -- Chi tiết chỉ "đã xác minh" khi không còn nhóm chứng từ lệch nào của cặp; khoá ghép là transferGroup / khoá chứng từ.
         CASE WHEN EXISTS (SELECT 1 FROM bizcity_internal_pair_exceptions(p_tenant, p_to, p_basis) e WHERE least(e.unit_code, e.counter_unit_code) = p.a AND greatest(e.unit_code, e.counter_unit_code) = p.b)
              THEN 'co_ngoai_le' ELSE 'khop_theo_chung_tu' END
    FROM pairs p
    LEFT JOIN g x ON x.u = p.a AND x.cu = p.b
    LEFT JOIN g y ON y.u = p.b AND y.cu = p.a
   ORDER BY p.a, p.b
$$;

COMMENT ON FUNCTION bizcity_internal_pair_detail(bigint, date, text) IS
  'Đối soát cặp đơn vị công nợ có chiều (0259): phải thu / phải trả của từng phía tách riêng; matched_settled chỉ khi cả bốn số bằng 0 (số thuần 0 không chứng minh tất toán); detail_state = co_ngoai_le khi còn nhóm chứng từ lệch của cặp (bizcity_internal_pair_exceptions).';

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT EXECUTE ON FUNCTION bizcity_internal_unit_at(bigint, bigint, date), bizcity_internal_pair_classify(bigint, bigint, bigint, date),
      bizcity_internal_unit_audit(bigint, date), bizcity_internal_lines(bigint, date, text), bizcity_internal_pair_detail(bigint, date, text),
      bizcity_internal_pair_exceptions(bigint, date, text) TO ketoan_app;
  END IF;
END $$;

-- ── M8 · sửa nghĩa "đã tất toán" của 0257 ─────────────────────────────────────────────────────────────────────────
-- 0257 coi số thuần hai phía bằng 0 là matched_settled. Sổ hiện hành không có bút toán "trả nợ nội bộ" (Nợ 336 / Có tiền — P1, Q4):
-- tiền trả lại đi thành phải thu chiều ngược, nên "đã trả" và "hai bên cùng nợ nhau" giống hệt nhau trên số thuần. Giữ chữ ký, đọc
-- lại từ bản có chiều (căn cứ cost_group như 0257): matched_settled chỉ khi phải thu lẫn phải trả hai phía đều bằng 0.
CREATE OR REPLACE FUNCTION bizcity_internal_pair_reconciliation(p_tenant bigint, p_to date)
RETURNS TABLE(unit_code text, counter_unit_code text, balance numeric, counter_balance numeric, diff numeric, state text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT d.unit_code, d.counter_unit_code, d.receivable - d.payable, d.counter_receivable - d.counter_payable, d.net_diff, d.state
    FROM bizcity_internal_pair_detail(p_tenant, p_to, 'cost_group') d
$$;
COMMENT ON FUNCTION bizcity_internal_pair_reconciliation(bigint, date) IS
  'Đối soát cặp đơn vị hạch toán (S048-10, 0257; sửa 0259): số dư nội bộ thuần hai phía theo nhóm đơn vị hạch toán; matched_settled chỉ khi phải thu và phải trả của cả hai phía đều bằng 0 (bizcity_internal_pair_detail căn cứ cost_group) — số thuần 0 không chứng minh tất toán.';
