/**
 * Đọc / ghi các lần nộp tờ khai 05/KK-TNCN (mod_nhan_su.pit_declarations, PHASE-044 G08) và số thuế đã nộp 3335 của quý. Chạy trong ctx.data.module.
 */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): kho dữ liệu tờ khai 05/KK-TNCN (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Figures } from './domain/to-khai.js';
import type { Tx } from './store.js';

export type DeclRowDb = {
  id: string; period: string; seq: number; figures: Figures; submitted_date: string; note: string; status: 'submitted' | 'cancelled';
  cancelled_reason: string | null; created_by: string; created_at: Date; updated_by: string; updated_at: Date; row_version: number;
};
const COLS = sql`id::text, period, seq, figures, submitted_date::text, note, status, cancelled_reason, created_by, created_at, updated_by, updated_at, row_version`;

export const toDeclaration = (r: DeclRowDb) => ({
  id: r.id, period: r.period, seq: r.seq, figures: r.figures, submittedDate: r.submitted_date, note: r.note, status: r.status,
  cancelledReason: r.cancelled_reason, createdBy: r.created_by, createdAt: new Date(r.created_at).toISOString(), updatedBy: r.updated_by, rowVersion: r.row_version,
});

export async function listDeclarations(tx: Tx, period: string): Promise<DeclRowDb[]> {
  return (await sql<DeclRowDb>`SELECT ${COLS} FROM mod_nhan_su.pit_declarations WHERE period = ${period} ORDER BY seq DESC, id DESC`.execute(tx)).rows;
}

export async function getDeclaration(tx: Tx, id: string, lock = false): Promise<DeclRowDb | null> {
  return (await sql<DeclRowDb>`SELECT ${COLS} FROM mod_nhan_su.pit_declarations WHERE id = ${id}::bigint ${lock ? sql`FOR UPDATE` : sql``}`.execute(tx)).rows[0] ?? null;
}

/** Bản đã nộp mới nhất của quý (khoá dòng để hai người nộp cùng lúc không trùng lần). */
export async function lastSubmitted(tx: Tx, period: string, lock = false): Promise<DeclRowDb | null> {
  return (await sql<DeclRowDb>`
    SELECT ${COLS} FROM mod_nhan_su.pit_declarations WHERE period = ${period} AND status = 'submitted'
     ORDER BY seq DESC LIMIT 1 ${lock ? sql`FOR UPDATE` : sql``}`.execute(tx)).rows[0] ?? null;
}

export async function insertDeclaration(tx: Tx, tenantId: string, v: { period: string; seq: number; figures: Figures; submittedDate: string; note: string }, actor: string): Promise<string> {
  return (await sql<{ id: string }>`
    INSERT INTO mod_nhan_su.pit_declarations (tenant_id, period, seq, figures, submitted_date, note, created_by, updated_by)
    VALUES (${tenantId}, ${v.period}, ${v.seq}, ${JSON.stringify(v.figures)}::jsonb, ${v.submittedDate}::date, ${v.note}, ${actor}, ${actor})
    RETURNING id::text`.execute(tx)).rows[0]!.id;
}

export async function cancelDeclaration(tx: Tx, id: string, version: number, reason: string, actor: string): Promise<boolean> {
  const r = await sql`
    UPDATE mod_nhan_su.pit_declarations SET status = 'cancelled', cancelled_reason = ${reason}, updated_by = ${actor}, updated_at = now(), row_version = row_version + 1
     WHERE id = ${id}::bigint AND status = 'submitted' AND row_version = ${version}`.execute(tx);
  return Number(r.numAffectedRows ?? 0) > 0;
}

/** Số thuế TNCN đã nộp (phiếu nộp 3335 còn hiệu lực) của các bảng có kỳ trong [from, to]. */
export async function pitPaid(tx: Tx, from: string, to: string): Promise<number> {
  return Number((await sql<{ s: string }>`
    SELECT COALESCE(SUM(amount), 0)::text AS s FROM mod_nhan_su.payroll_payments
     WHERE kind = 'pit' AND status = 'active' AND period BETWEEN ${from} AND ${to}`.execute(tx)).rows[0]!.s);
}

/** Quý của kỳ đã có tờ khai đã nộp — dùng để chặn bỏ ghi sổ bảng lương / đợt thưởng (NS_TK_DA_NOP). */
export async function submittedFor(tx: Tx, quarter: string): Promise<{ seq: number; submitted_date: string } | null> {
  return (await sql<{ seq: number; submitted_date: string }>`
    SELECT seq, submitted_date::text FROM mod_nhan_su.pit_declarations WHERE period = ${quarter} AND status = 'submitted'
     ORDER BY seq DESC LIMIT 1`.execute(tx)).rows[0] ?? null;
}
