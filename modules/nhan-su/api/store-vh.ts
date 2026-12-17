/**
 * Truy cập CSDL cho danh mục vùng lương, đợt trả lương và việc cần làm (PHASE-044 G14, NT-NS-002). Chỉ SQL, không luật nghiệp vụ.
 */
// [2026-12-17 10:50 AM khanhtd] PHASE-044 — G14 / NT-NS-002: bảng wage_zones, pay_rounds; truy vấn việc chưa xong của đợt trả lương (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Tx } from './store.js';

// ── Danh mục vùng lương ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export type ZoneRow = {
  id: string; code: string; name: string; legal_region: number; is_active: boolean; note: string; row_version: number; employees: number;
};
const ZONE_COLS = sql`z.id::text, z.code, z.name, z.legal_region, z.is_active, z.note, z.row_version,
  (SELECT count(*)::int FROM mod_nhan_su.employees e WHERE e.wage_zone_id = z.id) AS employees`;

export const toZone = (r: ZoneRow) => ({
  id: r.id, code: r.code, name: r.name, legalRegion: r.legal_region, isActive: r.is_active, note: r.note, rowVersion: r.row_version, employees: r.employees,
});

export async function listZones(tx: Tx): Promise<ZoneRow[]> {
  return (await sql<ZoneRow>`SELECT ${ZONE_COLS} FROM mod_nhan_su.wage_zones z ORDER BY z.code`.execute(tx)).rows;
}

export async function zoneById(tx: Tx, id: string, lock = false): Promise<ZoneRow | null> {
  return (await sql<ZoneRow>`SELECT ${ZONE_COLS} FROM mod_nhan_su.wage_zones z WHERE z.id = ${id}::bigint ${lock ? sql`FOR UPDATE OF z` : sql``}`.execute(tx)).rows[0] ?? null;
}

export async function zoneByCode(tx: Tx, code: string): Promise<ZoneRow | null> {
  return (await sql<ZoneRow>`SELECT ${ZONE_COLS} FROM mod_nhan_su.wage_zones z WHERE lower(z.code) = lower(${code})`.execute(tx)).rows[0] ?? null;
}

export type ZoneValues = { code: string; name: string; legalRegion: number; isActive: boolean; note: string };

export async function insertZone(tx: Tx, tenantId: string, v: ZoneValues, actor: string): Promise<string> {
  return (await sql<{ id: string }>`
    INSERT INTO mod_nhan_su.wage_zones (tenant_id, code, name, legal_region, is_active, note, created_by, updated_by)
    VALUES (${tenantId}, ${v.code}, ${v.name}, ${v.legalRegion}, ${v.isActive}, ${v.note}, ${actor}, ${actor}) RETURNING id::text`.execute(tx)).rows[0]!.id;
}

/** Sửa mục vùng (mã không đổi). Trả số dòng đổi — 0 khi phiên bản lệch. */
export async function updateZone(tx: Tx, id: string, version: number, v: ZoneValues, actor: string): Promise<number> {
  const r = await sql`
    UPDATE mod_nhan_su.wage_zones SET name = ${v.name}, legal_region = ${v.legalRegion}, is_active = ${v.isActive}, note = ${v.note},
      row_version = row_version + 1, updated_by = ${actor}, updated_at = now()
     WHERE id = ${id}::bigint AND row_version = ${version}`.execute(tx);
  return Number(r.numAffectedRows ?? 0);
}

/** Hồ sơ gắn mục vùng mà vùng pháp lý khác `region` → đổi theo. Trả số hồ sơ đổi. */
export async function syncZoneEmployees(tx: Tx, zoneId: string, region: number, actor: string): Promise<number> {
  const r = await sql`
    UPDATE mod_nhan_su.employees SET wage_region = ${region}, row_version = row_version + 1, updated_by = ${actor}, updated_at = now()
     WHERE wage_zone_id = ${zoneId}::bigint AND wage_region <> ${region}`.execute(tx);
  return Number(r.numAffectedRows ?? 0);
}

export async function setEmployeeZone(tx: Tx, employeeId: string, zoneId: string | null): Promise<void> {
  await sql`UPDATE mod_nhan_su.employees SET wage_zone_id = ${zoneId}::bigint WHERE id = ${employeeId}::bigint`.execute(tx);
}

// ── Đợt trả lương ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type RoundRow = { seq: number; label: string; pay_day: number; month_offset: 0 | 1; kind: 'advance' | 'salary'; is_active: boolean };

export async function listRounds(tx: Tx, all = false): Promise<RoundRow[]> {
  return (await sql<RoundRow>`
    SELECT seq, label, pay_day, month_offset, kind, is_active FROM mod_nhan_su.pay_rounds WHERE ${all ? sql`true` : sql`is_active`} ORDER BY seq`.execute(tx)).rows;
}

/** Lưu cả danh sách: đợt có trong danh sách → thêm / sửa theo số thứ tự; đợt cũ không còn → ngừng dùng. */
export async function replaceRounds(tx: Tx, tenantId: string, rounds: readonly Omit<RoundRow, 'is_active'>[], actor: string): Promise<void> {
  await sql`UPDATE mod_nhan_su.pay_rounds SET is_active = false, updated_by = ${actor}, updated_at = now() WHERE is_active`.execute(tx);
  for (const r of rounds) {
    await sql`
      INSERT INTO mod_nhan_su.pay_rounds (tenant_id, seq, label, pay_day, month_offset, kind, is_active, updated_by)
      VALUES (${tenantId}, ${r.seq}, ${r.label}, ${r.pay_day}, ${r.month_offset}, ${r.kind}, true, ${actor})
      ON CONFLICT (tenant_id, seq) DO UPDATE SET label = EXCLUDED.label, pay_day = EXCLUDED.pay_day, month_offset = EXCLUDED.month_offset,
        kind = EXCLUDED.kind, is_active = true, updated_by = EXCLUDED.updated_by, updated_at = now()`.execute(tx);
  }
}

// ── Việc chưa xong của đợt trả lương ───────────────────────────────────────────────────────────────────────────────────────────────

const inScope = (branches: readonly string[] | null) => (branches ? sql`e.branch_code = ANY(${[...branches]}::text[])` : sql`true`);

/** Theo chi nhánh: số nhân viên có hợp đồng giao với kỳ [from, to] mà chưa có phiếu tạm ứng còn hiệu lực của kỳ `period`. */
export async function withoutAdvance(tx: Tx, period: string, from: string, to: string, branches: readonly string[] | null) {
  return (await sql<{ branch_code: string; people: number }>`
    SELECT e.branch_code, count(*)::int AS people FROM mod_nhan_su.employees e
     WHERE e.is_active AND ${inScope(branches)}
       AND EXISTS (SELECT 1 FROM mod_nhan_su.contracts c WHERE c.employee_id = e.id AND c.status IN ('running', 'terminated')
                    AND c.start_date <= ${to}::date AND COALESCE(c.ended_on, c.end_date, '9999-12-31'::date) >= ${from}::date)
       AND NOT EXISTS (SELECT 1 FROM mod_nhan_su.payroll_payments p WHERE p.employee_id = e.id AND p.kind = 'advance'
                        AND p.period = ${period} AND p.status = 'active')
     GROUP BY e.branch_code ORDER BY e.branch_code`.execute(tx)).rows;
}

/** Theo chi nhánh có nhân viên có hợp đồng giao với kỳ: trạng thái bảng lương tháng của kỳ (null = chưa lập). */
export async function salaryRunsOf(tx: Tx, period: string, from: string, to: string, branches: readonly string[] | null) {
  return (await sql<{ branch_code: string; status: string | null }>`
    SELECT b.branch_code, (SELECT r.status FROM mod_nhan_su.payroll_runs r WHERE r.period = ${period} AND r.branch_code = b.branch_code
                             AND r.kind = 'salary' AND r.status <> 'cancelled' LIMIT 1) AS status
      FROM (SELECT DISTINCT e.branch_code FROM mod_nhan_su.employees e
             WHERE e.is_active AND ${inScope(branches)}
               AND EXISTS (SELECT 1 FROM mod_nhan_su.contracts c WHERE c.employee_id = e.id AND c.status IN ('running', 'terminated')
                            AND c.start_date <= ${to}::date AND COALESCE(c.ended_on, c.end_date, '9999-12-31'::date) >= ${from}::date)) b
     ORDER BY b.branch_code`.execute(tx)).rows;
}

/** Quý [from, to] có bảng lương / đợt thưởng đã ghi sổ (cần tờ khai 05/KK). */
export async function hasPostedRuns(tx: Tx, fromPeriod: string, toPeriod: string): Promise<boolean> {
  return (await sql<{ n: number }>`
    SELECT count(*)::int AS n FROM mod_nhan_su.payroll_runs WHERE period BETWEEN ${fromPeriod} AND ${toPeriod} AND status IN ('posted', 'paid')`.execute(tx)).rows[0]!.n > 0;
}
