// [2026-12-22 10:30 AM Nguyễn Văn Thủy] HT12-CHUAN — P1-1: bảng Tài khoản ảnh 01 (đóng góp)
// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: một bảng tài khoản + cột Chi nhánh làm việc, bấm Sửa mở hộp Tài khoản; bỏ khung cảnh báo, thao tác hàng loạt (đóng góp)
// [2026-12-22 04:00 PM Nguyễn Văn Thủy] HT12-CHUAN — nút + Thêm tài khoản (gộp HT01) (đóng góp)
/**
 * Thẻ DANH SÁCH TÀI KHOẢN: tên, email, nhóm quyền, chi nhánh làm việc, trạng thái. Sửa = hộp Tài khoản (nhóm quyền + cây chi nhánh).
 * Lịch sử gán / thu hồi xem ở thẻ Nhật ký.
 */
import { useState } from 'react';
import { DataGrid, Empty, ErrorBox, Loading, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { ROLE_TEXT } from '../lib/matrix';
import { SuaTaiKhoan, ThemTaiKhoan, type PhanCong, type TaiKhoan } from './SuaTaiKhoan';

export function UsersTab({ initialUserId = null }: { initialUserId?: string | null } = {}) {
  const api = useApi();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [them, setThem] = useState(false);
  const [sua, setSua] = useState<string | null>(initialUserId && /^\d+$/.test(initialUserId) ? initialUserId : null);
  const users = useQuery({ queryKey: ['phan-quyen', 'users'], queryFn: () => api.get<TaiKhoan[]>('/api/v1/users') });
  const phanCong = useQuery({ queryKey: ['phan-quyen', 'phan-cong'], queryFn: () => api.get<Record<string, PhanCong[]>>('/api/v1/quyen-chi-nhanh/phan-cong'), retry: false });
  const raSoat = useQuery({ queryKey: ['phan-quyen', 'ra-soat-chi-nhanh'], queryFn: () => api.get<{ toanDonVi?: string[] }>('/api/v1/quyen-chi-nhanh/ra-soat'), retry: false });
  const toanDonVi = raSoat.data?.toanDonVi ?? [];
  const pcCua = (id: string): PhanCong[] => phanCong.data?.[id] ?? [];
  const nhomCua = (u: TaiKhoan): string => [...new Set([ROLE_TEXT[u.role] ?? u.role, ...pcCua(u.id).map((p) => (p.ma ? ROLE_TEXT[p.ma] ?? p.ma : p.ten))])].join(', ');
  const noiCua = (u: TaiKhoan): string => {
    if (u.role === 'owner' || toanDonVi.includes(String(u.id)) || pcCua(u.id).some((p) => p.ma === 'owner' && p.scopeType === 'tenant')) return 'Toàn đơn vị';
    const n = [...new Set(pcCua(u.id).map((p) => p.noi).filter((x): x is string => !!x))];
    return n.length ? n.join(', ') : 'Chưa giao';
  };
  const tuKhoa = q.trim().toLowerCase();
  const list = (users.data ?? []).filter((u) => !tuKhoa || `${u.fullName} ${u.email}`.toLowerCase().includes(tuKhoa));
  const dangSua = users.data?.find((u) => u.id === sua);

  return (
    <div className="card card-body">
      <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <h3 style={{ margin: 0, flex: 1 }}>Danh sách tài khoản</h3>
        <input className="input" style={{ maxWidth: 280 }} placeholder="Tìm kiếm" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setThem(true)}>+ Thêm</button>
        <button type="button" className="btn btn-sm" title="Tải lại" onClick={() => void qc.invalidateQueries({ queryKey: ['phan-quyen'] })}>↻</button>
      </div>
      {users.isLoading ? <Loading /> : users.error ? <ErrorBox error={errorText(users.error)} /> : !list.length ? <Empty /> : (
        <DataGrid rows={list} rowKey={(u) => String(u.id)} footerLabel={false} maxHeight="none" rowClassName={(u) => (u.isActive ? '' : 'muted')} columns={[
          { key: 'fullName', header: 'Tên tài khoản', render: (u) => <a href="#" onClick={(e) => { e.preventDefault(); setSua(u.id); }}>{u.fullName}</a> },
          { key: 'email', header: 'Email' },
          { key: 'nhom', header: 'Phân quyền', value: nhomCua },
          { key: 'noi', header: 'Chi nhánh làm việc', value: noiCua },
          { key: 'isActive', header: 'Trạng thái', value: (u) => (u.isActive ? 'Hoạt động' : 'Đã khoá'), render: (u) => <span className={`badge ${u.isActive ? 'badge-ok' : ''}`}>{u.isActive ? 'Hoạt động' : 'Đã khoá'}</span> },
          { key: 'act', header: '', noSort: true, noFilter: true, render: (u) => <button type="button" className="btn btn-xs" onClick={() => setSua(u.id)}>Sửa</button> },
        ]} />
      )}
      {them ? <ThemTaiKhoan onClose={() => setThem(false)} /> : null}
      {dangSua ? <SuaTaiKhoan key={dangSua.id} u={dangSua} cua={pcCua(dangSua.id)} toanDonVi={toanDonVi} onClose={() => setSua(null)} /> : null}
    </div>
  );
}
