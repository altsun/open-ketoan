// @bizcity-layer P ui-kit
// [2026-12-16 10:37 PM khanhtd] PHASE-044 — BIZCITY-EXTENSION 1.10.0-draft §3h: kiểu của trình nhập Excel 4 bước cho màn module (đóng góp)
/**
 * Trình nhập Excel 4 bước (chọn tệp / tải mẫu · ghép cột · kiểm tra · kết quả) cho màn của module — BIZCITY-EXTENSION §3h.
 * Module khai MỘT `ImportKind` (bộ trường + hàm `run` gọi action của module); khung giao diện tự sinh tệp mẫu kèm sheet Hướng dẫn,
 * ghép cột theo tiêu đề / tên khác, chạy thử (`dryRun`), tệp lỗi. Máy chủ kiểm lại mọi dòng như khi lưu tay: trình nhập không thay chặn ở máy chủ.
 */
import type { ComponentType } from 'react';

/** Một cột của tệp mẫu. */
export interface ImportField {
  key: string;
  /** Tiêu đề cột trong tệp mẫu (cũng là tên dùng để tự ghép cột). */
  header: string;
  /** true = mọi dòng phải có; 'moi' = chỉ dòng thêm mới phải có. */
  required?: boolean | 'moi';
  /** Tên cột khác hay gặp để tự ghép (không dấu, không phân biệt hoa thường). */
  aliases?: string[];
  /** Cách điền (sheet Hướng dẫn, chú thích ở bước ghép cột). */
  note?: string;
  /** Giá trị ở dòng ví dụ của tệp mẫu. */
  example?: string;
  /** Giá trị ngầm định khi tệp không có cột / ô trống. */
  defaultValue?: string;
}
export type ImportMode = 'create' | 'update' | 'both';
/** Kết quả một dòng; `row` là số dòng Excel thật (trình nhập gửi `_row` trong mỗi dòng). */
export interface ImportRowResult { row: number; key: string; action: 'create' | 'update' | 'error'; errors: string[]; values: Record<string, string | undefined> }
export interface ImportResult { created: number; updated: number; failed: number; rows: ImportRowResult[] }

/** Một loại dữ liệu nhập được của module. */
export interface ImportKind {
  id: string;
  title: string;
  desc: string;
  keyField: string;
  fields: ImportField[];
  /** Cho chọn Thêm mới / Cập nhật / Cả hai (mặc định có). */
  modes?: boolean;
  cheDoMacDinh?: ImportMode;
  /** Câu giải thích cách nhập ở bước chọn tệp (thay câu mặc định "Mã đã có → cập nhật…"). */
  ghiChuNhap?: string;
  /** Dòng nói rõ nơi ghi ở đầu trình nhập (vd "Bảng công kỳ 12/2026 · CN01"). */
  dich?: string;
  /** Tệp mẫu điền sẵn dữ liệu đang có (mỗi dòng theo thứ tự `fields`), thay dòng ví dụ — vd ngày công của một bảng công. */
  mau?: () => Promise<string[][]>;
  /** Danh sách để xem sau khi nhập (đường dẫn trong app). */
  listPath?: string;
  /** Khoá query tải lại sau khi ghi. */
  invalidate: string[];
  /** dryRun = chỉ kiểm từng dòng, không ghi; false = ghi các dòng hợp lệ. */
  run(rows: Record<string, string>[], opt: { dryRun: boolean; mode: ImportMode }): Promise<ImportResult>;
}
export interface NhapExcelProps { loai: ImportKind; onClose: () => void }

export interface UiKitNhapExcelImpl {
  /** §3h: trình nhập 4 bước; khung chưa có → Modal báo chưa hỗ trợ. */
  NhapExcel?: ComponentType<NhapExcelProps>;
}
