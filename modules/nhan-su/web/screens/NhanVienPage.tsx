/** NSU02 Hồ sơ nhân viên (PHASE-044 B1) — danh sách + form. Danh sách không hiện CCCD / MST / tài khoản: chỉ mở hồ sơ mới thấy. */
// [2026-12-07 08:28 AM khanhtd] PHASE-044 — B1 (S044-3): màn hồ sơ nhân viên (đóng góp)
// [2026-12-16 02:18 PM khanhtd] PHASE-044 — khuôn MH11 (BIZCITY-EXTENSION §3g): ThanhDanhSach thay FilterLayout + catalog-toolbar; Tìm / Hiện vào Bộ lọc,
//   + Thêm vào nút Thêm, Sửa / Xem vào thanh "Đã chọn N" (useChonDong); bảng gọn (đóng góp)
import { useState } from 'react';
import { DataGrid, ErrorBox, PageHeader, ThanhDanhSach, errorText, useApi, useBoLoc, useCan, useChonDong, useNutBang, useQuery, type GridColumn } from '@ketoan/ui-kit';
import { EMP_STATUS, M, P, REGION, type DanhMuc, type Employee } from '../lib';
import { NhanVienForm } from './NhanVienForm';

export function NhanVienPage() {
  const api = useApi();
  const can = useCan();
  const [branches, setBranches] = useState('');
  const [active, setActive] = useState<'true' | 'false' | 'all'>('true');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<{ employee: Employee | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const dm = useQuery({ queryKey: ['nhan-su', 'danh-muc'], queryFn: () => api.get<DanhMuc>(`${M}/danh-muc`) });
  const list = useQuery({
    queryKey: ['nhan-su', 'nhan-vien', branches, active, q],
    queryFn: () => api.get<{ items: Employee[] }>(`${M}/nhan-vien`, { branchCodes: branches || undefined, active, q: q || undefined }),
  });
  const rows = list.data?.items ?? [];
  const nb = useNutBang();
  const ch = useChonDong(rows, (r) => r.id);
  const sel = ch.so === 1 ? ch.daChon[0]! : null;
  const bl = useBoLoc({ q, active }, (v) => { setQ(v.q); setActive(v.active); ch.boChon(); }, { q: '', active: 'true' as 'true' | 'false' | 'all' });
  const openOne = async (e: Employee) => { setNotice(null); setOpen({ employee: await api.get<Employee>(`${M}/nhan-vien/${e.id}`) }); };

  const columns: GridColumn<Employee>[] = [
    ch.cot,
    { key: 'code', header: <span title="Mã nhân viên (DM04)">Mã NV</span>, type: 'code', width: 110 },
    { key: 'fullName', header: <span title="Họ và tên">Họ tên</span>, width: 220 },
    { key: 'branchCode', header: <span title="Chi nhánh làm việc">Chi nhánh</span>, type: 'code', width: 100 },
    { key: 'hireDate', header: <span title="Ngày vào làm">Ngày vào làm</span>, type: 'date', width: 110 },
    { key: 'wageRegion', header: <span title="Vùng lương tối thiểu">Vùng</span>, width: 70, value: (r) => REGION[r.wageRegion - 1] ?? '' },
    { key: 'status', header: <span title="Tình trạng làm việc">Tình trạng</span>, width: 110, value: (r) => EMP_STATUS[r.status] },
    { key: 'isActive', header: <span title="Đang dùng / ngừng dùng">Dùng</span>, width: 90, value: (r) => (r.isActive ? 'Đang dùng' : 'Ngừng dùng') },
    { key: 'note', header: <span title="Ghi chú">Ghi chú</span>, width: 220 },
  ];

  return (
    <div>
      <PageHeader title="Hồ sơ nhân viên" code="NSU02"
        subtitle="Hồ sơ, người phụ thuộc của nhân viên. Mã nhân viên trùng Danh mục nhân viên (DM04) — mã dùng trên sổ. Hồ sơ không xoá, chỉ ngừng dùng." />
      <ErrorBox error={list.error ? errorText(list.error) : dm.error ? errorText(dm.error) : null} />
      {notice && <div className="alert alert-ok" role="status">{notice}</div>}
      <div className="card">
        <ThanhDanhSach lamMoi={() => void list.refetch()} bang={nb}
          chiNhanh={{ value: branches, onChange: setBranches }}
          them={can(P.nvLap) ? { chinh: { key: 'them', label: 'Hồ sơ nhân viên', onClick: () => { setNotice(null); setOpen({ employee: null }); } }, luaChon: [] } : undefined}
          boLoc={bl.boLoc(<>
            <label>Tìm <input className="input" value={bl.nhap.q} onChange={(e) => bl.dat('q', e.target.value)} placeholder="Mã hoặc tên" title="Tìm theo mã hoặc tên" /></label>
            <label>Hiện <select className="input" value={bl.nhap.active} onChange={(e) => bl.dat('active', e.target.value as 'true' | 'false' | 'all')} title="Lọc đang dùng / ngừng dùng">
              <option value="true">Đang dùng</option><option value="false">Ngừng dùng</option><option value="all">Tất cả</option>
            </select></label>
          </>)}
          chon={{ so: ch.so, boChon: ch.boChon, thaoTac: <>
            <button type="button" className="btn btn-sm" disabled={!sel} title={sel ? 'Mở hồ sơ đang chọn' : 'Chọn một dòng ở bảng'} onClick={() => sel && void openOne(sel)}>{can(P.nvSua) ? 'Sửa' : 'Xem'}</button>
          </> }} />
        <DataGrid<Employee> gon exportRef={nb.xuat} columnsRef={nb.cot} rows={rows} columns={columns} rowKey={(r) => r.id} storageKey="nhan-su-nhan-vien" exportName="ho-so-nhan-vien"
          emptyText="Chưa có hồ sơ nhân viên." onRowDoubleClick={(r) => void openOne(r)} />
      </div>
      {open && <NhanVienForm employee={open.employee} dm={dm.data} onClose={() => setOpen(null)}
        onSaved={(e, m) => { setNotice(m); void openOne(e); }} />}
    </div>
  );
}
