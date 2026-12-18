/**
 * Báo cáo nhân sự – lương (PHASE-044 G15; bản mô tả nghiệp vụ 4.6 mục 6, 6.6 mục 4). Chỉ đọc, không ghi sổ.
 *
 * - Bảng trích bảo hiểm (quyền xem bảng lương): bảng lương tháng đã ghi sổ của kỳ. Nhóm lương bảo mật: người không có quyền
 *   nhan-su:luong-bao-mat-xem thấy tên, không thấy số (tổng vẫn gồm các dòng đó) — như màn bảng lương.
 * - Danh sách người phụ thuộc (quyền xem thuế TNCN): trạng thái giảm trừ tại một tháng, sắp hết hạn trong N tháng, chưa có MST, MST trùng.
 */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: bảng trích bảo hiểm, danh sách người phụ thuộc (đóng góp)
import type { ActionContext } from '@bizcity/module-sdk';
import { LEDGER } from '@ketoan/ledger-port';
import { settingText } from './cai-dat.js';
import { classifyDependents, insOf, insTotals, isMonth, parseAccounts, staffCostRatio } from './domain/bao-cao.js';
import { P, oneBlock, scopeOf, vnToday } from './service.js';
import { dependentList, employeesWithoutTaxCode, insLines, staffCostOf } from './store-bc.js';

const branchList = (s?: string) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : null);

export async function bangTrichBh(ctx: ActionContext, i: { period?: string; branchCodes?: string }) {
  const period = i.period || vnToday().slice(0, 7);
  if (!isMonth(period)) throw oneBlock('period', 'NS_BC_PERIOD', 'Kỳ báo cáo phải là tháng YYYY-MM');
  const seeAll = ctx.can(P.baoMat);
  const raw = await ctx.data.module((tx) => insLines(tx, period, scopeOf(ctx, branchList(i.branchCodes))));
  const amounts = raw.map((r) => insOf(r.result));
  const lines = raw.map((r, k) => {
    const head = { runId: r.run_id, branchCode: r.branch_code, employeeId: r.employee_id, employeeCode: r.code, employeeName: r.full_name };
    return r.confidential && !seeAll
      ? { ...head, socialInsuranceNo: null, masked: true as const }
      : { ...head, socialInsuranceNo: r.social_insurance_no, masked: false as const, ...amounts[k]! };
  });
  return { period, lines, totals: insTotals(amounts) };
}

export async function dsNguoiPhuThuoc(ctx: ActionContext, i: { month?: string; within?: number; branchCodes?: string }) {
  const month = i.month || vnToday().slice(0, 7);
  if (!isMonth(month)) throw oneBlock('month', 'NS_BC_PERIOD', 'Tháng xem phải là YYYY-MM');
  const within = i.within ?? 3;
  const scope = scopeOf(ctx, branchList(i.branchCodes));
  const [raw, noTax] = await ctx.data.module(async (tx) => [await dependentList(tx, scope), await employeesWithoutTaxCode(tx, scope)] as const);
  const { rows, totals } = classifyDependents(raw.map((r) => ({
    id: r.id, employeeId: r.employee_id, employeeCode: r.code, employeeName: r.full_name, branchCode: r.branch_code, employeeActive: r.is_active,
    name: r.dep_name, relation: r.relation, taxCode: r.tax_code, fromMonth: r.from_month, toMonth: r.to_month,
    regStatus: r.reg_status, regSubmittedOn: r.reg_submitted_on, hasIdNumber: r.has_id,
  })), month, within);
  // G22 / NT-NS-009: nhân viên đang làm chưa có MST cá nhân (cần đăng ký MST thay nhân viên)
  const employeesNoTaxCode = noTax.map((e) => ({ id: e.id, code: e.code, name: e.full_name, branchCode: e.branch_code, hireDate: e.hire_date, hasIdNumber: e.has_id }));
  return { month, within, rows, totals, employeesNoTaxCode };
}

// [2026-12-18 09:57 AM khanhtd] PHASE-044 — G24 / NT-NS-010: tỉ lệ chi phí nhân sự / doanh thu — doanh thu đọc từ sổ qua cổng ledger.query, tài khoản do người dùng khai (đóng góp)
const lastDay = (period: string) => { const [y, m] = period.split('-').map(Number); return `${period}-${String(new Date(Date.UTC(y!, m!, 0)).getUTCDate()).padStart(2, '0')}`; };

export async function chiPhiNhanSu(ctx: ActionContext, i: { period?: string; branchCodes?: string }) {
  const period = i.period || vnToday().slice(0, 7);
  if (!isMonth(period)) throw oneBlock('period', 'NS_BC_PERIOD', 'Kỳ báo cáo phải là tháng YYYY-MM');
  const scope = scopeOf(ctx, branchList(i.branchCodes));
  const rev = parseAccounts(await settingText(ctx, 'revenueAccounts'));
  const ded = parseAccounts(await settingText(ctx, 'revenueDeductionAccounts'));
  const cost = (await ctx.data.module((tx) => staffCostOf(tx, period, scope))).map((r) => ({ branchCode: r.branch_code, employees: r.employees, gross: Number(r.gross), employerIns: Number(r.employer_ins) }));
  // Phạm vi rỗng (người xem không được giao chi nhánh nào) thì không hỏi sổ: hỏi không kèm chi nhánh là đọc cả đơn vị.
  const none = scope !== null && scope.length === 0;
  // Chỉ lấy chiều Có của tài khoản doanh thu và chiều Nợ của tài khoản giảm trừ: bút toán kết chuyển cuối kỳ nằm ở chiều ngược lại nên không trừ mất doanh thu (NT-NS-010 #8).
  const read = async (accounts: string[], side: 'credit' | 'debit') => {
    if (!accounts.length || none) return [];
    const rows = await ctx.port(LEDGER).query({ from: `${period}-01`, to: lastDay(period), accounts, groupBy: ['branch'], ...(scope ? { branchCodes: [...scope] } : {}) });
    return rows.filter((r) => r[side] !== 0).map((r) => ({ branchCode: r.branchCode ?? '', amount: r[side] })); // cổng trả cả dòng chỉ có số dư đầu kỳ
  };
  const revenue = rev.accounts.length ? await read(rev.accounts, 'credit') : null;
  const deductions = revenue === null ? null : await read(ded.accounts, 'debit');
  return { period, revenueAccounts: rev.accounts, deductionAccounts: ded.accounts, invalidAccounts: [...rev.invalid, ...ded.invalid], ...staffCostRatio(cost, revenue, deductions) };
}
