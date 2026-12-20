// [2026-12-15 02:48 PM Võ Hoàng] PHASE-047 S047-43 — test sắp xếp DataGrid theo 7 ca của phụ lục kiểm toán View Framework 15/12:
//   tăng → giảm → bỏ, cột noSort, sắp cùng lọc cột, giữ dòng chọn (rowKey theo chỉ số gốc), tổng không đổi; vẽ tĩnh nút + aria-sort (đóng góp)
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buocSapXep, DataGrid, locSapXep, type Column, type SapXep } from './DataGrid';

type Dong = { id: string; so: string; ncc: string; tien: number };
const DONG: Dong[] = [
  { id: 'a', so: 'PN003', ncc: 'Bình An', tien: 500 },
  { id: 'b', so: 'PN001', ncc: 'An Phát', tien: 1500 },
  { id: 'c', so: 'PN002', ncc: 'Cường Thịnh', tien: 80 },
  { id: 'd', so: 'PN004', ncc: 'Bình An', tien: 2500 },
];
const COT: Column<Dong>[] = [
  { key: 'so', header: 'Số phiếu', value: (r) => r.so },
  { key: 'ncc', header: 'Nhà cung cấp', value: (r) => r.ncc },
  { key: 'tien', header: 'Tiền', type: 'money', value: (r) => r.tien, sum: true },
  { key: 'ghichu', header: 'Ghi chú', value: () => '', noSort: true },
];
const ids = (l: { r: Dong }[]) => l.map((x) => x.r.id);
const sapCot = (sort: SapXep | null, filters?: Record<string, string>) => locSapXep(DONG, COT, { sort, filters, active: true });

describe('S047-43 — DataGrid sắp xếp theo cột', () => {
  it('1–3. bấm lần 1 tăng, lần 2 giảm, lần 3 bỏ; bấm cột khác bắt đầu lại từ tăng', () => {
    let s: SapXep | null = null;
    s = buocSapXep(s, 'tien'); expect(s).toEqual({ key: 'tien', dir: 1 });
    expect(ids(sapCot(s))).toEqual(['c', 'a', 'b', 'd']);
    s = buocSapXep(s, 'tien'); expect(s).toEqual({ key: 'tien', dir: -1 });
    expect(ids(sapCot(s))).toEqual(['d', 'b', 'a', 'c']);
    s = buocSapXep(s, 'tien'); expect(s).toBeNull();
    expect(ids(sapCot(s))).toEqual(['a', 'b', 'c', 'd']);
    expect(buocSapXep({ key: 'tien', dir: -1 }, 'so')).toEqual({ key: 'so', dir: 1 });
  });

  it('sắp chữ theo tiếng Việt và giữ thứ tự gốc khi bằng nhau', () => {
    expect(ids(sapCot({ key: 'ncc', dir: 1 }))).toEqual(['b', 'a', 'd', 'c']);
  });

  it('4. cột noSort không sắp (kể cả khi trạng thái trỏ vào nó) và không có nút', () => {
    expect(ids(sapCot({ key: 'ghichu', dir: -1 }))).toEqual(['a', 'b', 'c', 'd']);
    // [2026-12-19 09:26 AM Võ Hoàng] PHASE-047 — S047-45 đợt 3: lưới lõi là mặc định — lưới app (lùi bằng ?luoi=app) kiểm bằng `loi={false}`, lưới lõi phải ra cùng kết quả (đóng góp)
    const thCua = (html: string) => html.slice(html.lastIndexOf('<th', html.indexOf('Ghi chú')), html.indexOf('</th>', html.indexOf('Ghi chú')));
    const app = renderToStaticMarkup(<DataGrid loi={false} rows={DONG} columns={COT} rowKey={(r) => r.id} />);
    expect(app.match(/class="dgrid-sort[" ]/g)).toHaveLength(3);
    expect(thCua(app)).not.toContain('dgrid-sort');
    const loi = renderToStaticMarkup(<DataGrid rows={DONG} columns={COT} rowKey={(r) => r.id} />).replace(/<style[\s\S]*?<\/style>/g, '');
    expect(loi.match(/class="bz-grid-sort-btn[" ]/g)).toHaveLength(3);
    expect(thCua(loi)).not.toContain('bz-grid-sort-btn');
  });

  it('5. sắp chạy cùng lọc cột (lọc trước, sắp sau)', () => {
    expect(ids(sapCot({ key: 'tien', dir: -1 }, { tien: '>100' }))).toEqual(['d', 'b', 'a']);
    expect(ids(sapCot({ key: 'so', dir: 1 }, { ncc: 'binh an' }))).toEqual(['a', 'd']);
  });

  it('6. dòng chọn giữ đúng: mỗi dòng mang chỉ số gốc nên rowKey không đổi khi đổi thứ tự', () => {
    const rowKey = (r: Dong, i: number) => `${r.id}-${i}`;
    const goc = new Map(locSapXep(DONG, COT, {}).map(({ r, i }) => [r.id, rowKey(r, i)]));
    for (const s of [{ key: 'tien', dir: 1 }, { key: 'tien', dir: -1 }, { key: 'ncc', dir: 1 }] as SapXep[]) {
      for (const { r, i } of sapCot(s)) expect(rowKey(r, i)).toBe(goc.get(r.id));
    }
  });

  it('7. tổng cộng không đổi khi sắp; đổi đúng theo lọc', () => {
    const tong = (l: { r: Dong }[]) => l.reduce((t, x) => t + x.r.tien, 0);
    expect(tong(sapCot({ key: 'tien', dir: -1 }))).toBe(tong(sapCot(null)));
    expect(tong(sapCot({ key: 'ncc', dir: 1 }, { tien: '>100' }))).toBe(tong(sapCot(null, { tien: '>100' })));
    expect(tong(sapCot(null, { tien: '>100' }))).toBe(4500);
  });

  it('defaultSort: bảng mở đã sắp, tiêu đề có aria-sort và nút đang bật', () => {
    for (const [loi, nutBat] of [[false, 'dgrid-sort on'], [true, 'bz-grid-sort-btn bz-on']] as const) {
      const html = renderToStaticMarkup(<DataGrid loi={loi} rows={DONG} columns={COT} rowKey={(r) => r.id} defaultSort={{ key: 'tien', dir: 'desc' }} />);
      expect(html).toContain('aria-sort="descending"');
      expect(html).toContain(nutBat);
      expect(html.indexOf('PN004')).toBeLessThan(html.indexOf('PN001'));
      expect(html.indexOf('PN001')).toBeLessThan(html.indexOf('PN003'));
      const khong = renderToStaticMarkup(<DataGrid loi={loi} rows={DONG} columns={COT} rowKey={(r) => r.id} />);
      expect(khong).not.toContain('aria-sort');
    }
  });
});
