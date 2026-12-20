// [2026-12-20 07:12 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm theo quy tắc của Silk kế toán: truy vết sổ, đối chiếu công nợ
/**
 * Bản song song (R-DIAG-9) của packages/kernel/src/modules/debts/debt.diagnostics.ts và .../ledger/registry.diagnostics.ts. CHỈ ĐỌC, mức cảnh báo.
 */
import { sqlCheck } from '../lib/diag.mjs';

const PARTNER_LINES = `
  FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN tenants t ON t.id = l.tenant_id
  JOIN accounts a ON a.tenant_id = l.tenant_id AND a.code = l.account_code AND (a.track_partner OR a.is_debt)
 WHERE e.status = 'posted' AND NOT e.is_reversal`;
const AUTO_ITEMS = `
  SELECT DISTINCT a.created_at AS at, i.id, i.tenant_id, i.partner_id, i.account_code, i.side, i.due_date, i.doc_no
    FROM debt_allocations a JOIN debt_items i ON i.id IN (a.debit_item_id, a.credit_item_id) WHERE a.is_auto`;
const REF = 'bizcity_ledger_doc_ref(e.doc_type, e.id)';
const STOCK = "b.doc_type IN ('stock.receipt', 'stock.issue') AND b.status <> 'cancelled'";
const common = { conf: ['CONF-RUN-17'], tier: 1, enforce: 'info' };

export const checks = [
  sqlCheck({
    ...common, id: 'DG-DEBT-2', code: 'DEBT_LINE_NO_PARTNER', rules: ['R-LEDGER-5'], weight: 2,
    title: 'Dòng sổ trên tài khoản theo dõi công nợ đều có đối tượng',
    count: `SELECT count(*)::int AS n ${PARTNER_LINES}`,
    sql: `SELECT DISTINCT t.code AS tenant, e.entry_no || ':' || l.account_code AS key, NULL::text AS detail ${PARTNER_LINES} AND l.partner_id IS NULL ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-DEBT-3', code: 'DEBT_ALLOCATION_MISMATCH', rules: ['R-LEDGER-5'], weight: 2,
    title: 'Số đã đối trừ của khoản công nợ bằng tổng các lần đối trừ; mỗi lần ghép khoản Nợ với khoản Có cùng đối tượng, cùng tài khoản',
    count: 'SELECT count(*)::int AS n FROM debt_items',
    sql: `SELECT t.code AS tenant, i.doc_no || ':' || i.account_code || ':lech-tong' AS key, NULL::text AS detail
            FROM debt_items i JOIN tenants t ON t.id = i.tenant_id
            LEFT JOIN LATERAL (SELECT sum(a.amount) AS amt FROM debt_allocations a WHERE i.id IN (a.debit_item_id, a.credit_item_id)) x ON true
           WHERE i.settled_amount <> coalesce(x.amt, 0)
          UNION
          SELECT t.code, i.doc_no || ':' || i.account_code || CASE WHEN i.partner_id <> c.partner_id THEN ':khac-doi-tuong' WHEN i.account_code <> c.account_code THEN ':khac-tai-khoan' ELSE ':cung-mot-ben' END, NULL
            FROM debt_allocations a JOIN tenants t ON t.id = a.tenant_id JOIN debt_items i ON i.id = a.debit_item_id JOIN debt_items c ON c.id = a.credit_item_id
           WHERE i.partner_id <> c.partner_id OR i.account_code <> c.account_code OR i.side <> 'debit' OR c.side <> 'credit'
           ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-DEBT-4', code: 'DEBT_AUTO_ORDER', rules: ['R-LEDGER-5'], weight: 1,
    title: 'Tự đối trừ trừ khoản đến hạn trước rồi mới tới khoản đến hạn sau',
    count: `SELECT count(*)::int AS n FROM (${AUTO_ITEMS}) d`,
    sql: `SELECT DISTINCT t.code AS tenant, d.doc_no || '>' || o.doc_no AS key, NULL::text AS detail
            FROM (${AUTO_ITEMS}) d JOIN tenants t ON t.id = d.tenant_id
            JOIN debt_items o ON o.tenant_id = d.tenant_id AND o.partner_id = d.partner_id AND o.account_code = d.account_code AND o.side = d.side
             AND o.due_date < d.due_date AND o.amount > o.settled_amount AND o.updated_at < d.at
           ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-DOC-5', code: 'EVENT_NOT_IN_REGISTRY', rules: ['R-LEDGER-5'], weight: 2,
    title: 'Chứng từ lập trên sổ kế toán đã ghi sổ thì có mặt trong sổ chứng từ chung',
    count: `SELECT count(*)::int AS n FROM accounting_events e WHERE e.status = 'posted' AND ${REF} IS NOT NULL`,
    sql: `SELECT t.code AS tenant, e.doc_key AS key, e.doc_type AS detail FROM accounting_events e JOIN tenants t ON t.id = e.tenant_id
           WHERE e.status = 'posted' AND ${REF} IS NOT NULL
             AND NOT EXISTS (SELECT 1 FROM business_documents b WHERE b.tenant_id = e.tenant_id AND b.doc_ref = ${REF})
             AND NOT EXISTS (SELECT 1 FROM document_links l JOIN business_documents g ON g.tenant_id = l.tenant_id AND g.doc_ref = l.from_ref
                              WHERE l.tenant_id = e.tenant_id AND l.role = 'ledger' AND l.to_ref = 'ledger.event:' || e.doc_key)
           ORDER BY e.id LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-DOC-6', code: 'STOCK_DOC_DERIVED', rules: ['R-LEDGER-5'], weight: 1,
    title: 'Sổ chứng từ chỉ có phiếu nhập / xuất lập ở Kho, không có phiếu kho sinh từ chứng từ nghiệp vụ',
    count: `SELECT count(*)::int AS n FROM business_documents b WHERE ${STOCK}`,
    sql: `SELECT t.code AS tenant, b.doc_ref AS key, b.doc_type AS detail FROM business_documents b JOIN tenants t ON t.id = b.tenant_id
           WHERE ${STOCK} AND (b.doc_ref LIKE 'kho.nhap:%' OR b.doc_ref LIKE 'kho.xuat:%')
             AND b.doc_ref NOT LIKE 'kho.nhap:kho:nk:%' AND b.doc_ref NOT LIKE 'kho.xuat:kho:xk:%'
           ORDER BY b.id LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-DOC-7', code: 'RETURN_ORIGIN_UNLINKED', rules: ['R-LEDGER-5'], weight: 1,
    title: 'Phiếu khách trả hàng nối được chứng từ bán gốc',
    count: `SELECT count(DISTINCT e.id)::int AS n FROM accounting_events e JOIN inventory_movements m ON m.event_id = e.id AND m.kind = 'sale_return' WHERE e.status = 'posted'`,
    sql: `SELECT DISTINCT t.code AS tenant, e.doc_key AS key, NULL::text AS detail
            FROM accounting_events e JOIN tenants t ON t.id = e.tenant_id JOIN inventory_movements m ON m.event_id = e.id AND m.kind = 'sale_return'
           WHERE e.status = 'posted' AND NOT EXISTS (SELECT 1 FROM accounting_events g WHERE g.tenant_id = e.tenant_id AND g.doc_key = e.payload ->> 'originalDocKey')
           ORDER BY 1, 2 LIMIT 200`,
  }),
];
