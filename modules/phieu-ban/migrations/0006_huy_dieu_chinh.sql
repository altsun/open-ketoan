-- Module phieu-ban: phiếu bán BH10 / phiếu trả BH11 có trạng thái 'cancelled' (Đã huỷ / Đã được điều chỉnh).
-- Luật chứng từ (16/12): phiếu đã ghi sổ không bỏ duyệt — sửa = Lập điều chỉnh (phiếu mới số tiếp theo, thân mang adjustOf), ghi sổ phiếu
-- điều chỉnh thì đảo phiếu trước và phiếu trước chuyển 'cancelled' (thân mang adjustedBy); Huỷ = đảo chứng từ trong sổ rồi 'cancelled' (thân mang huy).
-- Sổ chứng từ chung: 'cancelled' → trạng thái chuẩn cancelled (trước đây mọi trạng thái khác 'approved' đều về draft).
-- [2026-12-16 11:30 PM Nguyễn Văn Thủy] DIEUCHINH — trạng thái huỷ của phiếu bán (đóng góp)

ALTER TABLE mod_phieu_ban.docs DROP CONSTRAINT IF EXISTS docs_status_check;
ALTER TABLE mod_phieu_ban.docs ADD CONSTRAINT docs_status_check CHECK (status IN ('draft', 'approved', 'cancelled'));
COMMENT ON COLUMN mod_phieu_ban.docs.status IS 'draft (nháp) / approved (đã duyệt, đã nộp sổ) / cancelled (đã huỷ hoặc đã được điều chỉnh — chứng từ trong sổ đã đảo; xem body.adjustedBy / body.huy).';

CREATE OR REPLACE FUNCTION mod_phieu_ban.doc_put_doc(d mod_phieu_ban.docs, p_deleted boolean DEFAULT false) RETURNS void
  LANGUAGE plpgsql SET search_path = mod_phieu_ban, public, pg_temp AS $$
DECLARE
  v_ref text := 'phieu-ban.doc:' || d.doc_id;
BEGIN
  PERFORM public.bizcity_doc_put(d.tenant_id, v_ref, 'phieu-ban', CASE d.kind WHEN 'sale_return' THEN 'sales.return' ELSE 'sales.invoice' END,
    d.doc_no, d.doc_date, d.branch_code, COALESCE(d.partner_code, ''),
    CASE d.kind WHEN 'sale_return' THEN 'Phiếu trả hàng bán' ELSE 'Phiếu bán hàng' END, d.total,
    CASE WHEN p_deleted THEN 'deleted' ELSE d.status END,
    CASE WHEN p_deleted OR d.status = 'cancelled' THEN 'cancelled' WHEN d.status = 'approved' THEN 'done' ELSE 'draft' END,
    to_jsonb(d) - ARRAY['status', 'ledger_version', 'ledger_status', 'created_at', 'updated_at', 'updated_by', 'approved_by', 'approved_at'],
    jsonb_strip_nulls(jsonb_build_object('warehouse', d.warehouse_code, 'ledgerStatus', d.ledger_status,
      'ledgerVersion', NULLIF(d.ledger_version, 0), 'order', d.body -> 'order' ->> 'no')),
    d.created_by, d.created_at, CASE WHEN p_deleted THEN now() ELSE d.updated_at END,
    CASE WHEN d.status = 'approved' THEN COALESCE(d.approved_by, '') ELSE '' END,
    CASE WHEN d.status = 'approved' THEN d.approved_at END);
  IF p_deleted THEN RETURN; END IF;
  IF d.status = 'approved' THEN
    PERFORM public.bizcity_doc_link(d.tenant_id, v_ref, 'ledger.event:phieu-ban:' || d.doc_id, 'ledger', d.updated_by);
  END IF;
  PERFORM public.bizcity_doc_link(d.tenant_id, v_ref, 'phieu-ban.order:' || NULLIF(d.body -> 'order' ->> 'id', ''), 'source', d.created_by);
  PERFORM public.bizcity_doc_link(d.tenant_id, v_ref, 'phieu-ban.doc:' || d.original_doc_id, 'source', d.created_by);
  -- DIEUCHINH: phiếu điều chỉnh nối phiếu được điều chỉnh (vai adjusts).
  PERFORM public.bizcity_doc_link(d.tenant_id, v_ref, 'phieu-ban.doc:' || NULLIF(d.body -> 'adjustOf' ->> 'id', ''), 'adjusts', d.created_by);
END $$;
COMMENT ON FUNCTION mod_phieu_ban.doc_put_doc(mod_phieu_ban.docs, boolean) IS 'NT-BH-033 + DIEUCHINH: ghi phiếu bán BH10 / phiếu trả BH11 vào sổ chứng từ chung (phieu-ban.doc:<doc_id>) + liên kết ledger khi đã duyệt, source tới đơn / phiếu gốc, adjusts tới phiếu được điều chỉnh; xoá nháp hoặc huỷ → cancelled.';
