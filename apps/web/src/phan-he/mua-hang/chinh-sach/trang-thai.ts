// [2026-12-14 11:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-19: mã trạng thái / cách áp của chính sách mua; chữ hiện ra chỉ ở bảng chữ, điều kiện so bằng mã
import type { Policy } from '@bizcity/mua-hang-domain';

// [2026-12-15 01:30 PM Nguyễn Văn Thủy] CSMUA — chính sách là chứng từ có vòng đời: Nháp (chưa duyệt, chưa áp) · đã duyệt thì theo hiệu lực · Ngừng áp dụng (đóng góp)
// [2026-12-15 Nguyễn Văn Thủy] CSTM — thêm Chờ duyệt / Từ chối (0250) (đóng góp)
export type TrangThaiCs = 'draft' | 'pending' | 'rejected' | 'active' | 'expired' | 'upcoming' | 'off';
export const TEN_TRANG_THAI: Record<TrangThaiCs, string> = { draft: 'Nháp', pending: 'Chờ phê duyệt', rejected: 'Từ chối', active: 'Đang hiệu lực', expired: 'Đã hết hiệu lực', upcoming: 'Sắp có hiệu lực', off: 'Tạm ngưng' };
/** Thứ tự ở ô lọc trạng thái. */
export const CAC_TRANG_THAI: readonly TrangThaiCs[] = ['draft', 'pending', 'rejected', 'active', 'upcoming', 'expired', 'off'];
export const badgeTrangThai = (s: TrangThaiCs) => (s === 'active' ? 'badge-ok' : s === 'expired' ? 'badge-gray' : s === 'upcoming' ? 'badge-warn' : s === 'off' || s === 'rejected' ? 'badge-bad' : s === 'pending' ? 'badge-info' : 'ct-tt-nhap');

/** Vòng đời chứng từ của chính sách (0250): nháp · chờ duyệt · từ chối · đã duyệt. Trống = dữ liệu cũ, coi như đã duyệt. */
export type DocStatusCs = 'draft' | 'pending' | 'rejected' | 'approved';
export const docStatusOf = (p: { docStatus?: string | null }): DocStatusCs => (['draft', 'pending', 'rejected'].includes(p.docStatus ?? '') ? p.docStatus as DocStatusCs : 'approved');
type CoTrangThai = Pick<Policy, 'isActive' | 'validFrom' | 'validTo'> & { docStatus?: string | null };
/** Trạng thái tại ngày `now` (YYYY-MM-DD). Ngày cuối vẫn còn áp dụng. */
export function trangThaiCs(p: CoTrangThai, now: string): TrangThaiCs {
  const ds = docStatusOf(p);
  if (ds !== 'approved') return ds;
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
