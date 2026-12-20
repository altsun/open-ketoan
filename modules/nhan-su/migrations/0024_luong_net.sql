-- Nhân sự (module nhan-su, PHASE-044 G20, NT-NS-014): hợp đồng lao động lương net. Ô lương cơ bản của hợp đồng net là lương net thoả thuận;
-- bộ tính quy đổi net → gross mỗi kỳ (doanh nghiệp chịu thay BH người lao động và thuế TNCN). Lương đóng BH của hợp đồng net nhập riêng.
-- [2026-12-18 03:17 PM khanhtd] PHASE-044 — G20 / NT-NS-014: contracts.salary_type, contracts.ins_salary (đóng góp)

ALTER TABLE contracts ADD COLUMN salary_type text NOT NULL DEFAULT 'gross' CHECK (salary_type IN ('gross', 'net'));
ALTER TABLE contracts ADD COLUMN ins_salary numeric(18,2) CHECK (ins_salary IS NULL OR ins_salary >= 0);
ALTER TABLE contracts ADD CONSTRAINT contracts_net_ins_salary_check CHECK (salary_type = 'gross' OR ins_salary IS NOT NULL);
COMMENT ON COLUMN contracts.salary_type IS 'Kiểu lương (G20): gross lương ghi trên hợp đồng là lương trước BH, thuế (mặc định) · net lương ghi trên hợp đồng là số thực nhận sau BH người lao động và thuế TNCN; bộ tính quy đổi ra gross mỗi kỳ.';
COMMENT ON COLUMN contracts.ins_salary IS 'Lương đóng BHXH, BHYT, BHTN của hợp đồng lương net (thay cho lương cơ bản + phụ cấp tính đóng BH). Trống với hợp đồng gross.';
