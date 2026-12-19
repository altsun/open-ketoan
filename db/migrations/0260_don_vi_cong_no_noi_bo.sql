-- [2026-12-19 07:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 tách đơn vị công nợ nội bộ khỏi nhóm giá vốn (thiết kế 19-THIET-KE-P0-DON-VI-NOI-BO)
-- [2026-12-19 10:11 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 đổi số 0258 → 0259 → 0260 vì S048-9 (#2087) vào main trước
-- =============================================================================
-- 0260 KHÔNG đổi dữ liệu, KHÔNG đổi nghĩa accounting_unit_id (nhóm giá vốn GRP / CGRP giữ nguyên), KHÔNG chạm sổ.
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
-- M9  accounting_events.unit_decision: căn cứ quyết định cùng / khác đơn vị công nợ của lần ghi sổ ở cửa nạp (chỉ thêm cột, NULL = sự
--     việc ghi trước 0260 hoặc không phải phiếu nội bộ). Đối soát đọc NGÀY quyết định ở đây, không lấy ngày ghi sổ.
--
-- Chính sách dùng ánh xạ hay nhóm giá vốn: khoá cài đặt bizcity.ke_toan.internal_unit_boundary (cost_group mặc định = như
-- cũ; mapping = theo M3). Mã đọc khoá theo ngày chứng từ; hàm SQL ở đây không đọc khoá.
-- Quay lui: hàm mới DROP được; phiên bản 'internal_unit' xoá được khi chưa đơn vị nào bật mapping (không bút toán nào dựa vào).
-- =============================================================================

-- ── M1 · phạm vi mới ────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE org_link_versions DROP CONSTRAINT IF EXISTS org_link_versions_scope_check;
ALTER TABLE org_link_versions ADD CONSTRAINT org_link_versions_scope_check CHECK (scope IN ('unit_parent', 'branch_parent', 'internal_unit'));
COMMENT ON TABLE org_link_versions IS 'Phiên bản liên kết theo ngày hiệu lực: unit_parent = đơn vị cha (0174), branch_parent = kho tổng mua hàng, internal_unit = đơn vị công nợ nội bộ của đơn vị (0260; parent_id NULL = không thuộc đơn vị nào).';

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
COMMENT ON FUNCTION bizcity_internal_unit_guard() IS 'Phiên bản internal_unit chỉ trỏ đơn vị cùng tenant (0260).';

-- ── M3 · đơn vị công nợ của một đơn vị tại ngày ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_unit_at(p_tenant bigint, p_branch bigint, p_day date)
RETURNS TABLE(unit_id bigint, basis text, source_id bigint, version_id bigint)
LANGUAGE plpgsql STABLE SECURITY INVOKER ROWS 1 AS $$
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
  'Đơn vị công nợ nội bộ của đơn vị tại ngày (0260): phiên bản internal_unit trực tiếp, không có thì của tổ tiên gần nhất theo cha tại ngày. basis: direct | inherited | unmapped (khai rõ không thuộc) | none (không ai khai) | cycle | not_found. version_id = dòng org_link_versions đã dùng.';

-- ── M4 · phân loại một cặp ─────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION bizcity_internal_pair_classify(p_tenant bigint, p_from bigint, p_to bigint, p_day date)
RETURNS TABLE(state text, reason text, from_unit bigint, to_unit bigint, from_basis text, to_basis text, from_version bigint, to_version bigint)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH f AS (SELECT * FROM bizcity_internal_unit_at(p_tenant, p_from, p_day)),
       t AS (SELECT * FROM bizcity_internal_unit_at(p_tenant, p_to, p_day))
  SELECT CASE WHEN p_from = p_to THEN 'same'
              WHEN p_to IS NULL OR f.unit_id IS NULL OR t.unit_id IS NULL THEN 'unresolved'
              WHEN f.unit_id = t.unit_id THEN 'same' ELSE 'different' END,
         CASE WHEN p_from = p_to THEN 'same_branch'
              WHEN p_to IS NULL THEN 'missing_counter'
              WHEN f.unit_id IS NULL THEN 'from_' || f.basis
              WHEN t.unit_id IS NULL THEN 'to_' || t.basis
              ELSE f.basis || '/' || t.basis END,
         f.unit_id, t.unit_id, f.basis, t.basis, f.version_id, t.version_id
    FROM f CROSS JOIN t
$$;
COMMENT ON FUNCTION bizcity_internal_pair_classify(bigint, bigint, bigint, date) IS
  'Phân loại cặp đơn vị tại ngày nghiệp vụ (0260): same | different | unresolved. Thiếu bên kia, thiếu ánh xạ một hoặc hai bên, vòng lặp → unresolved kèm lý do; không bao giờ coi hai bên trống là cùng đơn vị.';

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
  'Kiểm kê chỉ đọc trước khi bật ánh xạ đơn vị công nợ (0260): mỗi đơn vị đang dùng — MST tại ngày, đơn vị công nợ dự kiến và căn cứ, MST của đơn vị công nợ, nhóm giá vốn; phát hiện nhieu-goc (nút ngoài cây khi có hơn một gốc), chua-gan, mst-khac-don-vi. Không ghi, không chọn MST thay người.';

-- ── M9 · căn cứ quyết định của sự việc ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE accounting_events ADD COLUMN IF NOT EXISTS unit_decision jsonb;
COMMENT ON COLUMN accounting_events.unit_decision IS
  'Căn cứ cùng / khác đơn vị công nợ nội bộ của lần ghi sổ hiện hành (0260): state, policy, policyVersion, reason, fromBranchId, toBranchId, fromUnit, toUnit, mappingVersions, date. Phiếu giá vốn tháng: counterDates {id chi nhánh bên kia: ngày quyết định}. NULL = không phải phiếu nội bộ, hoặc ghi trước 0260.';

-- ── M6 · đối soát cặp theo nghĩa vụ, có chiều ──────────────────────────────────────────────────────────────────────
-- Chiều của một dòng sổ KHÔNG suy từ số thuần của tài khoản:
--   phát sinh  Nợ tài khoản phải thu = phải thu mới; Có tài khoản phải trả = phải trả mới. Phiếu chuyển kho và giá vốn tháng ghi bên
--              nhận vào Có tài khoản phải thu (cách hiện hành, Q2 chưa duyệt) → đó là phải trả mới, không phải thu hồi phải thu.
--   tất toán   Có tài khoản phải thu / Nợ tài khoản phải trả ở chứng từ khác (phiếu kế toán…) = thu hồi / trả nợ.
-- Bút toán đảo ghi số âm cùng bên nên tự triệt tiêu đúng chiều.
-- Đơn vị: 'mapping' = đơn vị công nợ tại NGÀY QUYẾT ĐỊNH (unit_decision.date, không có thì ngày ghi sổ); 'cost_group' = mã đơn vị
-- hạch toán như 0257 ('' khi chưa có). Đơn vị NULL = chưa xác định, vẫn trả dòng để không số nào biến mất im lặng.
CREATE OR REPLACE FUNCTION bizcity_internal_lines(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(entry_id bigint, event_id bigint, posting_date date, account_code text, side text, nature text, amount numeric,
              branch_code text, counter_branch_code text, unit_code text, counter_unit_code text, link_key text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH acc AS (
    SELECT d.key, d.account_code AS code FROM posting_defaults d
     WHERE d.tenant_id = p_tenant AND d.key IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable') AND d.account_code <> ''
    UNION
    SELECT x ->> 'key', x ->> 'account_code' FROM posting_policy_versions v
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(v.snapshot -> 'defaults') = 'array' THEN v.snapshot -> 'defaults' ELSE '[]'::jsonb END) x
     WHERE v.tenant_id = p_tenant AND x ->> 'key' IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable')
       AND COALESCE(x ->> 'account_code', '') <> ''
  ), acct AS MATERIALIZED (   -- tài khoản sổ thuộc các khoá trên (kể cả tài khoản con): nối bằng "=" để dùng chỉ mục (tenant, tài khoản, ngày)
    -- Tài khoản nằm trong cả khoá phải thu lẫn phải trả (cấu hình lạ) xếp phía phải thu.
    SELECT t.code, bool_or(a.key LIKE 'internal_receivable%') AS recv
      FROM accounts t JOIN acc a ON t.code LIKE a.code || '%' WHERE t.tenant_id = p_tenant GROUP BY t.code
  ), l AS MATERIALIZED (
    SELECT l.id, l.entry_id, e.event_id, e.doc_type, l.posting_date, l.account_code, l.debit, l.credit, l.branch_id, p.code AS pcode,
           ev.unit_decision AS ud, ev.doc_key, ev.payload #>> '{extra,transferGroup}' AS grp,
           a.recv
      FROM ledger_lines l
      JOIN ledger_entries e ON e.id = l.entry_id
      JOIN accounting_events ev ON ev.id = e.event_id
      JOIN partners p ON p.id = l.partner_id AND p.tenant_id = p_tenant AND p.kind = 'internal'
      JOIN acct a ON a.code = l.account_code
     WHERE l.tenant_id = p_tenant AND l.posting_date <= p_to
  ), c AS (
    SELECT l.*, COALESCE((l.ud #>> ARRAY['counterDates', cb.id::text])::date, (l.ud ->> 'date')::date, l.posting_date) AS unit_day, ob.code AS ocode, cb.id AS cb_id, COALESCE(cb.code, l.pcode) AS ccode, (left(l.pcode, 3) = 'DV-') AS is_unit_partner,
           COALESCE(oa.code, '') AS ogrp, CASE WHEN cb.id IS NOT NULL THEN COALESCE(ca.code, '') END AS cgrp
      FROM l JOIN branches ob ON ob.id = l.branch_id LEFT JOIN accounting_units oa ON oa.id = ob.accounting_unit_id
      LEFT JOIN branches cb ON cb.tenant_id = p_tenant AND left(l.pcode, 3) IN ('CN-', 'DV-') AND cb.code = substr(l.pcode, 4)
      LEFT JOIN accounting_units ca ON ca.id = cb.accounting_unit_id
  ), cp AS MATERIALIZED (   -- đơn vị chỉ đổi ở ngày bắt đầu / kết thúc một phiên bản; giữa hai mốc thì như nhau
    SELECT o.valid_from AS d FROM org_link_versions o WHERE o.tenant_id = p_tenant AND o.scope IN ('internal_unit', 'unit_parent')
    UNION SELECT o.valid_to FROM org_link_versions o WHERE o.tenant_id = p_tenant AND o.scope IN ('internal_unit', 'unit_parent') AND o.valid_to IS NOT NULL
  ), dd AS MATERIALIZED (  -- ngày → mốc gần nhất không sau ngày đó; trước mốc đầu tiên thì giữ chính ngày đó
    SELECT q.d, COALESCE((SELECT max(cp.d) FROM cp WHERE cp.d <= q.d), q.d) AS anchor
      FROM (SELECT DISTINCT c.unit_day AS d FROM c WHERE p_basis = 'mapping') q
  ), ua AS MATERIALIZED (  -- mỗi (chi nhánh, mốc) tra một lần, không tra theo từng dòng sổ hay từng ngày
    SELECT q.id AS b, g.anchor, bu.code
      FROM branches q CROSS JOIN (SELECT DISTINCT dd.anchor FROM dd) g
      CROSS JOIN LATERAL bizcity_internal_unit_at(p_tenant, q.id, g.anchor) r
      JOIN branches bu ON bu.id = r.unit_id
     WHERE q.tenant_id = p_tenant
  )
  SELECT c.entry_id, c.event_id, c.posting_date, c.account_code, v.side, v.nature, v.amount, c.ocode, c.ccode,
         CASE WHEN p_basis = 'mapping' THEN ou.code ELSE c.ogrp END,
         CASE WHEN p_basis = 'mapping' THEN CASE WHEN c.is_unit_partner AND c.cb_id IS NOT NULL THEN c.ccode ELSE cu.code END ELSE c.cgrp END,
         -- Khoá ghép hai phía. Giá vốn tháng gộp nhiều phiếu vào một bút toán mỗi chi nhánh (S048-17): gộp luỹ kế, không giả vờ truy được tới phiếu.
         -- Tất toán lập riêng ở mỗi phía, không có khoá chung: gộp theo cặp.
         CASE WHEN v.nature = 'settle' THEN 'tat-toan' WHEN c.doc_type = 'cogs' THEN 'gia-von' ELSE COALESCE(NULLIF(c.grp, ''), c.doc_key) END
    FROM c
    CROSS JOIN LATERAL (
      SELECT CASE WHEN c.recv OR c.doc_type IN ('transfer', 'cogs') THEN 'receivable' ELSE 'payable' END AS side,
             CASE WHEN c.recv OR c.doc_type IN ('transfer', 'cogs') THEN 'open' ELSE 'settle' END AS nature, c.debit AS amount WHERE c.debit <> 0
      UNION ALL
      SELECT CASE WHEN NOT c.recv OR c.doc_type IN ('transfer', 'cogs') THEN 'payable' ELSE 'receivable' END,
             CASE WHEN NOT c.recv OR c.doc_type IN ('transfer', 'cogs') THEN 'open' ELSE 'settle' END, c.credit WHERE c.credit <> 0
    ) v
    LEFT JOIN dd ON dd.d = c.unit_day
    LEFT JOIN ua ou ON ou.b = c.branch_id AND ou.anchor = dd.anchor
    LEFT JOIN ua cu ON cu.b = c.cb_id AND cu.anchor = dd.anchor
$$;
COMMENT ON FUNCTION bizcity_internal_lines(bigint, date, text) IS
  'Dòng sổ trên tài khoản nội bộ (khoá internal_receivable*, internal_payable ở mọi phiên bản chính sách) có đối tượng nội bộ: side = phải thu | phải trả, nature = open (phát sinh) | settle (tất toán bằng chứng từ khác), đơn vị hai bên theo căn cứ mapping (tại ngày quyết định) | cost_group (0260). Đơn vị NULL = chưa xác định.';

-- ── M7 · ngoại lệ theo chứng từ ────────────────────────────────────────────────────────────────────────────────────
-- unit_code = bên có quyền thu, counter_unit_code = bên có nghĩa vụ trả; so phải thu của bên này với phải trả của bên kia cùng khoá.
CREATE OR REPLACE FUNCTION bizcity_internal_pair_exceptions(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(link_key text, unit_code text, counter_unit_code text, own_amount numeric, counter_amount numeric, diff numeric, first_date date, kind text)
LANGUAGE sql STABLE SECURITY INVOKER SET jit = off AS $$
  WITH g AS (
    SELECT l.link_key AS k, CASE WHEN l.side = 'receivable' THEN l.unit_code ELSE l.counter_unit_code END AS a,
           CASE WHEN l.side = 'receivable' THEN l.counter_unit_code ELSE l.unit_code END AS b,
           sum(l.amount) FILTER (WHERE l.side = 'receivable') AS na, sum(l.amount) FILTER (WHERE l.side = 'payable') AS nb, min(l.posting_date) AS d
      FROM bizcity_internal_lines(p_tenant, p_to, p_basis) l
     WHERE l.unit_code IS NOT NULL AND l.counter_unit_code IS NOT NULL AND l.unit_code <> l.counter_unit_code
     GROUP BY 1, 2, 3
  )
  SELECT g.k, g.a, g.b, COALESCE(g.na, 0), COALESCE(g.nb, 0), COALESCE(g.na, 0) - COALESCE(g.nb, 0), g.d,
         CASE WHEN g.na IS NULL OR g.nb IS NULL THEN 'one_sided' ELSE 'mismatch' END
    FROM g WHERE COALESCE(g.na, 0) <> COALESCE(g.nb, 0)
   ORDER BY g.d, g.k
$$;
COMMENT ON FUNCTION bizcity_internal_pair_exceptions(bigint, date, text) IS
  'Ngoại lệ đối soát nội bộ theo chứng từ (0260): khoá = transferGroup, không có thì khoá chứng từ; gia-von = giá vốn tháng luỹ kế (chưa truy được tới phiếu, S048-17); tat-toan = chứng từ tất toán lập riêng hai phía. unit_code là bên phải thu. mismatch | one_sided, kèm ngày đầu để tính tuổi.';

CREATE OR REPLACE FUNCTION bizcity_internal_pair_detail(p_tenant bigint, p_to date, p_basis text)
RETURNS TABLE(unit_code text, counter_unit_code text,
              receivable numeric, payable numeric, counter_receivable numeric, counter_payable numeric,
              receivable_gross numeric, payable_gross numeric, settled numeric, offset_amount numeric,
              counter_receivable_gross numeric, counter_payable_gross numeric, counter_settled numeric, counter_offset numeric,
              receivable_diff numeric, payable_diff numeric, net_diff numeric, state text, settlement text, detail_state text)
LANGUAGE sql STABLE SECURITY INVOKER SET jit = off AS $$
  WITH x AS MATERIALIZED (
    SELECT COALESCE(l.unit_code, '?' || l.branch_code) AS u, COALESCE(l.counter_unit_code, '?' || l.counter_branch_code) AS cu,
           (l.unit_code IS NULL OR l.counter_unit_code IS NULL) AS unres, l.*
      FROM bizcity_internal_lines(p_tenant, p_to, p_basis) l
  ), off AS (   -- bù trừ: cùng một chứng từ vừa giảm phải thu vừa giảm phải trả của cùng cặp
    SELECT e.u, e.cu, sum(CASE WHEN e.r > 0 AND e.p > 0 THEN least(e.r, e.p) WHEN e.r < 0 AND e.p < 0 THEN greatest(e.r, e.p) ELSE 0 END) AS v
      FROM (SELECT x.entry_id, x.u, x.cu, COALESCE(sum(x.amount) FILTER (WHERE x.side = 'receivable'), 0) AS r,
                   COALESCE(sum(x.amount) FILTER (WHERE x.side = 'payable'), 0) AS p
              FROM x WHERE x.nature = 'settle' GROUP BY 1, 2, 3) e GROUP BY 1, 2
  ), s AS (
    SELECT x.u, x.cu, bool_or(x.unres) AS unres,
           COALESCE(sum(x.amount) FILTER (WHERE x.side = 'receivable' AND x.nature = 'open'), 0) AS rg,
           COALESCE(sum(x.amount) FILTER (WHERE x.side = 'payable' AND x.nature = 'open'), 0) AS pg,
           COALESCE(sum(x.amount) FILTER (WHERE x.side = 'receivable' AND x.nature = 'settle'), 0) AS rs,
           COALESCE(sum(x.amount) FILTER (WHERE x.side = 'payable' AND x.nature = 'settle'), 0) AS ps
      FROM x GROUP BY 1, 2
  ), g AS (
    SELECT s.*, s.rg - s.rs AS ro, s.pg - s.ps AS po, COALESCE(off.v, 0) AS o FROM s LEFT JOIN off ON off.u = s.u AND off.cu = s.cu
  ), pairs AS (SELECT DISTINCT least(g.u, g.cu) AS a, greatest(g.u, g.cu) AS b FROM g),
  ex AS MATERIALIZED (   -- cặp còn chứng từ lệch: cùng phép so với bizcity_internal_pair_exceptions, dùng lại dòng đã đọc thay vì quét sổ lần hai
    SELECT DISTINCT least(y.a, y.b) AS a, greatest(y.a, y.b) AS b
      FROM (SELECT x.link_key, CASE WHEN x.side = 'receivable' THEN x.u ELSE x.cu END AS a, CASE WHEN x.side = 'receivable' THEN x.cu ELSE x.u END AS b
              FROM x WHERE NOT x.unres AND x.u <> x.cu GROUP BY 1, 2, 3
            HAVING sum(CASE WHEN x.side = 'receivable' THEN x.amount ELSE -x.amount END) <> 0) y
  ),
  f AS (
    SELECT p.a, p.b, m.u AS mu, n.u AS nu, COALESCE(m.unres, false) OR COALESCE(n.unres, false) AS unres,
           COALESCE(m.ro, 0) AS ro, COALESCE(m.po, 0) AS po, COALESCE(m.rg, 0) AS rg, COALESCE(m.pg, 0) AS pg, COALESCE(m.rs + m.ps, 0) AS st, COALESCE(m.o, 0) AS o,
           COALESCE(n.ro, 0) AS cro, COALESCE(n.po, 0) AS cpo, COALESCE(n.rg, 0) AS crg, COALESCE(n.pg, 0) AS cpg, COALESCE(n.rs + n.ps, 0) AS cst, COALESCE(n.o, 0) AS co
      FROM pairs p LEFT JOIN g m ON m.u = p.a AND m.cu = p.b LEFT JOIN g n ON p.a <> p.b AND n.u = p.b AND n.cu = p.a
  )
  SELECT f.a, f.b, f.ro, f.po, f.cro, f.cpo, f.rg, f.pg, f.st - 2 * f.o, f.o, f.crg, f.cpg, f.cst - 2 * f.co, f.co,
         f.ro - f.cpo, f.po - f.cro, (f.ro - f.po) + (f.cro - f.cpo),
         CASE WHEN f.unres THEN 'unresolved'
              WHEN f.a = f.b THEN 'same_unit'
              WHEN f.ro = 0 AND f.po = 0 AND f.cro = 0 AND f.cpo = 0 THEN 'matched_settled'
              WHEN f.mu IS NULL OR f.nu IS NULL THEN 'one_sided'
              WHEN f.ro <> f.cpo OR f.po <> f.cro THEN 'mismatch'
              ELSE 'matched_open' END,
         CASE WHEN f.st = 0 AND f.cst = 0 THEN 'none' WHEN f.ro = 0 AND f.po = 0 AND f.cro = 0 AND f.cpo = 0 THEN 'full' ELSE 'partial' END,
         CASE WHEN f.unres THEN 'chua_xac_dinh' WHEN ex.a IS NOT NULL THEN 'co_ngoai_le' ELSE 'khop_theo_chung_tu' END
    FROM f LEFT JOIN ex ON ex.a = f.a AND ex.b = f.b
   ORDER BY f.a, f.b
$$;
COMMENT ON FUNCTION bizcity_internal_pair_detail(bigint, date, text) IS
  'Đối soát cặp đơn vị công nợ theo nghĩa vụ (0260): còn phải thu / còn phải trả từng phía, số gộp, đã tất toán bằng tiền hoặc chứng từ khác (settled), đã bù trừ trong cùng chứng từ (offset_amount). state: matched_settled (không còn nghĩa vụ nào mở) | matched_open | mismatch (lệch theo từng chiều, kể cả khi số thuần 0) | one_sided | unresolved (mã ?<chi nhánh>) | same_unit (số nội bộ trong cùng đơn vị, vd thu hộ). settlement: none | partial | full.';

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
  SELECT d.unit_code, d.counter_unit_code, d.receivable - d.payable, d.counter_receivable - d.counter_payable,
         CASE WHEN d.net_diff <> 0 THEN d.net_diff ELSE d.receivable_diff END, d.state
    FROM bizcity_internal_pair_detail(p_tenant, p_to, 'cost_group') d
   WHERE d.state <> 'same_unit'
$$;
COMMENT ON FUNCTION bizcity_internal_pair_reconciliation(bigint, date) IS
  'Đối soát cặp đơn vị hạch toán (S048-10, 0257; sửa 0260): số dư nội bộ thuần hai phía theo nhóm đơn vị hạch toán; matched_settled chỉ khi phải thu và phải trả của cả hai phía đều bằng 0 (bizcity_internal_pair_detail căn cứ cost_group) — số thuần 0 không chứng minh tất toán.';
