// [2026-12-17 11:28 PM Võ Hoàng] PHASE-047 — S047-45: tách phần dựng trang tính Xuất Excel của DataGrid thành hàm thuần, để so từng ô với exportSheet của lõi (đóng góp)
/**
 * Trang tính "Xuất Excel" của bảng: đúng cột đang hiện (trừ `noExport`), dòng sau lọc / sắp, dòng tổng.
 * Cùng hình `ExportSheet` của `@bizcity/web-shell/grid-model` để test so khớp hai bản (S047-45).
 */
import { date as fmtDate, dateTime as fmtDateTime, ngayExcel } from '@/lib/format';
import type { Column } from '../DataGrid';

/** Dấu "không có dữ liệu": ô chỉ chứa dấu này thì để trống, không xuất. */
export const DAU_TRONG = new Set(['—', '–', '-', '_']);

const laSo = (t?: Column<unknown>['type']) => t === 'number' || t === 'money' || t === 'price' || t === 'qty';

/** Chữ của cột ở tiêu đề tệp xuất: tên cột là chữ thì dùng tên cột, không thì `title`, cuối cùng là `key`. */
export function tenCot<T>(c: Column<T>): string {
  return typeof c.header === 'string' && c.header.trim() ? c.header : (c.title ?? c.key);
}

function giaTri<T>(c: Column<T>, r: T): string | number | null | undefined {
  const v = c.value ? c.value(r) : (r as Record<string, unknown>)[c.key] as string | number | boolean | null | undefined;
  if (c.type === 'check') return v ? 1 : 0;
  return v as string | number | null | undefined;
}

/** Trang tính xuất ra (giống `ExportSheet` của lõi, thêm `plainBody` cho `luuExcel`). */
export interface TrangXuat {
  fileName: string;
  name: string;
  rows: (string | number | Date)[][];
  headerRows: number[];
  merges: [number, number, number, number][];
  numFmt: Record<number, string>;
  widths: number[];
}

/**
 * Dựng trang tính xuất của bảng app.
 * @param a.cols cột đang hiện (đã bỏ cột ẩn), theo thứ tự trên màn
 * @param a.widths độ rộng người dùng đã kéo (px) theo khoá cột
 * @param a.view các dòng sau lọc / sắp
 * @param a.dataRows dòng dữ liệu (để cộng tổng)
 * @param a.coTong có dòng tổng hay không (như trên màn)
 * @returns trang tính; không ghi tệp, không đọc DOM
 */
export function bangXuatApp<T>(a: {
  cols: Column<T>[]; widths: Record<string, number>; view: { r: T }[]; dataRows: T[];
  title?: string; fileName?: string; footerLabel?: string | false; gon?: boolean; coTong: boolean; today?: string;
}): TrangXuat {
  const xcols = a.cols.filter((c) => !c.noExport);
  const cellValue = (c: Column<T>, r: T): string | number | Date => {
    const v = giaTri(c, r);
    if (v === null || v === undefined || (typeof v === 'string' && DAU_TRONG.has(v.trim()))) return '';
    if (laSo(c.type)) return Number(v);
    if (c.type === 'check') return v ? 'x' : '';
    // [2026-12-07 11:25 AM Võ Hoàng] NGHIEM-THU — NT-BH-098 T3: ô ngày / ngày giờ ra Excel là ngày thật (định dạng dd/mm/yyyy, dd/mm/yyyy hh:mm); chuỗi không phải ngày giữ nguyên chữ (đóng góp) — dời từ DataGrid.tsx (S047-45)
    if (c.type === 'date') return ngayExcel(String(v)) ?? fmtDate(String(v));
    if (c.type === 'datetime') return ngayExcel(String(v), true) ?? fmtDateTime(String(v));
    return String(v);
  };
  const aoa: (string | number | Date)[][] = [];
  const merges: [number, number, number, number][] = [];
  const title = a.title ?? '';
  if (title) aoa.push([title], []);
  const headerRows: number[] = [];
  if (xcols.some((c) => c.band)) {
    // Tiêu đề hai tầng: dòng nhóm (gộp ngang theo nhóm), dòng tên cột; cột không nhóm gộp dọc hai dòng.
    const r0 = aoa.length;
    aoa.push(xcols.map((c) => c.band ?? tenCot(c)), xcols.map((c) => tenCot(c)));
    headerRows.push(r0, r0 + 1);
    let ci = 0;
    const nhom: { band?: string; span: number }[] = [];
    for (const c of xcols) { const l = nhom[nhom.length - 1]; if (l && c.band && l.band === c.band) l.span += 1; else nhom.push({ band: c.band, span: 1 }); }
    for (const b of nhom) {
      if (b.band) { if (b.span > 1) merges.push([r0, ci, r0, ci + b.span - 1]); } else merges.push([r0, ci, r0 + 1, ci]);
      ci += b.span;
    }
  } else { headerRows.push(aoa.length); aoa.push(xcols.map((c) => tenCot(c))); }
  for (const { r } of a.view) aoa.push(xcols.map((c) => cellValue(c, r)));
  // [2026-12-02 09:30 PM kiennt] NT-MH-039 — bảng gọn: nhãn dòng tổng "Cộng" như bảng hàng của phiếu (đóng góp) — dời từ DataGrid.tsx (S047-45)
  if (a.coTong) {
    aoa.push(xcols.map((c, i) => {
      if (c.footerValue) return c.footerValue(a.dataRows);
      if (c.sum) return a.dataRows.reduce((t, r) => t + Math.round(Number(giaTri(c, r) ?? 0) * 100), 0) / 100;
      if (typeof c.footer === 'string' || typeof c.footer === 'number') return c.footer;
      return i === 0 ? `${a.footerLabel ?? (a.gon ? 'Cộng' : 'Tổng cộng')}` : '';
    }));
  }
  const numFmt: Record<number, string> = {};
  xcols.forEach((c, ci) => {
    if (c.type === 'qty') numFmt[ci] = '#,##0.###;(#,##0.###)'; else if (c.type === 'price') numFmt[ci] = '#,##0.####;(#,##0.####)';
    else if (c.type === 'date') numFmt[ci] = 'dd/mm/yyyy'; else if (c.type === 'datetime') numFmt[ci] = 'dd/mm/yyyy hh:mm';
  });
  const widths = xcols.map((c) => Math.min(60, Math.max(8, Math.round((a.widths[c.key] ?? c.width ?? (laSo(c.type) ? 110 : 140)) / 7))));
  const stamp = a.today ?? new Date().toISOString().slice(0, 10);
  return { fileName: `${a.fileName ?? 'bang'}-${stamp}.xlsx`, name: (title || 'Bang').slice(0, 31), rows: aoa, headerRows, merges, numFmt, widths };
}

/**
 * Trang tính của lõi chưa có dòng tiêu đề (lõi tìm tên màn ở `.bz-page-head h1`, app đặt ở `.page-title h1`):
 * chèn tiêu đề + một dòng trống lên đầu, dời chỉ số dòng tiêu đề cột và ô gộp xuống 2.
 * Trang đã có tiêu đề hoặc `title` rỗng thì trả nguyên.
 */
export function themTieuDe(s: TrangXuat, title: string, daCo: boolean): TrangXuat {
  if (!title || daCo) return s;
  return {
    ...s,
    name: title.slice(0, 31),
    rows: [[title], [], ...s.rows],
    headerRows: s.headerRows.map((r) => r + 2),
    merges: s.merges.map(([a, b, c, d]) => [a + 2, b, c + 2, d] as [number, number, number, number]),
  };
}
