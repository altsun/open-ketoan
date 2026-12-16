// [2026-12-16 11:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P2: hàm thuần điểm trên phiếu bán — dòng quà đổi điểm, voucher đổi điểm, phiếu 5211 (đóng góp)
import { describe, expect, it } from 'vitest';
import { apVoucherDiem, diemNetTra, dongQuaDiem, goVoucherDiem, phieuVoucherDiem, quaDiemThieu, type PhanThuong } from '../api/diem.js';
import { computeDoc, type Body, type CatalogItem } from '../api/domain/doc.js';

const qua: PhanThuong = { index: 'lp_4_qua1', kind: 'gift', points: 50, name: 'Quà', sku: 'QUA', quantity: 1 };
const vc: PhanThuong = { index: 'lp_3_vc50k', kind: 'voucher', points: 100, name: 'VC' };
const body = (): Body => ({
  lines: [
    { lineKey: 'L1', sku: 'A', name: 'A', unit: 'Lon', qty: 1, unitPrice: 300_926, discount: 0, amountBeforeTax: 300_926, taxCode: 'R08', taxAmount: 24_074, isGift: false },
    { lineKey: 'G', sku: 'QUA', name: 'Q', unit: 'Hộp', qty: 1, unitPrice: 0, discount: 0, amountBeforeTax: 0, taxCode: 'R08', taxAmount: 0, isGift: true, loyaltyReward: 'lp_4_qua1' },
  ],
  payments: [], totals: { beforeTax: 300_926, tax: 24_074, total: 325_000 },
});

describe('NT-BH-130 P2 — điểm trên phiếu bán', () => {
  it('dòng quà đổi điểm: thêm khi thiếu, bỏ khi phần thưởng đã bỏ, giữ dòng khác', () => {
    const add = dongQuaDiem([{ lineKey: 'L1', sku: 'A', qty: 1 }], [qua, vc]);
    expect(add).toEqual([{ lineKey: 'L1', sku: 'A', qty: 1 }, expect.objectContaining({ lineKey: 'lp-lp_4_qua1', sku: 'QUA', qty: 1, isGift: true, loyaltyReward: 'lp_4_qua1' })]);
    expect(dongQuaDiem(add, [vc])).toEqual([{ lineKey: 'L1', sku: 'A', qty: 1 }]);
  });
  it('lúc duyệt: thiếu dòng quà của phần thưởng → nêu tên', () => {
    expect(quaDiemThieu(body().lines, [qua])).toEqual([]);
    expect(quaDiemThieu(body().lines.slice(0, 1), [qua])).toEqual(['Quà (QUA × 1)']);
  });
  it('voucher đổi điểm 50.000 trên dòng 325.000 thuế 8%: khách trả 275.000, chưa thuế giảm 46.296; gỡ thì về như cũ', () => {
    const r = apVoucherDiem(body(), 50_000, new Map([['R08', 8]]));
    expect(r).toMatchObject({ used: 50_000, net: 46_296 });
    expect(r.body.totals.total).toBe(275_000);
    expect(r.body.lines[0]).toMatchObject({ amountBeforeTax: 254_630, taxAmount: 20_370, discount: 46_296, diemNet: 46_296 });
    expect(goVoucherDiem({ ...r.body, loyalty: { voucher: 'X', applied: { rewards: [] } } })).toMatchObject({ totals: { total: 325_000 }, loyalty: { voucher: 'X' } });
    expect(apVoucherDiem(body(), 999_999, new Map([['R08', 8]])).used).toBe(325_000);
  });
  it('phiếu trả: phần voucher theo tỉ lệ SL; phiếu kế toán 5211 / đảo', () => {
    expect(diemNetTra([{ lineKey: 'L1', qty: 4, diemNet: 46_296 }], [{ originalLineKey: 'L1', qty: 1 }])).toBe(11_574);
    const m = { docId: 'd', branchCode: 'CN01', docNo: 'BH1', docDate: '2026-12-16', version: 2, partnerCode: 'KH' };
    expect(phieuVoucherDiem(m, 46_296, false, 'TGS50-1')).toMatchObject({ docKey: 'phieu-ban:d:voucher-diem:v2', lines: [{ reasonCode: 'POS-VOUCHER-DIEM', amount: 46_296, partnerCode: 'KH' }] });
    expect(phieuVoucherDiem(m, 100, true, 'X')).toMatchObject({ docKey: 'phieu-ban:d:voucher-diem-tra:v2', lines: [{ reasonCode: 'POS-VOUCHER-DIEM-TRA' }] });
  });
  it('Lập điều chỉnh: dòng chép từ phiếu đã áp voucher đổi điểm → chiết khấu về trước voucher (không trừ hai lần)', () => {
    const catalog = new Map<string, CatalogItem>([['A', { sku: 'A', name: 'A', unit: 'Lon', taxCode: 'R08', itemId: null }]]);
    const { body: b } = computeDoc({ docDate: '2026-12-16', branchCode: 'CN01', lines: [{ lineKey: 'L1', sku: 'A', qty: 1, unitPrice: 300_926, discount: 46_296, beforeDiem: { discount: 0 } } as never] },
      { catalog, taxRates: new Map([['R08', 8]]), methods: new Set(), partner: null });
    expect(b.totals.total).toBe(325_000);
  });
});
