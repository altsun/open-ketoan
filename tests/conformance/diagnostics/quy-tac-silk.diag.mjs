// [2026-12-20 07:12 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm theo quy tắc của Silk kế toán: truy vết sổ, đối chiếu công nợ
/**
 * Bản song song (R-DIAG-9) của packages/kernel/src/modules/debts/debt.diagnostics.ts và .../ledger/registry.diagnostics.ts. CHỈ ĐỌC, mức cảnh báo.
 * Nhóm DG-MH-* song song với apps/api/src/phan-he/mua-hang/dieu-chinh.diagnostics.ts.
 */
import { sqlCheck } from '../lib/diag.mjs';

const PARTNER_LINES = `
  FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN tenants t ON t.id = l.tenant_id
  JOIN accounts a ON a.tenant_id = l.tenant_id AND a.code = l.account_code AND (a.track_partner OR a.is_debt)
 WHERE e.status = 'posted' AND NOT e.is_reversal`;
const AUTO_ITEMS = `
  SELECT DISTINCT a.created_at AS at, i.id, i.tenant_id, i.partner_id, i.account_code, i.side, i.due_date, i.doc_no
    FROM debt_allocations a JOIN debt_items i ON i.id IN (a.debit_item_id, a.credit_item_id) WHERE a.is_auto AND a.note = ''`;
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
  // [2026-12-20 07:29 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — Silk accounting.document-adjustment
  sqlCheck({
    ...common, id: 'DG-MH-1', code: 'PURCHASE_ADJUST_CHAIN', rules: ['R-LEDGER-5'], weight: 2,
    title: 'Chuỗi điều chỉnh chứng từ mua: mỗi phiếu một phiếu điều chỉnh, chỉ phiếu cuối có hiệu lực, nối đủ phiếu trước và phiếu gốc, có lý do',
    count: `SELECT count(*)::int AS n FROM purchase_documents n WHERE n.data->'adjustOf' IS NOT NULL`,
    sql: `SELECT DISTINCT y.tenant, y.key, NULL::text AS detail FROM (
            WITH a AS (
              SELECT n.id, n.tenant_id, n.doc_no, n.kind, n.status, n.trong, x.prev, x.root, x.reason, x.posted, n.tenant
                FROM (SELECT n.*, true AS trong, t.code AS tenant FROM purchase_documents n JOIN tenants t ON t.id = n.tenant_id WHERE n.data->'adjustOf' IS NOT NULL) n
               CROSS JOIN LATERAL (SELECT CASE WHEN n.data->'adjustOf'->>'id' ~ '^[0-9]+$' THEN (n.data->'adjustOf'->>'id')::bigint END AS prev,
                 CASE WHEN n.data->'adjustOf'->>'rootId' ~ '^[0-9]+$' THEN (n.data->'adjustOf'->>'rootId')::bigint END AS root,
                 btrim(coalesce(n.data->'adjustOf'->>'reason', '')) AS reason, coalesce((n.data->'adjustedBy'->>'posted')::boolean, false) AS posted) x)
            SELECT o.doc_no || ':nhieu-phieu-dieu-chinh' AS key, g.tenant
              FROM (SELECT tenant_id, prev, tenant FROM a WHERE status <> 'cancelled' OR posted GROUP BY tenant_id, prev, tenant HAVING count(*) > 1 AND bool_or(trong)) g
              JOIN purchase_documents o ON o.id = g.prev AND o.tenant_id = g.tenant_id
            UNION
            SELECT a.doc_no || ':cung-hieu-luc', a.tenant FROM a WHERE a.trong AND a.status = 'approved'
               AND (EXISTS (SELECT 1 FROM purchase_documents o WHERE o.id = a.root AND o.tenant_id = a.tenant_id AND o.status = 'approved')
                 OR EXISTS (SELECT 1 FROM a b WHERE b.tenant_id = a.tenant_id AND b.root = a.root AND b.status = 'approved' AND b.id < a.id))
            UNION
            SELECT a.doc_no || ':dut-chuoi', a.tenant FROM a WHERE a.trong AND a.status <> 'cancelled'
               AND NOT EXISTS (SELECT 1 FROM purchase_documents o WHERE o.id = a.prev AND o.tenant_id = a.tenant_id AND o.kind = a.kind
                                 AND coalesce(o.data->'adjustOf'->>'rootId', o.id::text) = a.root::text AND o.data->'adjustedBy'->>'id' = a.id::text)
            UNION
            SELECT a.doc_no || ':thieu-ly-do', a.tenant FROM a WHERE a.trong AND a.status <> 'cancelled' AND a.reason = '') y ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-MH-2', code: 'PURCHASE_ADJUST_LEDGER', rules: ['R-LEDGER-5'], weight: 3,
    title: 'Trạng thái chứng từ mua khớp sổ: đã huỷ hoặc đã được điều chỉnh thì bút toán đã đảo, đang hiệu lực thì bút toán còn, đã ghi sổ không về nháp, không bị xoá',
    count: `SELECT count(*)::int AS n FROM purchase_documents p WHERE p.kind <> 'order'`,
    sql: `SELECT DISTINCT y.tenant, y.key, NULL::text AS detail FROM (
            SELECT p.doc_no || CASE WHEN p.status = 'cancelled' THEN ':con-but-toan' ELSE ':chua-ghi-so-ma-co-but-toan' END AS key, t.code AS tenant
              FROM purchase_documents p JOIN tenants t ON t.id = p.tenant_id JOIN document_links l ON l.tenant_id = p.tenant_id AND l.role = 'ledger' AND l.from_ref = 'mua-hang.document:' || p.id
              JOIN accounting_events e ON e.tenant_id = p.tenant_id AND 'ledger.event:' || e.doc_key = l.to_ref
             WHERE p.kind <> 'order' AND p.status <> 'approved' AND e.status = 'posted' AND e.doc_key NOT LIKE 'kho:nk:%'
            UNION
            SELECT p.doc_no || ':ve-nhap', t.code
              FROM purchase_documents p JOIN tenants t ON t.id = p.tenant_id JOIN document_links l ON l.tenant_id = p.tenant_id AND l.role = 'ledger' AND l.from_ref = 'mua-hang.document:' || p.id
              JOIN accounting_events e ON e.tenant_id = p.tenant_id AND 'ledger.event:' || e.doc_key = l.to_ref
             WHERE p.kind <> 'order' AND p.status IN ('draft', 'pending_approval') AND e.status = 'cancelled'
            UNION
            SELECT p.doc_no || ':mat-but-toan', t.code
              FROM purchase_documents p JOIN tenants t ON t.id = p.tenant_id CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(p.links) = 'array' THEN p.links ELSE '[]'::jsonb END) k
              LEFT JOIN accounting_events e ON e.tenant_id = p.tenant_id AND e.doc_key = k->>'docKey'
             WHERE p.status = 'approved' AND (e.id IS NULL OR e.status = 'cancelled')
            UNION
            SELECT e.doc_key || ':phieu-da-xoa', t.code
              FROM accounting_events e JOIN tenants t ON t.id = e.tenant_id JOIN document_links l ON l.tenant_id = e.tenant_id AND l.role = 'ledger' AND l.to_ref = 'ledger.event:' || e.doc_key AND l.from_ref LIKE 'mua-hang.document:%'
             WHERE e.status = 'posted' AND NOT EXISTS (SELECT 1 FROM purchase_documents p WHERE p.tenant_id = e.tenant_id AND 'mua-hang.document:' || p.id = l.from_ref)) y ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-MH-3', code: 'INVOICE_REPLACEMENT_OPEN', rules: ['R-LEDGER-5'], weight: 1,
    title: 'Hoá đơn thay thế / điều chỉnh của nhà cung cấp đã được đưa vào phiếu nhập đang giữ hoá đơn gốc',
    count: `SELECT count(*)::int AS n FROM supplier_invoices x WHERE x.status = 'active' AND coalesce(x.data->'related'->>'no', '') <> ''`,
    sql: `SELECT DISTINCT y.tenant, y.key, NULL::text AS detail FROM (
            SELECT concat_ws('-', nullif(x.invoice_series, ''), x.invoice_no) || '>' || r.doc_no AS key, t.code AS tenant
              FROM supplier_invoices x JOIN tenants t ON t.id = x.tenant_id JOIN purchase_documents r ON r.tenant_id = x.tenant_id AND r.kind = 'receipt' AND r.status <> 'cancelled' AND r.partner_code = x.partner_code
             WHERE x.status = 'active' AND coalesce(x.data->'related'->>'no', '') <> ''
               AND EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r.data->'invoices') = 'array' AND jsonb_array_length(r.data->'invoices') > 0 THEN r.data->'invoices'
                                 ELSE jsonb_build_array(jsonb_build_object('no', r.invoice_no, 'serial', r.invoice_serial)) END) h
                                WHERE lower(ltrim(btrim(h->>'no'), '0')) = lower(ltrim(btrim(x.data->'related'->>'no'), '0'))
                                  AND (coalesce(h->>'serial', '') = '' OR coalesce(x.data->'related'->>'series', '') = '' OR lower(btrim(h->>'serial')) = lower(btrim(x.data->'related'->>'series'))))
               AND NOT EXISTS (SELECT 1 FROM purchase_documents m WHERE m.tenant_id = x.tenant_id AND m.kind = 'receipt' AND m.status <> 'cancelled' AND m.partner_code = x.partner_code
                                 AND EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(m.data->'invoices') = 'array' AND jsonb_array_length(m.data->'invoices') > 0 THEN m.data->'invoices'
                                 ELSE jsonb_build_array(jsonb_build_object('no', m.invoice_no, 'serial', m.invoice_serial)) END) h
                                WHERE lower(ltrim(btrim(h->>'no'), '0')) = lower(ltrim(btrim(x.invoice_no), '0'))
                                  AND (coalesce(h->>'serial', '') = '' OR coalesce(x.invoice_series, '') = '' OR lower(btrim(h->>'serial')) = lower(btrim(x.invoice_series)))))) y ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-MH-4', code: 'PURCHASE_ORDER_PROGRESS', rules: ['R-LEDGER-5'], weight: 1,
    title: 'Tiến độ nhận hàng của đơn đặt tính đúng từ các phiếu nhập đã ghi sổ, không cộng phiếu điều chỉnh còn nháp',
    count: `SELECT count(*)::int AS n FROM purchase_documents o WHERE o.kind = 'order' AND o.status = 'approved'`,
    sql: `SELECT DISTINCT y.tenant, y.key, NULL::text AS detail FROM (
            SELECT o.doc_no AS key, t.code AS tenant FROM purchase_documents o JOIN tenants t ON t.id = o.tenant_id JOIN business_documents b ON b.tenant_id = o.tenant_id AND b.doc_ref = 'mua-hang.document:' || o.id
             WHERE o.kind = 'order' AND o.status = 'approved' AND b.status IN ('approved', 'in_progress', 'done') AND b.status <> bizcity_doc_order_progress(o.tenant_id, o.id)) y ORDER BY 1, 2 LIMIT 200`,
  }),
  sqlCheck({
    ...common, id: 'DG-MH-5', code: 'RECEIPT_ADJUST_BYPASS', rules: ['R-LEDGER-5'], weight: 2,
    title: 'Phiếu nhập kho đã có chứng từ mua thì điều chỉnh từ chứng từ mua, không lập phiếu điều chỉnh ở Kho',
    count: `SELECT count(*)::int AS n FROM accounting_events e WHERE e.status <> 'cancelled' AND e.doc_key LIKE 'kho:nk:%' AND e.payload->'extra'->'adjustOf' IS NOT NULL`,
    sql: `SELECT DISTINCT y.tenant, y.key, NULL::text AS detail FROM (
            SELECT e.doc_no || '>' || p.doc_no AS key, t.code AS tenant FROM accounting_events e JOIN tenants t ON t.id = e.tenant_id
              JOIN document_links l ON l.tenant_id = e.tenant_id AND l.role = 'source' AND l.from_ref = 'kho.nhap:' || (e.payload->'extra'->'adjustOf'->>'docKey')
              JOIN business_documents p ON p.tenant_id = l.tenant_id AND p.doc_ref = l.to_ref AND p.doc_ref LIKE 'mua-hang.%' AND p.status NOT IN ('cancelled', 'draft')
             WHERE e.status <> 'cancelled' AND e.doc_key LIKE 'kho:nk:%') y ORDER BY 1, 2 LIMIT 200`,
  }),
];
