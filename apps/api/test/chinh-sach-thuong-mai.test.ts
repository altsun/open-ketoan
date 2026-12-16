// [2026-12-15 Nguyễn Văn Thủy] CSTM — test phần tính chính sách thương mại NCC (tài liệu 59) (đóng góp)
import { describe, expect, it } from 'vitest';
import { countCartons, csOf, diffOf, displayResult, freightResult, ktOf, offsetDate, payoutPct, proposeEntries, rateTotal, valueChain, type Policy } from '@bizcity/mua-hang-domain';

const p = (kind: Policy['kind'], rule: Record<string, unknown> = {}) => ({ kind, rule });

describe('Loại CS, bản chất KT', () => {
  it('kind cũ quy về loại CS + KT mặc định; rule.kt đổi được', () => {
    expect(csOf(p('trade_discount'))).toBe('CS01');
    expect(ktOf(p('payment_discount'))).toBe('KT02');
    expect(ktOf(p('period_rebate', { kt: 'KT05' }))).toBe('KT05');
    expect(csOf(p('trade_support', { cs: 'CS09' }))).toBe('CS09');
    expect(ktOf(p('trade_support', { cs: 'CS09' }))).toBe('KT03');
    expect(ktOf(p('trade_support', { cs: 'CS14', kt: 'KT03' }))).toBe('KT03');
  });
});

describe('Trưng bày', () => {
  const rule = { amount: 540000, scoring: true };
  it('điểm → % thưởng theo bậc 100 / 90 / 80', () => {
    expect([100, 95, 90, 85, 80, 79].map((s) => payoutPct(s))).toEqual([100, 90, 90, 50, 50, 0]);
    expect(payoutPct(null)).toBeNull();
  });
  it('thiếu ảnh = thiếu dữ liệu (không phải 0); đủ ảnh chưa duyệt = chờ duyệt; duyệt 92 điểm = 486.000', () => {
    expect(displayResult(rule, { photos: { front: 'x', overview: 'x' } })).toEqual({ status: 'missing', pct: null, expected: null });
    expect(displayResult(rule, { photos: { front: 'x', overview: 'x', detail: 'x' }, score: 92 }).status).toBe('pending');
    expect(displayResult(rule, { photos: { front: 'x', overview: 'x', detail: 'x' }, score: 92, approved: true })).toEqual({ status: 'passed', pct: 90, expected: 486000 });
    expect(displayResult(rule, { photos: { front: 'x', overview: 'x', detail: 'x' }, score: 100, late: true }).status).toBe('failed');
  });
});

describe('Vận chuyển', () => {
  const units = { A: [{ unit: 'Lon', ratio: 1 }, { unit: 'Thùng', ratio: 12 }], B: [{ unit: 'Thùng', ratio: 1 }] };
  it('quy về thùng, trừ hàng khuyến mại; 104 thùng − 6 KM = 98 → thiếu 2', () => {
    const c = countCartons([{ sku: 'A', unit: 'Lon', qty: 1200, lineType: 'buy' }, { sku: 'B', unit: 'Thùng', qty: 4, lineType: 'buy' }, { sku: 'B', unit: 'Thùng', qty: 6, lineType: 'gift_seller' }], units, { unit: 'Thùng', excludePromo: true });
    expect(c).toEqual({ total: 110, promo: 6, counted: 104, unknown: [] });
    const c2 = countCartons([{ sku: 'A', unit: 'Lon', qty: 1176, lineType: 'buy' }, { sku: 'B', unit: 'Thùng', qty: 6, lineType: 'gift_seller' }], units, { unit: 'Thùng', excludePromo: true });
    expect(freightResult({ threshold: 100 }, c2.counted)).toEqual({ reached: false, missing: 2, support: 0 });
    expect(freightResult({ threshold: 100 }, 110)).toEqual({ reached: true, missing: 0, support: null });
    expect(freightResult({ threshold: 100, freightRate: 5000 }, 110).support).toBe(550000);
  });
  it('mã không có ĐVT thùng → báo không quy đổi được', () => {
    expect(countCartons([{ sku: 'C', unit: 'Hộp', qty: 5, lineType: 'buy' }], units).unknown).toEqual(['C']);
  });
});

describe('Đối soát, thanh toán, định khoản', () => {
  it('sản lượng × mức; thiếu một dòng = chưa đủ dữ liệu', () => {
    expect(rateTotal([{ rate: 3000 }, { rate: 5000 }, { rate: 1000 }], [1200, 800, 800])).toBe(8400000);
    expect(rateTotal([{ rate: 3000 }], [null])).toBeNull();
  });
  it('chênh lệch null khi NCC chưa báo', () => {
    expect(diffOf(10000000, 5000000)).toBe(5000000);
    expect(diffOf(10000000, null)).toBeNull();
  });
  it('hoá đơn trước ngày 13 → cấn trừ 16 cùng tháng; từ ngày 13 → tháng sau', () => {
    expect(offsetDate('2026-12-11')).toBe('2026-12-16');
    expect(offsetDate('2026-12-14')).toBe('2027-01-16');
  });
  it('định khoản đề xuất theo bản chất; KT07 / KT00 không bút toán', () => {
    expect(proposeEntries('KT03', 10000000, { vatRate: 10 }).map((e) => `${e.debit}/${e.credit}:${e.amount}`)).toEqual(['131/511:10000000', '131/3331:1000000']);
    expect(proposeEntries('KT01', 5000000, { soldRatio: 0.4 }).map((e) => `${e.debit}/${e.credit}:${e.amount}`)).toEqual(['331/156:3000000', '331/632:2000000']);
    expect(proposeEntries('KT07', 1)).toEqual([]);
    expect(proposeEntries('KT00', 1)).toEqual([]);
  });
  it('chuỗi giá trị: còn phải thu = đã ghi − đã tất toán', () => {
    expect(valueChain([{ expected: 10, confirmed: 5, recognized: 5, settled: 2 }, { expected: null, confirmed: null, recognized: 0, settled: 0 }]))
      .toEqual({ expected: 10, confirmed: 5, diff: 5, recognized: 5, settled: 2, outstanding: 3 });
  });
});
