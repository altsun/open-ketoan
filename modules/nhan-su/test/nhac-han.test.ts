// [2026-12-17 12:45 PM khanhtd] PHASE-044 — G14 / NT-NS-002: test thuần ngày trả của đợt, mức nhắc, số ngày nhắc của hạn nộp BH (đóng góp)
import { describe, expect, it } from 'vitest';
import { deadlineState } from '../api/domain/bao-hiem.js';
import { LATE_INTEREST_DAYS, checkRounds, payDateOf, periodsToCheck, prevQuarter, remindLevel } from '../api/domain/nhac-han.js';

describe('nhắc hạn (G14, NT-NS-002)', () => {
  it('ngày trả của đợt: cùng tháng / tháng sau; tháng thiếu ngày lấy ngày cuối tháng; tháng 12 sang năm sau', () => {
    expect(payDateOf('2027-01', { payDay: 30, monthOffset: 0 })).toBe('2027-01-30');
    expect(payDateOf('2027-02', { payDay: 30, monthOffset: 0 })).toBe('2027-02-28');
    expect(payDateOf('2028-02', { payDay: 31, monthOffset: 0 })).toBe('2028-02-29');
    expect(payDateOf('2026-12', { payDay: 15, monthOffset: 1 })).toBe('2027-01-15');
    expect(payDateOf('2027-01', { payDay: 31, monthOffset: 1 })).toBe('2027-02-28');
  });

  it('mức nhắc: xa hạn → không nhắc; còn ≤ N ngày → sắp hạn; qua hạn → quá hạn; đợt trả lương chậm từ 15 ngày → phải trả lãi', () => {
    expect(remindLevel('2027-01-30', '2027-01-24', 5)).toEqual({ daysLeft: 6, level: null });
    expect(remindLevel('2027-01-30', '2027-01-25', 5)).toEqual({ daysLeft: 5, level: 'sap-han' });
    expect(remindLevel('2027-01-30', '2027-01-30', 0)).toEqual({ daysLeft: 0, level: 'sap-han' });
    expect(remindLevel('2027-01-15', '2027-01-29', 5, true)).toEqual({ daysLeft: -14, level: 'qua-han' });
    expect(remindLevel('2027-01-15', '2027-01-30', 5, true)).toEqual({ daysLeft: -LATE_INTEREST_DAYS, level: 'tra-lai' });
    expect(remindLevel('2027-01-15', '2027-02-28', 5)).toEqual({ daysLeft: -44, level: 'qua-han' }); // BH / thuế: không có mức trả lãi
  });

  it('hạn nộp BH dùng số ngày nhắc của cài đặt (mặc định 5)', () => {
    expect(deadlineState('2027-01', '2027-01-24', 100).state).toBe('con-han');
    expect(deadlineState('2027-01', '2027-01-26', 100).state).toBe('sap-han');
    expect(deadlineState('2027-01', '2027-01-21', 100, 10).state).toBe('sap-han');
    expect(deadlineState('2027-01', '2027-01-26', 100, 0).state).toBe('con-han');
    expect(deadlineState('2027-01', '2027-02-01', 0, 10).state).toBe('da-nop');
  });

  it('kỳ cần xét, quý trước, kiểm danh sách đợt', () => {
    expect(periodsToCheck('2027-01-26', 2)).toEqual(['2026-11', '2026-12', '2027-01']);
    expect([prevQuarter('2027-Q1'), prevQuarter('2027-Q3')]).toEqual(['2026-Q4', '2027-Q2']);
    const r = { label: 'Đợt', monthOffset: 0 as const, kind: 'salary' as const };
    expect(checkRounds([{ ...r, seq: 1, payDay: 30 }, { ...r, seq: 2, payDay: 15 }])).toEqual([]);
    expect(checkRounds([{ ...r, seq: 1, payDay: 30 }, { ...r, seq: 1, payDay: 32 }]).map((f) => [f.field, f.code]))
      .toEqual([['rounds.1.seq', 'NS_DT_SEQ_DUP'], ['rounds.1.payDay', 'NS_DT_DAY']]);
  });
});
