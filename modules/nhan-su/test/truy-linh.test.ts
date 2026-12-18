// [2026-12-17 11:14 AM khanhtd] PHASE-044 — G17 (NT-NS-003): truy lĩnh / truy thu, truy đóng BH theo bảng gốc — số tính tay (đóng góp)
import { describe, expect, it } from 'vitest';
import { computePay, type PayInput, type PayParams } from '../api/domain/luong.js';
import { adjustmentItems, backInsurance, checkAdjustments, insDeltaByPeriod, type Adjustment, type OriginIns } from '../api/domain/truy-linh.js';

const P: PayParams = {
  hoursPerDay: 8, otRatePct: { weekday: 150, weekend: 200, holiday: 300 }, nightPct: 30, otNightPct: 20, otMonthCap: 40, otYearCap: 200,
  ins: { bhxhEmp: 8, bhytEmp: 1.5, bhtnEmp: 1, bhxhCo: 17.5, bhytCo: 3, bhtnCo: 1, kpcdCo: 2 },
  baseRef: 2_530_000, capBhxhFactor: 20, capBhtnFactor: 20, minWage: 5_310_000, noContribDays: 14,
  unionFee: { pct: 1, capPctOfBaseRef: 10 },
  pit: {
    brackets: [{ upTo: 10_000_000, ratePct: 5 }, { upTo: 30_000_000, ratePct: 10 }, { upTo: null, ratePct: 20 }],
    selfDeduction: 15_500_000, dependentDeduction: 6_200_000, otExemptFull: false, mealExemptMax: null,
    nonResidentPct: 20, casualPct: 10, casualThreshold: 5_000_000,
  },
  recoveryMaxPct: 30,
};
const base: PayInput = {
  baseSalary: 10_000_000, insAllowance: 0, standardDays: 26, paidDays: 26, unpaidDays: 0, otHours: {}, nightHours: 0, otNightHours: 0,
  items: [], unionMember: false, dependents: 0, advance: 0, recovery: 0, otherDeductions: 0,
};
const origin: OriginIns = {
  period: '2027-01', bhxhSal: 10_000_000, bhtnSal: 10_000_000, contributes: true, ins: P.ins,
  capBhxh: P.capBhxhFactor * P.baseRef, capBhtn: P.capBhtnFactor * P.minWage,
};
const adj = (x: Partial<Adjustment>): Adjustment => ({ originPeriod: '2027-01', amount: 1_000_000, reason: 'thiếu 2 công', insBase: false, ...x });

describe('G17 — khoản truy lĩnh / truy thu', () => {
  it('dương = TRUY_LINH, âm = TRUY_THU, chịu thuế, nhãn ghi kỳ gốc và lý do', () => {
    expect(adjustmentItems([adj({}), adj({ amount: -200_000, reason: 'trả thừa phụ cấp' })])).toEqual([
      { code: 'TRUY_LINH', label: 'Truy lĩnh kỳ 01/2027: thiếu 2 công', amount: 1_000_000, tax: 'taxable' },
      { code: 'TRUY_THU', label: 'Truy thu kỳ 01/2027: trả thừa phụ cấp', amount: -200_000, tax: 'taxable' },
    ]);
  });
  it('kiểm: kỳ gốc phải trước kỳ đang làm, đã khoá; số khác 0; có lý do; truy thu không giảm lương đóng BH', () => {
    const locked = new Set(['2027-01']);
    const codes = (l: Adjustment[]) => checkAdjustments('2027-02', l, locked).map((f) => `${f.code}@${f.field}`);
    expect(codes([adj({})])).toEqual([]);
    expect(codes([adj({ originPeriod: '2027-02' })])).toEqual(['NS_TL_ORIGIN_PERIOD@adjustments.0.originPeriod']);
    expect(codes([adj({ originPeriod: '2026-12' })])).toEqual(['NS_TL_ORIGIN_OPEN@adjustments.0.originPeriod']);
    expect(codes([adj({ amount: 0, reason: ' ' })])).toEqual(['NS_TL_AMOUNT@adjustments.0.amount', 'NS_TL_REASON@adjustments.0.reason']);
    expect(codes([adj({}), adj({ amount: -1, insBase: true })])).toEqual(['NS_TL_INS_NEGATIVE@adjustments.1.insBase']);
  });
});

describe('G17 — truy đóng BH theo bảng gốc', () => {
  it('lương đóng 10.000.000 dưới trần, tăng 1.000.000: NLĐ 105.000, DN 235.000; D02 10.000.000 → 11.000.000', () => {
    expect(backInsurance(origin, 1_000_000)).toEqual({
      period: '2027-01', oldWage: 10_000_000, newWage: 11_000_000,
      employee: { bhxh: 80_000, bhyt: 15_000, bhtn: 10_000 }, employer: { bhxh: 175_000, bhyt: 30_000, bhtn: 10_000, kpcd: 20_000 },
    });
  });
  it('gần trần BHXH 50.600.000: chỉ truy đóng BHXH / BHYT phần tới trần, BHTN theo trần riêng', () => {
    const b = backInsurance({ ...origin, bhxhSal: 50_000_000, bhtnSal: 50_000_000 }, 1_000_000)!;
    expect(b.newWage).toBe(50_600_000);
    expect(b.employee).toEqual({ bhxh: 48_000, bhyt: 9_000, bhtn: 10_000 });
  });
  it('đã chạm trần cả hai / kỳ gốc không đóng BH → không truy đóng', () => {
    expect(backInsurance({ ...origin, bhxhSal: 50_600_000, bhtnSal: 106_200_000 }, 1_000_000)).toBeNull();
    expect(backInsurance({ ...origin, contributes: false }, 1_000_000)).toBeNull();
  });
  it('nhiều dòng cùng kỳ gộp phần tăng; dòng không đánh dấu BH / truy thu không tính', () => {
    expect([...insDeltaByPeriod([adj({ insBase: true }), adj({ insBase: true, amount: 500_000 }), adj({}), adj({ originPeriod: '2026-12', insBase: true, amount: -1 })])])
      .toEqual([['2027-01', 1_500_000]]);
  });
});

describe('G17 — bảng kỳ chi trả', () => {
  it('truy lĩnh 1.000.000 có truy đóng: thu nhập 11.000.000, BH NLĐ 1.155.000, thực lĩnh 9.845.000, sổ cân', () => {
    const b = backInsurance(origin, 1_000_000)!;
    const x = computePay({ ...base, items: adjustmentItems([adj({ insBase: true })]), backIns: [b] }, P);
    expect(x.gross).toBe(11_000_000);
    expect(x.employeeIns).toEqual({ bhxh: 880_000, bhyt: 165_000, bhtn: 110_000, total: 1_155_000 });
    expect(x.employerIns.total).toBe(2_350_000 + 235_000);
    expect(x.net).toBe(x.gross - x.employeeIns.total - x.unionFee - x.pit);
    expect(x.net).toBe(9_845_000);
    expect(x.backIns).toEqual([b]);
    expect(x.insSalary.bhxh).toBe(10_000_000); // lương đóng của kỳ này không đổi
  });
  it('truy thu 5.000.000 trên thu nhập 10.000.000: cảnh báo vượt 30%, vẫn tính', () => {
    const x = computePay({ ...base, items: adjustmentItems([adj({ amount: -5_000_000 })]) }, P);
    expect(x.gross).toBe(5_000_000);
    expect(x.findings.map((f) => `${f.code}:${f.level}`)).toEqual(['NS_LUONG_TRUY_THU_CAP:warn', 'NS_LUONG_NET_BELOW_MIN:warn']);
    expect(x.net).toBe(3_950_000);
  });
  it('truy thu làm thực lĩnh âm → chặn', () => {
    const x = computePay({ ...base, items: adjustmentItems([adj({ amount: -9_500_000 })]) }, P);
    expect(x.findings.filter((f) => f.level === 'block').map((f) => f.code)).toEqual(['NS_LUONG_NET_NEGATIVE']);
  });
});
