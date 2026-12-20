-- Nhân sự (module nhan-su, PHASE-044 G09, NT-NS-015): phân bổ thuế TNCN cho chi nhánh khác tỉnh trên tờ khai 05/KK-TNCN (chỉ tiêu [14],
-- phụ lục 05-1/PBT-KK-TNCN). Tỉnh của chi nhánh = tỉnh của đơn vị BHXH chi nhánh thuộc (chốt 18/12/2026); đơn vị khai thêm cơ quan thuế
-- quản lý của tỉnh đó. Lần nộp tờ khai lưu kèm phụ lục.
-- [2026-12-18 08:35 PM khanhtd] PHASE-044 — G09 / NT-NS-015: insurance_units.tax_authority, pit_declarations.allocation (đóng góp)

ALTER TABLE insurance_units ADD COLUMN tax_authority text NOT NULL DEFAULT '' CHECK (length(tax_authority) <= 200);
COMMENT ON COLUMN insurance_units.tax_authority IS 'Cơ quan thuế quản lý của tỉnh đơn vị (in trên phụ lục 05-1/PBT-KK-TNCN cho chi nhánh thuộc đơn vị); trống = điền tay khi nộp.';
ALTER TABLE pit_declarations ADD COLUMN allocation jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN pit_declarations.allocation IS 'Phụ lục 05-1/PBT-KK-TNCN lúc ghi nhận nộp: mỗi chi nhánh khác tỉnh trụ sở một dòng (mã, tên, MST, tỉnh, cơ quan thuế quản lý, số thuế). Rỗng = không phân bổ ([14] = không).';
