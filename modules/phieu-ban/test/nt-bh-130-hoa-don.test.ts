// [2026-12-17 10:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P3: luật phát hành hoá đơn BH10 — hàm thuần (đóng góp)
import { describe, expect, it } from 'vitest';
import { chanHoaDon, lyDoChuaPhatHanh } from '../api/hoa-don.js';
import type { Body } from '../api/domain/doc.js';

const body = (over: Partial<Body> & Record<string, unknown> = {}) => ({
  lines: [{ lineKey: 'L1', sku: 'SUA', name: 'Sữa', unit: 'Hộp', qty: 1, unitPrice: 100, discount: 0, amountBeforeTax: 100, taxCode: 'R08', taxAmount: 8 }],
  totals: { beforeTax: 100, tax: 8, total: 108 }, ...over,
}) as unknown as Body;
const row = (over: Record<string, unknown> = {}, b: Partial<Body> & Record<string, unknown> = {}) => ({ kind: 'sale' as const, status: 'approved' as const, doc_no: 'BH2612-001', body: body(b), ...over });

describe('NT-BH-130 P3 — lyDoChuaPhatHanh', () => {
  it('phiếu đã ghi sổ, khách lẻ → phát hành được', () => expect(lyDoChuaPhatHanh(row())).toBeNull());
  it('nháp / huỷ / phiếu trả / phiếu Z → chặn', () => {
    expect(lyDoChuaPhatHanh(row({ status: 'draft' }))?.message).toContain('chưa ghi sổ');
    expect(lyDoChuaPhatHanh(row({ status: 'cancelled' }))?.message).toContain('đã huỷ');
    expect(lyDoChuaPhatHanh(row({ kind: 'sale_return' }))?.message).toContain('Chỉ phiếu bán');
    expect(lyDoChuaPhatHanh(row({ doc_no: 'BH2612-001Z' }))?.message).toContain('đuôi Z');
  });
  it('mọi dòng bỏ tích Xuất VAT → không có gì để phát hành', () => {
    const b = body();
    (b.lines[0] as { xuatVat?: boolean }).xuatVat = false;
    expect(lyDoChuaPhatHanh({ ...row(), body: b })?.message).toContain('không có dòng Xuất VAT');
  });
  it('có MST thiếu địa chỉ → chỉ ô buyer.address', () => {
    expect(lyDoChuaPhatHanh(row({}, { buyer: { companyName: 'Cty', taxCode: '0101234567' } }))).toMatchObject({ field: 'buyer.address' });
  });
  it('đã ghi số hoá đơn lập ngoài / đang / đã phát hành → chặn', () => {
    expect(lyDoChuaPhatHanh(row({}, { invoice: { no: 'HD1', date: '2026-12-17' } }))?.message).toContain('lập ngoài');
    expect(lyDoChuaPhatHanh(row({}, { einvoice: { status: 'issuing', version: 1 } }))?.message).toContain('đang phát hành');
    expect(lyDoChuaPhatHanh(row({}, { einvoice: { status: 'issued', version: 1, invoiceNo: 'C1' } }))?.message).toContain('đã phát hành hoá đơn số C1');
  });
  it('lỗi lần trước → phát hành lại được', () => expect(lyDoChuaPhatHanh(row({}, { einvoice: { status: 'error', version: 1 } }))).toBeNull());
});

describe('NT-BH-130 P3 — chanHoaDon', () => {
  it('đang / đã phát hành chặn huỷ, lỗi / chưa gửi thì không', () => {
    expect(() => chanHoaDon(row({}, { einvoice: { status: 'issued', version: 1, invoiceNo: 'C1' } }), 'huỷ')).toThrow(/đã phát hành hoá đơn số C1 — không huỷ/);
    expect(() => chanHoaDon(row({}, { einvoice: { status: 'issuing', version: 1 } }), 'lập điều chỉnh')).toThrow(/đang phát hành/);
    expect(() => chanHoaDon(row({}, { einvoice: { status: 'error', version: 1 } }), 'huỷ')).not.toThrow();
    expect(() => chanHoaDon(row(), 'huỷ')).not.toThrow();
  });
});
