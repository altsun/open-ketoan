/** PHASE-044 G08 — chỉ tiêu 05/KK-TNCN quý, kiểm trước khi nộp, hạn nộp, chỉ tiêu đổi (cần khai bổ sung). Số tính tay ở chú thích. */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08: test hàm thuần tờ khai 05/KK-TNCN (đóng góp)
import { describe, expect, it } from 'vitest';
import { changedFigures, check05KK, declare05KK, quarterDeadline, quarterOf, type DeclRow, type Figures } from '../api/domain/to-khai.js';

const row = (employeeId: string, period: string, taxable: number, pit: number, o: Partial<DeclRow> = {}): DeclRow => ({
  employeeId, period, taxMethod: 'progressive', taxableIncome: taxable, exemptOt: 0, pit,
  deductions: { self: 11_000_000, dependents: 0, insurance: 0 }, ...o,
});
const ded = (insurance: number) => ({ self: 11_000_000, dependents: 0, insurance });

// A cư trú: 3 tháng × TNCT 20.000.000 (BH 2.100.000, thuế 345.000), thêm đợt thưởng tháng 2 TNCT 5.000.000 thuế 500.000, miễn làm thêm 500.000.
// B cư trú: 3 tháng × 9.000.000 (BH 945.000), không đến mức chịu thuế. C không cư trú: tháng 3, 10.000.000, thuế 20% = 2.000.000.
const rows: DeclRow[] = [
  row('A', '2027-01', 20_000_000, 345_000, { exemptOt: 500_000, deductions: ded(2_100_000) }),
  row('A', '2027-02', 20_000_000, 345_000, { deductions: ded(2_100_000) }),
  row('A', '2027-02', 5_000_000, 500_000),
  row('A', '2027-03', 20_000_000, 345_000, { deductions: ded(2_100_000) }),
  ...['2027-01', '2027-02', '2027-03'].map((p) => row('B', p, 9_000_000, 0, { deductions: ded(945_000) })),
  row('C', '2027-03', 10_000_000, 2_000_000, { taxMethod: 'non_resident', deductions: { self: 0, dependents: 0, insurance: 0 } }),
];

describe('chỉ tiêu 05/KK-TNCN', () => {
  const f = declare05KK(rows);
  it('số người: [15] = 3, [16] cư trú = 2 (A, B), đã khấu trừ [17] = [18] 1 + [19] 1', () => {
    expect([f.c15, f.c16, f.c17, f.c18, f.c19]).toEqual([3, 2, 2, 1, 1]);
  });
  // [2026-12-18 03:13 PM khanhtd] PHASE-044 — Q-QTT-1: [16] chỉ đếm người cư trú có HĐLĐ (chốt 18/12) (đóng góp)
  it('[16] không đếm cộng tác viên cư trú (không HĐLĐ); [15], [18] vẫn đếm', () => {
    const g = declare05KK([...rows, row('D', '2027-02', 5_000_000, 500_000, { taxMethod: 'casual', contractor: true, deductions: { self: 0, dependents: 0, insurance: 0 } })]);
    expect([g.c15, g.c16, g.c18]).toEqual([4, 2, 2]);
  });
  it('thu nhập: [21] = 65tr + 27tr, [22] = 10tr; [24] miễn làm thêm 500.000; [29] chỉ người bị khấu trừ = 65tr + 10tr', () => {
    expect([f.c20, f.c21, f.c22, f.c24]).toEqual([102_000_000, 92_000_000, 10_000_000, 500_000]);
    expect([f.c29, f.c30, f.c31]).toEqual([75_000_000, 65_000_000, 10_000_000]);
  });
  it('[33] = 65tr − BH 6,3tr − giảm trừ 3 tháng 33tr (tháng 2 tính một lần) = 25,7tr; B âm ⇒ 0; [34] = 10tr', () => {
    expect([f.c32, f.c33, f.c34]).toEqual([35_700_000, 25_700_000, 10_000_000]);
  });
  it('thuế: [43] = 3 × 345.000 + 500.000, [44] = 2.000.000, [35] = [42]; [23], [36], [45] = 0', () => {
    expect([f.c35, f.c42, f.c43, f.c44]).toEqual([3_535_000, 3_535_000, 1_535_000, 2_000_000]);
    expect([f.c23, f.c36, f.c45]).toEqual([0, 0, 0]);
  });
  it('quý không phát sinh: mọi chỉ tiêu 0, kiểm không chặn', () => {
    const z = declare05KK([]);
    expect(Object.values(z).every((v) => v === 0)).toBe(true);
    expect(check05KK(z, 0)).toEqual([]);
  });
});

describe('kiểm trước khi nộp', () => {
  const f = declare05KK(rows);
  it('đúng: không chặn; nộp 3335 thiếu chỉ cảnh báo', () => {
    expect(check05KK(f, 3_535_000)).toEqual([]);
    const w = check05KK(f, 3_000_000);
    expect(w.map((x) => [x.code, x.level])).toEqual([['NS_TK_UNPAID', 'warn']]);
  });
  it('[16] > [15], [23] > [20], [42] ≥ [29] / [32] thì chặn', () => {
    const bad: Figures = { ...f, c16: 4, c23: f.c20 + 1, c42: f.c32 };
    expect(check05KK(bad, bad.c42).filter((x) => x.level === 'block').map((x) => x.code)).toEqual(['NS_TK_C16', 'NS_TK_C23', 'NS_TK_C32']);
    expect(check05KK({ ...f, c42: f.c29, c32: f.c29 + 1 }, f.c29).map((x) => x.code)).toEqual(['NS_TK_C29']);
  });
});

describe('hạn nộp, quý, khai bổ sung', () => {
  it('hạn = cuối tháng đầu quý sau', () => {
    expect([quarterDeadline('2027-Q1'), quarterDeadline('2027-Q2'), quarterDeadline('2027-Q4')]).toEqual(['2027-04-30', '2027-07-31', '2028-01-31']);
  });
  it('quý của tháng', () => {
    expect(['2027-01', '2027-03', '2027-04', '2027-12'].map(quarterOf)).toEqual(['2027-Q1', '2027-Q1', '2027-Q2', '2027-Q4']);
  });
  it('chỉ tiêu đổi so với lần nộp gần nhất', () => {
    const f = declare05KK(rows);
    expect(changedFigures(f, null)).toEqual([]);
    expect(changedFigures(f, f)).toEqual([]);
    expect(changedFigures(f, { ...f, c42: 1, c43: 1 })).toEqual(['c42', 'c43']);
  });
});
