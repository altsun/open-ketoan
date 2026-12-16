// [2026-12-16 11:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P2: bản chụp đơn cho bộ tính điểm từ phiếu bán BH10 (đóng góp)
import { describe, expect, it } from 'vitest';
import { refOf, snapOf } from '../api/subscribers/phieu-ban-doc.js';

describe('NT-BH-130 P2 — phiếu bán → bộ tính điểm', () => {
  it('chứng từ điểm theo phiên bản sổ; bản chụp: khách theo mã, dòng gồm thuế, quà đánh dấu, phí ship', () => {
    expect(refOf('d1', 2)).toBe('phieu-ban:d1:v2');
    const s = snapOf('phieu-ban:d1:v2', { docNo: 'BH1', docDate: '2026-12-16', totals: { total: 1_300_000 },
      lines: [{ sku: 'A', qty: 4, amountBeforeTax: 1_203_704, taxAmount: 96_296 }, { sku: 'Q', qty: 1, isGift: true }] }, 'KH1', 'SHIP');
    expect(s).toMatchObject({ id: 'phieu-ban:d1:v2', code: 'BH1', status: 'completed', total: 1_300_000, customer: { id: 'KH1' }, delivery: { feeSku: 'SHIP' } });
    expect(s.lines).toEqual([
      { sku: 'A', unitQty: 4, unitRatio: 1, isGift: false, amount: 1_203_704, taxAmount: 96_296 },
      { sku: 'Q', unitQty: 1, unitRatio: 1, isGift: true, amount: 0, taxAmount: 0 },
    ]);
    expect(s.createdAt.slice(0, 10)).toBe('2026-12-16');
  });
});
