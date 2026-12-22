/**
 * SỬA NHÓM QUYỀN — bảng kiểu ảnh 02 (HT12-KhoiDong) / Taxnet: mỗi phân hệ một khối gập được có công tắc "Toàn quyền"; dòng = chức năng
 * đã khai báo, cột = thao tác chuẩn (Xem · Thêm · Sửa · Xoá/Huỷ · Duyệt · In · Nhập · Xuất · Tất cả); ô chức năng không có thao tác đó để
 * trống; quyền riêng (Gửi yêu cầu, Duyệt xuất…) nằm ngay dưới dòng; báo cáo là một cây. Chọn nhanh (Toàn quyền, Tất cả, cột) KHÔNG tự
 * tick quyền rủi ro cao — phải tick riêng. Tick chỉ đổi trên màn; bấm Lưu mới ghi qua API vai trò sẵn có (lý do, nhập lại mật khẩu khi
 * Cho quyền rủi ro cao, chống leo thang do máy chủ kiểm). Vai trò hệ thống chỉ xem.
 */
// [2026-11-14 05:30 PM kiennt] NT-HT-003 — HT12: thẻ theo phân hệ, mỗi màn một dòng (sổ đăng ký màn `GET /api/v1/man-hinh`) (đóng góp)
// [2026-12-21 10:55 PM Nguyễn Văn Thủy] HT12-CHUAN — P0-5: làm lại theo bảng kiểu Taxnet (khối phân hệ, cột chuẩn, quyền riêng dưới dòng, cây báo cáo, chọn nhanh trừ quyền nhạy cảm, xuất JSON) (đóng góp)
// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — khối quyền mặc định thu gọn như mẫu tham khảo, bấm mới mở (đóng góp)
import { useMemo, useState, type CSSProperties } from 'react';
import { ErrorBox, Loading, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { cellOf, FS, fromCoreRole, KIND_TEXT, roleLabel, rolePath, ROLE_TEXT, type CoreRoleDetail, type MatrixData, type MatrixPermission } from '../lib/matrix';
import { planGrid } from '../lib/grid';
import { deniedByRole, planRestriction, sourceOf, type ManHinhDef } from '../lib/man-hinh-grid';
import { dungBangQuyen, khoaCot, khoaDong, khoaKhoi, trangThai, type Dong, type Khoi } from '../lib/bang-quyen';
import { tenTep, xuatJson } from '../lib/json-quyen';
import { WriteDialog } from './WriteDialog';

const BORDER = '1px solid rgba(100,116,139,.2)';
const HEAD_BG = '#e6f4f1';
const OK_BG = '#e8f5e9';
const SAN_BG = 'rgba(100,116,139,.12)';
const CAM_BG = '#fee2e2';
const MAU = '#0f7b6c';

/** Mọi thứ một ô cần để vẽ và đổi tick. */
interface Ctx {
  readOnly: boolean;
  cam: boolean;
  now: (k: string) => boolean;
  set: (keys: string[], v: boolean) => void;
  changed: (k: string) => boolean;
  denied: (k: string) => boolean;
  source: (k: string) => 'rieng' | 'san' | null;
}

export function taiTep(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function RoleEditor({ roleId, onClose }: { roleId: string; onClose: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });
  const screens = useQuery({ queryKey: ['phan-quyen', 'man-hinh'], queryFn: () => api.get<ManHinhDef[]>('/api/v1/man-hinh'), retry: false });
  const role = matrix.data?.roles.find((r) => r.id === roleId);
  const detail = useQuery({ queryKey: ['phan-quyen', 'role', roleId], queryFn: async () => fromCoreRole(await api.get<CoreRoleDetail>(rolePath(role!.code))), enabled: !!role && !role.system });
  const [q, setQ] = useState('');
  const [chiCo, setChiCo] = useState(false);
  const [want, setWant] = useState<Map<string, boolean>>(new Map());
  const [saving, setSaving] = useState(false);
  const [mo, setMo] = useState<Set<string>>(new Set()); // khối mở — mặc định thu gọn, tìm kiếm thì mở hết

  const m = matrix.data;
  const cam = role?.kind === 'restriction';
  const base = (k: string) => (!m || !role ? false : cam ? deniedByRole(detail.data, k) : cellOf(m, role.id, k) === 'allow');
  const now = (k: string) => want.get(k) ?? base(k);
  const bang = useMemo(
    () => (m ? dungBangQuyen(screens.data ?? [], m.permissions, { q, ...(chiCo ? { chiCo: now } : {}) }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [m, screens.data, q, chiCo, want, detail.data],
  );
  if (matrix.isLoading || screens.isLoading || (role && !role.system && detail.isLoading)) return <Loading />;
  if (matrix.error) return <ErrorBox error={errorText(matrix.error)} />;
  if (!m || !role) return <ErrorBox error="Không tìm thấy nhóm quyền" />;
  const readOnly = role.system || !role.isActive;
  const setPairs = (pairs: [string, boolean][]) => setWant((prev) => {
    const next = new Map(prev);
    for (const [k, v] of pairs) { if (base(k) === v) next.delete(k); else next.set(k, v); }
    return next;
  });
  const ctx: Ctx = {
    readOnly, cam, now,
    set: (keys, v) => setPairs(keys.map((k) => [k, v])),
    changed: (k) => want.has(k),
    denied: (k) => !cam && !want.has(k) && cellOf(m, role.id, k) === 'deny',
    source: (k) => (cam || want.has(k) ? null : sourceOf(m, role, detail.data, k)),
  };
  const plan = cam ? planRestriction(detail.data, want) : planGrid(m, role, detail.data, want);
  const xuat = () => {
    const d = detail.data ?? { id: role.id, code: role.code, label: role.label, kind: role.kind, baseRole: role.baseRole, isActive: role.isActive, version: 0, rules: [] };
    taiTep(`${role.code}-${tenTep()}`, JSON.stringify(xuatJson([d]), null, 2));
  };

  return (
    <div className="card card-body" style={{ paddingBottom: 0 }}>
      <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-sm" onClick={onClose} title="Về danh sách nhóm quyền">←</button>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{roleLabel(role)}</h2>
        <span className="badge" style={{ fontSize: FS.small }}>{KIND_TEXT[role.kind] ?? role.kind}</span>
        {role.baseRole ? <span className="muted" style={{ fontSize: FS.body }}>Nền: <strong>{ROLE_TEXT[role.baseRole] ?? role.baseRole}</strong></span> : null}
        {!role.isActive ? <span className="badge">Ngừng dùng</span> : null}
        <input className="input" style={{ maxWidth: 260, marginLeft: 'auto' }} placeholder="Tìm chức năng…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: FS.body, cursor: 'pointer' }}>
          <input type="checkbox" checked={chiCo} onChange={(e) => setChiCo(e.target.checked)} /> Chỉ hiện quyền đã cấp
        </label>
        <button type="button" className="btn btn-sm" onClick={xuat} title="Tải nhóm quyền này dạng JSON (bizcity_quyen@1)">Xuất JSON</button>
      </div>
      {readOnly ? <p className="muted" style={{ marginTop: 8, fontSize: FS.body }}>{role.system ? 'Vai trò mặc định: chỉ xem. Nhân bản để sửa.' : 'Nhóm đang ngừng dùng: bật lại ở danh sách trước khi sửa.'}</p> : null}
      {cam ? <p style={{ marginTop: 8, fontSize: FS.body, background: CAM_BG, padding: '6px 10px', borderRadius: 6 }}>Nhóm <strong>Hạn chế</strong>: ô được tick là <strong>CẤM</strong> thao tác đó (thắng mọi quyền Cho).</p> : null}

      <div style={{ marginTop: 14 }}>
        {!bang.length ? <p className="muted">Không có chức năng nào khớp.</p> : bang.map((k) => (
          <KhoiQuyen key={k.key} k={k} ctx={ctx} mo={!!q.trim() || mo.has(k.key)} onToggle={() => setMo((s) => { const n = new Set(s); if (n.has(k.key)) n.delete(k.key); else n.add(k.key); return n; })} />
        ))}
      </div>

      {!readOnly ? (
        <div className="row" style={{ gap: 8, justifyContent: 'flex-end', alignItems: 'center', position: 'sticky', bottom: 0, padding: '12px 0', marginTop: 8,
          background: 'var(--card-bg, #fff)', borderTop: BORDER, zIndex: 2 }}>
          <span className="muted" style={{ marginRight: 'auto', fontSize: FS.body }}>
            {want.size ? `${want.size} quyền đã đổi (viền vàng), chưa lưu` : 'Tick để đổi; chọn nhanh không tự tick quyền nhạy cảm (dấu !).'}
          </span>
          {plan.blocked.length ? <span className="muted" title={plan.blocked.map((b) => `${b.permission}: ${b.reason}`).join('\n')}>{plan.blocked.length} ô không đổi được</span> : null}
          <button type="button" className="btn" disabled={!want.size} onClick={() => setWant(new Map())}>Huỷ thay đổi</button>
          <button type="button" className="btn btn-primary" disabled={!plan.ops.length} onClick={() => setSaving(true)}>Lưu thay đổi</button>
        </div>
      ) : null}

      {saving ? (
        <WriteDialog title={`Lưu quyền của nhóm ${role.label}`} confirmLabel={`Ghi ${plan.ops.length} luật`} needPassword={plan.high} onClose={() => setSaving(false)}
          onSubmit={async (v) => {
            const removeRules = plan.ops.flatMap((op) => (op.kind === 'remove' ? [{ ruleId: op.rule.id, reason: v.reason }] : []));
            const addRules = plan.ops.flatMap((op) => (op.kind === 'remove' ? [] : [{ permission: op.permission, effect: op.kind }]));
            await api.patch(rolePath(role.code), { ...(addRules.length ? { addRules } : {}), ...(removeRules.length ? { removeRules } : {}), reason: v.reason, ...(v.confirmPassword ? { confirmPassword: v.confirmPassword } : {}) });
            setWant(new Map());
            await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
          }}>
          <ul>{plan.ops.map((op, i) => <li key={i}>{op.kind === 'remove' ? `Gỡ luật ${op.rule.effect === 'deny' ? 'Cấm' : 'Cho'} ${tenQuyen(m.permissions, op.rule.permission)}` : `${op.kind === 'allow' ? 'Cho' : 'Cấm'} ${tenQuyen(m.permissions, op.permission)}`}</li>)}</ul>
          {plan.high ? <p>Có quyền nhạy cảm: cần nhập lại mật khẩu của bạn.</p> : null}
        </WriteDialog>
      ) : null}
    </div>
  );
}

const tenQuyen = (ps: readonly MatrixPermission[], k: string): string => ps.find((p) => p.key === k)?.label ?? k;

/** Ô tích có trạng thái "một phần" (indeterminate). */
function Tick({ state, disabled, onChange, title, red }: { state: 'het' | 'mot-phan' | 'khong'; disabled?: boolean; onChange: (v: boolean) => void; title?: string; red?: boolean }) {
  return (
    <input type="checkbox" title={title} disabled={disabled} checked={state === 'het'} ref={(el) => { if (el) el.indeterminate = state === 'mot-phan'; }}
      onChange={(e) => onChange(e.target.checked)} style={{ width: 17, height: 17, cursor: disabled ? 'default' : 'pointer', accentColor: red ? '#c62828' : MAU }} />
  );
}

function Switch({ on, disabled, onChange, label }: { on: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, fontSize: FS.body }}>
      {label}
      <span onClick={() => !disabled && onChange(!on)} role="switch" aria-checked={on} tabIndex={0}
        onKeyDown={(e) => { if (!disabled && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); onChange(!on); } }}
        style={{ width: 36, height: 20, borderRadius: 10, background: on ? MAU : '#cfd4da', position: 'relative', transition: 'background .15s', flex: 'none' }}>
        <span style={{ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16, borderRadius: 8, background: '#fff', transition: 'left .15s' }} />
      </span>
    </label>
  );
}

function KhoiQuyen({ k, ctx, mo, onToggle }: { k: Khoi; ctx: Ctx; mo: boolean; onToggle: () => void }) {
  const tat = khoaKhoi(k);
  const nhanh = khoaKhoi(k, true);
  const daCap = tat.filter(ctx.now).length;
  const TH: CSSProperties = { padding: '9px 8px', fontWeight: 600, fontSize: FS.body, textAlign: 'center', whiteSpace: 'nowrap', background: '#f5f8f9', position: 'sticky', top: 0, zIndex: 1 };
  return (
    <section style={{ border: BORDER, borderRadius: 8, marginBottom: 12, overflow: 'hidden' }}>
      <div className="row" style={{ alignItems: 'center', gap: 12, padding: '10px 14px', background: HEAD_BG, cursor: 'pointer' }} onClick={onToggle}>
        <span style={{ color: MAU, fontWeight: 700, width: 14 }}>{mo ? '−' : '+'}</span>
        <strong style={{ fontSize: FS.group, color: MAU }}>{k.nhan}</strong>
        <span className="muted" style={{ fontSize: FS.small, marginLeft: 'auto' }}>{daCap ? `${daCap} quyền đã cấp` : ''}</span>
        <span onClick={(e) => e.stopPropagation()}>
          <Switch label={ctx.cam ? 'Cấm cả phân hệ' : 'Toàn quyền'} on={nhanh.length > 0 && nhanh.every(ctx.now)} disabled={ctx.readOnly} onChange={(v) => ctx.set(v ? nhanh : tat, v)} />
        </span>
      </div>
      {mo ? (
        <div style={{ overflowX: 'auto' }}>
          {/* vf-ngoai-le: bảng sửa quyền chức năng × thao tác — mỗi ô là ô tích; bảng chung chưa có lưới sửa được (VFER-005) — [2026-12-21 10:55 PM Nguyễn Văn Thủy] HT12-CHUAN (đóng góp) */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: FS.body }}>
            <thead>
              <tr style={{ borderBottom: BORDER }}>
                <th style={{ ...TH, textAlign: 'left', paddingLeft: 16, minWidth: 260 }}>{k.nhan === 'Báo cáo' ? 'Tên báo cáo' : 'Chức năng'}</th>
                {k.cot.map((c) => {
                  const ks = khoaCot(k, c.key, true);
                  return (
                    <th key={c.key} style={{ ...TH, width: 84 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        {c.label}
                        <Tick state={trangThai(ks, ctx.now)} disabled={ctx.readOnly || !ks.length} onChange={(v) => ctx.set(ks, v)} title={`Chọn cả cột ${c.label} (trừ quyền nhạy cảm)`} red={ctx.cam} />
                      </div>
                    </th>
                  );
                })}
                <th style={{ ...TH, width: 70 }}>Tất cả</th>
              </tr>
            </thead>
            <tbody>{k.dong.map((d) => <DongQuyen key={d.key} d={d} cot={k.cot.map((c) => c.key)} ctx={ctx} />)}</tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

function O({ p, ctx, nhan }: { p: MatrixPermission; ctx: Ctx; nhan?: string }) {
  const src = ctx.source(p.key);
  const on = ctx.now(p.key);
  const bg = ctx.denied(p.key) ? CAM_BG : ctx.cam && on ? CAM_BG : src === 'rieng' ? OK_BG : src === 'san' ? SAN_BG : undefined;
  const why = ctx.cam ? (on ? ' — đang CẤM' : '') : ctx.denied(p.key) ? ' — đang bị CẤM' : src === 'rieng' ? ' — Cho riêng của nhóm' : src === 'san' ? ' — có sẵn từ vai trò nền / kéo theo (bỏ tick = thêm Cấm)' : '';
  return (
    <label title={`${p.label}${why}${p.risk === 'high' ? ' — quyền nhạy cảm: Cho cần nhập lại mật khẩu' : ''}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 6px', borderRadius: 4, background: bg,
        outline: ctx.changed(p.key) ? '2px solid #f9a825' : undefined, outlineOffset: 1, cursor: ctx.readOnly ? 'default' : 'pointer' }}>
      <Tick state={on ? 'het' : 'khong'} disabled={ctx.readOnly} onChange={(v) => ctx.set([p.key], v)} red={ctx.cam} />
      {nhan ? <span style={{ fontSize: FS.body }}>{nhan}</span> : null}
      {p.risk === 'high' ? <span style={{ color: '#b26a00', fontWeight: 700 }} aria-label="nhạy cảm">!</span> : null}
    </label>
  );
}

function DongQuyen({ d, cot, ctx }: { d: Dong; cot: string[]; ctx: Ctx }) {
  if (d.laNhom) {
    return (
      <tr style={{ borderTop: BORDER }}>
        <td colSpan={cot.length + 2} style={{ padding: '8px 16px', paddingLeft: 16 + d.cap * 20, fontWeight: 600 }}>− {d.nhan}</td>
      </tr>
    );
  }
  const ks = khoaDong(d, true);
  const coO = Object.keys(d.o).length > 0;
  return (
    <>
      {coO ? (
        <tr style={{ borderTop: BORDER }}>
          <td style={{ padding: '7px 16px', paddingLeft: 16 + d.cap * 20 }}>
            {d.ma ? <span className="muted" style={{ fontSize: FS.small, marginRight: 8 }}>{d.ma}</span> : null}{d.nhan}
          </td>
          {cot.map((c) => <td key={c} style={{ textAlign: 'center' }}>{d.o[c] ? <O p={d.o[c]!} ctx={ctx} /> : null}</td>)}
          <td style={{ textAlign: 'center' }}><Tick state={trangThai(ks, ctx.now)} disabled={ctx.readOnly || !ks.length} onChange={(v) => ctx.set(ks, v)} title="Cả dòng (trừ quyền nhạy cảm)" red={ctx.cam} /></td>
        </tr>
      ) : null}
      {d.rieng.length ? (
        <tr style={{ borderTop: coO ? 'none' : BORDER }}>
          <td colSpan={cot.length + 2} style={{ padding: coO ? '0 16px 8px' : '7px 16px', paddingLeft: (coO ? 40 : 16) + d.cap * 20 }}>
            {!coO ? <span style={{ marginRight: 12 }}>{d.ma ? <span className="muted" style={{ fontSize: FS.small, marginRight: 8 }}>{d.ma}</span> : null}{d.nhan}</span> : null}
            <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 18px' }}>
              {d.rieng.map((r) => <O key={r.p.key} p={r.p} ctx={ctx} nhan={r.nhan} />)}
            </span>
          </td>
        </tr>
      ) : null}
    </>
  );
}
