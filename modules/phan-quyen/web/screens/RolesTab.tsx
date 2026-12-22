// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: tiêu đề + nút, bỏ chữ giải thích, bỏ cột Loại / Vai trò nền (đóng góp)
// [2026-12-22 05:30 PM Nguyễn Văn Thủy] HT12-CHUAN — bỏ nút Đổi tên (sửa tên ngay ở trang Sửa); Nhân bản / Dùng mẫu mở trang Thêm điền sẵn quyền, không hộp hỏi (đóng góp)
/**
 * Thẻ PHÂN QUYỀN: danh sách nhóm quyền của đơn vị + nhóm mặc định. Thêm / Nhân bản / Dùng mẫu cùng mở trang Thêm (Mã, Tên, bảng chức năng);
 * nhóm Quyền riêng của từng tài khoản (r-rieng-*) không hiện ở đây — sửa ở thẻ Danh sách tài khoản.
 */
import { useState, type ReactNode } from 'react';
import { DataGrid, ErrorBox, Loading, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { WriteDialog } from './WriteDialog';
import { MOI, RoleEditor, taiTep, type TickSan } from './RoleEditor';
import { SoSanhTab } from './SoSanhTab'; // [2026-12-22 03:45 PM Nguyễn Văn Thủy] HT12-CHUAN — tiện ích So sánh quyền (đóng góp)
import { NhapJsonDialog } from './NhapJsonDialog'; // [2026-12-21 11:15 PM Nguyễn Văn Thủy] HT12-CHUAN — P0-6: xuất / nhập JSON (đóng góp)
import { tenTep, xuatJson } from '../lib/json-quyen';
import type { ManHinhDef } from '../lib/man-hinh-grid';
import { columnSummary, fromCoreRole, roleLabel, rolePath, toTenantKey, type CoreRoleDetail, type MatrixData, type MatrixRole } from '../lib/matrix';
import { planTemplate, templateOf, type TemplateItem } from '../lib/template';
import { laRieng } from '../lib/luu-quyen';

/** Thư viện vai trò mẫu (Kho thư viện, `kind: permission-template`). */
const TEMPLATE_LIBRARY = 'authz.tgs-nhom';

interface RoleRow { id: string; code: string; label: string; kind: 'job' | 'privilege' | 'restriction'; baseRole: string | null; isActive: boolean; version: number; rules: number; holders: number }

/** Một dòng của bảng: tiêu đề nhóm, nhóm của đơn vị, hoặc nhóm mặc định (chỉ xem). */
type Row = { kind: 'group'; key: string; label: ReactNode } | { kind: 'tenant'; role: RoleRow } | { kind: 'system'; role: MatrixRole };

export function RolesTab() {
  const api = useApi();
  const qc = useQueryClient();
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<RoleRow[]>('/api/v1/roles') });
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });
  const mau = useQuery({
    queryKey: ['phan-quyen', 'templates', TEMPLATE_LIBRARY],
    queryFn: () => api.get<{ rows: { item: Record<string, unknown> }[] }>(`/api/v1/libraries/${TEMPLATE_LIBRARY}/items?limit=200`),
  });
  const templates = (mau.data?.rows ?? []).map(templateOf).filter((t): t is TemplateItem => !!t);
  const permCount = (id: string): number | null => (matrix.data ? columnSummary(matrix.data, id).allow : null);
  /** Trang đang mở thay cho danh sách: Sửa / Xem một nhóm, hoặc Thêm (có thể điền sẵn khi Nhân bản / Dùng mẫu). */
  const [editing, setEditing] = useState<{ id: string; san?: TickSan } | null>(null);
  const [maTran, setMaTran] = useState(false);
  const [nhap, setNhap] = useState<ReturnType<typeof fromCoreRole>[] | null>(null);
  const [tat, setTat] = useState<RoleRow | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['phan-quyen'] });
  const chiTiet = async () => Promise.all((roles.data ?? []).map(async (r) => fromCoreRole(await api.get<CoreRoleDetail>(rolePath(r.code)))));
  const xuatTatCa = async () => {
    const screens = await api.get<ManHinhDef[]>('/api/v1/man-hinh').catch(() => [] as ManHinhDef[]);
    taiTep(tenTep(), JSON.stringify(xuatJson(await chiTiet(), screens), null, 2));
  };
  /** Quyền đang có (sau vai trò nền / Cấm) của một nhóm — làm sẵn cho trang Thêm. */
  const coCua = (id: string) => matrix.data?.cells[id]?.allow ?? [];
  const nhanBan = (id: string, code: string, label: string) =>
    setEditing({ id: MOI, san: { ma: toTenantKey(`${code.replace(/_/g, '-')}-ban-sao`), ten: `${label} (bản sao)`, co: coCua(id) } });
  const dungMau = (code: string) => {
    const t = templates.find((x) => x.code === code);
    if (!t || !matrix.data) return;
    const known = new Map(matrix.data.permissions.map((p) => [p.key, p.risk] as const));
    setEditing({ id: MOI, san: { ma: toTenantKey(t.code), ten: t.name, co: [...new Set([...coCua(t.baseRole), ...planTemplate(t, known).add])] } });
  };

  const tenantRoles = (roles.data ?? []).filter((r) => !laRieng(r.code));
  const rows: Row[] = [
    { kind: 'group', key: 'tenant', label: 'Nhóm của đơn vị' },
    ...(tenantRoles.length ? tenantRoles.map((role): Row => ({ kind: 'tenant', role })) : [{ kind: 'group', key: 'tenant-empty', label: <span className="muted" style={{ fontWeight: 400 }}>Chưa có — bấm + Thêm.</span> } as Row]),
    { kind: 'group', key: 'system', label: 'Nhóm mặc định' },
    ...(matrix.data?.roles ?? []).filter((r) => r.system).map((role): Row => ({ kind: 'system', role })),
  ];
  /** Mã nhóm ở bảng quyền: nhóm của đơn vị dạng tenant:<id>, nhóm mặc định giữ id gốc. */
  const idOf = (x: Exclude<Row, { kind: 'group' }>) => (x.kind === 'tenant' ? `tenant:${x.role.id}` : x.role.id);
  const tenOf = (x: Exclude<Row, { kind: 'group' }>) => (x.kind === 'tenant' ? x.role.label : roleLabel(x.role));

  if (editing) return <RoleEditor key={editing.id + (editing.san?.ma ?? '')} roleId={editing.id} san={editing.san} onClose={() => setEditing(null)} />;
  if (maTran) return <SoSanhTab onClose={() => setMaTran(false)} />;
  return (
    <div>
      <div className="card card-body row" style={{ gap: 8, alignItems: 'center' }}>
        <h3 style={{ margin: 0, flex: 1 }}>Danh sách phân quyền</h3>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ id: MOI })}>+ Thêm</button>
        {templates.length ? (
          <select className="select" style={{ width: 'auto' }} value="" onChange={(e) => dungMau(e.target.value)} title="Thêm nhóm từ mẫu có sẵn">
            <option value="">Dùng mẫu…</option>
            {templates.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        ) : null}
        <button type="button" className="btn" onClick={() => setMaTran(true)}>So sánh quyền</button>
        <button type="button" className="btn" onClick={() => void xuatTatCa()}>Xuất JSON</button>
        <button type="button" className="btn" onClick={() => void chiTiet().then(setNhap)}>Nhập JSON</button>
      </div>
      {roles.isLoading ? <Loading /> : roles.error ? <ErrorBox error={errorText(roles.error)} /> : (
        <DataGrid<Row> rows={rows} rowKey={(x) => (x.kind === 'group' ? `g:${x.key}` : `${x.kind}:${x.role.id}`)} footerLabel={false} maxHeight="none"
          rowKind={(x) => (x.kind === 'group' ? 'group' : 'data')} groupLabel={(x) => (x.kind === 'group' ? x.label : null)}
          rowClassName={(x) => (x.kind === 'tenant' && !x.role.isActive ? 'muted' : '')} columns={[
          { key: 'label', header: 'Tên', width: 220, value: (x) => (x.kind === 'group' ? '' : tenOf(x)), render: (x) => (x.kind === 'group' ? null : <>
            <a href="#" style={{ fontWeight: 600 }} onClick={(e) => { e.preventDefault(); setEditing({ id: idOf(x) }); }}>{tenOf(x)}</a>
            <div className="muted" style={{ fontSize: 12 }}><code>{x.role.code}</code></div>
          </>) },
          { key: 'perms', header: 'Số quyền', value: (x) => (x.kind === 'group' ? '' : permCount(idOf(x)) ?? ''), render: (x) => (x.kind === 'group' ? null : permCount(idOf(x)) ?? '…') },
          { key: 'holders', header: 'Người giữ', value: (x) => (x.kind === 'tenant' ? x.role.holders : ''), render: (x) => (x.kind === 'tenant' ? x.role.holders : x.kind === 'system' ? <span className="muted">—</span> : null) },
          { key: 'isActive', header: 'Trạng thái', value: (x) => (x.kind === 'group' ? '' : x.kind === 'system' || x.role.isActive ? 'Đang dùng' : 'Vô hiệu'), render: (x) => (x.kind === 'group' ? null : x.kind === 'system' || x.role.isActive ? <span className="badge badge-ok">Đang dùng</span> : <span className="badge">Vô hiệu</span>) },
          { key: 'act', header: '', noSort: true, noFilter: true, render: (x) => (x.kind === 'group' ? null : <span style={{ whiteSpace: 'nowrap' }}>
            <button type="button" className={`btn btn-xs${x.kind === 'tenant' ? ' btn-primary' : ''}`} onClick={() => setEditing({ id: idOf(x) })}>{x.kind === 'tenant' ? 'Sửa' : 'Xem'}</button>{' '}
            {x.role.code !== 'owner' ? <button type="button" className="btn btn-xs" onClick={() => nhanBan(idOf(x), x.role.code, tenOf(x))}>Nhân bản</button> : null}{' '}
            {x.kind === 'tenant' ? <button type="button" className="btn btn-xs" onClick={() => setTat(x.role)}>{x.role.isActive ? 'Vô hiệu' : 'Bật lại'}</button> : null}
          </span>) },
        ]} />
      )}

      {nhap && matrix.data ? <NhapJsonDialog title="Nhập nhóm quyền từ JSON" existing={nhap} perms={matrix.data.permissions} onClose={() => setNhap(null)} onDone={refresh} /> : null}

      {tat ? (
        <WriteDialog title={`${tat.isActive ? 'Vô hiệu' : 'Bật lại'} nhóm ${tat.label}`} confirmLabel={tat.isActive ? 'Vô hiệu' : 'Bật lại'} onClose={() => setTat(null)}
          onSubmit={async (v) => {
            await api.patch(`/api/v1/roles/${tat.id}`, { isActive: !tat.isActive, version: tat.version, reason: v.reason });
            await refresh();
          }}>
          <p>{tat.isActive ? `${tat.holders} người đang giữ nhóm này sẽ mất các quyền của nhóm.` : 'Người đang giữ nhóm nhận lại quyền của nhóm.'}</p>
        </WriteDialog>
      ) : null}
    </div>
  );
}
