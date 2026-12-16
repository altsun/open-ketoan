-- [2026-12-15 09:00 PM Johnny Chu - Chu Hoàng Anh] CSTM — duyệt migration 0253 (trước là 0250) trình duyệt / từ chối chính sách mua (giao quyền: Nguyễn Văn Thủy đóng dấu thay)
-- [2026-12-15 08:30 PM Nguyễn Văn Thủy] CSTM — chính sách thương mại NCC theo mockup đặc tả V1.1: Nháp → Chờ duyệt → Đã duyệt / Từ chối (đóng góp)
-- =============================================================================
-- 0253 Trình duyệt / từ chối chính sách mua hàng (MH04). KHÔNG thêm bảng, chỉ nới ràng buộc trạng thái:
--   purchase_policies.doc_status   'draft' (nháp) · 'pending' (chờ duyệt — đã trình, khoá sửa) · 'rejected' (từ chối — sửa rồi trình lại)
--                                  · 'approved' (đã duyệt). Chỉ 'approved' mới áp vào đơn / phiếu (is_active).
--   Sổ chứng từ (business_documents): pending → status pending; rejected → draft (status_raw 'rejected').
--   Lý do từ chối / người trình ghi ở nhật ký thao tác (JSONL) — không thêm cột. Chạy lại an toàn.
-- =============================================================================

BEGIN;

ALTER TABLE purchase_policies DROP CONSTRAINT IF EXISTS purchase_policies_doc_status_check;
ALTER TABLE purchase_policies ADD CONSTRAINT purchase_policies_doc_status_check CHECK (doc_status IN ('draft', 'pending', 'rejected', 'approved'));
COMMENT ON COLUMN purchase_policies.doc_status IS 'Vòng đời chứng từ của chính sách: draft = nháp, pending = chờ duyệt, rejected = từ chối (is_active luôn false); approved = đã duyệt (is_active = đang áp / ngừng áp dụng).';

CREATE OR REPLACE FUNCTION bizcity_doc_policy_put(p purchase_policies) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_ref text := 'mua-hang.policy:' || p.id;
  v_raw text := CASE WHEN p.doc_status IN ('draft', 'pending', 'rejected') THEN p.doc_status
                     WHEN NOT p.is_active THEN 'inactive'
                     WHEN p.valid_to IS NOT NULL AND p.valid_to < current_date THEN 'expired' ELSE 'published' END;
BEGIN
  INSERT INTO business_documents AS b (tenant_id, doc_ref, module, doc_type, doc_no, doc_date, branch_code, partner_ref, title, total,
                                       status_raw, status, version, meta, created_by, created_at, updated_at, approved_by, approved_at)
  VALUES (p.tenant_id, v_ref, 'mua-hang', 'pricing.policy', p.code, p.valid_from,
          COALESCE(NULLIF(p.scope->>'branchCode', ''), p.scope->'branchCodes'->>0, ''), COALESCE(p.scope->>'partnerCode', ''),
          'Chính sách mua hàng', 0, v_raw,
          CASE v_raw WHEN 'draft' THEN 'draft' WHEN 'pending' THEN 'pending' WHEN 'rejected' THEN 'draft' WHEN 'published' THEN 'in_progress' WHEN 'expired' THEN 'done' ELSE 'cancelled' END,
          GREATEST(COALESCE(p.version, 1), 1),
          jsonb_strip_nulls(jsonb_build_object('name', p.name, 'kind', p.kind, 'programKind', p.program_kind, 'validFrom', p.valid_from, 'validTo', p.valid_to,
            'contractCode', NULLIF(p.scope->>'contractCode', ''), 'outsideContract', CASE WHEN NULLIF(p.scope->>'contractCode', '') IS NULL THEN true END,
            'demo', NULLIF(p.is_demo, false))),
          COALESCE(p.created_by, p.updated_by, ''), p.created_at, p.updated_at,
          CASE WHEN p.doc_status <> 'approved' THEN '' ELSE COALESCE(p.approved_by, '') END, CASE WHEN p.doc_status <> 'approved' THEN NULL ELSE p.approved_at END)
  ON CONFLICT (tenant_id, doc_ref) DO UPDATE SET
    doc_type = EXCLUDED.doc_type, doc_no = EXCLUDED.doc_no, doc_date = EXCLUDED.doc_date, branch_code = EXCLUDED.branch_code,
    partner_ref = EXCLUDED.partner_ref, title = EXCLUDED.title, status_raw = EXCLUDED.status_raw, status = EXCLUDED.status,
    version = EXCLUDED.version, meta = EXCLUDED.meta, updated_at = EXCLUDED.updated_at,
    approved_by = EXCLUDED.approved_by, approved_at = EXCLUDED.approved_at
  WHERE (b.doc_type, b.doc_no, b.doc_date, b.branch_code, b.partner_ref, b.status_raw, b.status, b.version, b.meta, b.updated_at, b.approved_by, b.approved_at)
        IS DISTINCT FROM (EXCLUDED.doc_type, EXCLUDED.doc_no, EXCLUDED.doc_date, EXCLUDED.branch_code, EXCLUDED.partner_ref,
                          EXCLUDED.status_raw, EXCLUDED.status, EXCLUDED.version, EXCLUDED.meta, EXCLUDED.updated_at, EXCLUDED.approved_by, EXCLUDED.approved_at);
  PERFORM bizcity_doc_link(p.tenant_id, v_ref, 'hop-dong.contract:' || NULLIF(p.scope->>'contractCode', ''), 'applies', COALESCE(p.updated_by, ''));
END $$;
COMMENT ON FUNCTION bizcity_doc_policy_put(purchase_policies) IS 'Ghi đầu phiếu chính sách mua vào sổ chứng từ (pricing.policy, 0166; vòng đời nháp / chờ duyệt / từ chối / đã duyệt 0250); phiên bản do phân hệ ghi.';


COMMIT;
