/**
 * Đọc / ghi chứng từ khấu trừ thuế TNCN (mod_nhan_su.pit_certificates, PHASE-044 G16, NT-NS-008). Chạy trong ctx.data.module.
 */
// [2026-12-18 08:44 AM khanhtd] PHASE-044 — G16 / NT-NS-008: kho dữ liệu chứng từ khấu trừ (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { CertFigures, CertSource } from './domain/chung-tu-kt.js';
import type { Tx } from './store.js';

export type CertSnapshot = {
  payer: { name: string; taxCode: string; address: string };
  employee: { code: string; name: string; taxCode: string | null; idNumber: string | null; resident: boolean };
  figures: CertFigures; sources: CertSource[];
};
export type CertRow = {
  id: string; employee_id: string; year: number; from_month: number; to_month: number; symbol: string; number: number; issue_date: string;
  snapshot: CertSnapshot; status: 'active' | 'cancelled'; replaces_id: string | null; replaces_no: number | null; cancelled_reason: string | null;
  cancelled_by: string | null; cancelled_at: Date | null; created_by: string; created_at: Date; row_version: number;
};
const COLS = sql`c.id::text, c.employee_id::text, c.year, c.from_month, c.to_month, c.symbol, c.number, c.issue_date::text, c.snapshot, c.status,
  c.replaces_id::text, (SELECT p.number FROM mod_nhan_su.pit_certificates p WHERE p.id = c.replaces_id) AS replaces_no, c.cancelled_reason,
  c.cancelled_by, c.cancelled_at, c.created_by, c.created_at, c.row_version`;

export async function listCerts(tx: Tx, year: number): Promise<CertRow[]> {
  return (await sql<CertRow>`SELECT ${COLS} FROM mod_nhan_su.pit_certificates c WHERE c.year = ${year}
    ORDER BY c.symbol, c.number`.execute(tx)).rows;
}

export async function getCert(tx: Tx, id: string, lock = false): Promise<CertRow | null> {
  return (await sql<CertRow>`SELECT ${COLS} FROM mod_nhan_su.pit_certificates c WHERE c.id = ${id}
    ${lock ? sql`FOR UPDATE OF c` : sql``}`.execute(tx)).rows[0] ?? null;
}

/** Chứng từ còn hiệu lực của một người trong năm (để chặn trùng tháng). */
export async function activeCertsOf(tx: Tx, employeeId: string, year: number): Promise<{ id: string; number: number; symbol: string; from_month: number; to_month: number }[]> {
  return (await sql<{ id: string; number: number; symbol: string; from_month: number; to_month: number }>`
    SELECT id::text, number, symbol, from_month, to_month FROM mod_nhan_su.pit_certificates
     WHERE employee_id = ${employeeId} AND year = ${year} AND status = 'active'`.execute(tx)).rows;
}

/** Số kế tiếp của ký hiệu: khoá dòng số lớn nhất; hai người lập cùng lúc ký hiệu mới thì chỉ mục duy nhất chặn một người (23505 → xung đột). */
export async function nextCertNumber(tx: Tx, symbol: string): Promise<number> {
  const last = (await sql<{ number: number }>`SELECT number FROM mod_nhan_su.pit_certificates WHERE symbol = ${symbol}
    ORDER BY number DESC LIMIT 1 FOR UPDATE`.execute(tx)).rows[0];
  return (last?.number ?? 0) + 1;
}

export async function insertCert(tx: Tx, tenantId: string, v: {
  employeeId: string; year: number; fromMonth: number; toMonth: number; symbol: string; number: number; issueDate: string; snapshot: CertSnapshot; replacesId: string | null;
}, actor: string): Promise<string> {
  return (await sql<{ id: string }>`INSERT INTO mod_nhan_su.pit_certificates
      (tenant_id, employee_id, year, from_month, to_month, symbol, number, issue_date, snapshot, replaces_id, created_by)
    VALUES (${tenantId}, ${v.employeeId}, ${v.year}, ${v.fromMonth}, ${v.toMonth}, ${v.symbol}, ${v.number}, ${v.issueDate}::date,
      ${JSON.stringify(v.snapshot)}::jsonb, ${v.replacesId}, ${actor}) RETURNING id::text`.execute(tx)).rows[0]!.id;
}

export async function cancelCert(tx: Tx, id: string, version: number, reason: string, actor: string): Promise<boolean> {
  const r = await sql`UPDATE mod_nhan_su.pit_certificates SET status = 'cancelled', cancelled_reason = ${reason}, cancelled_by = ${actor},
      cancelled_at = now(), row_version = row_version + 1
    WHERE id = ${id} AND row_version = ${version} AND status = 'active'`.execute(tx);
  return Number(r.numAffectedRows ?? 0) === 1;
}

/** Chứng từ nào đã được lập thay thế (để không thay thế hai lần). */
export async function replacedBy(tx: Tx, id: string): Promise<string | null> {
  return (await sql<{ id: string }>`SELECT id::text FROM mod_nhan_su.pit_certificates WHERE replaces_id = ${id} LIMIT 1`.execute(tx)).rows[0]?.id ?? null;
}
