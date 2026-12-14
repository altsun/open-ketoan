/**
 * Lưới giá của MỘT bảng giá (DM14, phần dưới): mọi mặt hàng × đơn vị tính, sửa giá ngay trên ô rồi bấm "Ghi giá".
 *   - Cột "Giá công ty" để so (bảng giá chi nhánh); hàng chính chỉ bán theo giá công ty nên ô giá chi nhánh của hàng chính
 *     tô mờ (khai cũng không dùng).
 *   - Lọc nhanh: chỉ ô đã có giá / chỉ ô còn trống / chỉ ô đang sửa; lọc, sắp xếp, xuất Excel theo cột như mọi lưới.
 *   - Bấm đúp một dòng: mở form mặt hàng (khai thêm đơn vị tính, cờ…).
 * API: GET /api/v1/catalog/price-lists/:code/rows · PUT /api/v1/catalog/price-lists/:code/prices
 */
import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorText, newIdempotencyKey } from '@/lib/api';
import { ErrorBox, Loading } from '@/components/ui';
import { NutNhapExcel } from '@/components/NhapExcelWizard';
import { nhapGiaBan } from '@/lib/nhapExcelDanhMuc';
import { DataGrid, type Column } from '@/components/DataGrid';
import { ProductFullForm } from './ProductFullForm';
import { TinhGiaTheoLai } from './GiaTheoTyLeLai';
import { pathOf, useClasses } from './ProductsPage';

interface Row {
  sku: string; name: string; groupCode: string | null; isMain: boolean; isActive: boolean; noSale: boolean;
  unit: string; ratio: number; isDefault: boolean; price: number | null; isDefaultUnit: boolean; companyPrice: number | null;
}
interface RowsResponse { code: string; isCompany: boolean; companyCode: string | null; rows: Row[] }
type Show = 'all' | 'priced' | 'empty' | 'dirty';

const keyOf = (r: { sku: string; unit: string }) => `${r.sku}|${r.unit}`;
const fmt = (n: number | null | undefined) => (n === null || n === undefined ? '' : n.toLocaleString('vi-VN'));
const parseNum = (s: string): number | null => {
  const t = s.replace(/\./g, '').replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

// [2026-12-14 07:20 PM Võ Hoàng] NGHIEM-THU — NT-DM-025 (luồng khai giá DM14 14/12): isAuto → cột "Giá bán cố định", chỉ xem; sku → lọc sẵn mã (mở từ DM10);
// onDirty báo số ô đang sửa (màn cha hỏi trước khi rời bảng); Ghi giá gửi kèm giá lúc xem (expected) + khoá chống gửi lặp; nút "Nhập Excel đơn giá" (đóng góp)
export function PriceRowsPanel({ code, name, canWrite, isAuto, sku, onClearSku, onDirty }: { code: string; name: string; canWrite: boolean; isAuto?: boolean; sku?: string; onClearSku?: () => void; onDirty?: (n: number) => void }) {
  const qc = useQueryClient();
  const [dirty, setDirtyRaw] = useState<Map<string, number | null>>(new Map());
  const setDirty = (f: Map<string, number | null> | ((m: Map<string, number | null>) => Map<string, number | null>)) => setDirtyRaw((m) => { const n = typeof f === 'function' ? f(m) : f; onDirty?.(n.size); return n; });
  const khoaGhi = useRef(newIdempotencyKey());
  // [2026-11-17 11:48 AM kiennt] DM14 — ô giá chỉ xem; bấm Sửa giá mới sửa, Ghi giá lưu rồi quay về xem (đóng góp)
  const [dangSua, setDangSua] = useState(false);
  // [2026-12-11 06:00 PM Nguyễn Văn Thủy] GIABAN — #20b mở hộp Tính giá theo tỷ lệ lãi (đóng góp)
  const [tinhGia, setTinhGia] = useState(false);
  const [show, setShow] = useState<Show>('all');
  const [open, setOpen] = useState<string | null>(null);
  const exportRef = useRef<(() => void) | null>(null);
  // [2026-11-18 03:30 PM kiennt] NT-DM-008 — nhập giá bằng trình nhập chung (lib/nhapExcelDanhMuc.ts nhapGiaBan) thay hộp xem trước tự viết (đóng góp)
  const loaiNhap = useMemo(() => nhapGiaBan(code, name), [code, name]);
  const q = useQuery({ queryKey: ['price-rows', code], queryFn: () => api.get<RowsResponse>(`/api/v1/catalog/price-lists/${encodeURIComponent(code)}/rows`) });
  const classes = { brand: useClasses('brand'), industry: useClasses('industry'), group: useClasses('group'), type: useClasses('type') };
  const groupPath = useMemo(() => pathOf(classes.group.data ?? []), [classes.group.data]);

  const data = q.data;
  const priceOf = (r: Row) => (dirty.has(keyOf(r)) ? dirty.get(keyOf(r))! : r.price);
  const rows = useMemo(() => (data?.rows ?? []).filter((r) => {
    if (sku && r.sku !== sku) return false;
    if (show === 'dirty') return dirty.has(keyOf(r));
    const p = dirty.has(keyOf(r)) ? dirty.get(keyOf(r)) : r.price;
    return show === 'priced' ? p !== null && p !== undefined : show === 'empty' ? p === null || p === undefined : true;
  }), [data, show, dirty, sku]);
  const counts = useMemo(() => {
    const all = data?.rows ?? [];
    return { all: all.length, priced: all.filter((r) => r.price !== null).length, skus: new Set(all.map((r) => r.sku)).size };
  }, [data]);

  const edit = (r: Row, v: number | null) => setDirty((m) => {
    const next = new Map(m);
    if (v === r.price) next.delete(keyOf(r)); else next.set(keyOf(r), v);
    return next;
  });
  const save = useMutation({
    mutationFn: () => api.put<{ saved: number; removed: number }>(`/api/v1/catalog/price-lists/${encodeURIComponent(code)}/prices`, {
      rows: [...dirty.entries()].map(([k, price]) => { const [ma, ...u] = k.split('|'); return { sku: ma, unit: u.join('|'), price, expected: data?.rows.find((r) => keyOf(r) === k)?.price ?? null }; }),
      source: 'sua-gia',
    }, { idempotencyKey: khoaGhi.current }),
    onSuccess: () => {
      setDirty(new Map());
      setDangSua(false);
      khoaGhi.current = newIdempotencyKey();
      void qc.invalidateQueries({ queryKey: ['price-rows', code] });
      void qc.invalidateQueries({ queryKey: ['price-lists'] });
      void qc.invalidateQueries({ queryKey: ['catalog-product'] });
    },
  });
  /** Điền ô trống của các mặt hàng đang hiện theo tỉ lệ, từ ĐVT đã có giá của cùng mặt hàng. */
  const fillByRatio = () => {
    const bySku = new Map<string, Row[]>();
    rows.forEach((r) => bySku.set(r.sku, [...(bySku.get(r.sku) ?? []), r]));
    const next = new Map(dirty);
    let n = 0;
    for (const list of bySku.values()) {
      const known = list.find((r) => (priceOf(r) ?? 0) > 0);
      if (!known) continue;
      const perBase = priceOf(known)! / known.ratio;
      list.forEach((r) => { if (priceOf(r) === null) { next.set(keyOf(r), Math.round(perBase * r.ratio)); n++; } });
    }
    setDirty(next);
    window.alert(n ? `Đã điền ${n} ô theo tỉ lệ — kiểm tra rồi bấm Ghi giá.` : 'Không có ô trống nào điền được (mặt hàng chưa có giá ĐVT nào).');
  };

  const isCompany = data?.isCompany ?? false;
  const columns: Column<Row>[] = [
    { key: 'sku', header: 'Mã hàng', type: 'code', width: 120 },
    { key: 'name', header: 'Tên hàng', width: 300 },
    { key: 'unit', header: 'ĐVT', width: 80 },
    // [2026-11-17 11:44 AM kiennt] DM14 — cột Tỉ lệ đổi tên thành Quy đổi (đóng góp)
    { key: 'ratio', header: 'Quy đổi', type: 'number', width: 80, showZero: true, title: 'Số đơn vị tính nhỏ nhất trong một đơn vị tính này' },
    { key: 'isDefault', header: 'Bán chính', type: 'check', width: 75 },
    ...(!isCompany ? [{ key: 'companyPrice', header: 'Giá công ty', type: 'money', width: 120 } as Column<Row>] : []),
    {
      key: 'price', header: isAuto ? 'Giá bán cố định' : 'Đơn giá', type: 'money', width: 140, value: (r) => priceOf(r),
      render: (r) => canWrite && dangSua ? (
        <input className={`input num ${dirty.has(keyOf(r)) ? 'dirty' : ''}`} style={{ height: 22, width: '100%', background: dirty.has(keyOf(r)) ? 'var(--warn-50, #fff7e0)' : undefined, opacity: !isCompany && r.isMain ? 0.5 : 1 }}
          value={fmt(priceOf(r))} onChange={(e) => edit(r, parseNum(e.target.value))} onDoubleClick={(e) => e.stopPropagation()}
          title={!isCompany && r.isMain ? 'Hàng chính: cửa hàng chỉ bán theo giá công ty, giá chi nhánh không dùng' : undefined} />
      ) : fmt(priceOf(r)),
    },
    { key: 'isMain', header: 'Hàng chính', type: 'check', width: 80 },
    { key: 'group', header: 'Nhóm hàng', width: 260, hidden: true, value: (r) => groupPath(r.groupCode) },
    { key: 'noSale', header: 'Không bán', type: 'check', width: 75, hidden: true },
    { key: 'isActive', header: 'Theo dõi', type: 'check', width: 70, hidden: true },
  ];

  return (
    <div className="card" style={{ marginTop: 10 }}>
      {/* [2026-11-17 11:39 AM kiennt] DM14 — hàng tiêu đề + nút dùng thanh nút danh mục (nút cao 28px, đệm như thanh phía trên) (đóng góp) */}
      <div className="catalog-toolbar canh-phai" style={{ marginBottom: 6 }}>
        {/* [2026-11-17 11:32 AM kiennt] DM14 — tiêu đề gọn, nút lọc thành một nhóm liền; bỏ nút Hướng dẫn thứ hai và dòng nhắc trên lưới (đã ở hướng dẫn) (đóng góp) */}
        <b>{name}</b>
        <span className="muted" style={{ fontSize: 12 }} title={`${counts.skus.toLocaleString('vi-VN')} mã hàng`}>{counts.priced.toLocaleString('vi-VN')}/{counts.all.toLocaleString('vi-VN')} ô có giá</span>
        {/* [2026-11-17 11:54 AM kiennt] DM14 — lọc Tất cả / Đã có giá / Còn trống thành một ô chọn bên trái, tách khỏi nút chức năng (đóng góp) */}
        <select className="select input" style={{ height: 28, width: 'auto', marginLeft: 8 }} value={show} onChange={(e) => setShow(e.target.value as Show)} title="Lọc dòng theo giá">
          <option value="all">Tất cả</option><option value="priced">Đã có giá</option><option value="empty">Còn trống</option>
          {dirty.size > 0 && <option value="dirty">Đang sửa ({dirty.size})</option>}
        </select>
        <span className="spacer" style={{ flex: 1 }} />
        {canWrite && dangSua && <button className="btn btn-sm" onClick={fillByRatio} title="Ô trống của mặt hàng đang hiện = giá ĐVT đã có ÷ tỉ lệ × tỉ lệ cần">Điền theo tỉ lệ</button>}
        <button className="btn btn-sm" onClick={() => exportRef.current?.()}>Xuất Excel</button>
        {canWrite && !dangSua && <button className="btn btn-sm" onClick={() => setTinhGia(true)} title="Giá đề xuất = giá vốn bình quân × (1 + % lãi nhóm hàng) × (1 + thuế bán ra), làm tròn gần nhất 500 đ">Tính giá theo tỷ lệ lãi</button>}
        {canWrite && !dangSua && <NutNhapExcel loai={loaiNhap} label="Nhập Excel đơn giá" />}
        {canWrite && dangSua && <button className="btn btn-sm" onClick={() => { setDirty(new Map()); setDangSua(false); }} title="Bỏ các ô đang sửa, quay về xem">Bỏ sửa</button>}
        {canWrite && (dangSua
          ? <button className="btn btn-sm btn-primary" disabled={save.isPending} onClick={() => (dirty.size ? save.mutate() : setDangSua(false))}>Ghi giá{dirty.size ? ` (${dirty.size} ô)` : ''}</button>
          : <button className="btn btn-sm btn-primary" onClick={() => { save.reset(); setDangSua(true); }}>Sửa giá</button>)}
      </div>
      {isAuto && <div className="alert alert-info" style={{ marginBottom: 6 }}>Giá bán cố định — phần mềm tự ghi theo giá vốn × (1 + tỷ lệ lãi yêu cầu) × (1 + thuế bán ra), làm tròn gần nhất 500 đ (giá đã gồm thuế). Chỉ xem: đổi tỷ lệ lãi ở mặt hàng (DM10) hoặc nhóm hàng; giá vốn kỳ mới tự ghi lại.</div>}
      {sku && <div className="alert alert-info" style={{ marginBottom: 6, display: 'flex', gap: 8, alignItems: 'center' }}>Đang lọc mã hàng <b>{sku}</b> (mở từ DM10).{onClearSku && <button className="btn btn-xs" onClick={onClearSku}>Bỏ lọc</button>}</div>}
      <ErrorBox error={q.error ? errorText(q.error) : save.error ? errorText(save.error) : null} />
      {save.isSuccess && !dirty.size && <div className="alert alert-info" style={{ marginBottom: 6 }}>Đã ghi {save.data.saved} ô{save.data.removed ? `, bỏ giá ${save.data.removed} ô` : ''}. Cửa hàng nhận giá mới sau vài phút.</div>}
      {q.isLoading ? <Loading /> : (
        <DataGrid storageKey="dm14-gia-v1" exportName={`gia-${code}`} exportRef={exportRef} rows={rows} rowKey={keyOf} maxHeight="55vh"
          onRowDoubleClick={(r) => setOpen(r.sku)} rowClassName={(r) => (r.isActive ? '' : 'muted')} footerLabel={false}
          emptyText={show === 'all' ? 'Chưa có mặt hàng nào khai đơn vị tính.' : 'Không có dòng nào.'} columns={columns} />
      )}
      {tinhGia && <TinhGiaTheoLai code={code} name={name} onClose={() => setTinhGia(false)} />}
      {open && (
        <ProductFullForm sku={open} classes={{ brand: classes.brand.data ?? [], industry: classes.industry.data ?? [], group: classes.group.data ?? [], type: classes.type.data ?? [] }}
          groupPath={groupPath} onClose={() => { setOpen(null); void qc.invalidateQueries({ queryKey: ['price-rows', code] }); }} />
      )}
    </div>
  );
}
