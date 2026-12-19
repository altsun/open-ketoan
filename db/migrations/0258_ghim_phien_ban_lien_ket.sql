-- [2026-12-19 08:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-9: ghim phiên bản đích cho liên kết settles / adjusts (D048-7, chữ chốt PHASE-048 · 20)
-- =============================================================================
-- 0258 chỉ CỘNG THÊM: một cột NULL, một ràng buộc, một hàm, một trigger. Không điền ngược, không chạm ledger_*.
--   M1  document_links.to_version + ràng buộc: chỉ vai settles / adjusts được mang phiên bản
--   M2  trigger ghim phiên bản hiện hành của đích lúc chèn — bắt cả bizcity_doc_link lẫn documents.link() của gói lõi
-- Liên kết trước 0258 để NULL: không suy ngược phiên bản đã dùng trong quá khứ.
-- Rollback: migration mới bỏ trigger, hàm, ràng buộc, cột.
-- =============================================================================

-- ── M1 · cột ──────────────────────────────────────────────────────────────────
ALTER TABLE document_links ADD COLUMN IF NOT EXISTS to_version integer;
ALTER TABLE document_links DROP CONSTRAINT IF EXISTS document_links_to_version_check;
ALTER TABLE document_links ADD CONSTRAINT document_links_to_version_check
  CHECK (to_version IS NULL OR (to_version > 0 AND role IN ('settles', 'adjusts')));
COMMENT ON COLUMN document_links.to_version IS
  'Phiên bản của chứng từ đích lúc nối lần đầu (0258, D048-7); chỉ vai settles / adjusts. NULL = liên kết trước 0258 hoặc không tra được phiên bản.';

-- ── M2 · ghim lúc chèn ─────────────────────────────────────────────────────────
-- SECURITY DEFINER như bizcity_doc_link (0212): vai trò CSDL của module không đọc được accounting_events; chỉ tra trong NEW.tenant_id.
CREATE OR REPLACE FUNCTION bizcity_doc_link_pin_version() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NEW.to_ref LIKE 'ledger.event:%' THEN
    SELECT e.version INTO NEW.to_version FROM accounting_events e
     WHERE e.tenant_id = NEW.tenant_id AND e.doc_key = substr(NEW.to_ref, length('ledger.event:') + 1);
  ELSE
    SELECT b.version INTO NEW.to_version FROM business_documents b
     WHERE b.tenant_id = NEW.tenant_id AND b.doc_ref = NEW.to_ref;
  END IF;
  RETURN NEW;
END $$;
COMMENT ON FUNCTION bizcity_doc_link_pin_version() IS
  'Trigger document_links (0258): điền to_version = phiên bản hiện hành của đích (ledger.event:<doc_key> → accounting_events, còn lại → business_documents); không tra được thì NULL.';
DROP TRIGGER IF EXISTS document_links_pin_version ON document_links;
CREATE TRIGGER document_links_pin_version BEFORE INSERT ON document_links FOR EACH ROW
  WHEN (NEW.role IN ('settles', 'adjusts') AND NEW.to_version IS NULL) EXECUTE FUNCTION bizcity_doc_link_pin_version();
