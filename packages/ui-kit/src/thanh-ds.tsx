// @bizcity-layer P ui-kit
// [2026-12-15 04:05 AM Võ Hoàng] PHASE-047 — S047-34: 1.8.0-draft §3f — thanh danh sách chung cho màn module (chữ ký + hook thuần) (đóng góp)
/**
 * Thanh danh sách chung (BIZCITY-EXTENSION §3f). Bản thật là `ThanhDanhSach` của khung giao diện (khuôn NT-MH-039, như MH11):
 *   <div className="card"> → TheDanhSach (nếu chia nhóm) → ThanhDanhSach → DataGrid gon.
 * Ở đây chỉ có chữ ký và hai hook thuần (`useNutBang`, `useBoLoc`) — không cần khung, cùng hình dạng với hook của app.
 */
import { useRef, useState, type ComponentType, type ReactNode } from 'react';

/** Nối nút Xuất Excel / Thiết lập cột của thanh với `DataGrid` (`exportRef={b.xuat}`, `columnsRef={b.cot}`). */
export interface NutBang { xuat: { current: (() => void) | null }; cot: { current: (() => void) | null } }
/** Ngăn Bộ lọc bên phải: ô lọc là `children`, chỉ áp khi bấm Lọc. Dựng bằng `useBoLoc(...).boLoc(<…ô…/>)`. */
export interface BoLocDanhSach { soLoc: number; onMo: () => void; onLoc: () => void; onMacDinh: () => void; children: ReactNode }
/** Một lựa chọn của nút Thêm ▾. */
export interface LuaChonThem { key: string; label: string; onClick: () => void }

export interface ListToolbarProps {
  /** Ô Chi nhánh dạng cây (mã cách nhau dấu phẩy, rỗng = tất cả trong phạm vi), có thể kèm phân kho. */
  chiNhanh?: { value: string; onChange: (v: string) => void; kho?: { value: string; onChange: (v: string) => void } };
  /** Ô kỳ: một nút mở lịch chọn khoảng từ – đến (yyyy-mm-dd). */
  ky?: { from: string; to: string; onChange: (from: string, to: string) => void };
  /** Ô lọc khác bên trái (chip, ô tìm). */
  trai?: ReactNode;
  /** Việc chính của màn (nút nổi bật, đứng đầu cụm phải). */
  nutChinh?: ReactNode;
  /** Nút Thêm ▾: `chinh` = bấm phần chữ; `luaChon` = danh sách ở mũi tên (rỗng = không mũi tên). */
  them?: { chinh?: LuaChonThem; luaChon: LuaChonThem[] };
  /** Nút riêng của màn, ngay sau Thêm. */
  nutRieng?: ReactNode;
  lamMoi?: () => void;
  nhapExcel?: () => void;
  /** Có thì hiện Xuất Excel / Thiết lập cột. */
  bang?: NutBang;
  /** In danh sách (mặc định có). */
  inDs?: boolean;
  boLoc?: BoLocDanhSach;
  /** Khoá hướng dẫn (docs/huong-dan/<khoá>.md). */
  huongDan?: string;
  /** Ẩn nút / tiêu đề trùng ở đầu trang (mặc định bật). Tắt khi thanh nằm nhúng trong màn khác. */
  thayDauTrang?: boolean;
}
export interface TheDanhSachProps<K extends string = string> { ds: readonly (readonly [K, ReactNode])[]; chon: K; onChon: (k: K) => void }

/** Bản thật khung giao diện cung cấp (tuỳ chọn — khung cũ không có thì mặt tiền vẽ hàng nút tối thiểu). */
export interface UiKitListImpl {
  ThanhDanhSach?: ComponentType<ListToolbarProps>;
  TheDanhSach?: ComponentType<TheDanhSachProps>;
}

/** Hai ô nhớ cho Xuất Excel / Thiết lập cột của một bảng. */
export function useNutBang(): NutBang {
  return { xuat: useRef<(() => void) | null>(null), cot: useRef<(() => void) | null>(null) };
}

/**
 * Bản nháp của ngăn Bộ lọc.
 *   const bl = useBoLoc({ kenh }, (v) => setKenh(v.kenh), { kenh: '' });
 *   ô trong ngăn: value={bl.nhap.kenh} onChange={(e) => bl.dat('kenh', e.target.value)};  thanh: boLoc={bl.boLoc(<>…ô…</>)}
 * Số trên nút phễu = số trường đang khác mặc định.
 */
export function useBoLoc<T extends Record<string, unknown>>(dangAp: T, apDung: (v: T) => void, macDinh: T) {
  const [nhap, setNhap] = useState<T>(dangAp);
  const dat = <K extends keyof T>(k: K, v: T[K]) => setNhap((x) => ({ ...x, [k]: v }));
  const soLoc = (Object.keys(macDinh) as (keyof T)[]).filter((k) => dangAp[k] !== macDinh[k]).length;
  const boLoc = (children: ReactNode): BoLocDanhSach => ({ soLoc, onMo: () => setNhap(dangAp), onMacDinh: () => setNhap(macDinh), onLoc: () => apDung(nhap), children });
  return { nhap, dat, soLoc, boLoc };
}
