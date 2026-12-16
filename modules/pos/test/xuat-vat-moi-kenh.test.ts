// [2026-12-16 12:15 PM Võ Hoàng] NGHIEM-THU — NT-BH-127 (chốt 16/12): bỏ công tắc BH17 "Tách quà Z theo chương trình" — ô Xuất VAT ở BH18 quyết định
//   ở máy bán như BH10 / BH20: quà bỏ tích → bill Z (retagZ, không còn tham số công tắc); hàng bỏ tích → xuatVat: false (ganKhongVatHang) (đóng góp)
import { describe, expect, it } from 'vitest';
import { ganKhongVatHang, khongVatCuaChinhSach, retagZ } from '../api/domain/gift-check.js';
import { dongLenHoaDon } from '../api/domain/order.js';

const cs = new Map([
  ['CT-A', khongVatCuaChinhSach({ noVatItems: ['SUA'], noVatGifts: ['BINH'] })],
  ['CT-CU', khongVatCuaChinhSach({ zGifts: ['CA'] })],
]);

describe('NT-BH-127 — ô Xuất VAT quyết định ở máy bán', () => {
  it('đọc tham số chương trình: noVatGifts + zGifts cũ là quà, noVatItems là hàng', () => {
    expect([...cs.get('CT-A')!.hang]).toEqual(['SUA']);
    expect([...cs.get('CT-A')!.qua]).toEqual(['BINH']);
    expect([...cs.get('CT-CU')!.qua]).toEqual(['CA']);
    expect(khongVatCuaChinhSach(null)).toEqual({ qua: new Set(), hang: new Set() });
  });

  it('quà Core đánh dấu bỏ tích → luôn gắn zBill (không còn công tắc); quà tay / đổi điểm không đụng', () => {
    const lines = [
      { sku: 'BINH', isGift: true, policyRef: { key: 'CT-A' } },
      { sku: 'BINH', isGift: true, policyRef: { key: 'CT-A' }, giftKey: 'tay:x' },
      { sku: 'BINH', isGift: true, policyRef: { key: 'CT-A' }, giftKey: 'lp:1' },
    ];
    const r = retagZ(lines, new Set(['CT-A|BINH']));
    expect(r.changed).toBe(true);
    expect(r.lines.map((l) => (l as { zBill?: boolean }).zBill ?? false)).toEqual([true, false, false]);
    expect(retagZ(lines, null).changed).toBe(false);
  });

  it('hàng bỏ tích theo chương trình của dòng hoặc của đơn → xuatVat: false; quà và hàng khác giữ', () => {
    const r = ganKhongVatHang([
      { sku: 'SUA' }, // hàng mua, không mang chương trình → theo chương trình của đơn
      { sku: 'SUA', policyRef: { key: 'CT-CU' } }, // dòng mang chương trình khác (không bỏ tích hàng)
      { sku: 'BOT' },
      { sku: 'SUA', isGift: true, policyRef: { key: 'CT-A' } }, // quà: do retagZ lo, không gắn xuatVat
    ], cs, ['CT-A']);
    expect(r.changed).toBe(true);
    expect(r.lines.map((l) => (l as { xuatVat?: false }).xuatVat ?? true)).toEqual([false, true, true, true]);
  });

  it('máy bán tự gửi xuatVat bị bỏ; đơn không có chương trình bỏ tích → không đổi gì', () => {
    const r = ganKhongVatHang([{ sku: 'BOT', xuatVat: false as const }], cs, ['CT-A']);
    expect(r.lines[0]).not.toHaveProperty('xuatVat');
    expect(ganKhongVatHang([{ sku: 'SUA' }], new Map(), []).changed).toBe(false);
  });

  it('dongLenHoaDon: mặt hàng lên hoá đơn VÀ không zBill VÀ không bỏ tích Xuất VAT', () => {
    const item = { sendTax: true, declareTax: true };
    expect(dongLenHoaDon({ item, draft: {} })).toBe(true);
    expect(dongLenHoaDon({ item, draft: { xuatVat: false } })).toBe(false);
    expect(dongLenHoaDon({ item, draft: { zBill: true } })).toBe(false);
    expect(dongLenHoaDon({ item: { sendTax: true, declareTax: false }, draft: {} })).toBe(false);
  });
});
