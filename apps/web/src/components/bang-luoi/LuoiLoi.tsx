// [2026-12-17 11:28 PM Võ Hoàng] PHASE-047 — S047-45: bộ chuyển DataGrid của app sang DataGrid của lõi (@bizcity/web-shell 0.9.4), bật theo cờ — đợt bật thử, mặc định vẫn lưới app (đóng góp)
/**
 * Lưới lõi đứng sau `@/components/DataGrid` (S047-45, đợt bật thử). Màn KHÔNG đổi import:
 * `DataGrid` gọi bộ chuyển này khi màn truyền `loi` hoặc khi cờ `luoiLoiBat()` bật trên máy.
 *
 * Ánh xạ props app → lõi:
 *  - `gon` → `slim`, `khongChan` → `hideCount`; sắp xếp luôn bật (`sortable`) như lưới app;
 *  - khoá lưu giữ tiền tố cũ `ketoan.grid.` (người dùng không mất độ rộng / cột ẩn đã chỉnh);
 *  - tự vừa chiều cao theo `.ws-panel`; bảng trống hiện hình hộp rỗng (`KhongDuLieu`);
 *  - Xuất Excel qua `luuExcel` (lib/excelChuan), tiêu đề tệp lấy tên màn ở `.page-title h1` như lưới app;
 *  - cột cuối tiêu đề "Chức năng" mà màn chưa khai `ghim` thì tự ghim phải (như lưới app).
 * Chưa khớp (chờ lõi, xem 40-MASTER-CHECKLIST S047-45): lõi sắp khi bấm chữ tiêu đề, app chỉ sắp bằng nút ↕;
 * lớp CSS lõi là `bz-grid-*`, giao diện riêng của app viết cho `dgrid-*`.
 */
import { useEffect, useMemo, useRef } from 'react';
import { DataGrid as LuoiCuaLoi, DataGridStyles, type Column as CotLoi, type ExportSheet } from '@bizcity/web-shell/data-grid';
import { KhongDuLieu } from '../KhongDuLieu';
import { laCotChucNang, type Column, type DataGridProps } from '../DataGrid';
import { themTieuDe } from './xuatBang';

/** Tiền tố khoá lưu của lưới app (giữ để không mất cài đặt cũ). */
export const TIEN_TO_LUU = 'ketoan.grid.';
const CO_LUOI_LOI = 'ketoan.luoi-loi';

/**
 * Cờ bật thử lưới lõi trên máy này: `?luoi=loi` trên địa chỉ (nhớ lại), `?luoi=app` để tắt.
 * Không có `window` / bộ nhớ bị chặn ⇒ tắt.
 */
export function luoiLoiBat(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search).get('luoi');
    if (q === 'loi') window.localStorage.setItem(CO_LUOI_LOI, '1');
    else if (q === 'app') window.localStorage.removeItem(CO_LUOI_LOI);
    return window.localStorage.getItem(CO_LUOI_LOI) === '1';
  } catch { return false; } // nuot-loi: trình duyệt chặn bộ nhớ (chế độ riêng tư) — giữ lưới app
}

/** Cột app → cột lõi: cột cuối "Chức năng" chưa khai ghim thì ghim phải. Không đổi mảng khi không cần. */
export function cotChoLoi<T>(cols: Column<T>[]): CotLoi<T>[] {
  const cuoi = cols[cols.length - 1];
  if (!cuoi || cuoi.ghim || !laCotChucNang(cuoi)) return cols as CotLoi<T>[];
  return [...cols.slice(0, -1), { ...cuoi, ghim: 'phai' }] as CotLoi<T>[];
}

/** Lưới lõi nhận props của lưới app. */
export function LuoiLoi<T>(p: DataGridProps<T> & { loi?: boolean }) {
  const goc = useRef<HTMLDivElement>(null);
  // Nút ngoài bảng mở hộp Cột mang data-dgrid-cot (lưới app); lõi nhận data-bz-grid-columns — gắn thêm để bấm nút không bị coi là bấm ra ngoài hộp.
  useEffect(() => { if (p.columnsRef) document.querySelectorAll('[data-dgrid-cot]:not([data-bz-grid-columns])').forEach((el) => el.setAttribute('data-bz-grid-columns', '')); });
  const columns = useMemo(() => cotChoLoi(p.columns), [p.columns]);
  const xuat = async (s: ExportSheet) => {
    const ten = p.exportTitle ?? goc.current?.closest('.ws-panel, .page')?.querySelector('.page-title h1')?.textContent ?? '';
    const trang = themTieuDe(s, ten, p.exportTitle !== undefined);
    const { luuExcel } = await import('@/lib/excelChuan');
    await luuExcel(trang.fileName, [{ name: trang.name, rows: trang.rows, headerRows: trang.headerRows, merges: trang.merges, numFmt: trang.numFmt, widths: trang.widths, plainBody: true }]);
  };
  return (
    <div ref={goc} className="luoi-loi" style={{ display: 'contents' }}>
      <DataGridStyles />
      <LuoiCuaLoi<T>
        rows={p.rows}
        columns={columns}
        rowKey={p.rowKey}
        storageKey={p.storageKey}
        storagePrefix={TIEN_TO_LUU}
        fitWithin=".ws-panel"
        sortable
        defaultSort={p.defaultSort}
        onRowClick={p.onRowClick}
        onRowDoubleClick={p.onRowDoubleClick}
        onSelect={p.onSelect}
        rowKind={p.rowKind}
        rowClassName={p.rowClassName}
        groupLabel={p.groupLabel}
        footerLabel={p.footerLabel}
        topRows={p.topRows}
        bottomRows={p.bottomRows}
        emptyText={p.emptyText}
        empty={<KhongDuLieu chu={p.emptyText} size={64} />}
        maxHeight={p.maxHeight}
        minFitHeight={p.minFitHeight}
        note={p.note}
        exportName={p.exportName}
        exportTitle={p.exportTitle}
        onExport={xuat}
        onExportAll={p.onExportAll}
        groupable={p.groupable}
        defaultGroups={p.defaultGroups}
        exportRef={p.exportRef}
        viewRef={p.viewRef}
        compact={p.compact}
        onFilterChange={p.onFilterChange}
        slim={p.gon}
        hideCount={p.khongChan}
        columnsRef={p.columnsRef}
      />
    </div>
  );
}
