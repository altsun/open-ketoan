// [2026-12-17 11:40 AM Võ Hoàng] NGHIEM-THU — NT-BH-132: chứng từ điều chỉnh BH27 — mã / số mới, tham chiếu trước + gốc (đóng góp)
import { describe, expect, it } from 'vitest';
import { chungTuDieuChinh, lanDieuChinh, type SaleDoc } from '../api/domain/einvoice-hold.js';

const goc: SaleDoc = { docType: 'sale', docKey: 'pos:CN01:sale:o1', version: 1, branchCode: 'CN01', docNo: 'HD0001', docDate: '2026-12-16', lines: [], totals: { beforeTax: 0, tax: 0, total: 0 } };

describe('NT-BH-132 — chứng từ điều chỉnh BH27', () => {
  it('lần 1: mã gốc:dc1, số HD0001-DC1, phiên bản 1, ngày giữ ngày gốc, adjustOf trỏ gốc', () => {
    const r = chungTuDieuChinh(goc, { ...goc, version: 2, docDate: '2026-12-17', extra: { zLines: ['l2'] } }, 'Sai giá');
    expect(r.n).toBe(1);
    expect(r.doc).toMatchObject({ docKey: 'pos:CN01:sale:o1:dc1', docNo: 'HD0001-DC1', version: 1, docDate: '2026-12-16',
      extra: { zLines: ['l2'], adjustOf: { docKey: 'pos:CN01:sale:o1', docNo: 'HD0001', rootDocKey: 'pos:CN01:sale:o1', rootDocNo: 'HD0001', reason: 'Sai giá' } } });
  });
  it('lần 2 từ bản DC1: mã gốc:dc2, trước = DC1, gốc giữ nguyên', () => {
    const dc1 = chungTuDieuChinh(goc, goc, 'a').doc;
    const r = chungTuDieuChinh(dc1, { ...dc1, version: 2 }, 'b');
    expect(r.doc).toMatchObject({ docKey: 'pos:CN01:sale:o1:dc2', docNo: 'HD0001-DC2', extra: { adjustOf: { docKey: 'pos:CN01:sale:o1:dc1', docNo: 'HD0001-DC1', rootDocNo: 'HD0001' } } });
    expect(lanDieuChinh('pos:CN01:sale:o1')).toBe(0);
    expect(lanDieuChinh('pos:CN01:sale:o1:dc12')).toBe(12);
  });
});
