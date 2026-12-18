// [2026-12-18 12:42 PM Võ Hoàng] PHASE-047 — S047-45 đợt 2a: test bí danh CSS dgrid-* → bz-grid-* — luật đổi tên, lọc bộ chọn, CSS thật của app, lớp sinh ra phải có trong lưới lõi (đóng góp)
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { CSS_BIEU_TUONG, HINH_LUCIDE, doiBoChon, doiLopLuoi } from './bietDanhCss';

const DAY = dirname(fileURLToPath(import.meta.url));
const SRC = join(DAY, '..', '..');

describe('doiBoChon — đổi tên lớp, lọc bộ chọn', () => {
  it('lớp dgrid-* và lớp chung trong bộ chọn chạm lưới', () => {
    expect(doiBoChon('.dgrid-table td.num')).toBe('.bz-grid-table td.bz-num');
    expect(doiBoChon('.dgrid.compact table.dgrid-table')).toBe('.bz-grid.bz-grid-compact table.bz-grid-table');
    expect(doiBoChon('.dgrid-table th.dgrid-ghim.dgrid-ghim-phai.dgrid-ghim-bien')).toBe('.bz-grid-table th.bz-grid-pin.bz-grid-pin-right.bz-grid-pin-edge');
    expect(doiBoChon('.dgrid-chan .btn')).toBe('.bz-grid-foot .bz-grid-btn, .bz-grid-foot .btn');
    expect(doiBoChon('.dgrid-sort.on')).toBe('.bz-grid-sort-btn.bz-on');
    expect(doiBoChon('table.grid tr.group-row td')).toBe('table.bz-grid-table tr.bz-grid-grouped td');
    expect(doiBoChon('.table-wrap')).toBe('.bz-grid-wrap');
  });

  it('chỉ giữ nhánh chạm lưới; lớp chung ngoài lưới giữ nguyên', () => {
    expect(doiBoChon('.btn.on, .dgrid-funnel.on')).toBe('.bz-grid-funnel.bz-on');
    expect(doiBoChon('.page .btn, .card .muted')).toBe('');
    expect(doiBoChon('.btn-danger, .btn-xs')).toBe('');
    expect(doiBoChon('.notes-b09 .grid')).toBe('');
    expect(doiBoChon('table.grid-table th')).toBe('');
  });

  it('nút trong ô do màn vẽ (lớp app) vẫn ăn luật lưới', () => {
    expect(doiBoChon('.dgrid-table td .btn.btn-sm')).toBe('.bz-grid-table td .bz-grid-btn.bz-grid-btn, .bz-grid-table td .btn.btn-sm');
  });

  it('luật chỉ gồm lớp mượn (nút, ô nhập, chữ mờ) áp cả lên phần tử lõi', () => {
    expect(doiBoChon('.btn-ghost:hover')).toBe('.bz-grid-btn:hover');
    expect(doiBoChon('.btn.btn-primary, .btn-danger')).toBe('.bz-grid-btn.bz-grid-btn-primary');
    expect(doiBoChon('.input:focus')).toBe('.bz-input:focus');
  });

  it('chỉ nhắc lưới trong :not(…) ⇒ nói về bảng khác, bỏ', () => {
    expect(doiBoChon('.bd table:not(.dgrid-table) th')).toBe('');
    expect(doiBoChon('html .bang-dong-khung tr:not(.dgrid-filter) > th, .dgrid-filter input')).toBe('.bz-grid-filter input');
  });

  it(':is(…) chỉ giữ nhánh chạm lưới — không sinh luật đè bảng khác', () => {
    expect(doiBoChon(':is(.mh-mini, .voucher-lines, table.grid:not(.dgrid-table)) > tbody > tr > td'))
      .toBe(':is(table.bz-grid-table:not(.bz-grid-table)) > tbody > tr > td');
    expect(doiBoChon('html .hop-toan :is(table, .bang-dong-khung, .dgrid, .vf-grid-wrap)')).toBe('html .hop-toan :is(.bz-grid)');
  });
});

describe('doiLopLuoi — cả tệp CSS', () => {
  it('bỏ luật không chạm lưới, chú thích, @keyframes / @import; đi vào @media', () => {
    const css = `@import url("x.css");
/* .dgrid { color: red } */
.page { padding: 4px; }
.dgrid-row td { height: 36px; }
@keyframes quay { from { opacity: 0 } to { opacity: 1 } }
@media print { .dgrid-sort { display: none !important; } .page { margin: 0 } }
@media (max-width: 600px) { .page { margin: 0 } }
.dgrid-chip::after { content: "}"; }`;
    expect(doiLopLuoi(css)).toBe([
      '.bz-grid-row td{height: 36px;}',
      '@media print{.bz-grid-sort-btn{display: none !important;}}',
      '.bz-grid-chip::after{content: "}";}',
    ].join('\n'));
  });

  it('icon: ẩn ký tự ▾ / ▸ của lõi, vẽ hình lucide chỉ trong khung bộ chuyển', () => {
    expect(CSS_BIEU_TUONG).toContain('.luoi-loi .bz-grid-funnel');
    expect(CSS_BIEU_TUONG).toContain('.luoi-loi .bz-grid-toggle[aria-expanded="true"]');
    expect(CSS_BIEU_TUONG).toContain(encodeURIComponent('22 3 2 3 10 12.46'));
  });

  it('icon nút thanh công cụ và mũi tên nhóm (SUC-01d): Bỏ lọc = FilterX, Xuất = FileSpreadsheet, Cột = Columns3; nhóm xoay khi mở', () => {
    expect(CSS_BIEU_TUONG).toMatch(/\.bz-grid-btn-clear::before \{ --luoi-hinh: url\("data:image\/svg\+xml,[^"]*M13\.013/);
    expect(CSS_BIEU_TUONG).toContain(':is(.bz-grid-btn-export, .bz-grid-btn-export-all, .bz-grid-btn-export-page)::before { --luoi-hinh: ' );
    expect(CSS_BIEU_TUONG).toContain('.bz-grid-grouprow[aria-expanded="true"] .bz-grid-caret::before { transform: rotate(90deg); }');
    expect(CSS_BIEU_TUONG).not.toMatch(/bz-grid-btn-(expand|collapse)/);
  });

  it('hình lucide khớp đúng bản lucide-react đang cài (đổi bản thì test báo)', () => {
    const goc = dirname(createRequire(import.meta.url).resolve('lucide-react/package.json'));
    const tep: Record<string, string> = { filter: 'filter', chevronRight: 'chevron-right', search: 'search', filterX: 'filter-x', fileSpreadsheet: 'file-spreadsheet', columns3: 'columns-3' };
    for (const [k, ten] of Object.entries(tep)) {
      const ma = readFileSync(join(goc, 'dist', 'esm', 'icons', `${ten}.js`), 'utf8');
      const hinh = HINH_LUCIDE[k as keyof typeof HINH_LUCIDE];
      for (const m of hinh.matchAll(/(d|points)="([^"]+)"/g)) expect(ma, `${k}: ${m[2]}`).toContain(`${m[1]}: "${m[2]}"`);
    }
  });
});

/** Mọi tệp .css trong src có luật lưới. */
function tepCssCoLuoi(): string[] {
  const out: string[] = [];
  const di = (d: string) => {
    for (const ten of readdirSync(d)) {
      const p = join(d, ten);
      if (statSync(p).isDirectory()) { if (ten !== 'node_modules') di(p); }
      else if (ten.endsWith('.css') && /\.dgrid|\.dg-trong(?![\w-])|table\.grid(?![\w-])|\.table-wrap(?![\w-])/.test(readFileSync(p, 'utf8'))) out.push(relative(SRC, p).replace(/\\/g, '/'));
    }
  };
  di(SRC);
  return out.sort();
}

/** Mã của lưới lõi đang ghim — để biết một lớp bz-* có thật hay không. */
function maLoi(): string {
  const goi = dirname(createRequire(import.meta.url).resolve('@bizcity/web-shell/data-grid'));
  return ['data-grid.js', 'grid-view.js', 'grid-rows.js', 'grid-footer.js'].map((f) => readFileSync(join(goi, f), 'utf8')).join('\n');
}
// lớp lõi đã gộp ở open-silk nhưng chưa phát hành: bz-grid-sort-btn (SUC-01c #789), móc icon (SUC-01d #796) — xoá khi ghim bản có chúng
const CHO_LOI = new Set(['bz-grid-sort-btn', 'bz-grid-caret', 'bz-grid-btn-clear', 'bz-grid-btn-export', 'bz-grid-btn-export-all', 'bz-grid-btn-export-page', 'bz-grid-btn-columns']);

describe('CSS thật của app', () => {
  const tep = tepCssCoLuoi();

  it('bộ chuyển nạp đủ mọi tệp CSS có luật lưới (thêm tệp mới ⇒ thêm vào napBietDanhLuoi)', () => {
    const nguon = readFileSync(join(DAY, 'LuoiLoi.tsx'), 'utf8');
    const nap = [...nguon.matchAll(/import\('([^']+\.css)\?raw'\)/g)].map((m) => relative(SRC, join(DAY, m[1] ?? '')).replace(/\\/g, '/')).sort();
    expect(nap).toEqual(tep);
  });

  it('bản dịch không còn dgrid, và mọi lớp bz-* sinh ra đều có trong lưới lõi', () => {
    const loi = maLoi();
    const coTrongLoi = (lop: string) => CHO_LOI.has(lop) || loi.includes(lop) || (lop.startsWith('bz-grid-pin-') && loi.includes('bz-grid-pin-${'));
    let tong = 0;
    for (const f of tep) {
      const ra = doiLopLuoi(readFileSync(join(SRC, f), 'utf8'));
      expect(ra, f).not.toMatch(/dgrid|dg-trong|table\.grid(?![\w-])|\.table-wrap(?![\w-])/);
      tong += ra.split('\n').filter(Boolean).length;
      const lop = new Set([...ra.matchAll(/\.(bz-[\w-]+)/g)].map((m) => m[1] ?? ''));
      for (const l of lop) expect(coTrongLoi(l), `${f}: .${l} không có trong lưới lõi`).toBe(true);
    }
    expect(tong).toBeGreaterThan(150);
  });

  it('icon: mọi lớp bz-* trong CSS_BIEU_TUONG có trong lưới lõi (hoặc đang chờ phát hành)', () => {
    const loi = maLoi();
    const lop = new Set([...CSS_BIEU_TUONG.matchAll(/\.(bz-[\w-]+)/g)].map((m) => m[1] ?? ''));
    for (const l of lop) expect(CHO_LOI.has(l) || loi.includes(l), `.${l} không có trong lưới lõi`).toBe(true);
    for (const l of CHO_LOI) expect(lop.has(l) || l === 'bz-grid-sort-btn', `.${l} chờ mà không dùng`).toBe(true);
  });
});
