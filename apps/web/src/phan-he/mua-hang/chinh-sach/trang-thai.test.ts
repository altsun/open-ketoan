// [2026-12-14 11:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-19: so kết quả mã + bảng chữ với cách tính bằng chữ trước khi sửa
import { describe, expect, it } from 'vitest';
import { CAC_TRANG_THAI, TEN_AP_RIENG, TEN_CONG_DON, TEN_TRANG_THAI, badgeTrangThai, mucCo, trangThaiCs, trangThaiGon } from './trang-thai';

type P = { isActive: boolean; validFrom: string; validTo?: string };
const now = '2026-12-14';
const NGAY = [undefined, '', '2026-12-13', now, '2026-12-15'];
const MAU = [true, false].flatMap((isActive) => NGAY.flatMap((validFrom) => NGAY.map((validTo) => ({ isActive, validFrom, validTo }) as P)));
// [2026-12-15 Nguyễn Văn Thủy] CSTM — chữ trạng thái theo mockup chính sách thương mại NCC: Đang hiệu lực / Sắp có hiệu lực / Đã hết hiệu lực / Tạm ngưng (đóng góp)
const cu = (p: P) => (!p.isActive ? 'Tạm ngưng' : p.validTo && p.validTo < now ? 'Đã hết hiệu lực' : p.validFrom && p.validFrom > now ? 'Sắp có hiệu lực' : 'Đang hiệu lực');
const cuGon = (p: P) => (!p.isActive ? 'Tạm ngưng' : p.validTo && p.validTo < now ? 'Đã hết hiệu lực' : 'Đang hiệu lực');
const cuBadge = (s: string) => (s === 'Đang hiệu lực' ? 'badge-ok' : s === 'Sắp có hiệu lực' ? 'badge-warn' : s === 'Tạm ngưng' ? 'badge-bad' : 'badge-gray');
const cuCo = (n: number, rows: number, all: string, none: string) => (!rows ? '' : n === rows ? all : !n ? none : 'Theo dòng');

describe('trạng thái chính sách mua', () => {
  it('chữ hiện ra và màu nhãn giống hệt trước, ở mọi tổ hợp ngày', () => {
    for (const p of MAU) {
      const s = trangThaiCs(p, now);
      expect(TEN_TRANG_THAI[s], JSON.stringify(p)).toBe(cu(p));
      expect(badgeTrangThai(s)).toBe(cuBadge(cu(p)));
      expect(TEN_TRANG_THAI[trangThaiGon(p, now)], JSON.stringify(p)).toBe(cuGon(p));
    }
  });
  it('ô lọc đủ bảy trạng thái: Nháp trước, Tạm ngưng cuối', () => {
    expect(CAC_TRANG_THAI.map((s) => TEN_TRANG_THAI[s])).toEqual(['Nháp', 'Chờ phê duyệt', 'Từ chối', 'Đang hiệu lực', 'Sắp có hiệu lực', 'Đã hết hiệu lực', 'Tạm ngưng']);
  });
  it('nháp thắng mọi ngày hiệu lực (chưa duyệt thì chưa áp)', () => {
    for (const p of MAU) expect(trangThaiCs({ ...p, docStatus: 'draft' }, now)).toBe('draft');
    expect(badgeTrangThai('draft')).toBe('ct-tt-nhap');
  });
  it('áp riêng / cộng dồn: chữ giống hệt trước', () => {
    for (const [n, rows] of [[0, 0], [0, 3], [1, 3], [3, 3]] as const) {
      expect(TEN_AP_RIENG[mucCo(n, rows)]).toBe(cuCo(n, rows, 'Áp riêng', 'Áp đồng thời'));
      expect(TEN_CONG_DON[mucCo(n, rows)]).toBe(cuCo(n, rows, 'Cộng dồn', 'Một lần'));
    }
  });
});

// [2026-12-15 Nguyễn Văn Thủy] CSTM — chờ duyệt / từ chối hiện đúng trạng thái, không theo hiệu lực (đóng góp)
describe('trạng thái trình duyệt', () => {
  it('chờ duyệt và từ chối giữ nguyên, kể cả trong hiệu lực', () => {
    expect(trangThaiCs({ docStatus: 'pending', isActive: false, validFrom: '2026-01-01' }, '2026-06-01')).toBe('pending');
    expect(trangThaiCs({ docStatus: 'rejected', isActive: false }, '2026-06-01')).toBe('rejected');
    expect(badgeTrangThai('rejected')).toBe('badge-bad');
  });
});
