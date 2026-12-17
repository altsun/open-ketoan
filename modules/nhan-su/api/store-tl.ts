/** Truy lĩnh / truy thu (G17): đọc bảng lương gốc đã khoá và dòng truy đóng BH cho D02-LT. Chỉ SQL. */
// [2026-12-17 11:14 AM khanhtd] PHASE-044 — G17 (NT-NS-003): đọc dòng bảng gốc đã ghi sổ / đã chi; dòng truy đóng BH của kỳ (đóng góp)
import { sql } from '@bizcity/module-sdk';
import type { Tx } from './store.js';

export type OriginLineRow = {
  employee_id: string; period: string;
  result: { insSalary?: { bhxh: number; bhtn: number; contributes: boolean } };
  params: { params?: Record<string, number>; otExempt?: string };
  policy: Record<string, unknown>;
};

/** Dòng của các nhân viên trong bảng lương tháng đã ghi sổ / đã chi của các kỳ hỏi (một kỳ một chi nhánh một bảng còn hiệu lực). */
export async function lockedOriginLines(tx: Tx, employeeIds: readonly string[], periods: readonly string[]): Promise<OriginLineRow[]> {
  if (!employeeIds.length || !periods.length) return [];
  return (await sql<OriginLineRow>`
    SELECT l.employee_id::text, r.period, l.result, r.params, r.policy
      FROM mod_nhan_su.payroll_lines l
      JOIN mod_nhan_su.payroll_runs r ON r.id = l.run_id
     WHERE r.kind = 'salary' AND r.status IN ('posted', 'paid')
       AND l.employee_id = ANY(${employeeIds.map(Number)}::bigint[]) AND r.period = ANY(${periods as string[]}::text[])
     ORDER BY r.period, r.id`.execute(tx)).rows;
}

export type BackInsRow = {
  employee_id: string; employee_code: string; full_name: string; social_insurance_no: string | null; branch_code: string; contract_no: string;
  back_ins: { period: string; oldWage: number; newWage: number }[];
};

/** Dòng có truy đóng BH trong bảng lương tháng (chưa huỷ) của kỳ, thuộc các chi nhánh. */
export async function backInsLines(tx: Tx, period: string, branches: readonly string[]): Promise<BackInsRow[]> {
  if (!branches.length) return [];
  return (await sql<BackInsRow>`
    SELECT l.employee_id::text, e.code AS employee_code, e.full_name, e.social_insurance_no, r.branch_code, c.contract_no, l.result -> 'backIns' AS back_ins
      FROM mod_nhan_su.payroll_lines l
      JOIN mod_nhan_su.payroll_runs r ON r.id = l.run_id
      JOIN mod_nhan_su.employees e ON e.id = l.employee_id
      JOIN mod_nhan_su.contracts c ON c.id = l.contract_id
     WHERE r.kind = 'salary' AND r.status <> 'cancelled' AND r.period = ${period}
       AND r.branch_code = ANY(${branches as string[]}::text[]) AND jsonb_typeof(l.result -> 'backIns') = 'array'
     ORDER BY e.code`.execute(tx)).rows;
}
