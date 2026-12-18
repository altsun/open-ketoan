// [2026-12-18 12:42 PM Võ Hoàng] PHASE-047 — S047-45: bí danh CSS lưới app → lưới lõi, dịch tự động từ CSS gốc của app (không chép tay, không lệch) + icon lucide cho nút lọc / mở nhóm (đóng góp)
/**
 * Lưới lõi (`bz-grid-*`) mặc áo của lưới app (`dgrid-*`) — S047-45 đợt 2a.
 *
 * Giao diện riêng của app viết cho lớp `dgrid-*` (≈ 170 luật ở 10 tệp CSS) và cho bảng gốc `table.grid` / `.table-wrap`.
 * Thay vì chép tay sang `bz-grid-*` (hai bản, sớm muộn lệch), {@link doiLopLuoi} đọc chính CSS đó và sinh luật tương ứng:
 * chỉ giữ bộ chọn có chạm lưới, đổi tên lớp theo {@link DOI_LOP}, bỏ phần còn lại. Sửa CSS gốc ⇒ bí danh tự theo.
 *
 * Quy tắc:
 *  - bộ chọn "chạm lưới" khi có `.dgrid*`, `table.grid` hay `.table-wrap` NGOÀI `:not(…)`
 *    (vd `.bd table:not(.dgrid-table)` nói về bảng KHÁC lưới ⇒ bỏ, nếu giữ sẽ tô nhầm cả lưới app);
 *  - trong `:is(…)` / `:where(…)` chỉ giữ nhánh chạm lưới, để luật sinh ra không đè lên bảng khác (`.mh-mini`…);
 *  - `@media` / `@supports` / `@container` / `@layer` đi vào trong; `@keyframes`, `@font-face`, `@import` bỏ (bản gốc vẫn nạp);
 *  - lớp chung (`num`, `on`, `btn`, `muted`…) chỉ đổi trong bộ chọn chạm lưới;
 *  - lớp "mượn" ({@link LOP_MUON}: nút, ô nhập, chữ mờ…) mà lưới app gắn thêm cho phần tử của nó: luật toàn cục CHỈ gồm các lớp đó
 *    (vd `.btn-ghost:hover`) cũng dịch sang lớp lõi tương ứng (`.bz-grid-btn:hover`) — nút của lõi mặc kiểu nút của app;
 *  - `dgrid-sort` (nút ↕ riêng của app) ↔ `bz-grid-sort-btn` (open-silk #789, `sortTrigger="button"`), KHÔNG phải `bz-grid-sort`
 *    (lõi 0.9.4 bọc cả chữ tiêu đề trong nút đó — đổi theo sẽ làm xám chữ tiêu đề).
 */

/** Lớp app → lớp lõi. Lớp `dgrid-<x>` không có ở đây đổi thành `bz-grid-<x>`. */
export const DOI_LOP: Readonly<Record<string, string>> = {
  'dgrid': 'bz-grid',
  'dgrid-ghim': 'bz-grid-pin',
  'dgrid-ghim-trai': 'bz-grid-pin-left',
  'dgrid-ghim-phai': 'bz-grid-pin-right',
  'dgrid-ghim-bien': 'bz-grid-pin-edge',
  'dgrid-resize-trai': 'bz-grid-resize-left',
  'dgrid-chooser-gon': 'bz-grid-chooser-slim',
  'dgrid-chooser-drop': 'bz-grid-drop',
  'dgrid-chooser-reset': 'bz-grid-reset',
  'dgrid-chan': 'bz-grid-foot',
  'dgrid-sort': 'bz-grid-sort-btn',
  'dg-trong': 'bz-grid-empty',
  'table-wrap': 'bz-grid-wrap',
  'grid': 'bz-grid-table',
  // lớp chung của lưới app → lớp lõi tương ứng (data-grid.js / grid-view.js / grid-rows.js 0.9.4)
  'num': 'bz-num',
  'mono': 'bz-mono',
  'center': 'bz-center',
  'on': 'bz-on',
  'over': 'bz-over',
  'compact': 'bz-grid-compact',
  'gon': 'bz-grid-slim',
  'clickable': 'bz-click',
  'group-row': 'bz-grid-grouped',
  'bold': 'bz-strong',
  'selected': 'bz-selected',
  'band': 'bz-band',
  'empty': 'bz-band-empty',
  'btn': 'bz-grid-btn',
  'btn-sm': 'bz-grid-btn',
  'btn-ghost': 'bz-grid-btn',
  'btn-primary': 'bz-grid-btn-primary',
  'muted': 'bz-grid-muted',
  'spacer': 'bz-grid-sp',
  'checkbox': 'bz-grid-opt',
  'input': 'bz-input',
  'all': 'bz-all',
  'v': 'bz-v',
  'n': 'bz-n',
};

const CHAM_LUOI = /\.dgrid(?![\w])|\.dgrid-|\.dg-trong(?![\w-])|table\.grid(?![\w-])|\.table-wrap(?![\w-])/;

/** Lớp toàn cục lưới app gắn cho nút / ô nhập / chữ phụ của nó; luật chỉ gồm các lớp này áp cả lên phần tử lõi tương ứng. */
export const LOP_MUON: ReadonlySet<string> = new Set(['btn', 'btn-sm', 'btn-ghost', 'btn-primary', 'muted', 'spacer', 'checkbox', 'input']);

/** Bộ chọn chỉ gồm lớp mượn (ít nhất một lớp, không lớp nào khác). */
function chiLopMuon(sel: string): boolean {
  const lop = [...sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1] ?? '');
  return lop.length > 0 && lop.every((l) => LOP_MUON.has(l));
}

/** Bỏ các nhóm `:not(…)` (kể cả lồng ngoặc) để xét bộ chọn có thật sự nói về lưới không. */
function boNot(sel: string): string {
  let out = '';
  for (let i = 0; i < sel.length; i++) {
    if (sel.startsWith(':not(', i)) { i = dongNgoac(sel, i + 4); continue; }
    out += sel[i];
  }
  return out;
}

/** Vị trí `)` khớp với `(` ở `mo`. */
function dongNgoac(s: string, mo: number): number {
  let sau = 0;
  for (let i = mo; i < s.length; i++) {
    if (s[i] === '(') sau++;
    else if (s[i] === ')' && --sau === 0) return i;
  }
  return s.length - 1;
}

/** Tách theo dấu phẩy ở mức ngoài cùng (không tách trong ngoặc). */
function tachPhay(s: string): string[] {
  const out: string[] = [];
  let sau = 0, dau = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') sau++;
    else if (ch === ')') sau--;
    else if (ch === ',' && sau === 0) { out.push(s.slice(dau, i)); dau = i + 1; }
  }
  out.push(s.slice(dau));
  return out.map((x) => x.trim()).filter(Boolean);
}

const chamLuoi = (sel: string) => { const goc = boNot(sel); return CHAM_LUOI.test(goc) || chiLopMuon(goc); };

/** Trong `:is(…)` / `:where(…)` có nhánh chạm lưới thì chỉ giữ các nhánh đó. */
function locIs(sel: string): string {
  let out = '';
  for (let i = 0; i < sel.length; i++) {
    const m = /^:(is|where)\(/.exec(sel.slice(i, i + 7));
    if (m) {
      const mo = i + m[0].length - 1;
      const dong = dongNgoac(sel, mo);
      const nhanh = tachPhay(sel.slice(mo + 1, dong));
      const giu = nhanh.filter(chamLuoi);
      out += `:${m[1]}(${(giu.length ? giu : nhanh).join(', ')})`;
      i = dong;
      continue;
    }
    out += sel[i];
  }
  return out;
}

/** Đổi tên lớp trong một bộ chọn đã chạm lưới. */
function doiTen(sel: string, giuLopMuon: boolean): string {
  return sel.replace(/\.(-?[_a-zA-Z][\w-]*)/g, (all, ten: string) => {
    if (giuLopMuon && LOP_MUON.has(ten)) return all;
    const moi = DOI_LOP[ten] ?? (ten.startsWith('dgrid-') ? `bz-grid-${ten.slice(6)}` : undefined);
    return moi ? `.${moi}` : all;
  });
}

/**
 * Một bộ chọn (có thể nhiều nhánh) → bộ chọn cho lưới lõi, hoặc '' khi không nhánh nào chạm lưới.
 * Nhánh có lớp mượn (`btn`, `muted`…) cho thêm bản giữ nguyên lớp đó: nội dung ô do màn vẽ vẫn mang lớp của app
 * (vd `.dgrid-table td .btn` ⇒ `.bz-grid-table td .bz-grid-btn, .bz-grid-table td .btn`). Bản đó chỉ thêm khi đã có
 * lớp lõi — không chép lại luật toàn cục nguyên văn.
 */
export function doiBoChon(selector: string): string {
  const out = new Set<string>();
  for (const nhanh of tachPhay(selector).filter(chamLuoi)) {
    const s = locIs(nhanh);
    out.add(doiTen(s, false));
    const giu = doiTen(s, true);
    if (giu !== s) out.add(giu);
  }
  return [...out].join(', ');
}

/** Vị trí `}` khớp với `{` ở `mo`, bỏ qua chuỗi trong nháy. */
function dongKhoi(s: string, mo: number): number {
  let sau = 0;
  for (let i = mo; i < s.length; i++) {
    const ch = s[i];
    if (ch === '"' || ch === "'") { const j = s.indexOf(ch, i + 1); i = j < 0 ? s.length : j; continue; }
    if (ch === '{') sau++;
    else if (ch === '}' && --sau === 0) return i;
  }
  return s.length;
}

const VAO_TRONG = /^@(media|supports|container|layer)\b/i;

/**
 * Sinh CSS bí danh cho lưới lõi từ CSS của app: chỉ luật có bộ chọn chạm lưới, lớp đã đổi sang `bz-grid-*`.
 * Hàm thuần, không đụng DOM.
 */
export function doiLopLuoi(css: string): string {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const mo = s.indexOf('{', i);
    const cham = s.indexOf(';', i);
    if (mo < 0) break;
    // câu @ không khối (`@import …;`, `@charset …;`) đứng trước khối kế tiếp
    if (cham >= 0 && cham < mo && s.slice(i, cham).trim().startsWith('@')) { i = cham + 1; continue; }
    const dau = s.slice(i, mo).trim();
    const dong = dongKhoi(s, mo);
    const than = s.slice(mo + 1, dong);
    if (dau.startsWith('@')) {
      if (VAO_TRONG.test(dau)) {
        const trong = doiLopLuoi(than);
        if (trong) out.push(`${dau}{${trong}}`);
      }
    } else {
      const sel = doiBoChon(dau);
      if (sel) out.push(`${sel}{${than.trim()}}`);
    }
    i = dong + 1;
  }
  return out.join('\n');
}

const svg = (hinh: string, mau = '#000') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${mau}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${hinh}</svg>`)}")`;

// [2026-12-18 03:53 PM Võ Hoàng] PHASE-047 — S047-45: icon nút thanh công cụ (FilterX / FileSpreadsheet / Columns3) và mũi tên dòng nhóm, gắn qua móc lõi SUC-01d (open-silk #796); chưa ghim bản có móc thì luật không khớp phần tử nào (đóng góp)
/** Hình lucide-react 0.454 mà lưới app dùng (`Filter`, `ChevronRight`, `Search`, `FilterX`, `FileSpreadsheet`, `Columns3`). */
export const HINH_LUCIDE = {
  filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  filterX: '<path d="M13.013 3H2l8 9.46V19l4 2v-8.54l.9-1.055"/><path d="m22 3-5 5"/><path d="m17 3 5 5"/>',
  fileSpreadsheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  columns3: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
} as const;

/**
 * Icon của lưới app đặt lên nút lõi (lõi dùng ký tự ▾ / ▸): ẩn ký tự, vẽ hình lucide bằng mask theo màu chữ.
 * Chỉ áp trong khung `.luoi-loi` của bộ chuyển.
 */
export const CSS_BIEU_TUONG = [
  '.luoi-loi .bz-grid-funnel, .luoi-loi .bz-grid-toggle { font-size: 0; line-height: 0; }',
  '.luoi-loi .bz-grid-funnel::before, .luoi-loi .bz-grid-toggle::before { content: ""; display: inline-block; background: currentColor; -webkit-mask: var(--luoi-hinh) center / contain no-repeat; mask: var(--luoi-hinh) center / contain no-repeat; }',
  `.luoi-loi .bz-grid-funnel::before { width: 11px; height: 11px; --luoi-hinh: ${svg(HINH_LUCIDE.filter)}; }`,
  `.luoi-loi .bz-grid-toggle::before { width: 14px; height: 14px; --luoi-hinh: ${svg(HINH_LUCIDE.chevronRight)}; transition: transform .12s; }`,
  '.luoi-loi .bz-grid-toggle[aria-expanded="true"]::before { transform: rotate(90deg); }',
  // dòng nhóm: lõi ghi ▾ / ▸ trong span.bz-grid-caret (SUC-01d) — vẽ ChevronRight 13px như lưới app, xoay khi mở
  '.luoi-loi .bz-grid-caret { font-size: 0; line-height: 0; }',
  `.luoi-loi .bz-grid-caret::before { content: ""; display: inline-block; width: 13px; height: 13px; vertical-align: -2px; background: currentColor; -webkit-mask: ${svg(HINH_LUCIDE.chevronRight)} center / contain no-repeat; mask: ${svg(HINH_LUCIDE.chevronRight)} center / contain no-repeat; transition: transform .12s; }`,
  '.luoi-loi .bz-grid-grouprow[aria-expanded="true"] .bz-grid-caret::before { transform: rotate(90deg); }',
  // nút thanh công cụ (SUC-01d): icon 14px trước chữ như lưới app (khoảng cách lấy từ gap của .btn đã dịch sang .bz-grid-btn); Mở hết / Thu hết của dạng cây app không có icon nên để chữ
  '.luoi-loi :is(.bz-grid-btn-clear, .bz-grid-btn-export, .bz-grid-btn-export-all, .bz-grid-btn-export-page, .bz-grid-btn-columns)::before { content: ""; display: inline-block; width: 14px; height: 14px; flex: none; background: currentColor; -webkit-mask: var(--luoi-hinh) center / contain no-repeat; mask: var(--luoi-hinh) center / contain no-repeat; }',
  `.luoi-loi .bz-grid-btn-clear::before { --luoi-hinh: ${svg(HINH_LUCIDE.filterX)}; }`,
  `.luoi-loi :is(.bz-grid-btn-export, .bz-grid-btn-export-all, .bz-grid-btn-export-page)::before { --luoi-hinh: ${svg(HINH_LUCIDE.fileSpreadsheet)}; }`,
  `.luoi-loi .bz-grid-btn-columns::before { --luoi-hinh: ${svg(HINH_LUCIDE.columns3)}; }`,
  // ô lọc chữ: lõi đặt chỗ trống "⌕" — ẩn, vẽ kính lúp như lưới app (ô số giữ gợi ý ">, <, =…")
  '.luoi-loi .bz-grid-filter input:not(.bz-num)::placeholder { color: transparent; }',
  `.luoi-loi .bz-grid-filter input:not(.bz-num):placeholder-shown { background-image: ${svg(HINH_LUCIDE.search, '#94a3b8')}; background-repeat: no-repeat; background-position: 6px center; background-size: 12px 12px; }`,
].join('\n');
