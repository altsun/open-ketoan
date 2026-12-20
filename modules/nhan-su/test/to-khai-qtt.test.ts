/** PHASE-044 G18 — chỉ tiêu tờ khai quyết toán năm 05/QTT-TNCN, kiểm trước khi nộp, [41] chỉ báo, hạn nộp. Số tính tay ở chú thích. */
// [2026-12-18 09:02 PM khanhtd] PHASE-044 — G18 / NT-NS-012: test hàm thuần 05/QTT-TNCN (đóng góp)
import { describe, expect, it } from 'vitest';
import { check05QTT, declare05QTT, quartersOf, smallDue, yearDeadline, type SettledLine } from '../api/domain/to-khai-qtt.js';
import type { DeclRow } from '../api/domain/to-khai.js';

const row = (employeeId: string, period: string, taxable: number, pit: number, o: Partial<DeclRow> = {}): DeclRow => ({
  employeeId, period, taxMethod: 'progressive', taxableIncome: taxable, exemptOt: 0, pit,
  deductions: { self: 15_500_000, dependents: 0, insurance: 0 }, ...o,
});
const months = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`);

// TH1: A, B cư trú 12 tháng (A thuế 100.000 / tháng, B dưới mức chịu thuế), C không cư trú 12 tháng × 10.000.000, thuế 20% = 2.000.000 / tháng.
const rows: DeclRow[] = months.flatMap((m) => [
  row('A', m, 20_000_000, 100_000),
  row('B', m, 8_000_000, 0),
  row('C', m, 10_000_000, 2_000_000, { taxMethod: 'non_resident', deductions: { self: 0, dependents: 0, insurance: 0 } }),
]);

describe('declare05QTT (NT-NS-012 mục 3)', () => {
  it('TH1: [15] = 3, [16] = 2, [17] = [18] + [19] = 1 + 1; [21] = 2; [22] = [23] + [24]; [33] = 1.200.000 + 24.000.000', () => {
    const f = declare05QTT(rows, []);
    expect([f.c15, f.c16, f.c17, f.c18, f.c19, f.c21]).toEqual([3, 2, 2, 1, 1, 2]);
    expect([f.c22, f.c23, f.c24]).toEqual([456_000_000, 336_000_000, 120_000_000]);
    expect([f.c30, f.c31, f.c32]).toEqual([360_000_000, 240_000_000, 120_000_000]);
    expect([f.c33, f.c34, f.c35]).toEqual([25_200_000, 1_200_000, 24_000_000]);
    expect([f.c20, f.c25, f.c26, f.c36, f.c39, f.c41, f.c42, f.c43]).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('cộng tác viên chỉ ở [15], không ở [16]', () => {
    const f = declare05QTT([...rows, row('D', '2027-05', 3_000_000, 0, { contractor: true })], []);
    expect([f.c15, f.c16]).toEqual([4, 2]);
  });
  it('TH3: mục II từ quyết toán: [37] = 2, [38] = 2.400.000, [40] = 2.430.000 ⇒ [44] = 30.000; thừa thì [45]', () => {
    const s: SettledLine[] = [
      { employeeId: 'A', withheld: 1_200_000, annualTax: 1_250_000, diff: 50_000 },
      { employeeId: 'E', withheld: 1_200_000, annualTax: 1_180_000, diff: -20_000 },
    ];
    const f = declare05QTT(rows, s);
    expect([f.c37, f.c38, f.c40, f.c44, f.c45]).toEqual([2, 2_400_000, 2_430_000, 30_000, 0]);
    const g = declare05QTT(rows, [{ employeeId: 'E', withheld: 1_200_000, annualTax: 1_000_000, diff: -200_000 }]);
    expect([g.c44, g.c45]).toEqual([0, 200_000]);
  });
  it('[41] chỉ báo: dòng còn phải nộp 1 … 50.000 đ', () => {
    expect(smallDue([
      { employeeId: 'A', withheld: 0, annualTax: 0, diff: 50_000 },
      { employeeId: 'B', withheld: 0, annualTax: 0, diff: 50_001 },
      { employeeId: 'C', withheld: 0, annualTax: 0, diff: -10_000 },
      { employeeId: 'D', withheld: 0, annualTax: 0, diff: 1 },
    ])).toEqual({ people: 2, amount: 50_001 });
  });
});

describe('check05QTT (NT-NS-012 mục 4)', () => {
  const f = declare05QTT(rows, []);
  const ok = quartersOf(2027).map((period) => ({ period, declared: 6_300_000, now: 6_300_000 }));
  it('đủ bốn quý khớp → không phát hiện', () => {
    expect(check05QTT(f, ok, 0)).toEqual([]);
  });
  it('TH2: quý lệch / chưa nộp → cảnh báo, nêu đúng quý', () => {
    const q = [...ok]; q[1] = { period: '2027-Q2', declared: 6_000_000, now: 6_300_000 }; q[3] = { period: '2027-Q4', declared: null, now: 6_300_000 };
    const r = check05QTT(f, q, 0);
    expect(r.map((x) => [x.code, x.level])).toEqual([['NS_QTT_QUARTER_DIFF', 'warn'], ['NS_QTT_QUARTER_MISSING', 'warn']]);
    expect(r[0]!.title).toContain('2027-Q2');
  });
  it('có người uỷ quyền mà chưa có quyết toán đã ghi sổ → cảnh báo; [16] > [15] chặn', () => {
    expect(check05QTT(f, ok, 2).map((x) => x.code)).toEqual(['NS_QTT_NO_SETTLEMENT']);
    expect(check05QTT({ ...f, c16: 9 }, ok, 0).map((x) => [x.code, x.level])).toEqual([['NS_QTT_C16', 'block']]);
  });
  it('hạn nộp cuối tháng 3 năm sau; bốn quý của năm', () => {
    expect(yearDeadline(2026)).toBe('2027-03-31');
    expect(quartersOf(2027)).toEqual(['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4']);
  });
});
