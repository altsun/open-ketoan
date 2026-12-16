// [2026-12-16 02:10 PM Võ Hoàng] NGHIEM-THU — NT-BH-128 (chốt 16/12): dòng có thu tiền không lên hoá đơn — thuế gộp vào doanh thu như phiếu Z của BH10 (đóng góp)
import { describe, expect, it } from 'vitest';
import { gopThueVaoDoanhThu } from '../api/domain/order.js';

const dong = (o: Partial<{ amountBeforeTax: number; taxAmount: number; discount: number; unitQty: number }>) => ({
  lineKey: 'l1', qty: 1, unitQty: 1, unitRatio: 1, unitPrice: 100_000, amountBeforeTax: 100_000, discount: 0, taxAmount: 8_000, ...o,
});

describe('NT-BH-128 — gộp thuế vào doanh thu cho dòng không hoá đơn', () => {
  it('108.000 gồm thuế 8% → doanh thu 108.000, thuế 0', () => {
    expect(gopThueVaoDoanhThu(dong({}))).toMatchObject({ amountBeforeTax: 108_000, taxAmount: 0, unitPrice: 108_000, discount: 0 });
  });
  it('có chiết khấu: chiết khấu quy cùng tỉ lệ, đơn giá × SL − chiết khấu = tiền', () => {
    const r = gopThueVaoDoanhThu(dong({ amountBeforeTax: 90_000, taxAmount: 7_200, discount: 10_000, unitQty: 2 }));
    expect(r).toMatchObject({ amountBeforeTax: 97_200, taxAmount: 0, discount: 10_800 });
    expect(r.unitPrice * 2 - r.discount).toBe(97_200);
  });
  it('dòng thuế 0 (quà 0đ, thuế suất 0) giữ nguyên', () => {
    const l = dong({ amountBeforeTax: 0, taxAmount: 0 });
    expect(gopThueVaoDoanhThu(l)).toBe(l);
  });
});
