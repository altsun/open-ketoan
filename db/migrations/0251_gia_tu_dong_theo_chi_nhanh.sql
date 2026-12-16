-- [2026-12-15 02:45 PM Johnny Chu - Chu Hoàng Anh] NT-DM-028 — duyệt migration 0251 bảng giá tự động theo chi nhánh (giao quyền: Võ Hoàng đóng dấu thay)
-- [2026-12-15 02:45 PM Võ Hoàng] NT-DM-028 — giá bán tự động theo chi nhánh (chốt 15/12) (đóng góp)
-- =============================================================================
-- 0251 Giá bán tự động theo chi nhánh (phiếu NT-DM-028, chốt 15/12/2026).
--   0242 / 0245: MỘT bảng giá tự động cho cả đơn vị (giá vốn / giá mua NCC cao nhất mọi nơi × tỷ lệ lãi × thuế).
--   Đơn vị nhiều chi nhánh, giá nhập mỗi chi nhánh một khác, các shop cùng chi nhánh chung giá → cài đặt chung chọn:
--     company = một giá toàn quốc (mặc định, như cũ);
--     branch  = mỗi chi nhánh (đơn vị có tên cấp "Chi nhánh" ở sơ đồ tổ chức) một bảng giá tự động; shop lấy bảng của
--               chi nhánh GẦN NHẤT phía trên; thiếu dòng thì lấy bảng tự động toàn công ty.
--   1. price_lists.auto_branch_code: '' = bảng tự động toàn công ty; mã chi nhánh = bảng tự động của chi nhánh đó.
--      Mỗi đơn vị tối đa một bảng tự động cho mỗi mã (thay chỉ mục một-bảng-tự-động của 0242).
--   2. price_lists.auto_scope (chỉ có nghĩa ở bảng tự động toàn công ty): company | branch — ô chọn ở DM14 Bảng giá bán.
--      Khung nhìn đọc thẳng cờ này nên đổi về company là máy bán dùng lại giá toàn quốc ngay.
--   3. Khung nhìn branch_prices: cùng cột, cùng thứ tự; giá "auto" = bảng của chi nhánh (khi auto_scope = branch) → bảng toàn công ty.
--   Không đổi dữ liệu cũ, không chạm sổ.
-- =============================================================================

ALTER TABLE price_lists ADD COLUMN IF NOT EXISTS auto_branch_code text NOT NULL DEFAULT '';
COMMENT ON COLUMN price_lists.auto_branch_code IS
  'Bảng giá tự động (is_auto): rỗng = bảng toàn công ty; mã chi nhánh = bảng tự động của chi nhánh đó, shop dưới chi nhánh dùng khi auto_scope = branch (0251).';
ALTER TABLE price_lists ADD COLUMN IF NOT EXISTS auto_scope text NOT NULL DEFAULT 'company';
COMMENT ON COLUMN price_lists.auto_scope IS
  'Cài đặt chung phạm vi giá bán tự động, đọc ở bảng tự động toàn công ty: company = một giá toàn quốc; branch = mỗi chi nhánh một bảng giá tự động (0251).';
DO $$ BEGIN
  ALTER TABLE price_lists ADD CONSTRAINT price_lists_auto_scope_chk CHECK (auto_scope IN ('company', 'branch'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP INDEX IF EXISTS price_lists_mot_bang_tu_dong;
CREATE UNIQUE INDEX IF NOT EXISTS price_lists_bang_tu_dong_chi_nhanh ON price_lists (tenant_id, auto_branch_code) WHERE is_auto;

CREATE OR REPLACE VIEW bizcity_read.branch_prices WITH (security_invoker = true) AS
SELECT b.tenant_id, b.code AS branch_code, u.sku, p.item_id, u.unit, u.ratio, u.is_default AS is_default_unit,
       CASE WHEN p.is_main THEN COALESCE(cp.price, apc.price, ap.price) ELSE COALESCE(bp.price, apc.price, ap.price, cp.price) END AS price,
       CASE WHEN p.is_main AND cp.price IS NOT NULL THEN 'company'
            WHEN p.is_main AND COALESCE(apc.price, ap.price) IS NOT NULL THEN 'auto'
            WHEN p.is_main THEN NULL
            WHEN bp.price IS NOT NULL THEN 'branch'
            WHEN COALESCE(apc.price, ap.price) IS NOT NULL THEN 'auto'
            WHEN cp.price IS NOT NULL THEN 'company' END AS price_source,
       GREATEST(p.updated_at, bp.updated_at, apc.updated_at, ap.updated_at, cp.updated_at) AS updated_at
  FROM public.branches b
  LEFT JOIN public.price_lists al ON al.tenant_id = b.tenant_id AND al.is_auto AND al.is_active AND NOT al.is_company AND al.auto_branch_code = ''
  LEFT JOIN LATERAL (
        SELECT x.code FROM public.price_lists x
          JOIN public.branches cn ON cn.tenant_id = x.tenant_id AND cn.code = x.auto_branch_code
         WHERE al.auto_scope = 'branch' AND x.tenant_id = b.tenant_id AND x.is_auto AND x.is_active AND NOT x.is_company AND x.auto_branch_code <> ''
           AND (cn.id = b.id OR (cn.unit_path <> '' AND starts_with(b.unit_path, cn.unit_path || '/')))
         ORDER BY length(cn.unit_path) DESC
         LIMIT 1) acn ON true
  JOIN public.product_units u ON u.tenant_id = b.tenant_id
  JOIN public.products p ON p.tenant_id = u.tenant_id AND p.sku = u.sku
  LEFT JOIN public.price_list_branches lb ON lb.tenant_id = b.tenant_id AND lb.branch_code = b.code
  LEFT JOIN public.price_lists bl ON bl.tenant_id = lb.tenant_id AND bl.code = lb.price_list_code AND bl.is_active AND NOT bl.is_company AND NOT bl.is_auto
  LEFT JOIN public.product_prices bp ON bp.tenant_id = b.tenant_id AND bp.price_list_code = bl.code AND bp.sku = u.sku AND bp.unit = u.unit
        AND bp.price IS NOT NULL
  LEFT JOIN public.product_prices apc ON apc.tenant_id = b.tenant_id AND apc.price_list_code = acn.code AND apc.sku = u.sku AND apc.unit = u.unit
        AND apc.price IS NOT NULL
  LEFT JOIN public.product_prices ap ON ap.tenant_id = b.tenant_id AND ap.price_list_code = al.code AND ap.sku = u.sku AND ap.unit = u.unit
        AND ap.price IS NOT NULL
  LEFT JOIN public.price_lists cl ON cl.tenant_id = b.tenant_id AND cl.is_company AND cl.is_active
  LEFT JOIN public.product_prices cp ON cp.tenant_id = b.tenant_id AND cp.price_list_code = cl.code AND cp.sku = u.sku AND cp.unit = u.unit
        AND cp.price IS NOT NULL
 WHERE p.is_active AND NOT p.no_sale;

COMMENT ON COLUMN bizcity_read.branch_prices.price IS 'Giá trọn 1 ĐVT (giá niêm yết); hàng chính: bảng giá công ty → bảng giá tự động; hàng thường: chi nhánh → tự động → công ty. Tự động = bảng của chi nhánh gần nhất phía trên (phạm vi theo chi nhánh, 0251) → bảng toàn công ty. NULL = chưa có giá.';
COMMENT ON COLUMN bizcity_read.branch_prices.price_source IS 'branch = bảng giá gán cho chi nhánh (chỉ hàng thường); auto = bảng giá tự động (tỷ lệ lãi, 0242; hàng chính chỉ khi chưa có giá công ty, 0245; theo chi nhánh khi bật, 0251); company = bảng giá công ty; NULL = chưa có giá.';
