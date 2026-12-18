-- Nhân sự (module nhan-su, PHASE-044 G21, NT-NS-011): hồ sơ loại cộng tác viên / thuê ngoài (không HĐLĐ) và bảng chi thu nhập cho họ (payroll_runs kind = contractor).
-- Dòng của bảng chi cộng tác viên không có hợp đồng lao động nên contract_id được để trống; bảng lương tháng, đợt thưởng, quyết toán nghỉ việc vẫn luôn ghi hợp đồng (module kiểm).
-- [2026-12-18 12:03 PM khanhtd] PHASE-044 — G21 / NT-NS-011: employees.kind, payroll_runs kind contractor, payroll_lines.contract_id cho phép trống (đóng góp)

ALTER TABLE employees ADD COLUMN kind text NOT NULL DEFAULT 'staff' CHECK (kind IN ('staff', 'contractor'));
COMMENT ON COLUMN employees.kind IS 'Loại hồ sơ: staff người lao động (có HĐLĐ, vào bảng công / bảng lương / bảo hiểm) · contractor cộng tác viên, thuê ngoài theo hợp đồng dịch vụ (không HĐLĐ, chỉ trả qua bảng chi cộng tác viên, khấu trừ thuế vãng lai).';

ALTER TABLE payroll_runs DROP CONSTRAINT payroll_runs_kind_check;
ALTER TABLE payroll_runs ADD CONSTRAINT payroll_runs_kind_check CHECK (kind IN ('salary', 'bonus', 'termination', 'contractor'));
ALTER TABLE payroll_runs ADD CONSTRAINT payroll_runs_contractor_check CHECK (kind <> 'contractor' OR (title IS NOT NULL AND basis IS NOT NULL));
COMMENT ON COLUMN payroll_runs.kind IS 'Loại bảng: salary bảng lương tháng · bonus đợt thưởng · termination quyết toán nghỉ việc · contractor bảng chi thu nhập cộng tác viên, thuê ngoài (G21).';

ALTER TABLE payroll_lines ALTER COLUMN contract_id DROP NOT NULL;
COMMENT ON COLUMN payroll_lines.contract_id IS 'Hợp đồng lao động đang hiệu lực trong kỳ dùng để tính (mới nhất nếu có nhiều). Trống chỉ ở dòng của bảng chi cộng tác viên (kind = contractor).';
