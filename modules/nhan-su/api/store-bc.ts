/**
 * Đọc CSDL cho báo cáo nhân sự – lương (PHASE-044 G15): chỉ đọc, chạy trong ctx.data.module (RLS lọc theo đơn vị).
 */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: SQL bảng trích bảo hiểm, danh sách người phụ thuộc (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Tx } from './store.js';

export type InsLineRow = {
  run_id: string; period: string; branch_code: string; employee_id: string; code: string; full_name: string;
  social_insurance_no: string | null; confidential: boolean; result: unknown;
};

/** Dòng của bảng lương tháng (kind = salary) đã ghi sổ / đã chi của kỳ, theo chi nhánh của bảng. Đợt thưởng, quyết toán nghỉ việc không đóng BH nên không lấy. */
export async function insLines(tx: Tx, period: string, branches: readonly string[] | null): Promise<InsLineRow[]> {
  return (await sql<InsLineRow>`
    SELECT r.id::text AS run_id, r.period, r.branch_code, l.employee_id::text, e.code, e.full_name, e.social_insurance_no, e.confidential, l.result
      FROM mod_nhan_su.payroll_lines l JOIN mod_nhan_su.payroll_runs r ON r.id = l.run_id JOIN mod_nhan_su.employees e ON e.id = l.employee_id
     WHERE r.kind = 'salary' AND r.status IN ('posted', 'paid') AND r.period = ${period}
       AND ${branches ? sql`r.branch_code = ANY(${branches as string[]})` : sql`true`}
     ORDER BY r.branch_code, e.code`.execute(tx)).rows;
}

export type DependentRow = {
  id: string; employee_id: string; code: string; full_name: string; branch_code: string; is_active: boolean;
  dep_name: string; relation: string; tax_code: string | null; from_month: string; to_month: string | null;
};

/** Người phụ thuộc của nhân viên thuộc các chi nhánh (theo chi nhánh làm việc ở hồ sơ). Không lấy số CCCD / giấy khai sinh. */
export async function dependentList(tx: Tx, branches: readonly string[] | null): Promise<DependentRow[]> {
  return (await sql<DependentRow>`
    SELECT d.id::text, d.employee_id::text, e.code, e.full_name, e.branch_code, e.is_active,
           d.full_name AS dep_name, d.relation, d.tax_code, d.from_month, d.to_month
      FROM mod_nhan_su.dependents d JOIN mod_nhan_su.employees e ON e.id = d.employee_id
     WHERE ${branches ? sql`e.branch_code = ANY(${branches as string[]})` : sql`true`}
     ORDER BY e.code, d.from_month, d.id`.execute(tx)).rows;
}
