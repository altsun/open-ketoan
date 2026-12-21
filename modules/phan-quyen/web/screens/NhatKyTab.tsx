/**
 * NHẬT KÝ THAY ĐỔI QUYỀN (HT12, ảnh 01–04 thẻ "Nhật ký") — chỉ đọc. Nguồn: `core.roles.history` của lõi (GET /api/v1/roles/history)
 * hợp nhất gán / thu hồi phân công, thêm / gỡ luật Cho-Cấm, tạo / sửa / ngừng nhóm. Tách khỏi nhật ký truy cập (đăng nhập).
 * Không sửa, không xoá dòng lịch sử.
 */
// [2026-12-21 11:25 PM Nguyễn Văn Thủy] HT12-CHUAN — P1-4: thẻ Nhật ký thay đổi quyền (ai, khi nào, trước / sau, phạm vi, thời hạn, lý do) (đóng góp)
import { useState } from 'react';
import { DataGrid, ErrorBox, Loading, errorText, useApi, useQuery } from '@ketoan/ui-kit';
import { ROLE_TEXT } from '../lib/matrix';

interface Item {
  at: string; hid: string; kind: string; actor: string | { id?: string; name?: string; displayName?: string; email?: string } | null; user_id: string | null; role: string | null; prev_role: string | null;
  scope_type: string | null; scope_id: string | null; purpose: string | null; valid_from: string | null; valid_to: string | null;
  permission: string | null; effect: string | null; reason: string | null; receipt: string | null;
}
const KIND: Record<string, string> = {
  assigned: 'Giao nhóm quyền', revoked: 'Kết thúc phân công', rule_added: 'Thêm luật', rule_removed: 'Gỡ luật',
  role_created: 'Tạo nhóm', role_updated: 'Sửa nhóm', role_archived: 'Ngừng nhóm', primary_role_changed: 'Đổi vai chính',
};
const SCOPE: Record<string, string> = { tenant: 'Toàn đơn vị', branch: 'Chi nhánh', warehouse: 'Kho', org_unit: 'Đơn vị tổ chức' };
const nguoi = (a: Item['actor']): string => (!a ? '' : typeof a === 'string' ? a : a.displayName ?? a.name ?? a.email ?? a.id ?? '');
const gio = (s: string) => new Date(s).toLocaleString('vi-VN', { hour12: false });

export function NhatKyTab() {
  const api = useApi();
  const [kind, setKind] = useState('');
  const q = useQuery({
    queryKey: ['phan-quyen', 'history', kind],
    queryFn: () => api.get<{ data: Item[] } | Item[]>(`/api/v1/roles/history?limit=200${kind ? `&kind=${kind}` : ''}`),
  });
  const rows: Item[] = Array.isArray(q.data) ? q.data : q.data?.data ?? [];
  return (
    <div className="card card-body">
      <div className="row" style={{ gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Lịch sử thay đổi quyền</h3>
        <select className="input" style={{ maxWidth: 220, marginLeft: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Mọi thay đổi</option>
          {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={errorText(q.error)} /> : (
        <DataGrid<Item> rows={rows} rowKey={(x) => x.hid} maxHeight="70vh" columns={[
          { key: 'at', header: 'Lúc', width: 150, value: (x) => x.at, render: (x) => gio(x.at) },
          { key: 'kind', header: 'Việc', width: 150, value: (x) => KIND[x.kind] ?? x.kind },
          { key: 'role', header: 'Nhóm quyền', width: 170, value: (x) => (x.role ? ROLE_TEXT[x.role] ?? x.role : '') + (x.prev_role ? ` (trước: ${ROLE_TEXT[x.prev_role] ?? x.prev_role})` : '') },
          { key: 'detail', header: 'Nội dung', value: (x) => [x.permission ? `${x.effect === 'deny' ? 'Cấm' : 'Cho'} ${x.permission}` : '', x.user_id ? `người #${x.user_id}` : '',
            x.scope_type ? `${SCOPE[x.scope_type] ?? x.scope_type}${x.scope_id ? ` #${x.scope_id}` : ''}` : '', x.valid_from || x.valid_to ? `hiệu lực ${x.valid_from ?? '…'} → ${x.valid_to ?? 'không hạn'}` : ''].filter(Boolean).join(' · ') },
          { key: 'reason', header: 'Lý do', width: 200, value: (x) => x.reason ?? '' },
          { key: 'actor', header: 'Người làm', width: 140, value: (x) => nguoi(x.actor) },
        ]} />
      )}
    </div>
  );
}
