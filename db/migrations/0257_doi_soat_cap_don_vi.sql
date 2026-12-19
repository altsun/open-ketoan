-- [2026-12-19 05:49 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-10: hàm đối soát cặp đơn vị hạch toán 136 / 336 (chữ chốt 18-THIET-KE-S048-10)
-- =============================================================================
-- 0257 chỉ THÊM MỘT HÀM ĐỌC: không bảng, không cột, không chạm dữ liệu.
--   bizcity_internal_pair_reconciliation(tenant, to): mỗi cặp đơn vị hạch toán (A, B) có phát sinh nội bộ — số dư ở sổ A theo đối tượng
--   chi nhánh thuộc B, số dư ở sổ B theo đối tượng chi nhánh thuộc A, chênh lệch, trạng thái khớp / còn phải thanh toán / lệch.
--   Tài khoản nội bộ tra theo KHOÁ (internal_receivable, internal_receivable_goods, internal_payable) ở cấu hình hiện hành và mọi phiên bản
--   chính sách (0040), không viết số tài khoản. Đối tượng nội bộ = partners.kind 'internal', mã CN-<mã chi nhánh>.
--   Số dư cộng mọi dòng sổ tới ngày (sổ chỉ thêm: bút toán đảo triệt tiêu dòng gốc), như số dư sổ cái.
-- =============================================================================

CREATE OR REPLACE FUNCTION bizcity_internal_pair_reconciliation(p_tenant bigint, p_to date)
RETURNS TABLE(unit_code text, counter_unit_code text, balance numeric, counter_balance numeric, diff numeric, state text)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH acc AS (
    SELECT d.account_code AS code FROM posting_defaults d
     WHERE d.tenant_id = p_tenant AND d.key IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable') AND d.account_code <> ''
    UNION
    SELECT x ->> 'account_code' FROM posting_policy_versions v
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(v.snapshot -> 'defaults') = 'array' THEN v.snapshot -> 'defaults' ELSE '[]'::jsonb END) x
     WHERE v.tenant_id = p_tenant AND x ->> 'key' IN ('internal_receivable', 'internal_receivable_goods', 'internal_payable')
       AND COALESCE(x ->> 'account_code', '') <> ''
  ), br AS (
    SELECT b.id, b.code, COALESCE(u.code, '') AS unit
      FROM branches b LEFT JOIN accounting_units u ON u.id = b.accounting_unit_id
     WHERE b.tenant_id = p_tenant
  ), ln AS (
    SELECT own.unit, cb.unit AS cunit, sum(l.debit - l.credit) AS v
      FROM ledger_lines l
      JOIN br own ON own.id = l.branch_id
      JOIN partners p ON p.id = l.partner_id AND p.tenant_id = p_tenant AND p.kind = 'internal'
      JOIN br cb ON p.code = 'CN-' || cb.code
     WHERE l.tenant_id = p_tenant AND l.posting_date <= p_to
       AND EXISTS (SELECT 1 FROM acc WHERE l.account_code LIKE acc.code || '%')
       AND own.unit <> cb.unit
     GROUP BY 1, 2
  ), pairs AS (
    SELECT DISTINCT least(unit, cunit) AS a, greatest(unit, cunit) AS b FROM ln
  )
  SELECT p.a, p.b, COALESCE(x.v, 0), COALESCE(y.v, 0), COALESCE(x.v, 0) + COALESCE(y.v, 0),
         CASE WHEN COALESCE(x.v, 0) = 0 AND COALESCE(y.v, 0) = 0 THEN 'matched_settled'
              WHEN x.v IS NULL OR y.v IS NULL THEN 'one_sided'
              WHEN x.v + y.v <> 0 THEN 'mismatch'
              ELSE 'matched_open' END
    FROM pairs p
    LEFT JOIN ln x ON x.unit = p.a AND x.cunit = p.b
    LEFT JOIN ln y ON y.unit = p.b AND y.cunit = p.a
   ORDER BY p.a, p.b
$$;

COMMENT ON FUNCTION bizcity_internal_pair_reconciliation(bigint, date) IS
  'Đối soát cặp đơn vị hạch toán (PHASE-048 S048-10): số dư nội bộ hai phía theo đối tượng chi nhánh của phía kia tới ngày; khớp khi tổng = 0. Tài khoản tra theo khoá cấu hình (mọi phiên bản chính sách), chỉ đọc.';

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT EXECUTE ON FUNCTION bizcity_internal_pair_reconciliation(bigint, date) TO ketoan_app;
  END IF;
END $$;
