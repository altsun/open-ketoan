// [2026-12-22 10:10 AM Nguyễn Văn Thủy] HT12-CHUAN — P0-8: ba mức Tắt / Bật / Chặt, danh sách người sẽ không thấy số liệu khi Chặt (mô phỏng trên dữ liệu hiện có) (đóng góp)
// [2026-11-14 11:00 PM kiennt] NT-HT-003 — HT12: công tắc giới hạn theo chi nhánh + bảng rà trước khi bật (đóng góp)
/**
 * GIỚI HẠN THEO CHI NHÁNH (thẻ Người dùng): trạng thái công tắc đơn vị `bizcity.authz.branch_scope` và bảng rà — ai có lần gán vai trò
 * tại chi nhánh / kho, phạm vi làm việc sẽ thành gì khi bật. Bật / tắt ghi qua đường cấu hình chung (PUT /api/v1/settings/values/:key,
 * cần settings:write, có lý do); máy chủ quyết, màn chỉ hiện.
 */
import { useState } from 'react';
import { DataGrid, ErrorBox, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { FS } from '../lib/matrix';
import { WriteDialog } from './WriteDialog';

interface NguoiRa { userId: string; email: string; fullName: string; role: string; branches: string[] | null; ganTai: string[]; camTai: string[] }
interface ChuaGiao { userId: string; email: string; fullName: string; role: string }
interface RaSoat { batGioiHan: boolean; cheDo?: CheDo; nguoi: NguoiRa[]; chuaGiao?: ChuaGiao[]; toanDonVi?: string[] }
type CheDo = 'off' | 'on' | 'chat';
const TEN_MUC: Record<CheDo, string> = { off: 'Tắt', on: 'Bật', chat: 'Chặt' };
const GIAI_THICH: Record<CheDo, string> = {
  off: 'Tắt: lần gán tại chi nhánh chỉ cộng quyền ở cửa nạp chứng từ, mọi người làm việc mọi chi nhánh.',
  on: 'Bật: người có lần gán tại chi nhánh / vùng chỉ làm việc ở đó; người chưa giao nơi vẫn xem toàn đơn vị.',
  chat: 'Chặt: mỗi tài khoản chỉ thấy dữ liệu nơi được giao; chưa giao nơi thì không thấy số liệu. Chủ đơn vị và người đánh dấu Toàn đơn vị xem mọi chi nhánh.',
};
const KHOA = 'bizcity.authz.branch_scope';

export function GioiHanChiNhanh() {
  const api = useApi();
  const qc = useQueryClient();
  const [mo, setMo] = useState(false);
  const [doi, setDoi] = useState<CheDo | null>(null);
  const ra = useQuery({ queryKey: ['phan-quyen', 'ra-soat-chi-nhanh'], queryFn: () => api.get<RaSoat>('/api/v1/quyen-chi-nhanh/ra-soat') });
  if (ra.error) return <ErrorBox error={errorText(ra.error)} />;
  if (!ra.data) return null;
  const che: CheDo = ra.data.cheDo ?? (ra.data.batGioiHan ? 'on' : 'off');
  const bat = che !== 'off';
  const bi = ra.data.nguoi.filter((n) => n.branches);
  const chua = ra.data.chuaGiao ?? [];
  return (
    <div className="card card-body" style={{ marginBottom: 16, fontSize: FS.body }}>
      <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: FS.group }}>Giới hạn theo chi nhánh</strong>
        <span className={`badge ${che === 'chat' ? 'badge-ok' : bat ? 'badge-info' : 'badge-gray'}`}>{TEN_MUC[che]}</span>
        <span className="muted" style={{ fontSize: FS.small }}>{GIAI_THICH[che]}</span>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={() => setMo(!mo)}>{mo ? 'Ẩn bảng rà' : `Bảng rà (${ra.data.nguoi.length} người)`}</button>
          {(['off', 'on', 'chat'] as CheDo[]).filter((m) => m !== che).map((m) => (
            <button key={m} type="button" className={`btn btn-sm${m === 'chat' ? ' btn-primary' : ''}`} onClick={() => setDoi(m)} title="Cần quyền Cấu hình đơn vị (settings:write)">
              {m === 'off' ? 'Tắt giới hạn' : m === 'on' ? 'Mức Bật' : 'Mức Chặt'}</button>
          ))}
        </span>
      </div>
      {mo && chua.length ? (
        <div style={{ marginTop: 12 }}>
          <strong style={{ color: '#b45309' }}>{chua.length} người chưa giao nơi làm việc</strong>
          <span className="muted"> — {che === 'chat' ? 'đang không thấy số liệu' : 'ở mức Chặt sẽ không thấy số liệu'}; phân công nơi hoặc đánh dấu Toàn đơn vị ở màn Phân công:</span>
          <div style={{ fontSize: FS.small, marginTop: 4 }}>{chua.map((n) => `${n.fullName} (${n.email})`).join(' · ')}</div>
        </div>
      ) : null}
      {mo ? (
        ra.data.nguoi.length ? (
          <div style={{ marginTop: 12, fontSize: FS.body }}>
          {/* // [2026-12-14 07:25 PM Võ Hoàng] PHASE-047 — S047-15: bảng thô → bảng chung (R-VF-2, SC-UI-4); chữ từng ô giữ nguyên (đóng góp) */}
          <DataGrid rows={ra.data.nguoi} rowKey={(n) => String(n.userId)} footerLabel={false} maxHeight="none" columns={[
            { key: 'fullName', header: 'Người dùng', value: (n) => `${n.fullName} ${n.email ?? ''}`, render: (n) => <>{n.fullName}<div className="muted" style={{ fontSize: FS.small }}>{n.email}</div></> },
            { key: 'ganTai', header: 'Lần gán tại chi nhánh / kho', value: (n) => n.ganTai.join('; '), render: (n) => <span style={{ fontSize: FS.small }}>{n.ganTai.join('; ')}</span> },
            { key: 'branches', header: bat ? 'Làm việc ở' : 'Khi bật sẽ làm việc ở', value: (n) => (n.branches ? n.branches.join(', ') : 'mọi chi nhánh'), render: (n) => (n.branches ? <strong>{n.branches.join(', ')}</strong> : <span className="muted">mọi chi nhánh{n.role === 'owner' ? ' (chủ đơn vị)' : ''}</span>) },
            { key: 'camTai', header: 'Cấm tại', value: (n) => n.camTai.join(', ') || '—' },
          ]} />
          </div>
        ) : <p className="muted" style={{ marginTop: 8 }}>Chưa ai có lần gán tại chi nhánh / kho — bật không đổi gì.</p>
      ) : null}
      {doi ? (
        <WriteDialog title={`Giới hạn theo chi nhánh: ${TEN_MUC[doi]}`} confirmLabel={TEN_MUC[doi]} onClose={() => setDoi(null)}
          onSubmit={async (v) => {
            await api.put(`/api/v1/settings/values/${KHOA}`, { value: doi, reason: v.reason });
            await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
          }}>
          <p>{GIAI_THICH[doi]}</p>
          {doi !== 'off' ? <p>{bi.length} người chỉ làm việc ở nơi được gán (xem Bảng rà).</p> : null}
          {doi === 'chat' && chua.length ? <p style={{ color: '#b45309' }}><strong>{chua.length} người sẽ không thấy số liệu</strong> vì chưa giao nơi: {chua.slice(0, 8).map((n) => n.fullName).join(', ')}{chua.length > 8 ? '…' : ''}. Nên phân công trước khi chuyển mức.</p> : null}
          <p className="muted">Người đang dùng thấy thay đổi ở lần tải trang sau.</p>
        </WriteDialog>
      ) : null}
    </div>
  );
}
