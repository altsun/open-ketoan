/** Báo cáo nhân sự – lương (G15) — hàm thuần: tách phần bảo hiểm của dòng lương, trạng thái người phụ thuộc. */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: test bảng trích bảo hiểm, trạng thái người phụ thuộc (đóng góp)
import { describe, expect, it } from 'vitest';
import { addMonths, classifyDependents, dependentState, insOf, insTotals, parseAccounts, staffCostRatio } from '../api/domain/bao-cao.js';

describe('bảng trích bảo hiểm', () => {
  // Lương đóng 10.000.000: NLĐ 8% + 1,5% + 1%, DN 17,5% + 3% + 1% + KPCĐ 2% (số tính tay, không lấy từ bộ tính).
  const one = {
    insSalary: { bhxh: 10_000_000, bhtn: 10_000_000, contributes: true },
    employeeIns: { bhxh: 800_000, bhyt: 150_000, bhtn: 100_000, total: 1_050_000 },
    employerIns: { bhxh: 1_750_000, bhyt: 300_000, bhtn: 100_000, kpcd: 200_000, total: 2_350_000 },
    unionFee: 100_000,
  };

  it('đọc đủ các quỹ; thiếu khoá (bảng cũ) → 0, không đoán', () => {
    const a = insOf(one);
    expect([a.insSalary, a.employee.total, a.employer.kpcd, a.unionFee, a.contributes]).toEqual([10_000_000, 1_050_000, 200_000, 100_000, true]);
    const b = insOf({ insSalary: { bhxh: 0, bhtn: 0, contributes: false } });
    expect([b.employee.total, b.employer.total, b.unionFee, b.contributes]).toEqual([0, 0, 0, false]);
    expect(insOf(null).employee.bhxh).toBe(0);
  });

  it('tổng: cộng từng quỹ, đếm người đóng; tổng trích = NLĐ + DN', () => {
    const t = insTotals([insOf(one), insOf(one), insOf({ insSalary: { contributes: false } })]);
    expect([t.people, t.contributing, t.employee.bhxh, t.employer.total, t.unionFee, t.all]).toEqual([3, 2, 1_600_000, 4_700_000, 200_000, 6_800_000]);
  });
});

describe('người phụ thuộc', () => {
  it('cộng tháng qua năm', () => {
    expect([addMonths('2026-11', 2), addMonths('2027-01', -1), addMonths('2026-12', 0)]).toEqual(['2027-01', '2026-12', '2026-12']);
  });

  it('trạng thái tại tháng 2027-01, sắp hết hạn trong 3 tháng (01, 02, 03)', () => {
    const s = (fromMonth: string, toMonth: string | null, within = 3) => dependentState({ fromMonth, toMonth }, '2027-01', within);
    expect([s('2026-01', null), s('2026-01', '2027-03'), s('2026-01', '2027-04'), s('2026-01', '2027-01'), s('2026-01', '2026-12'), s('2027-02', null)])
      .toEqual(['active', 'expiring', 'active', 'expiring', 'ended', 'upcoming']);
    expect(s('2026-01', '2027-01', 0)).toBe('active');
  });

  it('chưa có MST, MST trùng giữa hai nhân viên cùng đang giảm trừ; hết hạn thì không tính trùng', () => {
    const { rows, totals } = classifyDependents([
      { id: '1', employeeId: 'A', fromMonth: '2026-01', toMonth: null, taxCode: '8000000001' },
      { id: '2', employeeId: 'B', fromMonth: '2026-06', toMonth: '2027-02', taxCode: '8000000001' },
      { id: '3', employeeId: 'C', fromMonth: '2026-01', toMonth: '2026-12', taxCode: '8000000001' },
      { id: '4', employeeId: 'A', fromMonth: '2026-01', toMonth: null, taxCode: ' ' },
      { id: '5', employeeId: 'D', fromMonth: '2027-03', toMonth: null, taxCode: null },
    ], '2027-01', 3);
    expect(rows.map((r) => [r.id, r.state, r.missingTaxCode, r.duplicateTaxCode])).toEqual([
      ['1', 'active', false, true], ['2', 'expiring', false, true], ['3', 'ended', false, false], ['4', 'active', true, false], ['5', 'upcoming', true, false],
    ]);
    expect(totals).toEqual({ all: 5, active: 2, expiring: 1, ended: 1, upcoming: 1, missingTaxCode: 1, duplicateTaxCode: 2, notRegistered: 3, submitted: 0 });
  });

  it('cùng một nhân viên khai trùng MST hai dòng không phải "trùng giữa hai nhân viên"', () => {
    const { rows } = classifyDependents([
      { id: '1', employeeId: 'A', fromMonth: '2026-01', toMonth: null, taxCode: '8000000002' },
      { id: '2', employeeId: 'A', fromMonth: '2026-01', toMonth: null, taxCode: '8000000002' },
    ], '2027-01', 3);
    expect(rows.every((r) => !r.duplicateTaxCode)).toBe(true);
  });
});

describe('chi phí nhân sự / doanh thu (G24, NT-NS-010)', () => {
  it('tài khoản ở cài đặt: giữ mã số, bỏ trùng, mã sai trả riêng', () => {
    expect(parseAccounts(' 511, 5113;511  x12 ')).toEqual({ accounts: ['511', '5113'], invalid: ['x12'] });
    expect(parseAccounts(null)).toEqual({ accounts: [], invalid: [] });
  });

  it('tình huống 6: chi phí 30.000.000 + 6.000.000; doanh thu Có 500.000.000, giảm trừ 20.000.000 → 480.000.000, tỉ lệ 7,5%', () => {
    const r = staffCostRatio(
      [{ branchCode: 'CN-A', employees: 3, gross: 30_000_000, employerIns: 6_000_000 }],
      [{ branchCode: 'CN-A', amount: 500_000_000 }, { branchCode: 'CN-B', amount: 100_000_000 }],
      [{ branchCode: 'CN-A', amount: 20_000_000 }],
    );
    expect(r.rows).toEqual([
      { branchCode: 'CN-A', employees: 3, gross: 30_000_000, employerIns: 6_000_000, staffCost: 36_000_000, revenue: 500_000_000, deductions: 20_000_000, netRevenue: 480_000_000, ratio: 7.5 },
      { branchCode: 'CN-B', employees: 0, gross: 0, employerIns: 0, staffCost: 0, revenue: 100_000_000, deductions: 0, netRevenue: 100_000_000, ratio: 0 },
    ]);
    expect(r.totals).toEqual({ employees: 3, gross: 30_000_000, employerIns: 6_000_000, staffCost: 36_000_000, netRevenue: 580_000_000, ratio: 6.21 });
  });

  it('tình huống 7: chưa khai tài khoản doanh thu → doanh thu, tỉ lệ trống; doanh thu ≤ 0 không chia', () => {
    const none = staffCostRatio([{ branchCode: 'CN-A', employees: 1, gross: 10_000_000.5, employerIns: 2_150_000 }], null, null);
    expect(none.rows[0]).toMatchObject({ staffCost: 12_150_000.5, revenue: null, deductions: null, netRevenue: null, ratio: null });
    expect(none.totals).toMatchObject({ netRevenue: null, ratio: null });
    const zero = staffCostRatio([{ branchCode: 'CN-A', employees: 1, gross: 1, employerIns: 0 }], [{ branchCode: 'CN-A', amount: 5 }], [{ branchCode: 'CN-A', amount: 5 }]);
    expect(zero.rows[0]).toMatchObject({ netRevenue: 0, ratio: null });
  });
});
