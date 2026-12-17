-- Nhân sự (module nhan-su, PHASE-044 G13, NT-NS-004): lệnh chi lương đã chuyển mà ngân hàng trả về → trạng thái bounced (huỷ cả lệnh:
-- mọi phiếu chi của lệnh đã huỷ trong sổ, bảng lương về còn phải chi; chi lại bằng lệnh mới). Lương treo = lệnh bounced mà bảng chưa chi lại xong.
-- Không xoá lệnh (ECP-13): giữ lệnh bị trả về làm lịch sử.
-- [2026-12-17 01:57 PM khanhtd] PHASE-044 — G13 / NT-NS-004: payroll_orders.status thêm bounced; ngày, lý do, người ghi trả về (đóng góp)

ALTER TABLE payroll_orders DROP CONSTRAINT payroll_orders_status_check;
ALTER TABLE payroll_orders ADD CONSTRAINT payroll_orders_status_check
  CHECK (status IN ('draft', 'submitted', 'approved', 'transferred', 'bounced', 'cancelled'));
ALTER TABLE payroll_orders ADD COLUMN bounced_on     date;
ALTER TABLE payroll_orders ADD COLUMN bounced_reason text;
ALTER TABLE payroll_orders ADD COLUMN bounced_by     text;
ALTER TABLE payroll_orders ADD COLUMN bounced_at     timestamptz;
ALTER TABLE payroll_orders ADD CONSTRAINT payroll_orders_bounced_ck
  CHECK ((status = 'bounced') = (bounced_on IS NOT NULL AND length(trim(coalesce(bounced_reason, ''))) > 0));
CREATE INDEX payroll_orders_bounced_idx ON payroll_orders (tenant_id, run_id) WHERE status = 'bounced';
-- Tra lệnh chi giữ một phiếu (không huỷ lẻ phiếu của lệnh đã chuyển; cột orderNo của danh sách phiếu chi).
CREATE INDEX payroll_order_lines_payment_idx ON payroll_order_lines (payment_id) WHERE payment_id IS NOT NULL;

COMMENT ON COLUMN payroll_orders.status IS 'draft (nháp) · submitted (chờ duyệt; có approved1_by = đã duyệt cấp 1) · approved (đủ hai cấp) · transferred (đã chuyển, đã ghi sổ) · bounced (ngân hàng trả về — phiếu chi của lệnh đã huỷ) · cancelled.';
COMMENT ON COLUMN payroll_orders.bounced_on IS 'Ngày ngân hàng trả về (người ghi nhập; không trước ngày chi của lệnh).';
COMMENT ON COLUMN payroll_orders.bounced_reason IS 'Lý do ngân hàng trả về (sai số tài khoản, tài khoản đóng, lỗi file…).';
COMMENT ON COLUMN payroll_orders.bounced_by IS 'Người ghi "bị trả về" (actor id).';
COMMENT ON COLUMN payroll_orders.bounced_at IS 'Lúc ghi "bị trả về".';
COMMENT ON INDEX payroll_order_lines_payment_idx IS 'Tìm lệnh chi giữ một phiếu chi lương (G13: chặn huỷ lẻ, NS_LC_USE_BOUNCE).';
