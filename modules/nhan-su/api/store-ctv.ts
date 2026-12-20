/** Đọc CSDL cho bảng chi cộng tác viên (PHASE-044 G21): chỉ hồ sơ loại contractor. Chạy trong ctx.data.module (RLS lọc theo đơn vị). */
// [2026-12-18 12:07 PM khanhtd] PHASE-044 — G21 / NT-NS-011: danh sách cộng tác viên của chi nhánh (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Tx } from './store.js';

export type CtvStaff = { employee_id: string; code: string; full_name: string; wage_region: number; tax_resident: boolean };

/** Hồ sơ cộng tác viên đang dùng của chi nhánh, thứ tự mã. */
export async function contractorStaff(tx: Tx, branchCode: string): Promise<CtvStaff[]> {
  return (await sql<CtvStaff>`
    SELECT id::text AS employee_id, code, full_name, wage_region, tax_resident FROM mod_nhan_su.employees
     WHERE kind = 'contractor' AND is_active AND status <> 'left' AND branch_code = ${branchCode} ORDER BY code`.execute(tx)).rows;
}
