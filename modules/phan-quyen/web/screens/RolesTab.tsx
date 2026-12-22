// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: tiêu đề + nút, bỏ chữ giải thích, bỏ cột Loại / Vai trò nền (đóng góp)
/**
 * Thẻ VAI TRÒ: danh sách vai trò của đơn vị (số luật, số người giữ), tạo mới, đổi tên, vô hiệu / bật lại.
 * Mã, loại, vai trò nền không đổi được sau khi tạo (đổi nền = tạo vai trò mới) — lần gán cũ vẫn trỏ đúng nghĩa cũ.
 */
import { useState, type ReactNode } from 'react';
import { DataGrid, Empty, ErrorBox, Field, Loading, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { WriteDialog } from './WriteDialog';
import { MOI, RoleEditor, taiTep } from './RoleEditor';
import { SoSanhTab } from './SoSanhTab'; // [2026-12-22 03:45 PM Nguyễn Văn Thủy] HT12-CHUAN — tiện ích So sánh quyền (đóng góp)
import { NhapJsonDialog } from './NhapJsonDialog'; // [2026-12-21 11:15 PM Nguyễn Văn Thủy] HT12-CHUAN — P0-6: xuất / nhập JSON, nhân bản nhóm quyền (đóng góp)
import { SCHEMA_QUYEN, tenTep, xuatJson, type QuyenJson } from '../lib/json-quyen';
import type { ManHinhDef } from '../lib/man-hinh-grid';
import { columnSummary, fromCoreRole, roleLabel, rolePath, toTenantKey, type CoreRoleDetail, type MatrixData, type MatrixRole } from '../lib/matrix';
import { planTemplate, templateOf, type TemplateItem } from '../lib/template';

/** Thư viện vai trò mẫu (Kho thư viện, `kind: permission-template`). */
const TEMPLATE_LIBRARY = 'authz.tgs-nhom';

interface RoleRow { id: string; code: string; label: string; kind: 'job' | 'privilege' | 'restriction'; baseRole: string | null; isActive: boolean; version: number; rules: number; holders: number }

// [2026-12-10 09:20 AM Johnny Chu - Chu Hoàng Anh] PHASE-046 — S046-5d-2c-web (DOT-2 §5d-2c): vai tạo mới theo lõi có mã r-<slug> (người nhập phần sau, màn tự thêm tiền tố)

/** Một dòng của bảng vai trò: tiêu đề nhóm, vai trò của đơn vị, hoặc vai trò mặc định (chỉ xem). */
type Row = { kind: 'group'; key: string; label: ReactNode } | { kind: 'tenant'; role: RoleRow } | { kind: 'system'; role: MatrixRole };

type Dialog = { kind: 'rename'; role: RoleRow } | { kind: 'toggle'; role: RoleRow } | { kind: 'template' };

export function RolesTab() {
  const api = useApi();
  const qc = useQueryClient();
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<RoleRow[]>('/api/v1/roles') });
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });
  const permCount = (id: string): number | null => (matrix.data ? columnSummary(matrix.data, id).allow : null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** Đang sửa quyền của vai trò (id dạng tenant:<id>) — màn "Sửa vai trò" thay cho danh sách. */
  const [editing, setEditing] = useState<string | null>(null);
  const [maTran, setMaTran] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['phan-quyen'] });
  /** Nhập JSON / nhân bản: hộp xem trước dùng chung (preset = tệp dựng sẵn khi nhân bản). */
  const [nhap, setNhap] = useState<{ preset?: QuyenJson; title: string; existing: ReturnType<typeof fromCoreRole>[] } | null>(null);
  const chiTiet = async () => Promise.all((roles.data ?? []).map(async (r) => fromCoreRole(await api.get<CoreRoleDetail>(rolePath(r.code)))));
  const xuatTatCa = async () => {
    const screens = await api.get<ManHinhDef[]>('/api/v1/man-hinh').catch(() => [] as ManHinhDef[]);
    taiTep(tenTep(), JSON.stringify(xuatJson(await chiTiet(), screens), null, 2));
  };
  const moNhap = async () => setNhap({ title: 'Nhập nhóm quyền từ JSON', existing: await chiTiet() });
  const nhanBan = async (code: string, label: string, kind: string, baseRole: string | null, system: boolean) => {
    const existing = await chiTiet();
    const src = system ? null : existing.find((r) => r.code === code);
    const ten = `${label} (bản sao)`;
    let ma = toTenantKey(`${system ? code.replace(/_/g, '-') : code.replace(/^r-/, '')}-ban-sao`);
    for (let i = 2; existing.some((r) => r.code === ma); i++) ma = toTenantKey(`${ma.replace(/-\d+$/, '')}-${i}`);
    const preset: QuyenJson = { schema: SCHEMA_QUYEN, xuat_luc: new Date().toISOString(), nguon: 'open-ketoan', nhom: [{
      ma, ten, loai: system ? 'job' : kind, vai_nen: system ? code : baseRole,
      cho: (src?.rules ?? []).filter((r) => r.effect === 'allow').map((r) => r.permission), cam: (src?.rules ?? []).filter((r) => r.effect === 'deny').map((r) => r.permission),
    }] };
    setNhap({ preset, title: `Nhân bản nhóm ${label}`, existing });
  };
  const [newLabel, setNewLabel] = useState('');

  const close = () => { setDialog(null); setNewLabel(''); };

  const tenantRoles = roles.data ?? [];
  const rows: Row[] = [
    { kind: 'group', key: 'tenant', label: 'Vai trò của đơn vị' },
    ...(tenantRoles.length ? tenantRoles.map((role): Row => ({ kind: 'tenant', role })) : [{ kind: 'group', key: 'tenant-empty', label: <span className="muted" style={{ fontWeight: 400 }}>Chưa có — bấm + Thêm hoặc Dùng mẫu.</span> } as Row]),
    { kind: 'group', key: 'system', label: 'Vai trò mặc định' },
    ...(matrix.data?.roles ?? []).filter((r) => r.system).map((role): Row => ({ kind: 'system', role })),
  ];
  /** Mã vai trò ở bảng quyền: vai trò của đơn vị dạng tenant:<id>, vai trò mặc định giữ id gốc. */
  const idOf = (x: Exclude<Row, { kind: 'group' }>) => (x.kind === 'tenant' ? `tenant:${x.role.id}` : x.role.id);

  if (editing) return <RoleEditor roleId={editing} onClose={() => setEditing(null)} />;
  if (maTran) return <SoSanhTab onClose={() => setMaTran(false)} />;
  return (
    <div>
      <div className="card card-body row" style={{ gap: 8, alignItems: 'center' }}>
        <h3 style={{ margin: 0, flex: 1 }}>Danh sách phân quyền</h3>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(MOI)}>+ Thêm</button>
        <button type="button" className="btn" onClick={() => void xuatTatCa()} title="Tải mọi nhóm quyền của đơn vị + danh mục chức năng (JSON bizcity_quyen@1)">Xuất JSON</button>
        <button type="button" className="btn" onClick={() => void moNhap()} title="Nạp nhóm quyền từ tệp JSON — xem trước rồi mới ghi">Nhập JSON</button>
        <button type="button" className="btn" onClick={() => setDialog({ kind: 'template' })} title="Dựng vai trò từ thư viện vai trò mẫu (28 nhóm TGS): xem trước quyền rồi mới tạo">Dùng mẫu</button>
        <button type="button" className="btn" onClick={() => setMaTran(true)} title="Đặt các nhóm quyền / nhân viên cạnh nhau để so sánh">So sánh quyền</button>
      </div>
      {roles.isLoading ? <Loading /> : roles.error ? <ErrorBox error={errorText(roles.error)} /> : (
        <div>
          {/* // [2026-12-14 08:05 PM Võ Hoàng] PHASE-047 — S047-16: bảng thô → bảng chung, hai nhóm vai trò thành hai bảng (DataGrid của ui-kit chưa có dòng nhóm) (R-VF-2, SC-UI-4); chữ từng ô giữ nguyên (đóng góp) */}
          {/* // [2026-12-14 10:05 PM Võ Hoàng] PHASE-047 — S047-28: ui-kit có dòng nhóm (rowKind / groupLabel) → gộp lại một bảng hai nhóm như bảng thô ban đầu; lọc / sắp xếp thì dòng nhóm ẩn (đóng góp) */}
          <DataGrid<Row> rows={rows} rowKey={(x) => (x.kind === 'group' ? `g:${x.key}` : `${x.kind}:${x.role.id}`)} footerLabel={false} maxHeight="none"
            rowKind={(x) => (x.kind === 'group' ? 'group' : 'data')} groupLabel={(x) => (x.kind === 'group' ? x.label : null)}
            rowClassName={(x) => (x.kind === 'tenant' && !x.role.isActive ? 'muted' : '')} columns={[
            { key: 'label', header: 'Vai trò', width: 220, value: (x) => (x.kind === 'tenant' ? x.role.label : x.kind === 'system' ? roleLabel(x.role) : ''), render: (x) => (x.kind === 'group' ? null : <>
              <a href="#" style={{ fontWeight: 600 }} onClick={(e) => { e.preventDefault(); setEditing(idOf(x)); }} title={x.kind === 'tenant' ? 'Sửa quyền theo bảng chức năng × thao tác' : undefined}>{x.kind === 'tenant' ? x.role.label : roleLabel(x.role)}</a>
              <div className="muted" style={{ fontSize: 12 }}><code>{x.role.code}</code></div>
            </>) },
            { key: 'perms', header: 'Số quyền', title: 'Số quyền vai trò đang có (sau Cho / Cấm)', value: (x) => (x.kind === 'group' ? '' : permCount(idOf(x)) ?? ''), render: (x) => (x.kind === 'group' ? null : <>{permCount(idOf(x)) ?? '…'}{x.kind === 'tenant' && x.role.rules ? <span className="muted"> · {x.role.rules} luật riêng</span> : null}</>) },
            { key: 'holders', header: 'Người giữ', value: (x) => (x.kind === 'tenant' ? x.role.holders : ''), render: (x) => (x.kind === 'tenant' ? x.role.holders : x.kind === 'system' ? <span className="muted">—</span> : null) },
            { key: 'isActive', header: 'Trạng thái', value: (x) => (x.kind === 'group' ? '' : x.role.isActive || x.kind === 'system' ? 'Đang dùng' : 'Vô hiệu'), render: (x) => (x.kind === 'group' ? null : x.kind === 'system' || x.role.isActive ? <span className="badge badge-ok">Đang dùng</span> : <span className="badge">Vô hiệu</span>) },
            { key: 'act', header: '', noSort: true, noFilter: true, render: (x) => (x.kind === 'tenant' ? <span style={{ whiteSpace: 'nowrap' }}>
              <button type="button" className="btn btn-xs btn-primary" onClick={() => setEditing(idOf(x))}>Sửa</button>{' '}
              <button type="button" className="btn btn-xs" onClick={() => { setNewLabel(x.role.label); setDialog({ kind: 'rename', role: x.role }); }}>Đổi tên</button>{' '}
              <button type="button" className="btn btn-xs" onClick={() => void nhanBan(x.role.code, x.role.label, x.role.kind, x.role.baseRole, false)}>Nhân bản</button>{' '}
              <button type="button" className="btn btn-xs" onClick={() => setDialog({ kind: 'toggle', role: x.role })}>{x.role.isActive ? 'Vô hiệu' : 'Bật lại'}</button>
            </span> : x.kind === 'system' ? <span style={{ whiteSpace: 'nowrap' }}>
              <button type="button" className="btn btn-xs" onClick={() => setEditing(idOf(x))}>Xem quyền</button>{' '}
              {x.role.code !== 'owner' ? <button type="button" className="btn btn-xs" onClick={() => void nhanBan(x.role.code, roleLabel(x.role), 'job', null, true)}>Nhân bản</button> : null}
            </span> : null) },
          ]} />
        </div>
      )}

      {nhap && matrix.data ? <NhapJsonDialog title={nhap.title} preset={nhap.preset} existing={nhap.existing} perms={matrix.data.permissions} onClose={() => setNhap(null)} onDone={refresh} /> : null}
      {dialog?.kind === 'template' ? <TemplateDialog roles={roles.data ?? []} onClose={close} onDone={refresh} /> : null}

      {dialog?.kind === 'rename' ? (
        <WriteDialog title={`Đổi tên vai trò ${dialog.role.code}`} confirmLabel="Lưu" valid={newLabel.trim().length > 0 && newLabel.trim() !== dialog.role.label} onClose={close}
          onSubmit={async (v) => {
            await api.patch(rolePath(dialog.role.code), { label: newLabel.trim(), version: dialog.role.version, reason: v.reason });
            await refresh();
          }}>
          <Field label="Tên hiển thị"><input className="input" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} /></Field>
        </WriteDialog>
      ) : null}

      {dialog?.kind === 'toggle' ? (
        <WriteDialog title={`${dialog.role.isActive ? 'Vô hiệu' : 'Bật lại'} vai trò ${dialog.role.code}`} confirmLabel={dialog.role.isActive ? 'Vô hiệu' : 'Bật lại'} onClose={close}
          onSubmit={async (v) => {
            await api.patch(`/api/v1/roles/${dialog.role.id}`, { isActive: !dialog.role.isActive, version: dialog.role.version, reason: v.reason });
            await refresh();
          }}>
          <p>{dialog.role.isActive
            ? `Vô hiệu: ${dialog.role.holders} người đang giữ vai trò sẽ mất quyền của vai trò này ngay; lần gán vẫn còn trong lịch sử.`
            : 'Bật lại: người đang giữ vai trò nhận lại quyền của vai trò này.'}</p>
        </WriteDialog>
      ) : null}
    </div>
  );
}

/**
 * Dùng mẫu: chọn một nhóm của thư viện → xem trước quyền sẽ Cho (và quyền mẫu nêu mà sổ quyền chưa có, bất thường của bảng gốc) →
 * tạo vai trò Công việc trên nền của mẫu rồi thêm từng luật Cho qua API sẵn có (chống leo thang, nhập lại mật khẩu do máy chủ kiểm).
 * Chạy lại sau lần dở dang: vai trò cùng mã đã có thì dùng lại, chỉ thêm luật còn thiếu.
 */
function TemplateDialog({ roles, onClose, onDone }: { roles: RoleRow[]; onClose: () => void; onDone: () => Promise<unknown> }) {
  const api = useApi();
  const items = useQuery({
    queryKey: ['phan-quyen', 'templates', TEMPLATE_LIBRARY],
    queryFn: () => api.get<{ rows: { item: Record<string, unknown> }[] }>(`/api/v1/libraries/${TEMPLATE_LIBRARY}/items?limit=200`),
  });
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });
  const [code, setCode] = useState('');
  const templates = (items.data?.rows ?? []).map(templateOf).filter((t): t is TemplateItem => !!t);
  const picked = templates.find((t) => t.code === code);
  const known = new Map((matrix.data?.permissions ?? []).map((p) => [p.key, p.risk] as const));
  const label = (k: string) => matrix.data?.permissions.find((p) => p.key === k)?.label ?? k;
  const existing = picked ? roles.find((r) => r.code === picked.code || r.code === toTenantKey(picked.code)) : undefined;
  const plan = picked ? planTemplate(picked, known) : null;

  if (items.isLoading || matrix.isLoading) return <WriteDialog title="Dùng mẫu" confirmLabel="Tạo vai trò" valid={false} onClose={onClose} onSubmit={async () => undefined}><Loading /></WriteDialog>;
  return (
    <WriteDialog title="Dùng mẫu vai trò" confirmLabel={existing ? 'Thêm luật còn thiếu' : 'Tạo vai trò từ mẫu'} valid={!!picked} needPassword={!!plan?.high} onClose={onClose}
      onSubmit={async (v) => {
        if (!picked) return;
        // [2026-12-10 09:20 AM Johnny Chu - Chu Hoàng Anh] PHASE-046 — S046-5d-2c-web (DOT-2 §5d-2c): vai mới tạo theo lõi kèm luật trong một lần; vai đã có thì thêm luật còn thiếu bằng một lần PATCH
        const note = `Từ mẫu ${TEMPLATE_LIBRARY}/${picked.code}`;
        if (!existing) {
          const rules = planTemplate(picked, known).add.map((permission) => ({ permission, effect: 'allow' as const, note }));
          await api.post('/api/v1/roles', { code: toTenantKey(picked.code), label: picked.name, kind: 'job', baseRole: picked.baseRole, rules, reason: v.reason });
        } else {
          const detail = fromCoreRole(await api.get<CoreRoleDetail>(rolePath(existing.code)));
          const todo = planTemplate(picked, known, detail.rules.filter((r) => r.effect === 'allow').map((r) => r.permission)).add;
          if (todo.length) await api.patch(rolePath(existing.code), { addRules: todo.map((permission) => ({ permission, effect: 'allow', note })), reason: v.reason });
        }
        await onDone();
      }}>
      {items.error ? <ErrorBox error={errorText(items.error)} /> : null}
      <Field label="Mẫu" full hint="Thư viện vai trò mẫu (Kho thư viện HT14). Vai trò tạo ra là vai trò Công việc của đơn vị — sửa luật tiếp ở thẻ Phân quyền">
        <select className="select" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">— chọn —</option>
          {templates.map((t) => <option key={t.code} value={t.code}>{t.name} ({t.code})</option>)}
        </select>
      </Field>
      {picked && plan ? (
        <div>
          <p>Vai trò <code>{picked.code}</code>, nền <strong>{picked.baseRole}</strong>{existing ? ' — đã có, chỉ thêm luật còn thiếu' : ''}.</p>
          <p>Sẽ Cho {plan.add.length} quyền{plan.high ? ' (có quyền rủi ro cao — cần nhập lại mật khẩu)' : ''}:</p>
          {plan.add.length ? <ul>{plan.add.map((k) => <li key={k}>{label(k)} <code>{k}</code>{known.get(k) === 'high' ? <> <span className="badge badge-warn">Cao</span></> : null}</li>)}</ul> : <p className="muted">Không thêm quyền nào ngoài vai trò nền.</p>}
          {plan.unknown.length ? <p className="muted">Mẫu nêu nhưng sổ quyền chưa có (bỏ qua): {plan.unknown.join(', ')}</p> : null}
          {picked.anomalies.length ? (
            <details><summary>{picked.anomalies.length} bất thường của bảng gốc — xem trước khi dùng</summary><ul>{picked.anomalies.slice(0, 30).map((a) => <li key={a}>{a}</li>)}</ul></details>
          ) : null}
        </div>
      ) : null}
    </WriteDialog>
  );
}
