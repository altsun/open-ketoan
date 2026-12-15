// [2026-12-14 11:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-19: mã trạng thái / cách áp của chính sách mua; chữ hiện ra chỉ ở bảng chữ, điều kiện so bằng mã
import type { Policy } from '@bizcity/mua-hang-domain';

// [2026-12-15 01:30 PM Nguyễn Văn Thủy] CSMUA — chính sách là chứng từ có vòng đời: Nháp (chưa duyệt, chưa áp) · đã duyệt thì theo hiệu lực · Ngừng áp dụng (đóng góp)
export type TrangThaiCs = 'draft' | 'active' | 'expired' | 'upcoming' | 'off';
export const TEN_TRANG_THAI: Record<TrangThaiCs, string> = { draft: 'Nháp', active: 'Đang áp dụng', expired: 'Hết hiệu lực', upcoming: 'Chưa tới hiệu lực', off: 'Ngừng áp dụng' };
/** Thứ tự ở ô lọc trạng thái. */
export const CAC_TRANG_THAI: readonly TrangThaiCs[] = ['draft', 'active', 'upcoming', 'expired', 'off'];
export const badgeTrangThai = (s: TrangThaiCs) => (s === 'active' ? 'badge-ok' : s === 'expired' ? 'badge-warn' : s === 'draft' ? 'ct-tt-nhap' : 'badge-gray');

type CoTrangThai = Pick<Policy, 'isActive' | 'validFrom' | 'validTo'> & { docStatus?: Policy['docStatus'] };
/** Trạng thái tại ngày `now` (YYYY-MM-DD). Ngày cuối vẫn còn áp dụng. */
export function trangThaiCs(p: CoTrangThai, now: string): TrangThaiCs {
  if (p.docStatus === 'draft') return 'draft';
  if (!p.isActive) return 'off';
  if (p.validTo && p.validTo < now) return 'expired';
  return p.validFrom && p.validFrom > now ? 'upcoming' : 'active';
}
/** Khối chính sách trong hợp đồng và báo cáo MH33 không tách "chưa tới hiệu lực": coi như đang áp dụng. */
export function trangThaiGon(p: CoTrangThai, now: string): TrangThaiCs {
  const s = trangThaiCs(p, now);
  return s === 'upcoming' ? 'active' : s;
}

/** Áp riêng / cộng dồn của cả chính sách: mọi dòng · không dòng nào · một số dòng · '' = loại này không có lựa chọn. */
export type MucCo = 'all' | 'none' | 'mixed' | '';
export const mucCo = (n: number, rows: number): MucCo => (!rows ? '' : n === rows ? 'all' : !n ? 'none' : 'mixed');
export const TEN_AP_RIENG: Record<MucCo, string> = { all: 'Áp riêng', none: 'Áp đồng thời', mixed: 'Theo dòng', '': '' };
export const TEN_CONG_DON: Record<MucCo, string> = { all: 'Cộng dồn', none: 'Một lần', mixed: 'Theo dòng', '': '' };
