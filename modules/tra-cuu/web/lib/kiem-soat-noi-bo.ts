/**
 * Trung tâm kiểm soát nội bộ (TC02) — logic thuần: khuôn dữ liệu của hai API đọc, chữ / màu trạng thái, số ngày chờ.
 *   A · hàng còn chờ nhận   GET /api/v1/reports/stock-transfers?status=pending   (như HH01)
 *   B · cặp đơn vị hạch toán GET /api/v1/reports/internal-pairs?to=
 * Hai loại số khác bản chất (hàng trên đường và công nợ nội bộ): không có hàm nào ở đây cộng A với B.
 */
export interface DongCho {
  eventId: string; docNo: string; docKey: string; outDate: string | null; fromBranch: string; toBranch: string; sku: string; name: string; unit: string;
  outQty: number; inQty: number; pendingQty: number; pendingValue: number | null; status: 'received' | 'partial' | 'pending';
}
export interface HangCho { rows: DongCho[]; totals: { pendingLines: number; pendingValue: number; pendingUnvalued: number } }
export interface CapDonVi {
  unitCode: string; unitName: string; counterUnitCode: string; counterUnitName: string;
  balance: number; counterBalance: number; diff: number; state: string;
}
export interface DoiSoatCap { to: string; rows: CapDonVi[]; totals: { mismatched: number; mismatchAmount: number; open: number } }

export const TRANG_THAI_CAP: Record<string, { text: string; badge: string }> = {
  mismatch: { text: 'Lệch hai phía', badge: 'badge-bad' },
  one_sided: { text: 'Mới một phía ghi', badge: 'badge-warn' },
  unresolved: { text: 'Chưa xác định đơn vị', badge: 'badge-warn' },
  matched_open: { text: 'Khớp, còn phải thanh toán', badge: 'badge-info' },
  matched_settled: { text: 'Khớp, đã tất toán', badge: 'badge-ok' },
};
/** Trạng thái lạ (hàm CSDL thêm sau) thì hiện nguyên mã, không đoán là khớp. */
export const trangThaiCap = (s: string) => TRANG_THAI_CAP[s] ?? { text: s, badge: 'badge-warn' };

/** Số ngày từ ngày xuất tới ngày xem (YYYY-MM-DD); chưa có ngày xuất → null. */
export function soNgayCho(outDate: string | null, den: string): number | null {
  if (!outDate) return null;
  return Math.max(0, Math.round((Date.parse(`${den}T00:00:00Z`) - Date.parse(`${outDate}T00:00:00Z`)) / 86_400_000));
}

/** Dòng chờ lâu nhất lên trước, cùng ngày thì theo số phiếu. */
export const xepCho = (rows: DongCho[]): DongCho[] =>
  [...rows].sort((a, b) => (a.outDate ?? '').localeCompare(b.outDate ?? '') || a.docNo.localeCompare(b.docNo) || a.sku.localeCompare(b.sku));

/** Cặp cần xử lý (lệch, một phía) lên trước. */
export const xepCap = (rows: CapDonVi[]): CapDonVi[] => {
  const bac = (s: string) => (s === 'matched_settled' ? 2 : s === 'matched_open' ? 1 : 0);
  return [...rows].sort((a, b) => bac(a.state) - bac(b.state) || Math.abs(b.diff) - Math.abs(a.diff) || a.unitCode.localeCompare(b.unitCode) || a.counterUnitCode.localeCompare(b.counterUnitCode));
};
