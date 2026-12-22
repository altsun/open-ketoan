/**
 * NHẬT KÝ THAY ĐỔI QUYỀN (HT12) — chỉ đọc. Nguồn: `core.roles.history` của lõi (GET /api/v1/roles/history).
 * Mỗi dòng là một câu dễ đọc: ai · làm gì · với ai / nhóm nào. Thêm / gỡ nhiều quyền cùng lúc gộp thành một dòng, bấm "Xem" mới hiện danh sách quyền.
 * Không sửa, không xoá dòng lịch sử.
 */
// [2026-12-21 11:25 PM Nguyễn Văn Thủy] HT12-CHUAN — P1-4: thẻ Nhật ký thay đổi quyền (đóng góp)
// [2026-12-22 07:00 PM Nguyễn Văn Thủy] HT12-CHUAN — viết lại dễ đọc: câu thay cột mã, tên người / nhóm / chi nhánh thay số, gộp luật cùng lúc (đóng góp)
import { Fragment, useMemo, useState } from 'react';
import { ErrorBox, Loading, errorText, useApi, useQuery } from '@ketoan/ui-kit';
import { ROLE_TEXT, type MatrixData } from '../lib/matrix';
import { boDau } from '../lib/bang-quyen';
import { laRieng } from '../lib/luu-quyen';
import { NutLamMoi } from './NutChung';
import { docLichSu, gio, KHOA_LICH_SU, tenNguoi, type LichSuDong as Item } from '../lib/nhat-ky';

/** Một dòng hiển thị: một việc, hoặc nhiều luật cùng nhóm, cùng người, cùng giây gộp lại. */
interface Dong { key: string; at: string; ai: string; cau: string; quyen: string[] }
const LOAI = [{ v: '', l: 'Mọi thay đổi' }, { v: 'tk', l: 'Tài khoản' }, { v: 'nhom', l: 'Vai trò' }];
const VIEC_TK = new Set(['assigned', 'revoked', 'primary_role_changed']);
export function NhatKyTab() {
  const api = useApi();
  const [loai, setLoai] = useState('');
  const [tim, setTim] = useState('');
  const [mo, setMo] = useState<string | null>(null);
  const q = useQuery({ queryKey: KHOA_LICH_SU, queryFn: () => docLichSu(api) });
  const users = useQuery({ queryKey: ['phan-quyen', 'users'], queryFn: () => api.get<{ id: string; fullName: string }[]>('/api/v1/users') });
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<{ code: string; label: string }[]>('/api/v1/roles') });
  const branches = useQuery({ queryKey: ['phan-quyen', 'branches'], queryFn: () => api.get<{ id: string; name: string }[]>('/api/v1/branches') });
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });

  const dong = useMemo((): Dong[] => {
    const ds = q.data ?? [];
    const tenNhom = (c: string | null) => (!c ? '' : laRieng(c) ? 'Quyền riêng' : ROLE_TEXT[c] ?? roles.data?.find((r) => r.code === c)?.label ?? c);
    const tenTk = (id: string | null) => users.data?.find((u) => String(u.id) === String(id))?.fullName ?? (id ? `#${id}` : '?');
    const noi = (x: Item) => (x.scope_type === 'tenant' || !x.scope_type ? 'toàn đơn vị' : branches.data?.find((b) => String(b.id) === String(x.scope_id))?.name ?? `${x.scope_type} #${x.scope_id}`);
    const tenQuyen = (k: string) => matrix.data?.permissions.find((p) => p.key === k)?.label ?? k;
    const ra: Dong[] = [];
    for (const x of ds) {
      if (loai === 'tk' && !VIEC_TK.has(x.kind)) continue;
      if (loai === 'nhom' && VIEC_TK.has(x.kind)) continue;
      const ai = tenNguoi(x.actor, users.data) || 'Hệ thống';
      const luat = x.kind === 'rule_added' || x.kind === 'rule_removed';
      const them = x.kind === 'rule_added';
      const nhanLuat = `${x.effect === 'deny' ? 'Cấm: ' : ''}${tenQuyen(x.permission ?? '')}`;
      const goc = `${x.kind}|${x.role}|${ai}|${x.at.slice(0, 19)}`;
      const truoc = ra[ra.length - 1];
      if (luat && truoc?.key.startsWith(goc)) {
        truoc.quyen.push(nhanLuat);
        truoc.cau = `${them ? 'Thêm' : 'Gỡ'} ${truoc.quyen.length} quyền ${them ? 'vào' : 'khỏi'} vai trò ${tenNhom(x.role)}`;
        continue;
      }
      const cau = ({
        assigned: `Giao vai trò ${tenNhom(x.role)} cho ${tenTk(x.user_id)} — ${noi(x)}`,
        revoked: `Thu hồi vai trò ${tenNhom(x.role)} của ${tenTk(x.user_id)} — ${noi(x)}`,
        primary_role_changed: `Đổi vai trò chính của ${tenTk(x.user_id)}: ${tenNhom(x.prev_role)} → ${tenNhom(x.role)}`,
        rule_added: `Thêm quyền ${nhanLuat} vào vai trò ${tenNhom(x.role)}`,
        rule_removed: `Gỡ quyền ${nhanLuat} khỏi vai trò ${tenNhom(x.role)}`,
        role_created: `Tạo vai trò ${tenNhom(x.role)}`,
        role_updated: `Sửa vai trò ${tenNhom(x.role)}`,
        role_archived: `Ngừng dùng vai trò ${tenNhom(x.role)}`,
      } as Record<string, string>)[x.kind] ?? `${x.kind} ${tenNhom(x.role)}`;
      ra.push({ key: `${goc}|${x.hid}`, at: x.at, ai, cau, quyen: luat ? [nhanLuat] : [] });
    }
    const t = boDau(tim.trim());
    return t ? ra.filter((d) => boDau(`${d.ai} ${d.cau} ${d.quyen.join(' ')}`).includes(t)) : ra;
  }, [q.data, users.data, roles.data, branches.data, matrix.data, loai, tim]);

  return (
    <div className="card card-body">
      <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, flex: 1 }}>Nhật ký thay đổi quyền</h3>
        <input className="input" style={{ maxWidth: 260 }} placeholder="Tìm người, vai trò, quyền…" value={tim} onChange={(e) => setTim(e.target.value)} />
        <select className="select" style={{ width: 'auto' }} value={loai} onChange={(e) => setLoai(e.target.value)}>
          {LOAI.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
        </select>
        <NutLamMoi onClick={() => void q.refetch()} />
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={errorText(q.error)} /> : !dong.length ? <p className="muted">Chưa có thay đổi nào.</p> : (
        <div className="table-wrap"><table className="grid">
          <thead><tr><th style={{ width: 150 }}>Thời gian</th><th style={{ width: 160 }}>Người làm</th><th>Nội dung</th></tr></thead>
          <tbody>
            {dong.map((d) => (
              <Fragment key={d.key}>
                <tr>
                  <td className="muted">{gio(d.at)}</td>
                  <td>{d.ai}</td>
                  <td>{d.cau}{d.quyen.length > 1 ? <> <button type="button" className="btn btn-xs" onClick={() => setMo(mo === d.key ? null : d.key)}>{mo === d.key ? 'Ẩn' : 'Xem'}</button></> : null}</td>
                </tr>
                {mo === d.key ? <tr><td /><td /><td><ul style={{ margin: 0, paddingLeft: 18, columns: 2, fontSize: 13 }}>{d.quyen.map((x, i) => <li key={i}>{x}</li>)}</ul></td></tr> : null}
              </Fragment>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
