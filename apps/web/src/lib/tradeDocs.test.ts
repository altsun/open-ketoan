// [2026-12-15 11:40 AM Võ Hoàng] NGHIEM-THU — NT-BH-125: màn tính tiền dòng giống máy chủ (neo giá gồm thuế, phiếu / dòng Z không thuế) (đóng góp)
import { describe, expect, it } from 'vitest';
import { emptyDoc, recompute, type TradeLine } from './tradeDocs';

const gia = Math.round((250_000 / 1.08) * 10_000) / 10_000;
const dong = (over: Partial<TradeLine> = {}): TradeLine => ({ lineKey: 'L1', sku: 'VNM', name: 'VNM', unit: 'Hộp', qty: 1, unitPrice: gia, discount: 0, amountBeforeTax: 0, taxCode: 'R08', ...over });

describe('NT-BH-125 — recompute', () => {
  it('250.000 gồm thuế 8% → 231.481 + 18.519 = 250.000 (như máy chủ)', () => {
    const d = recompute({ ...emptyDoc('sale', 'CN01'), lines: [dong()] });
    expect(d.lines[0]).toMatchObject({ amountBeforeTax: 231_481, taxAmount: 18_519 });
    expect(d.totals).toEqual({ beforeTax: 231_481, tax: 18_519, total: 250_000 });
  });
  it('dòng máy chủ đã gắn giaGomThue (đơn giá 250.000 gồm thuế): phiếu Z giữ 250.000; bỏ Z quy lại 231.481 + 18.519', () => {
    const l = dong({ unitPrice: 250_000, giaGomThue: true });
    expect(recompute({ ...emptyDoc('sale', 'CN01'), docNo: 'BH2612000002Z', lines: [l] }).totals).toEqual({ beforeTax: 250_000, tax: 0, total: 250_000 });
    expect(recompute({ ...emptyDoc('sale', 'CN01'), docNo: 'BH2612000002', lines: [l] }).totals).toEqual({ beforeTax: 231_481, tax: 18_519, total: 250_000 });
  });
  it('phiếu số đuôi Z, dòng tích Z: thuế 0, cả tiền vào tiền hàng', () => {
    expect(recompute({ ...emptyDoc('sale', 'CN01'), docNo: 'BH2612000002Z', lines: [dong()] }).totals).toEqual({ beforeTax: 250_000, tax: 0, total: 250_000 });
    expect(recompute({ ...emptyDoc('sale', 'CN01'), lines: [dong(), dong({ lineKey: 'L2', xuatVat: false })] }).totals).toEqual({ beforeTax: 481_481, tax: 18_519, total: 500_000 });
  });
});
