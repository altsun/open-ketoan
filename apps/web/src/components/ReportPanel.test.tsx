// [2026-12-15 10:23 AM Võ Hoàng] PHASE-047 — S047-39: báo cáo theo khuôn MH11 — thanh trên ct-toolbar, không còn ghim bảng lọc,
//   ô lọc luôn dựng trong ngăn Bộ lọc (vẽ tĩnh như khung.test.tsx) (đóng góp)
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { FilterLayout } from './ReportPanel';
import { DataGrid } from './DataGrid';
import { useNutBang } from './khung/HopThoaiChung';

const ve = (n: ReactNode) => renderToStaticMarkup(<MemoryRouter><QueryClientProvider client={new QueryClient()}>{n}</QueryClientProvider></MemoryRouter>);
const loc = <label className="field"><span>Trạng thái</span><select className="select"><option>Đã duyệt</option></select></label>;

describe('FilterLayout — báo cáo theo khuôn MH11 (S047-39)', () => {
  it('thanh trên là ct-toolbar: Làm mới · In · Tất cả bộ lọc ở bên phải; không có nút ghim', () => {
    const h = ve(<FilterLayout filters={loc}>NOI-DUNG</FilterLayout>);
    expect(h).toContain('ct-toolbar rp-ct');
    expect(h).toMatch(/ct-toolbar-phai[\s\S]*aria-label="Làm mới"[\s\S]*aria-label="In"[\s\S]*aria-label="Tất cả bộ lọc"/);
    expect(h).not.toContain('Ghim bên trái');
    expect(h).not.toContain('rp-boghim');
    expect(h).toContain('NOI-DUNG');
  });

  it('`ghim` không còn tác dụng: không bảng lọc ghim trái, ô lọc nằm trong ngăn Bộ lọc (luôn dựng)', () => {
    const h = ve(<FilterLayout ghim filters={loc}>NOI-DUNG</FilterLayout>);
    expect(h).not.toContain('rp-split');
    expect(h).toMatch(/rp-keo-panel[\s\S]*Trạng thái/);
  });

  it('`locTrai` vào ngăn Bộ lọc, cột trái chỉ còn nội dung của màn', () => {
    const h = ve(<FilterLayout filters={loc} cotTrai={<div>COT-TRAI</div>} locTrai={<div>O-LOC-TRAI</div>}>NOI-DUNG</FilterLayout>);
    const ngan = h.slice(h.indexOf('rp-keo-panel'), h.indexOf('rp-cot-trai'));
    expect(ngan).toContain('O-LOC-TRAI');
    expect(h.slice(h.indexOf('rp-cot-trai'))).toContain('COT-TRAI');
    expect(h.slice(h.indexOf('rp-cot-trai'))).not.toContain('O-LOC-TRAI');
  });
});

// [2026-12-19 12:47 AM Võ Hoàng] PHASE-047 — rà soát MH11 nhóm A: `bang` đưa Xuất Excel / Thiết lập cột của lưới gọn lên thanh, đúng thứ tự ThanhDanhSach (đóng góp)
describe('FilterLayout `bang` — lưới gọn của báo cáo (rà soát MH11 nhóm A)', () => {
  const nut = (h: string) => [...h.slice(h.indexOf('ct-toolbar-phai')).matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]);
  function Man({ coBang }: { coBang: boolean }) {
    const nb = useNutBang();
    return <FilterLayout filters={loc} {...(coBang ? { bang: nb } : {})}>
      <DataGrid {...(coBang ? { gon: true, exportRef: nb.xuat, columnsRef: nb.cot } : {})} storageKey="rp-test" rows={[{ id: 'a', so: 1 }]} rowKey={(r) => r.id} columns={[{ key: 'so', header: 'Số', type: 'number' }]} />
    </FilterLayout>;
  }
  it('có `bang`: thanh có Xuất Excel trước In, Thiết lập cột sau Tất cả bộ lọc; lưới không còn hàng Xuất / Cột riêng', () => {
    const h = ve(<Man coBang />);
    const ds = nut(h);
    expect(ds.indexOf('Xuất Excel')).toBeGreaterThan(ds.indexOf('Làm mới'));
    expect(ds.indexOf('Xuất Excel')).toBeLessThan(ds.indexOf('In'));
    expect(ds.indexOf('Thiết lập cột')).toBeGreaterThan(ds.indexOf('Tất cả bộ lọc'));
    // [2026-12-19 09:26 AM Võ Hoàng] PHASE-047 — S047-45 đợt 3: lưới lõi là mặc định — lưới gọn là `bz-grid-slim`, không có hàng công cụ `bz-grid-tools` (đóng góp)
    expect(h).toContain('class="bz-grid bz-grid-slim"');
    expect(h.replace(/<style[\s\S]*?<\/style>/g, '')).not.toContain('bz-grid-tools');
  });
  it('không `bang`: như cũ — không có Thiết lập cột trên thanh, lưới không gọn', () => {
    const h = ve(<Man coBang={false} />);
    expect(nut(h)).not.toContain('Thiết lập cột');
    expect(h.replace(/<style[\s\S]*?<\/style>/g, '')).not.toContain('bz-grid-slim');
    expect(h).toContain('bz-grid-tools');
  });
});
