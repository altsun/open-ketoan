-- Nhân sự (module nhan-su, PHASE-044 G24, NT-NS-010): Thêm loại phiếu union_fee (nộp đoàn phí đã trừ lương). Phiếu kpcd đã có giữ nguyên: phần vượt số KPCĐ của bảng tính là đoàn phí đã nộp (api/domain/so-sach.ts#paidByRemit).
-- [2026-12-18 09:55 AM khanhtd] PHASE-044 — G24 / NT-NS-010: phiếu nộp đoàn phí tách khỏi phiếu nộp KPCĐ (đóng góp)

ALTER TABLE payroll_payments DROP CONSTRAINT payroll_payments_kind_check;
ALTER TABLE payroll_payments ADD CONSTRAINT payroll_payments_kind_check
  CHECK (kind IN ('advance', 'salary', 'bhxh', 'bhyt', 'bhtn', 'kpcd', 'union_fee', 'pit'));
COMMENT ON COLUMN payroll_payments.kind IS 'Loại phiếu: advance tạm ứng, salary chi lương, bhxh / bhyt / bhtn nộp bảo hiểm, kpcd nộp kinh phí công đoàn (phần doanh nghiệp; phiếu trước G24 gộp cả đoàn phí), union_fee nộp đoàn phí đã trừ lương, pit nộp thuế TNCN.';
