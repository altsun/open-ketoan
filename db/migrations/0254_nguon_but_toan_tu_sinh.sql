-- [2026-12-16 10:00 AM Johnny Chu - Chu Hoàng Anh] PDCKT — duyệt migration 0254 gắn chứng từ gốc cho bút toán tự sinh cũ (giao quyền: Nguyễn Văn Thủy đóng dấu thay)
-- [2026-12-16 09:30 AM Nguyễn Văn Thủy] PDCKT — bút toán do chứng từ mua / tài sản tự sinh (doc_type manual, số PK cũ) gắn payload.sourceRef → mở thẳng chứng từ gốc,
--   không lẫn vào màn Phiếu điều chỉnh kế toán (ACC16) (đóng góp)
-- =============================================================================
-- 0254 KHÔNG thêm bảng / cột. Chỉ bổ sung khoá payload.sourceRef = {type, label, url} cho sự việc kế toán loại 'manual' chưa có sourceRef:
--   - payload.reference trùng số một chứng từ mua (purchase_documents.doc_no) → type 'mua-hang.document', mở /mua-hang/tong-hop?mo=<số>
--   - payload.reference dạng 'Tài sản <mã>' → type 'tai-san', mở màn tài sản theo loại
-- Số phiếu cũ giữ nguyên (không đổi số đã ghi sổ). Chạy lại an toàn (chỉ đụng dòng chưa có sourceRef).
-- =============================================================================

BEGIN;

UPDATE accounting_events e
   SET payload = e.payload || jsonb_build_object('sourceRef', jsonb_build_object(
         'type', 'mua-hang.document',
         'label', 'Chứng từ mua ' || (e.payload->>'reference'),
         'url', '/mua-hang/tong-hop?mo=' || (e.payload->>'reference')))
 WHERE e.doc_type = 'manual'
   AND e.payload->'sourceRef' IS NULL
   AND COALESCE(e.payload->>'reference', '') <> ''
   AND EXISTS (SELECT 1 FROM purchase_documents p WHERE p.tenant_id = e.tenant_id AND p.doc_no = e.payload->>'reference');

UPDATE accounting_events e
   SET payload = e.payload || jsonb_build_object('sourceRef', jsonb_build_object(
         'type', 'tai-san',
         'label', e.payload->>'reference',
         'url', CASE a.kind WHEN 'tool' THEN '/tai-san/cong-cu' WHEN 'prepaid' THEN '/tai-san/chi-phi-tra-truoc' ELSE '/tai-san/tscd' END
                || '?ma=' || a.code))
  FROM assets a
 WHERE e.doc_type = 'manual'
   AND e.payload->'sourceRef' IS NULL
   AND e.payload->>'reference' LIKE 'Tài sản %'
   AND a.tenant_id = e.tenant_id
   AND a.code = substr(e.payload->>'reference', length('Tài sản ') + 1);

COMMIT;
