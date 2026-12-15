-- [2026-12-15 01:30 PM Johnny Chu - Chu Hoàng Anh] CSMUA — duyệt migration 0248 vòng đời chứng từ của chính sách mua (giao quyền: Nguyễn Văn Thủy đóng dấu thay)
-- [2026-12-15 01:30 PM Nguyễn Văn Thủy] CSMUA — chính sách mua hàng là CHỨNG TỪ ở sổ chứng từ (pricing.policy), không có sự kiện kinh tế,
--   không ghi sổ: vòng đời duyệt Nháp → Đã duyệt; Đã duyệt + "Áp dụng" bỏ tích = Ngừng áp dụng (đóng góp)
-- =============================================================================
-- 0248 Vòng đời chứng từ của chính sách mua hàng (danh mục Chính sách mua hàng MH04, tài liệu docs/nghiep-vu/58).
--   purchase_policies.doc_status   'draft' (nháp — chưa áp vào đơn / phiếu nào; phân hệ giữ is_active = false) · 'approved' (đã duyệt).
--   purchase_policies.approved_by / approved_at   người duyệt, lúc duyệt.
--   Dữ liệu có sẵn: mọi chính sách là 'approved' (đang dùng như cũ — tắt "Áp dụng" vẫn là ngừng áp dụng).
--   Sổ chứng từ (bizcity_doc_policy_put): nháp → status draft; đã duyệt như cũ (đang áp = đang thực hiện, hết hạn = hoàn tất,
--   ngừng = huỷ); người duyệt / lúc duyệt ghi lên đầu phiếu. Không đổi bảng khác, không đổi sổ kế toán.
--   Chạy lại an toàn (IF NOT EXISTS, CREATE OR REPLACE).
-- =============================================================================

BEGIN;

ALTER TABLE purchase_policies ADD COLUMN IF NOT EXISTS doc_status text NOT NULL DEFAULT 'approved';
ALTER TABLE purchase_policies ADD COLUMN IF NOT EXISTS approved_by text;
ALTER TABLE purchase_policies ADD COLUMN IF NOT EXISTS approved_at timestamptz;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'purchase_policies_doc_status_check') THEN
    ALTER TABLE purchase_policies ADD CONSTRAINT purchase_policies_doc_status_check CHECK (doc_status IN ('draft', 'approved'));
  END IF;
END $$;

COMMENT ON COLUMN purchase_policies.doc_status IS 'Vòng đời chứng từ của chính sách: draft = nháp (chưa áp, is_active luôn false), approved = đã duyệt (is_active = đang áp / ngừng áp dụng).';
COMMENT ON COLUMN purchase_policies.approved_by IS 'Người duyệt chính sách (lần duyệt gần nhất).';
COMMENT ON COLUMN purchase_policies.approved_at IS 'Lúc duyệt chính sách (lần duyệt gần nhất).';

-- Dữ liệu có sẵn đã dùng như "đã duyệt": người / lúc duyệt lấy theo người / lúc tạo.
UPDATE purchase_policies SET approved_by = COALESCE(NULLIF(created_by, ''), updated_by), approved_at = created_at
 WHERE doc_status = 'approved' AND approved_at IS NULL;

CREATE OR REPLACE FUNCTION bizcity_doc_policy_put(p purchase_policies) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_ref text := 'mua-hang.policy:' || p.id;
  v_raw text := CASE WHEN p.doc_status = 'draft' THEN 'draft'
                     WHEN NOT p.is_active THEN 'inactive'
                     WHEN p.valid_to IS NOT NULL AND p.valid_to < current_date THEN 'expired' ELSE 'published' END;
BEGIN
  INSERT INTO business_documents AS b (tenant_id, doc_ref, module, doc_type, doc_no, doc_date, branch_code, partner_ref, title, total,
                                       status_raw, status, version, meta, created_by, created_at, updated_at, approved_by, approved_at)
  VALUES (p.tenant_id, v_ref, 'mua-hang', 'pricing.policy', p.code, p.valid_from,
          COALESCE(NULLIF(p.scope->>'branchCode', ''), p.scope->'branchCodes'->>0, ''), COALESCE(p.scope->>'partnerCode', ''),
          'Chính sách mua hàng', 0, v_raw,
          CASE v_raw WHEN 'draft' THEN 'draft' WHEN 'published' THEN 'in_progress' WHEN 'expired' THEN 'done' ELSE 'cancelled' END,
          GREATEST(COALESCE(p.version, 1), 1),
          jsonb_strip_nulls(jsonb_build_object('name', p.name, 'kind', p.kind, 'programKind', p.program_kind, 'validFrom', p.valid_from, 'validTo', p.valid_to,
            'contractCode', NULLIF(p.scope->>'contractCode', ''), 'outsideContract', CASE WHEN NULLIF(p.scope->>'contractCode', '') IS NULL THEN true END,
            'demo', NULLIF(p.is_demo, false))),
          COALESCE(p.created_by, p.updated_by, ''), p.created_at, p.updated_at,
          CASE WHEN p.doc_status = 'draft' THEN '' ELSE COALESCE(p.approved_by, '') END, CASE WHEN p.doc_status = 'draft' THEN NULL ELSE p.approved_at END)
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
COMMENT ON FUNCTION bizcity_doc_policy_put(purchase_policies) IS 'Ghi đầu phiếu chính sách mua vào sổ chứng từ (pricing.policy, 0166; vòng đời nháp / đã duyệt 0248); phiên bản do phân hệ ghi.';

-- Đầu phiếu có sẵn: ghi lại người / lúc duyệt + cờ ngoài hợp đồng (trigger chạy lại hàm trên).
UPDATE purchase_policies SET doc_status = doc_status;

COMMIT;
