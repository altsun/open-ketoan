/**
 * Trung tâm kiểm soát nội bộ (TC02) — logic thuần: khuôn dữ liệu của hai API đọc, chữ / màu trạng thái, số ngày chờ.
 *   A · hàng còn chờ nhận   GET /api/v1/reports/stock-transfers?status=pending   (như HH01)
 *   B · cặp đơn vị công nợ   GET /api/v1/reports/internal-pairs?to=  (chi tiết một cặp: /internal-pairs/detail?to=&unit=&counter=)
 * Hai loại số khác bản chất (hàng trên đường và công nợ nội bộ): không có hàm nào ở đây cộng A với B.
 */
export interface DongCho {
  eventId: string; docNo: string; docKey: string; outDate: string | null; fromBranch: string; toBranch: string; sku: string; name: string; unit: string;
  outQty: number; inQty: number; pendingQty: number; pendingValue: number | null; status: 'received' | 'partial' | 'pending';
}
export interface HangCho { rows: DongCho[]; totals: { pendingLines: number; pendingValue: number; pendingUnvalued: number } }
// [2026-12-20 09:10 PM Nguyễn Văn Thủy] BL-02 — thẻ B theo từng chiều: trạng thái hiển thị do API kết luận (D7, D8), chi tiết một cặp
export type TrangThaiCap = 'khop_con_mo' | 'da_tat_toan' | 'lech_that' | 'mot_phia' | 'chua_xac_dinh';
export interface CapDonVi {
  unitCode: string; unitName: string; counterUnitCode: string; counterUnitName: string;
  /** Còn phải thu / còn phải trả theo sổ của đơn vị; counter* là sổ của đơn vị đối ứng. */
  receivable: number; payable: number; counterReceivable: number; counterPayable: number;
  receivableDiff: number; payableDiff: number; netDiff: number;
  state: string; status: TrangThaiCap | string; exceptionCount: number; mismatchAmount: number;
  balance: number; counterBalance: number; diff: number;
}
export interface DoiSoatCap {
  to: string; basis: 'cost_group' | 'mapping'; rows: CapDonVi[];
  totals: { mismatched: number; mismatchAmount: number; open: number; exceptions: number; unresolved: number; sameUnit: number };
}
export interface DongChungTu { linkKey: string; date: string; own: number; counter: number; diff: number; kind: string; remaining: number; ageDays: number | null }
export interface ChieuNo {
  creditor: string; debtor: string; gross: number; settled: number; remaining: number;
  counterGross: number; counterSettled: number; counterRemaining: number; diff: number; docs: DongChungTu[];
}
export interface ChungTuLech { linkKey: string; creditor: string; debtor: string; own: number; counter: number; diff: number; firstDate: string; kind: string }
export interface ChiTietCap { to: string; basis: string; unitCode: string; unitName: string; counterUnitCode: string; counterUnitName: string; directions: ChieuNo[]; exceptions: ChungTuLech[] }

export const TRANG_THAI_CAP: Record<string, { text: string; badge: string }> = {
  lech_that: { text: 'Lệch thật', badge: 'badge-bad' },
  mot_phia: { text: 'Mới một phía ghi', badge: 'badge-warn' },
  chua_xac_dinh: { text: 'Chưa khai đơn vị công nợ', badge: 'badge-warn' },
  khop_con_mo: { text: 'Khớp, còn mở', badge: 'badge-info' },
  da_tat_toan: { text: 'Đã tất toán', badge: 'badge-ok' },
};
export const CAN_CU: Record<string, string> = { cost_group: 'nhóm giá vốn', mapping: 'đơn vị công nợ' };
/** Trạng thái lạ thì hiện nguyên mã, không đoán là khớp. */
export const trangThaiCap = (s: string) => TRANG_THAI_CAP[s] ?? { text: s, badge: 'badge-warn' };
/** Dòng tất toán của một chiều (chứng từ lập riêng mỗi phía) và dòng chứng từ. */
export const tenDong = (k: string) => (k === 'tat-toan' ? 'Đã tất toán (phiếu thu, chi, bù trừ)' : k === 'gia-von' ? 'Giá vốn tháng (luỹ kế)' : k);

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
  const bac = (s: string) => (s === 'da_tat_toan' ? 2 : s === 'khop_con_mo' ? 1 : 0);
  return [...rows].sort((a, b) => bac(a.status) - bac(b.status) || b.mismatchAmount - a.mismatchAmount || a.unitCode.localeCompare(b.unitCode) || a.counterUnitCode.localeCompare(b.counterUnitCode));
};
