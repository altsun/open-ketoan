// [2026-12-16 08:40 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P1: BH10 chứng từ — nhân viên bán, lý do giảm tay, người mua hoá đơn, ship thu hộ (đóng góp)
import { describe, expect, it } from 'vitest';
import { computeDoc, toLedgerDoc, type CatalogItem, type DocInput } from '../api/domain/doc.js';
import { gonNguoiMua, nguoiMuaProblem } from '../api/domain/nguoi-mua.js';
import { shipJournal, shipReceipt } from '../api/ship-thu-ho.js';
import { nhanVienMacDinh } from '../api/service.js';

const catalog = new Map<string, CatalogItem>([['SUA330', { sku: 'SUA330', name: 'Sữa 330', unit: 'Hộp', taxCode: 'R08', itemId: null }]]);
const ctx = { catalog, taxRates: new Map([['R08', 8]]), methods: new Set(['TM', 'CK']), partner: { code: 'KH001', name: 'Đại lý An', taxCode: null } };
const input = (over: Partial<DocInput> = {}): DocInput => ({ docDate: '2026-12-16', branchCode: 'CN01', partner: { code: 'KH001' }, lines: [{ lineKey: 'L1', sku: 'SUA330', qty: 2, unitPrice: 300_000 }], ...over });

describe('NT-BH-130 P1 — chứng từ phiếu bán', () => {
  it('nhân viên bán, người mua (bỏ ô trống), ship thu hộ lưu trên thân phiếu; ship không vào tổng phiếu', () => {
    const { body, problems } = computeDoc(input({
      employee: { code: 'user:nv01', name: 'Lan' },
      buyer: { name: 'Anh Minh', companyName: 'Công ty A', taxCode: '0101234567', address: ' HN ', email: '' },
      shipCollect: { amount: 30_000, methodCode: 'TM' },
    }), ctx);
    expect(problems).toEqual([]);
    expect(body.employee).toEqual({ code: 'user:nv01', name: 'Lan' });
    expect(body.buyer).toEqual({ name: 'Anh Minh', companyName: 'Công ty A', taxCode: '0101234567', address: 'HN' });
    expect(body.shipCollect).toEqual({ amount: 30_000, methodCode: 'TM' });
    expect(body.totals.total).toBe(648_000);
  });
  it('ship 0đ = không có; hình thức thu ship lạ → lỗi', () => {
    expect(computeDoc(input({ shipCollect: { amount: 0, methodCode: 'TM' } }), ctx).body.shipCollect).toBeUndefined();
    expect(computeDoc(input({ shipCollect: { amount: 10_000, methodCode: 'XX' } }), ctx).problems).toEqual(['Hình thức thu tiền ship XX không có / ngừng dùng']);
  });
  it('lý do giảm tay: giữ ở dòng giảm tay, gửi sổ ở ghi chú dòng; dòng chương trình / quà không mang lý do', () => {
    const { body } = computeDoc(input({ lines: [
      { lineKey: 'L1', sku: 'SUA330', qty: 1, unitPrice: 300_000, discount: 20_000, manualReason: 'Khách quen', note: 'giao chiều' },
      { lineKey: 'L2', sku: 'SUA330', qty: 1, unitPrice: 300_000, isGift: true, manualReason: 'x' },
    ] }), ctx);
    expect(body.lines[0]!.manualReason).toBe('Khách quen');
    expect(body.lines[1]!.manualReason).toBeUndefined();
    const doc = toLedgerDoc({ docId: '0193a1b2-0000-7000-8000-000000000130', kind: 'sale', branchCode: 'CN01', docNo: 'BH2612000001', docDate: '2026-12-16', body: { ...body, employee: { code: 'user:nv01', name: 'Lan' } }, version: 1, catalog });
    expect(doc.employee).toEqual({ code: 'user:nv01', name: 'Lan' });
    expect(doc.lines[0]).toMatchObject({ note: 'Giảm tay: Khách quen · giao chiều' });
    expect(doc.lines[1]).not.toHaveProperty('note');
  });
  it('nhân viên mặc định = người lập (người dùng); khoá API không gán', () => {
    expect(nhanVienMacDinh({ id: 'user:42', name: ' Hoa ', kind: 'user' })).toEqual({ code: 'user:42', name: 'Hoa' });
    expect(nhanVienMacDinh({ id: 'key:1', kind: 'api_key' })).toBeUndefined();
  });
});

describe('NT-BH-130 P1 — người mua hoá đơn', () => {
  it('luật như máy bán: MST sai khuôn, thiếu tên, thiếu địa chỉ, CCCD thiếu email, email sai', () => {
    expect(nguoiMuaProblem(null)).toBeNull();
    expect(nguoiMuaProblem({ taxCode: '123' })?.field).toBe('taxCode');
    expect(nguoiMuaProblem({ taxCode: '0101234567', name: 'Khách lẻ', address: 'HN' })?.field).toBe('name');
    expect(nguoiMuaProblem({ taxCode: '0101234567', companyName: 'Công ty A' })?.field).toBe('address');
    expect(nguoiMuaProblem({ taxCode: '001234567890', name: 'Lan', address: 'HN' })?.field).toBe('email');
    expect(nguoiMuaProblem({ email: 'abc' })?.field).toBe('email');
    expect(nguoiMuaProblem({ taxCode: '0101234567-001', companyName: 'Chi nhánh A', address: 'HN' })).toBeNull();
    expect(gonNguoiMua({ name: '  ' })).toBeUndefined();
  });
});

describe('NT-BH-130 P1 — ship thu hộ', () => {
  const m = { docId: 'd1', branchCode: 'CN01', docNo: 'BH2612000001', docDate: '2026-12-16', version: 2, partner: null };
  it('phiếu thu Nợ tiền / Có 131 + phiếu kế toán POS-SHIP-THU-HO; khoá theo phiên bản; khách lẻ', () => {
    const rc = shipReceipt(m, { amount: 30_000, methodCode: 'CK' });
    expect(rc).toMatchObject({ docType: 'customer_payment', docKey: 'phieu-ban:d1:ship:v2', docNo: 'BH2612000001-SH', methodCode: 'CK', direction: 'in', totals: { total: 30_000 } });
    const j = shipJournal(m, 30_000);
    expect(j).toMatchObject({ docType: 'manual_journal', docKey: 'phieu-ban:d1:ship-kc:v2', partner: { code: 'KHACH-LE' }, lines: [{ reasonCode: 'POS-SHIP-THU-HO', amount: 30_000 }] });
  });
});
