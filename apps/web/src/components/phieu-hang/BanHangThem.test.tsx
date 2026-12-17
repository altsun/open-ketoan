// [2026-12-17 11:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P4: khối thêm của phiếu bán BH10 — luật người mua, nút Phát hành, ship, điểm (đóng góp)
import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@bizcity/web-shell/i18n';
import { installUiKit } from '@/lib/uiKitHost';
import { BO_CHU_APP } from '@/i18n/chu';
import type { TradeDoc } from '@/lib/tradeDocs';
import { DinhKhoanTheoKhoa } from '@/features/documents/DinhKhoanChungTu';
import { KhungDiem, KhungNguoiMua, KhungShip, NhanVienBan, loiNguoiMua, type BanThem } from './BanHangThem';

const doc = (over: Partial<TradeDoc & BanThem> = {}): TradeDoc & BanThem => ({
  id: 'd1', docType: 'sale', status: 'approved', docNo: 'BH2612-001', docDate: '2026-12-17', branchCode: 'CN01',
  lines: [{ lineKey: 'L1', sku: 'SUA', name: 'Sữa', unit: 'Hộp', qty: 1, unitPrice: 100_000, amountBeforeTax: 100_000 }],
  totals: { beforeTax: 100_000, tax: 8_000, total: 108_000 }, ...over,
});
const noop = () => undefined;

describe('loiNguoiMua — cùng luật máy chủ', () => {
  it('khách lẻ / đủ thông tin → null', () => {
    expect(loiNguoiMua(undefined)).toBeNull();
    expect(loiNguoiMua({ companyName: 'Cty A', taxCode: '0101234567', address: 'HN' })).toBeNull();
  });
  it('MST sai, thiếu tên, thiếu địa chỉ, căn cước thiếu email, email sai', () => {
    expect(loiNguoiMua({ taxCode: '123' })?.field).toBe('taxCode');
    expect(loiNguoiMua({ taxCode: '0101234567' })?.field).toBe('name');
    expect(loiNguoiMua({ taxCode: '0101234567', companyName: 'A' })?.field).toBe('address');
    expect(loiNguoiMua({ taxCode: '001234567890', name: 'B', address: 'HN' })?.field).toBe('email');
    expect(loiNguoiMua({ email: 'x@' })?.field).toBe('email');
  });
});

describe('khối thêm phiếu bán', () => {
  installUiKit();
  const ve = (n: ReactNode) => renderToStaticMarkup(
    <MemoryRouter><QueryClientProvider client={new QueryClient()}><I18nProvider initial={BO_CHU_APP}>{n}</I18nProvider></QueryClientProvider></MemoryRouter>);

  it('người mua: phiếu đã ghi sổ có nút Phát hành; thiếu địa chỉ thì báo + khoá nút', () => {
    const ok = ve(<KhungNguoiMua v={doc({ buyer: { companyName: 'Cty A', taxCode: '0101234567', address: 'HN' } })} set={noop} ro onPhatHanh={noop} />);
    expect(ok).toContain('Phát hành hoá đơn');
    const thieu = ve(<KhungNguoiMua v={doc({ buyer: { companyName: 'Cty A', taxCode: '0101234567' } })} set={noop} ro onPhatHanh={noop} />);
    expect(thieu).toContain('phải có địa chỉ');
    expect(thieu).toMatch(/<button[^>]*disabled=""[^>]*>Phát hành hoá đơn/);
  });
  it('người mua: đã phát hành → nhãn số hoá đơn, không còn nút; nháp → nhắc duyệt trước', () => {
    const h = ve(<KhungNguoiMua v={doc({ einvoice: { status: 'issued', version: 1, requestedAt: '', invoiceNo: 'C26TAA-1' } })} set={noop} ro onPhatHanh={noop} />);
    expect(h).toContain('Đã phát hành hoá đơn C26TAA-1');
    expect(h).not.toContain('>Phát hành hoá đơn<');
    expect(ve(<KhungNguoiMua v={doc({ status: 'draft' })} set={noop} ro={false} />)).toContain('Duyệt (ghi sổ) phiếu rồi mới phát hành');
  });
  it('ship: ô ship thu hộ + phiếu đã nộp; điểm: chưa có khách thì nhắc chọn khách', () => {
    const s = ve(<KhungShip v={doc({ shipCollect: { amount: 30_000, methodCode: 'TM', docs: [{ docKey: 'k', docNo: 'PT-SHIP-1', kind: 'receipt', amount: 30_000, status: 'posted' }] } })} set={noop} ro methods={[{ code: 'TM', name: 'Tiền mặt' }]} onThemPhiShip={noop} />);
    expect(s).toContain('Ship thu hộ');
    expect(s).toContain('PT-SHIP-1');
    expect(ve(<KhungDiem v={doc()} set={noop} ro={false} />)).toContain('Chọn khách hàng');
  });
  // NT-BH-130 P5: phiếu mới điền sẵn tài khoản đang đăng nhập — ô hiện tên nhân viên đã gán.
  it('nhân viên bán: hiện tên nhân viên đã gán (phiếu xem)', () => {
    expect(ve(<NhanVienBan v={doc({ employee: { code: 'u1', name: 'Nguyễn An' } })} set={noop} ro />)).toContain('Nguyễn An');
  });
});

// [2026-12-17 07:30 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P5: thẻ Bút toán / Nhật ký định khoản ngay trong form phiếu (bỏ màn chứng từ riêng) (đóng góp)
describe('thẻ định khoản trong form phiếu', () => {
  const ve = (qc: QueryClient, n: ReactNode) => renderToStaticMarkup(<QueryClientProvider client={qc}>{n}</QueryClientProvider>);
  it('phiếu chưa có chứng từ trong sổ → báo chưa có bút toán', () => {
    const qc = new QueryClient(); qc.setQueryData(['document-by-key', 'phieu-ban:d1'], null);
    expect(ve(qc, <DinhKhoanTheoKhoa docKey="phieu-ban:d1" phan="but-toan" />)).toContain('chưa có bút toán');
  });
  it('nhật ký định khoản: hiện từng lần định khoản', () => {
    const qc = new QueryClient(); qc.setQueryData(['document-by-key', 'phieu-ban:d1'], 'c1');
    qc.setQueryData(['posting-log', 'doc', 'c1'], [{ id: 'g1', createdAt: '2026-12-17T10:00:00Z', action: 'posted', version: 1, entryNos: ['NKC0001'], reversed: 0, total: 108000, actorName: 'Kế toán A', message: null }]);
    const h = ve(qc, <DinhKhoanTheoKhoa docKey="phieu-ban:d1" phan="nhat-ky" />);
    expect(h).toContain('NKC0001'); expect(h).toContain('Kế toán A');
  });
});
