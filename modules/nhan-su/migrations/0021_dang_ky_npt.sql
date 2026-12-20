-- Nhân sự (module nhan-su, PHASE-044 G22, NT-NS-009): trạng thái đăng ký người phụ thuộc với cơ quan thuế (kế toán đăng ký thay nhân viên).
-- Chỉ để theo dõi, nhắc; không đổi cách tính giảm trừ gia cảnh (vẫn theo from_month / to_month). NPT đã có MST lúc chuyển → registered.
-- [2026-12-18 09:39 AM khanhtd] PHASE-044 — G22 / NT-NS-009: cột reg_status, reg_submitted_on của dependents (đóng góp)

ALTER TABLE dependents ADD COLUMN reg_status text NOT NULL DEFAULT 'none' CHECK (reg_status IN ('none', 'submitted', 'registered'));
ALTER TABLE dependents ADD COLUMN reg_submitted_on date;
UPDATE dependents SET reg_status = 'registered' WHERE tax_code IS NOT NULL AND btrim(tax_code) <> '';

COMMENT ON COLUMN dependents.reg_status IS 'Trạng thái đăng ký NPT với cơ quan thuế: none = chưa đăng ký, submitted = đã nộp hồ sơ chờ kết quả, registered = đã đăng ký (NT-NS-009). Không ảnh hưởng số giảm trừ';
COMMENT ON COLUMN dependents.reg_submitted_on IS 'Ngày nộp hồ sơ đăng ký NPT (bắt buộc khi submitted / registered nhập qua màn; dữ liệu chuyển từ trước có thể trống)';
