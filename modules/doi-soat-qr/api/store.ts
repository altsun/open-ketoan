// [2026-12-20 09:30 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-23: đọc bill còn chờ (bizcity_read.money_in_transit) và bảng của module
import { sql, type ActionContext } from '@bizcity/module-sdk';

export type Tx = Parameters<Parameters<ActionContext['data']['module']>[0]>[0];

export type Bill = { branchCode: string; docKey: string; docType: string; docNo: string; docDate: string; partnerCode: string; partnerName: string; fromMethodCode: string | null; amount: number };

type Row = { branch_code: string; doc_key: string; doc_type: string; doc_no: string; doc_date: string; partner_code: string | null; partner_name: string | null; from_method_code: string | null; amount: string };
const toBill = (r: Row): Bill => ({ branchCode: r.branch_code, docKey: r.doc_key, docType: r.doc_type, docNo: r.doc_no, docDate: r.doc_date, partnerCode: r.partner_code ?? '', partnerName: r.partner_name ?? '', fromMethodCode: r.from_method_code, amount: Number(r.amount) });

/** Bill còn chờ: có phát sinh ở tiền đang chuyển và chưa thuộc lần tiền về nào còn hiệu lực. `keys` = chỉ các bill này. */
export async function pendingBills(tx: Tx, q: { branches?: readonly string[] | null; from?: string; to?: string; keys?: readonly string[] }): Promise<Bill[]> {
  const rows = (await sql<Row>`
    SELECT v.branch_code, v.doc_key, v.doc_type, v.doc_no, to_char(v.doc_date, 'YYYY-MM-DD') AS doc_date, v.partner_code, v.partner_name, v.from_method_code, v.amount::text AS amount
      FROM bizcity_read.money_in_transit v
     WHERE NOT EXISTS (SELECT 1 FROM mod_doi_soat_qr.batch_lines l WHERE l.tenant_id = v.tenant_id AND l.doc_key = v.doc_key AND l.active)
       ${q.branches ? sql`AND v.branch_code = ANY(${[...q.branches]}::text[])` : sql``}
       ${q.from ? sql`AND v.doc_date >= ${q.from}::date` : sql``} ${q.to ? sql`AND v.doc_date <= ${q.to}::date` : sql``}
       ${q.keys ? sql`AND v.doc_key = ANY(${[...q.keys]}::text[])` : sql``}
     ORDER BY v.doc_date, v.doc_no LIMIT 5000`.execute(tx)).rows;
  return rows.map(toBill);
}

export async function branchOfBatch(tx: Tx, id: string): Promise<string | null> {
  if (!/^\d{1,18}$/.test(id)) return null;
  return (await sql<{ b: string }>`SELECT branch_code AS b FROM mod_doi_soat_qr.batches WHERE id = ${id}::bigint`.execute(tx)).rows[0]?.b ?? null;
}
