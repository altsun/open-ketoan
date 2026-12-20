// [2026-12-19 10:29 AM Võ Hoàng] PHASE-047 — rà soát toàn bộ màn: lưới chính duy nhất của màn tự gọn, nút Xuất / Cột nằm trên thanh của màn (khuôn MH11) — sửa ở cấp khung, màn không phải khai (đóng góp)
/**
 * LƯỚI CHÍNH CỦA MÀN — nối một `DataGrid` với thanh nút của màn mà màn không phải khai `gon` / `exportRef` / `columnsRef`.
 *
 * Khuôn MH11: bảng không có hàng công cụ riêng; Xuất Excel và Thiết lập cột nằm trên thanh nút của màn.
 * `KhungBangChinh` đặt một lần quanh mỗi thẻ màn (TabWorkspace). Trong đó:
 *  - Mỗi `DataGrid` chưa nối `columnsRef`, không `compact`, không `gon={false}`, không nằm trong hộp thoại, ngăn kéo
 *    hay bảng khác là một **ứng viên** (lưới đã `gon` mà chưa nối nút cũng vậy — trước đây mất hẳn Xuất / Cột). Lưới đã nối
 *    `exportRef` riêng (Xuất của bảng lọc báo cáo) giữ hàm xuất đó; khung chỉ thêm gọn + Cột.
 *  - Mỗi thanh nút dùng `useBangCuaThanh(uuTien)` là một **chỗ đặt nút**: `ThanhDanhSach` và khung báo cáo ưu tiên 2, đầu trang
 *    (PageHeader) ưu tiên 1. Thanh đã khai `bang` riêng gọi `useBangRieng()`: màn đã tự nối thì khung không nối thêm.
 *  - Màn có **đúng một** ứng viên, có chỗ đặt nút và không có bảng tự nối ⇒ lưới đó tự gọn; chỉ thanh ưu tiên cao nhất (gặp trước)
 *    hiện hai nút Xuất / Cột. Màn nhiều lưới (bảng điều khiển, màn ghép) giữ nguyên hàng công cụ của từng lưới.
 */
import { createContext, useCallback, useContext, useId, useLayoutEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import type { useNutBang } from './HopThoaiChung';

type NutBangRef = ReturnType<typeof useNutBang>;

export type ThanhDK = { id: string; uuTien: number };

type KhungCtx = {
  bang: NutBangRef;
  /** Lưới đang giữ vai lưới chính (null = không có). */
  chu: string | null;
  /** Thanh đang hiện nút Xuất / Cột của lưới chính. */
  thanh: string | null;
  luoi: (id: string, co: boolean) => void;
  dat: (t: ThanhDK, co: boolean) => void;
  rieng: (id: string, co: boolean) => void;
};

const Ctx = createContext<KhungCtx | null>(null);

/** Lưới nằm trong những vùng này không làm lưới chính (hộp thoại, ngăn kéo, bảng lồng). */
export const KHONG_LAM_CHINH = '.modal, .drawer, [role="dialog"], .hop-thoai';

/** Lưới `el` có làm lưới chính được không: không nằm trong hộp thoại / ngăn kéo, không lồng trong lưới khác. */
export function choLamChinh(el: HTMLElement): boolean {
  return !el.closest(KHONG_LAM_CHINH) && !el.parentElement?.closest('.dgrid, .bz-grid, .luoi-loi');
}

function bat<T>(ds: T[], x: T, co: boolean, cung: (a: T, b: T) => boolean): T[] {
  const con = ds.filter((y) => !cung(y, x));
  return co ? [...con, x] : con.length === ds.length ? ds : con;
}

/**
 * Luật chọn (thuần, để test): đúng một lưới ứng viên + có thanh đặt nút + không thanh nào tự nối bảng ⇒ lưới đó là lưới chính;
 * thanh hiện nút = thanh ưu tiên cao nhất, cùng ưu tiên thì thanh đăng ký trước.
 */
export function chonLuoiChinh(luoi: readonly string[], thanh: readonly ThanhDK[], rieng: readonly string[]): { chu: string | null; thanh: string | null } {
  const t = thanh.reduce<ThanhDK | null>((m, x) => (!m || x.uuTien > m.uuTien ? x : m), null);
  if (luoi.length !== 1 || !t || rieng.length > 0) return { chu: null, thanh: null };
  return { chu: luoi[0]!, thanh: t.id };
}

/** Đặt quanh một màn (một thẻ của TabWorkspace). */
export function KhungBangChinh({ children }: { children: ReactNode }) {
  // Hai ref cố định suốt đời màn (giá trị ngữ cảnh không đổi khi màn vẽ lại).
  const [bang] = useState<NutBangRef>(() => ({ xuat: { current: null }, cot: { current: null } }));
  const [luoiDs, setLuoi] = useState<string[]>([]);
  const [thanhDs, setThanh] = useState<ThanhDK[]>([]);
  const [riengDs, setRieng] = useState<string[]>([]);
  const luoi = useCallback((id: string, co: boolean) => setLuoi((d) => (co && d.includes(id) ? d : bat(d, id, co, (a, b) => a === b))), []);
  const dat = useCallback((t: ThanhDK, co: boolean) => setThanh((d) => (co && d.some((x) => x.id === t.id && x.uuTien === t.uuTien) ? d : bat(d, t, co, (a, b) => a.id === b.id))), []);
  const rieng = useCallback((id: string, co: boolean) => setRieng((d) => (co && d.includes(id) ? d : bat(d, id, co, (a, b) => a === b))), []);
  const { chu, thanh } = chonLuoiChinh(luoiDs, thanhDs, riengDs);
  const v = useMemo<KhungCtx>(() => ({ bang, chu, thanh, luoi, dat, rieng }), [bang, chu, thanh, luoi, dat, rieng]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

/** Thuộc tính của lưới mà khung đọc / ghi đè. */
export type LuoiKhung = { gon?: boolean; compact?: boolean; exportRef?: { current: (() => void) | null }; columnsRef?: { current: (() => void) | null } };

/**
 * Dùng trong lưới: trả props đã ghép (gọn + nối nút với thanh) khi lưới này là lưới chính, ngược lại trả nguyên `p`.
 * `goc` là phần tử gốc của lưới (để biết lưới có nằm trong hộp thoại không).
 */
export function useLuoiChinh<P extends LuoiKhung>(p: P, goc: RefObject<HTMLElement | null>): P {
  const k = useContext(Ctx);
  const id = useId();
  // Chưa nối Cột ⇒ ứng viên: lưới đã `gon` mà chưa nối nút, hoặc lưới chỉ nối Xuất với bảng lọc (sổ chi tiết, nhật ký chung);
  // `gon={false}` = màn chủ ý giữ hàng công cụ.
  const ungVien = !!k && p.gon !== false && !p.columnsRef && !p.compact;
  const luoi = k?.luoi;
  useLayoutEffect(() => {
    if (!luoi || !ungVien) return undefined;
    const el = goc.current;
    if (!el || !choLamChinh(el)) return undefined;
    luoi(id, true);
    return () => luoi(id, false);
  }, [luoi, ungVien, id, goc]);
  if (!k || !ungVien || k.chu !== id) return p;
  // Màn đã nối Xuất riêng thì giữ; nút Xuất trên thanh gọi đúng hàm đó.
  const xuatMan = p.exportRef;
  if (xuatMan) k.bang.xuat.current = () => xuatMan.current?.();
  return { ...p, gon: true, exportRef: xuatMan ?? k.bang.xuat, columnsRef: k.bang.cot };
}

/**
 * Dùng trong thanh nút: đăng ký là chỗ đặt nút; trả `useNutBang` của lưới chính khi thanh này được chọn hiện Xuất / Cột.
 * `uuTien`: 2 = thanh của màn (ThanhDanhSach, khung báo cáo), 1 = đầu trang. `tat` = thanh đã có bảng riêng, không đăng ký.
 */
export function useBangCuaThanh(uuTien: number, tat = false): NutBangRef | undefined {
  const k = useContext(Ctx);
  const id = useId();
  const dat = k?.dat;
  useLayoutEffect(() => {
    if (!dat || tat) return undefined;
    dat({ id, uuTien }, true);
    return () => dat({ id, uuTien }, false);
  }, [dat, tat, id, uuTien]);
  return k && !tat && k.thanh === id ? k.bang : undefined;
}

/** Thanh đã tự nối `bang` với một lưới: khung không tự nối lưới nào trên màn này nữa. */
export function useBangRieng(co: boolean): void {
  const k = useContext(Ctx);
  const id = useId();
  const rieng = k?.rieng;
  useLayoutEffect(() => {
    if (!rieng || !co) return undefined;
    rieng(id, true);
    return () => rieng(id, false);
  }, [rieng, co, id]);
}
