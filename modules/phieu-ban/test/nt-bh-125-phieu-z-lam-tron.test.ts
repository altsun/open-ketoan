// [2026-12-15 11:40 AM Võ Hoàng] NGHIEM-THU — NT-BH-125: tiền dòng neo giá gồm thuế (hết lệch 1 đồng), phiếu / dòng Z không thuế (đóng góp)
/**
 * Phiếu docs/nghiem-thu/ban-hang/NT-BH-125-phieu-z-doanh-thu-lam-tron-lo-het-han.md.
 *   T1  giá bán 250.000 gồm thuế 8% → đơn giá chưa thuế 231.481,4815 (màn gửi 4 số lẻ) → 231.481 + 18.519 = 250.000 (trước đây 249.999).
 *   T2  giá chưa thuế chẵn (bán buôn gõ giá chưa thuế) → số như cũ.
 *   T3  phiếu số đuôi Z: thuế 0, cả 250.000 vào tiền hàng (doanh thu) — sổ không có dòng 33311.
 *   T4  dòng tích Z của phiếu chính (trước khi tách) cũng thuế 0; dòng thường vẫn có thuế.
 *   T5  voucher trên phiếu: thuế sau voucher = gồm thuế − chưa thuế (tổng = tổng trước − tiền voucher); phiếu Z chia voucher không tách thuế.
 */
import { describe, expect, it } from 'vitest';
import { computeDoc, tienDong, toLedgerDoc, type CatalogItem, type DocInput } from '../api/domain/doc.js';
import { applyVouchers, type VoucherBody } from '../api/domain/voucher.js';

const catalog = new Map<string, CatalogItem>([['VNM', { sku: 'VNM', name: 'VNM Dielac Mama Gold', unit: 'Hộp', taxCode: 'R08', itemId: null }]]);
const ctx = { catalog, taxRates: new Map([['R08', 8]]), methods: new Set(['TM']), partner: { code: 'KH01', name: 'Kiên', taxCode: null } };
const gia = 250_000 / 1.08; // màn quy giá gồm thuế ra chưa thuế, giữ 4 số lẻ
const input = (over: Partial<DocInput> = {}): DocInput => ({
  docDate: '2026-12-15', branchCode: 'CN01', partner: { code: 'KH01' },
  lines: [{ lineKey: 'L1', sku: 'VNM', qty: 1, unitPrice: Math.round(gia * 10_000) / 10_000 }], ...over,
});

describe('NT-BH-125 — tiền dòng phiếu bán', () => {
  it('T1: 250.000 gồm thuế 8% → 231.481 + 18.519 = 250.000 (hết lệch 1 đồng)', () => {
    const { body, problems } = computeDoc(input(), ctx);
    expect(problems).toEqual([]);
    expect(body.lines[0]).toMatchObject({ unitPrice: 231_481.4815, amountBeforeTax: 231_481, taxAmount: 18_519 });
    expect(body.totals).toEqual({ beforeTax: 231_481, tax: 18_519, total: 250_000 });
  });

  it('T2: giá chưa thuế chẵn → như cũ (2 × 300.000 − 10.000 → 590.000 + 47.200)', () => {
    const { body } = computeDoc(input({ lines: [{ lineKey: 'L1', sku: 'VNM', qty: 2, unitPrice: 300_000, discount: 10_000 }] }), ctx);
    expect(body.totals).toEqual({ beforeTax: 590_000, tax: 47_200, total: 637_200 });
    expect(tienDong(1_234_567, 10, false)).toEqual({ amountBeforeTax: 1_234_567, taxAmount: 123_457 });
  });

  it('T3: phiếu số đuôi Z → thuế 0, cả tiền vào doanh thu; chứng từ nộp sổ không mang thuế', () => {
    const { body } = computeDoc(input({ docNo: 'BH2612000002Z', payments: [{ methodCode: 'TM', amount: 250_000 }] }), ctx);
    expect(body.lines[0]).toMatchObject({ unitPrice: 250_000, giaGomThue: true, amountBeforeTax: 250_000, taxAmount: 0, taxCode: 'R08' });
    expect(body.totals).toEqual({ beforeTax: 250_000, tax: 0, total: 250_000 });
    const doc = toLedgerDoc({ docId: 'd1', kind: 'sale', branchCode: 'CN01', docNo: 'BH2612000002Z', docDate: '2026-12-15', body, version: 1, catalog });
    expect(doc.lines.map((l) => [l.amountBeforeTax, l.taxAmount])).toEqual([[250_000, 0]]);
    expect(doc.totals).toMatchObject({ beforeTax: 250_000, tax: 0, total: 250_000 });
  });

  it('T3b: lưu lại phiếu Z nhiều lần không nhân thuế chồng; bỏ tích Z (phiếu thường) → đơn giá về chưa thuế, tách thuế lại', () => {
    const lan1 = computeDoc(input({ docNo: 'BH2612000002Z' }), ctx).body;
    const lan2 = computeDoc(input({ docNo: 'BH2612000002Z', lines: lan1.lines as DocInput['lines'] }), ctx).body;
    expect(lan2.lines[0]).toMatchObject({ unitPrice: 250_000, giaGomThue: true, amountBeforeTax: 250_000, taxAmount: 0 });
    const ve = computeDoc(input({ docNo: 'BH2612000002', lines: lan2.lines as DocInput['lines'] }), ctx).body;
    expect(ve.lines[0]).toMatchObject({ unitPrice: 231_481.4815, amountBeforeTax: 231_481, taxAmount: 18_519 });
    expect(ve.lines[0]!.giaGomThue).toBeUndefined();
  });

  it('T4: dòng tích Z (chưa tách) thuế 0; dòng thường cùng phiếu vẫn tách thuế', () => {
    const p = Math.round(gia * 10_000) / 10_000;
    const { body } = computeDoc(input({ lines: [{ lineKey: 'L1', sku: 'VNM', qty: 1, unitPrice: p }, { lineKey: 'L2', sku: 'VNM', qty: 1, unitPrice: p, xuatVat: false }] }), ctx);
    expect(body.lines.map((l) => [l.amountBeforeTax, l.taxAmount])).toEqual([[231_481, 18_519], [250_000, 0]]);
    expect(body.totals.total).toBe(500_000);
  });

  it('T5: voucher 50.000 — tổng giảm đúng 50.000; phiếu Z chia voucher trên cả tiền, không tách thuế', () => {
    const v = [{ code: 'V1', campaignId: 'c', campaignName: 'C', issuer: 'tgs', kind: 'discount', faceValue: 50_000, applicableSkus: null }] as never;
    const rates = new Map([['R08', 8]]);
    const thuong = applyVouchers(computeDoc(input(), ctx).body as unknown as VoucherBody, v, rates);
    if ('problem' in thuong) throw new Error(thuong.problem.message);
    expect(thuong.body.lines[0]).toMatchObject({ amountBeforeTax: 185_185, taxAmount: 14_815 });
    expect(thuong.body.totals.total).toBe(200_000);
    const z = applyVouchers(computeDoc(input({ docNo: 'BH2612000002Z' }), ctx).body as unknown as VoucherBody, v, rates);
    if ('problem' in z) throw new Error(z.problem.message);
    expect(z.body.lines[0]).toMatchObject({ amountBeforeTax: 200_000, taxAmount: 0, discount: 50_000 });
    expect(z.body.totals.total).toBe(200_000);
  });
});
