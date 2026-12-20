-- [2026-12-20 09:30 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-23: khung nhìn đọc bill QR / thẻ còn ở tiền đang chuyển, chữ chốt 27
-- Module chỉ đọc được bizcity_read.*. Khung nhìn đưa từng chứng từ bán / trả hàng bán / thu tiền khách có phát sinh trên tài khoản tiền đang chuyển
-- của đơn vị (posting_defaults.cash_in_transit), không đưa số tài khoản ra. Chỉ đọc bảng gốc; không đổi bảng, không chạm sổ.

CREATE OR REPLACE VIEW bizcity_read.money_in_transit WITH (security_invoker = true) AS
SELECT x.tenant_id, b.code AS branch_code, ev.doc_key, ev.doc_type, ev.doc_no, x.doc_date, p.code AS partner_code, p.name AS partner_name,
       (SELECT m.code FROM public.payment_methods m WHERE m.tenant_id = x.tenant_id AND m.account_code = x.account_code AND m.is_active
         ORDER BY m.sort_order, m.code LIMIT 1) AS from_method_code,
       x.amount
  FROM (SELECT e.tenant_id, e.event_id, l.branch_id, l.partner_id, l.account_code, max(e.doc_date) AS doc_date, sum(l.debit - l.credit) AS amount
          FROM public.ledger_entries e
          JOIN public.ledger_lines l ON l.tenant_id = e.tenant_id AND l.entry_id = e.id
          JOIN public.posting_defaults d ON d.tenant_id = e.tenant_id AND d.key = 'cash_in_transit' AND d.account_code = l.account_code
         WHERE e.status = 'posted' AND NOT e.is_reversal AND e.doc_type IN ('sale', 'sale_return', 'customer_payment')
         GROUP BY e.tenant_id, e.event_id, l.branch_id, l.partner_id, l.account_code
        HAVING sum(l.debit - l.credit) <> 0) x
  JOIN public.accounting_events ev ON ev.tenant_id = x.tenant_id AND ev.id = x.event_id
  JOIN public.branches b ON b.tenant_id = x.tenant_id AND b.id = x.branch_id
  LEFT JOIN public.partners p ON p.tenant_id = x.tenant_id AND p.id = x.partner_id;

COMMENT ON VIEW bizcity_read.money_in_transit IS 'Chứng từ bán / trả / thu tiền khách còn phát sinh ở tiền đang chuyển (chỉ đọc, 0262) — đối soát bill QR với tiền về. Không có số tài khoản.';
COMMENT ON COLUMN bizcity_read.money_in_transit.tenant_id IS 'Đơn vị (RLS của bảng gốc).';
COMMENT ON COLUMN bizcity_read.money_in_transit.branch_code IS 'Chi nhánh giữ khoản tiền đang chờ về.';
COMMENT ON COLUMN bizcity_read.money_in_transit.doc_key IS 'Khoá chứng từ nguồn.';
COMMENT ON COLUMN bizcity_read.money_in_transit.doc_type IS 'sale · sale_return · customer_payment.';
COMMENT ON COLUMN bizcity_read.money_in_transit.doc_no IS 'Số chứng từ.';
COMMENT ON COLUMN bizcity_read.money_in_transit.doc_date IS 'Ngày chứng từ.';
COMMENT ON COLUMN bizcity_read.money_in_transit.partner_code IS 'Đối tượng trên dòng (cửa hàng bán khi tiền vào tài khoản công ty).';
COMMENT ON COLUMN bizcity_read.money_in_transit.partner_name IS 'Tên đối tượng.';
COMMENT ON COLUMN bizcity_read.money_in_transit.from_method_code IS 'Hình thức thanh toán đại diện tiền đang chuyển — dùng làm fromMethodCode của phiếu chuyển tiền; NULL = chưa khai hình thức nào.';
COMMENT ON COLUMN bizcity_read.money_in_transit.amount IS 'Số tiền còn chờ của chứng từ (Nợ − Có): dương = tiền sẽ về, âm = đã hoàn.';

CREATE TRIGGER bizcity_read_only INSTEAD OF INSERT OR UPDATE OR DELETE ON bizcity_read.money_in_transit
  FOR EACH ROW EXECUTE FUNCTION bizcity_read.reject_write();

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT SELECT ON bizcity_read.money_in_transit TO ketoan_app;
  END IF;
END $$;
