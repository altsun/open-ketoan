/** Đọc / ghi số trên thông báo C12-TS theo đơn vị BHXH × kỳ (mod_nhan_su.insurance_notices, PHASE-044 G11). Chạy trong ctx.data.module. */
// [2026-12-17 02:40 PM khanhtd] PHASE-044 — G11 / NT-NS-005: kho dữ liệu C12-TS (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Tx } from './store.js';

export type NoticeRow = {
  id: string; unit_id: string; period: string; bhxh: string; bhyt: string; bhtn: string; closing_due: string | null; note: string;
  accepted_reason: string | null; accepted_by: string | null; accepted_at: Date | null; updated_by: string; updated_at: Date; row_version: number;
};
const COLS = sql`id::text, unit_id::text, period, bhxh::text, bhyt::text, bhtn::text, closing_due::text, note, accepted_reason, accepted_by, accepted_at,
  updated_by, updated_at, row_version`;

export const toNotice = (r: NoticeRow) => ({
  id: r.id, unitId: r.unit_id, period: r.period, bhxh: Number(r.bhxh), bhyt: Number(r.bhyt), bhtn: Number(r.bhtn),
  closingDue: r.closing_due === null ? null : Number(r.closing_due), note: r.note, acceptedReason: r.accepted_reason, acceptedBy: r.accepted_by,
  acceptedAt: r.accepted_at ? new Date(r.accepted_at).toISOString() : null, updatedBy: r.updated_by, updatedAt: new Date(r.updated_at).toISOString(),
  rowVersion: r.row_version,
});

export async function getNotice(tx: Tx, unitId: string, period: string, lock = false): Promise<NoticeRow | null> {
  return (await sql<NoticeRow>`SELECT ${COLS} FROM mod_nhan_su.insurance_notices WHERE unit_id = ${unitId}::bigint AND period = ${period}
    ${lock ? sql`FOR UPDATE` : sql``}`.execute(tx)).rows[0] ?? null;
}

export type NoticeValues = { bhxh: number; bhyt: number; bhtn: number; closingDue: number | null; note: string };

export async function insertNotice(tx: Tx, tenantId: string, unitId: string, period: string, v: NoticeValues, actor: string): Promise<void> {
  await sql`INSERT INTO mod_nhan_su.insurance_notices (tenant_id, unit_id, period, bhxh, bhyt, bhtn, closing_due, note, created_by, updated_by)
    VALUES (${tenantId}, ${unitId}::bigint, ${period}, ${v.bhxh}, ${v.bhyt}, ${v.bhtn}, ${v.closingDue}, ${v.note}, ${actor}, ${actor})`.execute(tx);
}

/** Sửa số: bỏ lý do chấp nhận cũ (NT-NS-005 quy tắc 3). Trả số dòng đổi (0 = phiên bản cũ). */
export async function updateNotice(tx: Tx, id: string, rowVersion: number, v: NoticeValues, actor: string): Promise<number> {
  const r = await sql`UPDATE mod_nhan_su.insurance_notices SET bhxh = ${v.bhxh}, bhyt = ${v.bhyt}, bhtn = ${v.bhtn}, closing_due = ${v.closingDue},
      note = ${v.note}, accepted_reason = NULL, accepted_by = NULL, accepted_at = NULL, updated_by = ${actor}, updated_at = now(), row_version = row_version + 1
    WHERE id = ${id}::bigint AND row_version = ${rowVersion}`.execute(tx);
  return Number(r.numAffectedRows ?? 0);
}

export async function acceptNotice(tx: Tx, id: string, rowVersion: number, reason: string, actor: string): Promise<number> {
  const r = await sql`UPDATE mod_nhan_su.insurance_notices SET accepted_reason = ${reason}, accepted_by = ${actor}, accepted_at = now(),
      updated_by = ${actor}, updated_at = now(), row_version = row_version + 1
    WHERE id = ${id}::bigint AND row_version = ${rowVersion}`.execute(tx);
  return Number(r.numAffectedRows ?? 0);
}
