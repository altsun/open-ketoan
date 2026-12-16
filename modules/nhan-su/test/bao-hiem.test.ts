/** PHASE-044 G04 / G05 — hàm thuần: hạn nộp BH theo kỳ, chứng từ nộp gộp theo chi nhánh, phân loại D02-LT (phiếu NT-NS-001 bước 7). */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05: test hàm thuần (đóng góp)
import { describe, expect, it } from 'vitest';
import { buildRemitDoc, d02Changes, deadlineState, lastDayOf, shiftPeriod, type Coverage } from '../api/domain/bao-hiem.js';

describe('hạn nộp = cuối tháng của kỳ lương', () => {
  it('ngày cuối tháng, đổi kỳ', () => {
    expect([lastDayOf('2027-01'), lastDayOf('2027-02'), lastDayOf('2028-02')]).toEqual(['2027-01-31', '2027-02-28', '2028-02-29']);
    expect([shiftPeriod('2027-01', -1), shiftPeriod('2026-12', 1)]).toEqual(['2026-12', '2027-01']);
  });
  it.each([
    ['2027-01-20', 4_725_000, 'con-han', 11],
    ['2027-01-26', 4_725_000, 'sap-han', 5],
    ['2027-01-31', 4_725_000, 'sap-han', 0],
    ['2027-02-01', 4_725_000, 'qua-han', -1],
    ['2027-02-10', 0, 'da-nop', -10],
  ])('kỳ 2027-01, ngày %s, còn %d → %s', (today, due, state, daysLeft) => {
    expect(deadlineState('2027-01', today, due)).toEqual({ deadline: '2027-01-31', daysLeft, state });
  });
});

describe('chứng từ nộp gộp của một chi nhánh', () => {
  it('mỗi quỹ có số một dòng, cùng cơ quan nhận; quỹ 0 bỏ', () => {
    const d = buildRemitDoc({
      docKey: 'k', docNo: 'NBH-2027-01-A-1-CN1', branchCode: 'CN1', payDate: '2027-01-25', partnerCode: 'BHXH-A', description: 'Nộp BH kỳ 2027-01',
      lines: [
        { kind: 'bhxh', reasonCode: 'R1', amount: 2_500_000, label: 'BHXH' }, { kind: 'bhyt', reasonCode: 'R2', amount: 450_000, label: 'BHYT' },
        { kind: 'bhtn', reasonCode: 'R3', amount: 0, label: 'BHTN' },
      ],
    });
    expect(d.lines.map((l) => [l.lineKey, l.reasonCode, l.amount, l.partnerCode])).toEqual([['bhxh', 'R1', 2_500_000, 'BHXH-A'], ['bhyt', 'R2', 450_000, 'BHXH-A']]);
    expect([d.docType, d.branchCode, d.totals.total]).toEqual(['manual_journal', 'CN1', 2_950_000]);
  });
});

describe('D02-LT kỳ 2027-02', () => {
  const hd = (start: string, end: string | null, base = 10_000_000, allowance = 0, contractNo = 'HD1'): Coverage => ({ start, end, base, allowance, contractNo });

  it('tăng: hợp đồng đóng BH bắt đầu trong tháng, tháng trước chưa đóng', () => {
    expect(d02Changes('2027-02', [hd('2027-02-10', null)], null, 0)).toEqual([
      { kind: 'tang', reason: 'Hợp đồng có đóng BH bắt đầu trong tháng', from: '2027-02-10', oldWage: null, newWage: 10_000_000, contractNo: 'HD1' },
    ]);
  });
  it('đang đóng từ trước, không đổi gì → không có dòng', () => {
    expect(d02Changes('2027-02', [hd('2026-01-01', null)], null, 0)).toEqual([]);
  });
  it('giảm: nghỉ việc (ngày làm cuối trong tháng) → giảm từ ngày hôm sau', () => {
    expect(d02Changes('2027-02', [hd('2026-01-01', '2027-02-15')], '2027-02-15', 0)).toMatchObject([{ kind: 'giam', reason: 'Nghỉ việc', from: '2027-02-16', oldWage: 10_000_000 }]);
  });
  it('giảm: hết hợp đồng không nối tiếp; nối tiếp thì không giảm', () => {
    expect(d02Changes('2027-02', [hd('2026-03-01', '2027-02-20')], null, 0)).toMatchObject([{ kind: 'giam', reason: 'Hết hợp đồng không nối tiếp', from: '2027-02-21' }]);
    expect(d02Changes('2027-02', [hd('2026-03-01', '2027-02-20'), hd('2027-02-21', null, 10_000_000, 0, 'HD2')], null, 0)).toEqual([]);
  });
  it('giảm: nghỉ không lương / ốm / thai sản từ 14 ngày; 13,5 ngày thì không', () => {
    expect(d02Changes('2027-02', [hd('2026-01-01', null)], null, 14)).toMatchObject([{ kind: 'giam', from: '2027-02-01' }]);
    expect(d02Changes('2027-02', [hd('2026-01-01', null)], null, 13.5)).toEqual([]);
  });
  it('điều chỉnh: mức đóng (lương HĐ + phụ cấp tính BH) khác tháng trước', () => {
    const list = [hd('2026-01-01', '2027-01-31'), hd('2027-02-01', null, 10_000_000, 1_000_000, 'HD2')];
    expect(d02Changes('2027-02', list, null, 0)).toEqual([
      { kind: 'dieu-chinh', reason: 'Đổi mức đóng (lương hợp đồng + phụ cấp tính BH)', from: '2027-02-01', oldWage: 10_000_000, newWage: 11_000_000, contractNo: 'HD2' },
    ]);
  });
  it('không có hợp đồng đóng BH trong tháng → không có dòng', () => {
    expect(d02Changes('2027-02', [hd('2026-01-01', '2027-01-15')], null, 0)).toEqual([]);
  });
});
