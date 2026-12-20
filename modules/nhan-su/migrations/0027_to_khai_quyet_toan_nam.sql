-- Nhân sự (module nhan-su, PHASE-044 G18, NT-NS-012): tờ khai quyết toán năm 05/QTT-TNCN dùng chung bảng lần nộp và bảng mở khai bổ sung
-- của 05/KK-TNCN. Kỳ YYYY = tờ khai năm 05/QTT; YYYY-Qn = tờ khai quý 05/KK. Ghi nhận nộp năm khoá bỏ ghi sổ bảng của năm như quý.
-- [2026-12-18 09:00 PM khanhtd] PHASE-044 — G18 / NT-NS-012: kỳ năm cho pit_declarations, pit_declaration_openings (đóng góp)

ALTER TABLE pit_declarations DROP CONSTRAINT pit_declarations_period_check;
ALTER TABLE pit_declarations ADD CONSTRAINT pit_declarations_period_check CHECK (period ~ '^\d{4}(-Q[1-4])?$');
COMMENT ON COLUMN pit_declarations.period IS 'Kỳ tính thuế [01]: quý YYYY-Qn (05/KK-TNCN) hoặc năm YYYY (05/QTT-TNCN).';

ALTER TABLE pit_declaration_openings DROP CONSTRAINT pit_declaration_openings_period_check;
ALTER TABLE pit_declaration_openings ADD CONSTRAINT pit_declaration_openings_period_check CHECK (period ~ '^\d{4}(-Q[1-4])?$');
COMMENT ON COLUMN pit_declaration_openings.period IS 'Kỳ được mở: quý YYYY-Qn (05/KK) hoặc năm YYYY (05/QTT).';
