// [2026-12-22 11:30 AM Nguyễn Văn Thủy] HT12-CHUAN — P1-2: phân công một người theo cây đơn vị — gồm shop mới / chọn lẻ / loại trừ (đóng góp)
// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: một hộp "Tài khoản" — nhóm quyền + chi nhánh làm việc theo cây (đóng góp)
/**
 * Hộp Tài khoản: thông tin người dùng, Phân quyền (nhóm quyền), Chi nhánh làm việc (Toàn đơn vị hoặc chọn trên cây đơn vị).
 * Lưu = thu hồi dòng gán bỏ đi + gán dòng mới qua API gán có sẵn của lõi (lý do, mật khẩu khi nhóm có quyền rủi ro cao).
 */
import { useMemo, useState } from 'react';
import { Field, Loading, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { ROLE_TEXT } from '../lib/matrix';
import { bam, chonTuGan, dungCay, keHoach, tomTat, trangThaiNut, type BoChon, type DonVi } from '../lib/cay-phan-cong';
import { boDau } from '../lib/bang-quyen';
import { WriteDialog } from './WriteDialog';

export interface TaiKhoan { id: string; email: string; fullName: string; role: string; isActive: boolean }
export interface PhanCong { id: string; ma: string | null; ten: string; tenantRoleId: string | null; scopeType: string; scopeId: string | null; noi: string | null; den: string | null }
interface TenantRole { id: string; code: string; label: string; isActive: boolean }
const VAI_HE_THONG = ['chief_accountant', 'accountant', 'viewer', 'auditor', 'staff', 'developer'];

export function SuaTaiKhoan({ u, cua, toanDonVi, onClose }: { u: TaiKhoan; cua: PhanCong[]; toanDonVi: string[]; onClose: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const branches = useQuery({ queryKey: ['phan-quyen', 'branches'], queryFn: () => api.get<DonVi[]>('/api/v1/branches') });
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<TenantRole[]>('/api/v1/roles') });
  const cay = useMemo(() => dungCay((branches.data ?? []).filter((b) => b.isActive).map((b) => ({ ...b, id: String(b.id) }))), [branches.data]);

  const maVai = (p: PhanCong): string | null => p.ma ?? roles.data?.find((r) => String(r.id) === String(p.tenantRoleId))?.code ?? null;
  const tenVai = (ma: string) => ROLE_TEXT[ma] ?? roles.data?.find((r) => r.code === ma)?.label ?? ma;
  const daCo = [...new Set(cua.map(maVai).filter((x): x is string => !!x && x !== 'owner'))];
  const [vai, setVai] = useState<string>(daCo[0] ?? (u.role === 'owner' ? '' : u.role));
  const ganCuaVai = (ma: string) => cua.filter((p) => maVai(p) === ma).map((p) => ({ ...p, scopeId: p.scopeId === null ? null : String(p.scopeId) }));
  const goc = useMemo(() => chonTuGan(ganCuaVai(vai)), [vai, cua, roles.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sua, setSua] = useState<Record<string, BoChon>>({});
  const chon: BoChon = sua[vai] ?? goc;
  const laToanGoc = toanDonVi.includes(String(u.id));
  const [toan, setToan] = useState(laToanGoc);
  const [q, setQ] = useState('');
  const [mo, setMo] = useState<Record<string, boolean>>({});

  if (u.role === 'owner') {
    return (
      <WriteDialog title={`Tài khoản ${u.fullName}`} confirmLabel="Lưu" valid={false} onClose={onClose} onSubmit={async () => undefined}>
        <ThongTin u={u} />
        <p>Chủ đơn vị: mọi quyền, toàn đơn vị.</p>
      </WriteDialog>
    );
  }

  const tim = boDau(q.trim());
  const hienNut = (id: string): boolean => {
    if (!tim) return true;
    const n = cay.nut.get(id)!;
    return boDau(`${n.code} ${n.name}`).includes(tim) || n.con.some(hienNut);
  };
  const dong = (id: string): JSX.Element[] => {
    if (!hienNut(id)) return [];
    const n = cay.nut.get(id)!;
    const tt = trangThaiNut(cay.nut, chon, id);
    const moRa = mo[id] ?? (n.cap < 1 || !!tim || tt === 'mot-phan');
    return [
      <div key={id} style={{ paddingLeft: n.cap * 22, display: 'flex', alignItems: 'center', gap: 4, lineHeight: '28px' }}>
        {n.con.length ? <button type="button" style={{ border: 'none', background: 'none', cursor: 'pointer', width: 20 }} onClick={() => setMo((m) => ({ ...m, [id]: !moRa }))}>{moRa ? '−' : '+'}</button> : <span style={{ width: 20 }} />}
        <input type="checkbox" aria-label={n.name} checked={tt === 'chon'} ref={(el) => { if (el) el.indeterminate = tt === 'mot-phan'; }}
          onChange={() => vai && setSua((s) => ({ ...s, [vai]: bam(cay.nut, chon, id) }))} />
        <span style={{ fontWeight: n.con.length ? 600 : 400 }}>{n.name}</span>
      </div>,
      ...(moRa ? n.con.flatMap(dong) : []),
    ];
  };
  const doi = Object.keys(sua).length > 0 || toan !== laToanGoc;

  return (
    <WriteDialog title={`Tài khoản ${u.fullName}`} confirmLabel="Lưu" valid={doi && !!vai} onClose={onClose}
      onSubmit={async (v) => {
        for (const ma of Object.keys(sua)) {
          const k = keHoach(ganCuaVai(ma), sua[ma]!);
          for (const id of k.thuHoi) await api.post(`/api/v1/users/${u.id}/roles/${id}/revoke`, { reason: v.reason });
          for (const g of k.gan) await api.post(`/api/v1/users/${u.id}/roles`, { role: ma, scope: g, ...v });
        }
        if (toan !== laToanGoc) {
          const moi = toan ? [...toanDonVi, String(u.id)] : toanDonVi.filter((x) => x !== String(u.id));
          await api.put('/api/v1/settings/values/bizcity.authz.toan_don_vi', { value: moi, reason: v.reason });
        }
        await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
      }}>
      <ThongTin u={u} />
      <Field label="Phân quyền">
        <select className="select" value={vai} onChange={(e) => setVai(e.target.value)}>
          {!vai ? <option value="">— chọn —</option> : null}
          {[...new Set([...daCo, ...VAI_HE_THONG, ...(roles.data ?? []).filter((r) => r.isActive).map((r) => r.code)])].map((x) => <option key={x} value={x}>{tenVai(x)}</option>)}
        </select>
      </Field>
      <Field label="Chi nhánh làm việc" full>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={toan} onChange={(e) => setToan(e.target.checked)} /> Toàn đơn vị</label>
        {toan ? null : branches.isLoading ? <Loading /> : (
          <>
            <input className="input" style={{ width: '100%', margin: '6px 0' }} placeholder="Tìm chi nhánh…" value={q} onChange={(e) => setQ(e.target.value)} />
            <div style={{ maxHeight: 280, overflow: 'auto', border: '1px solid var(--line, #e2e8f0)', borderRadius: 6, padding: '4px 8px' }}>{cay.goc.flatMap(dong)}</div>
            <div className="muted" style={{ marginTop: 6 }}>{tomTat(cay.nut, chon)}</div>
          </>
        )}
      </Field>
    </WriteDialog>
  );
}

function ThongTin({ u }: { u: TaiKhoan }) {
  return (
    <>
      <Field label="Tên tài khoản"><input className="input" value={u.fullName} readOnly /></Field>
      <Field label="Email"><input className="input" value={u.email} readOnly /></Field>
      <Field label="Trạng thái"><input className="input" value={u.isActive ? 'Hoạt động' : 'Đã khoá'} readOnly /></Field>
    </>
  );
}
