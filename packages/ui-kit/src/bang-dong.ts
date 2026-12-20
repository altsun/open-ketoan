// @bizcity-layer P ui-kit
// [2026-12-20 10:23 AM Võ Hoàng] PHASE-047 — BIZCITY-EXTENSION 1.11.0-draft §3i: kiểu của bảng nhập dòng BangDong cho bảng nhỏ trong form của module (SC-UI-4 lượt C) (đóng góp)
/**
 * Bảng nhập dòng cho bảng nhỏ trong form / hộp thoại của module (dòng hàng của phiếu, dòng ghi đè…) — BIZCITY-EXTENSION §3i.
 * Bản thật là `BangDong` của khung (dòng 27px, tiêu đề dính, cột số căn phải, dòng cộng, câu khi trống, cuộn ngang theo chiều rộng tối thiểu).
 * Không lọc, không sắp xếp: chỉ số `i` trong `o(dong, i)` luôn là vị trí trong `rows`, nên ô nhập sửa đúng dòng.
 * Danh sách để xem / lọc / xuất thì dùng `DataGrid` (§3b). Props là TẬP CON của `BangDongProps` của khung.
 */
import type { ComponentType, ReactNode } from 'react';

/** Một cột của bảng nhập dòng. */
export interface CotDong<T> {
  key: string;
  /** Tiêu đề cột. */
  ten: ReactNode;
  /** Chú thích khi rê chuột lên tiêu đề; bắt buộc khi `ten` không phải chữ. */
  title?: string;
  /** Cột số: căn phải. */
  so?: boolean;
  /** Độ rộng tối thiểu (px hoặc chuỗi CSS). */
  rong?: number | string;
  /** Nội dung ô; `i` = vị trí dòng trong `rows`. */
  o: (dong: T, i: number) => ReactNode;
  oTitle?: (dong: T) => string | undefined;
  oClass?: (dong: T) => string | undefined;
  /** Ô ở dòng cộng; không cột nào có thì không vẽ dòng cộng. */
  cong?: ReactNode;
  /** Ẩn cột. */
  an?: boolean;
}

export interface BangDongProps<T> {
  rows: T[];
  cot: CotDong<T>[];
  rowKey: (dong: T, i: number) => string;
  rowClass?: (dong: T, i: number) => string | undefined;
  rowTitle?: (dong: T) => string | undefined;
  onRowClick?: (dong: T, i: number) => void;
  onRowDoubleClick?: (dong: T, i: number) => void;
  /** Câu khi không có dòng. */
  trong?: ReactNode;
  /** Nhãn của dòng cộng. */
  nhanCong?: ReactNode;
  /** Một dòng cuối bảng (vd nút "+ Thêm dòng"). */
  dongThem?: ReactNode;
  /** Khoá cả bảng; chuỗi = lý do hiện khi rê chuột. */
  khoa?: boolean | string;
  /** Chiều rộng tối thiểu của bảng; hẹp hơn thì cuộn ngang. */
  rongToiThieu?: number | string;
  className?: string;
}

export interface UiKitBangDongImpl {
  /** §3i: bảng nhập dòng của khung; khung chưa có → bảng tối giản cùng chữ ký. */
  BangDong?: ComponentType<BangDongProps<never>>;
}
