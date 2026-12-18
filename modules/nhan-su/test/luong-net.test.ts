/** PHASE-044 G20 (NT-NS-014) — hợp đồng lương net: quy đổi net → gross bằng chính bộ tính. Số tính tay ở chú thích từng ca (thư viện 2026). */
// [2026-12-18 03:21 PM khanhtd] PHASE-044 — G20: test quy đổi net → gross (đóng góp)
import { describe, expect, it } from 'vitest';
import { GROSS_UP_CODE, GROSS_UP_LABEL, computePay, grossUpNet, type PayInput, type PayParams } from '../api/domain/luong.js';

const P: PayParams = {
  hoursPerDay: 8,
  otRatePct: { weekday: 150, weekend: 200, holiday: 300 },
  nightPct: 30, otNightPct: 20, otMonthCap: 40, otYearCap: 200,
  ins: { bhxhEmp: 8, bhytEmp: 1.5, bhtnEmp: 1, bhxhCo: 17.5, bhytCo: 3, bhtnCo: 1, kpcdCo: 2 },
  baseRef: 2_530_000, capBhxhFactor: 20, capBhtnFactor: 20, minWage: 5_310_000, noContribDays: 14,
  unionFee: { pct: 1, capPctOfBaseRef: 10 },
  pit: {
    brackets: [
      { upTo: 10_000_000, ratePct: 5 }, { upTo: 30_000_000, ratePct: 10 }, { upTo: 60_000_000, ratePct: 20 },
      { upTo: 100_000_000, ratePct: 30 }, { upTo: null, ratePct: 35 },
    ],
    selfDeduction: 15_500_000, dependentDeduction: 6_200_000, otExemptFull: false, mealExemptMax: 730_000,
    nonResidentPct: 20, casualPct: 10, casualThreshold: 5_000_000,
  },
  recoveryMaxPct: 30,
};

const netIn = (baseSalary: number, insSalary: number, o: Partial<PayInput> = {}): PayInput => ({
  baseSalary, insAllowance: 0, insSalary, standardDays: 26, paidDays: 26, unpaidDays: 0, otHours: {}, nightHours: 0, otNightHours: 0,
  items: [], unionMember: false, dependents: 0, advance: 0, recovery: 0, otherDeductions: 0, ...o,
});
const run = (i: PayInput) => grossUpNet((gu) => computePay(gu > 0 ? { ...i, items: [...i.items, { code: GROSS_UP_CODE, label: GROSS_UP_LABEL, amount: gu, tax: 'taxable' }] } : i, P));

describe('PHASE-044 G20 — lương net → gross', () => {
  it('net 20.000.000, lương đóng BH 10.000.000, 0 NPT: BH 1.050.000; A − 5%A = 4.500.000 ⇒ A = 4.736.842, thuế 236.842, gross 21.286.842', () => {
    const g = run(netIn(20_000_000, 10_000_000));
    expect([g.target, g.grossUp, g.result.gross, g.result.employeeIns.total, g.result.pit, g.result.net]).toEqual([20_000_000, 1_286_842, 21_286_842, 1_050_000, 236_842, 20_000_000]);
    expect(g.result.insSalary.bhxh).toBe(10_000_000);
  });
  it('net 40.000.000, lương đóng BH 30.000.000: bậc 2 — A = 26.666.667, thuế 2.166.667, gross 45.316.667; thực nhận đúng net', () => {
    const g = run(netIn(40_000_000, 30_000_000));
    expect([g.result.gross, g.result.employeeIns.total, g.result.pit, g.result.net]).toEqual([45_316_667, 3_150_000, 2_166_667, 40_000_000]);
  });
  it('thêm 1 người phụ thuộc thì gross nhỏ hơn (thuế giảm)', () => {
    expect(run(netIn(40_000_000, 30_000_000, { dependents: 1 })).result.gross).toBeLessThan(45_316_667);
  });
  it('net thấp, không đến mức chịu thuế: gross = net + BH người lao động (12.000.000 + 1.260.000)', () => {
    const g = run(netIn(12_000_000, 12_000_000));
    expect([g.result.gross, g.result.pit, g.result.net]).toEqual([13_260_000, 0, 12_000_000]);
  });
  it('nửa tháng công: phần net = 20.000.000 × 13 / 26 = 10.000.000, gross = 10.000.000 + 1.050.000', () => {
    const g = run(netIn(20_000_000, 10_000_000, { paidDays: 13, unpaidDays: 13 }));
    expect([g.target, g.result.gross, g.result.net]).toEqual([10_000_000, 11_050_000, 10_000_000]);
  });
  it('không cư trú, không đóng BH, net 10.000.000: G − 20%G = 10.000.000 ⇒ gross 12.500.000, thuế 2.500.000', () => {
    const g = run(netIn(10_000_000, 0, { insured: false, taxMethod: 'non_resident' }));
    expect([g.result.gross, g.result.pit, g.result.net]).toEqual([12_500_000, 2_500_000, 10_000_000]);
  });
  it('làm thêm, thưởng của người lương net cũng là số net (Q-G20-3): thực nhận = lương + thưởng', () => {
    const g = run(netIn(20_000_000, 10_000_000, { items: [{ code: 'THUONG', label: 'Thưởng', amount: 2_000_000, tax: 'taxable' }] }));
    expect([g.target, g.result.net]).toEqual([22_000_000, 22_000_000]);
  });
  it('đoàn phí vẫn trừ sau quy đổi (không gross-up): thực lĩnh = net − đoàn phí', () => {
    const g = run(netIn(20_000_000, 10_000_000, { unionMember: true }));
    expect(g.result.net).toBe(20_000_000 - g.result.unionFee);
    expect(g.result.unionFee).toBe(100_000);
  });
  it('dòng thu nhập "DN chịu thay" có mã ổn định và chịu thuế', () => {
    const line = run(netIn(20_000_000, 10_000_000)).result.earnings.find((l) => l.code === GROSS_UP_CODE);
    expect([line?.amount, line?.tax]).toEqual([1_286_842, 'taxable']);
  });
});
