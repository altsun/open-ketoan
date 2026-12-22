// [2026-12-22 11:30 AM Nguyễn Văn Thủy] HT12-CHUAN — P1-2: phân công một người theo cây đơn vị — gồm shop mới / chọn lẻ / loại trừ (đóng góp)
// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: một hộp "Tài khoản" — nhóm quyền + chi nhánh làm việc theo cây (đóng góp)
// [2026-12-22 04:00 PM Nguyễn Văn Thủy] HT12-CHUAN — gộp HT01: hộp Thêm tài khoản, Khoá / Mở khoá, Đặt lại mật khẩu; bỏ ô Lý do (máy tự ghi), chỉ hỏi mật khẩu khi máy chủ đòi (đóng góp)
/**
 * Hộp Tài khoản: tên, email, trạng thái, Phân quyền (nhóm quyền), Chi nhánh làm việc (Toàn đơn vị hoặc chọn trên cây đơn vị),
 * Khoá / Mở khoá, Đặt lại mật khẩu (mật khẩu tạm hiện một lần). Hộp Thêm tài khoản: email, họ tên, vai trò — lõi cấp mật khẩu tạm.
 * Lý do ghi nhật ký do màn tự đặt; mật khẩu của người thao tác chỉ hỏi khi máy chủ đòi (việc rủi ro cao).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { ErrorBox, Field, Loading, Modal, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { needsPassword, ROLE_TEXT } from '../lib/matrix';
import { bam, chonTuGan, dungCay, keHoach, tomTat, trangThaiNut, type BoChon, type DonVi } from '../lib/cay-phan-cong';
import { boDau } from '../lib/bang-quyen';

export interface TaiKhoan { id: string; email: string; fullName: string; role: string; isActive: boolean }
export interface PhanCong { id: string; ma: string | null; ten: string; tenantRoleId: string | null; scopeType: string; scopeId: string | null; noi: string | null; den: string | null }
interface TenantRole { id: string; code: string; label: string; isActive: boolean }
const VAI_HE_THONG = ['chief_accountant', 'accountant', 'viewer', 'auditor', 'staff', 'developer'];
/** Trang https / localhost: lõi cấp mật khẩu tạm, khoá bằng lệnh riêng. http qua mạng nội bộ: khuôn cũ (quản trị đặt mật khẩu). */
const phienLoi = (): boolean => typeof window !== 'undefined' && window.isSecureContext === true;

/** Chạy một việc ghi; máy chủ đòi mật khẩu thì hiện ô mật khẩu và báo, nhập xong bấm lại. */
function useGhi() {
  const [mk, setMk] = useState('');
  const [hoiMk, setHoiMk] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [ban, setBan] = useState(false);
  const chay = async (viec: (xn: { confirmPassword?: string }) => Promise<unknown>): Promise<boolean> => {
    setBan(true); setLoi(null);
    try {
      await viec(hoiMk && mk ? { confirmPassword: mk } : {});
      return true;
    } catch (e) {
      const msg = errorText(e);
      if (needsPassword(msg) && !hoiMk) { setHoiMk(true); setLoi('Việc rủi ro cao: nhập mật khẩu của bạn rồi bấm lại.'); } else setLoi(msg);
      return false;
    } finally {
      setMk(''); setBan(false);
    }
  };
  const o: ReactNode = (
    <>
      {hoiMk ? <Field label="Mật khẩu của bạn"><input className="input" type="password" autoComplete="current-password" value={mk} onChange={(e) => setMk(e.target.value)} /></Field> : null}
      {loi ? <ErrorBox error={loi} /> : null}
    </>
  );
  return { chay, ban, o };
}

export function SuaTaiKhoan({ u, cua, toanDonVi, onClose }: { u: TaiKhoan; cua: PhanCong[]; toanDonVi: string[]; onClose: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const ghi = useGhi();
  const branches = useQuery({ queryKey: ['phan-quyen', 'branches'], queryFn: () => api.get<DonVi[]>('/api/v1/branches') });
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<TenantRole[]>('/api/v1/roles') });
  const cay = useMemo(() => dungCay((branches.data ?? []).filter((b) => b.isActive).map((b) => ({ ...b, id: String(b.id) }))), [branches.data]);

  const maVai = (p: PhanCong): string | null => p.ma ?? roles.data?.find((r) => String(r.id) === String(p.tenantRoleId))?.code ?? null;
  const tenVai = (ma: string) => ROLE_TEXT[ma] ?? roles.data?.find((r) => r.code === ma)?.label ?? ma;
  const daCo = [...new Set(cua.map(maVai).filter((x): x is string => !!x && x !== 'owner'))];
  const chu = u.role === 'owner';
  const [ten, setTen] = useState(u.fullName);
  const [vai, setVai] = useState<string>(daCo[0] ?? (chu ? '' : u.role));
  const ganCuaVai = (ma: string) => cua.filter((p) => maVai(p) === ma).map((p) => ({ ...p, scopeId: p.scopeId === null ? null : String(p.scopeId) }));
  const goc = useMemo(() => chonTuGan(ganCuaVai(vai)), [vai, cua, roles.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sua, setSua] = useState<Record<string, BoChon>>({});
  const chon: BoChon = sua[vai] ?? goc;
  const laToanGoc = toanDonVi.includes(String(u.id));
  const [toan, setToan] = useState(laToanGoc);
  const [q, setQ] = useState('');
  const [mo, setMo] = useState<Record<string, boolean>>({});
  const [tam, setTam] = useState<string | null>(null);
  const xong = () => qc.invalidateQueries({ queryKey: ['phan-quyen'] });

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
    const moRa = mo[id] ?? (!!tim || tt === 'mot-phan');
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
  const doi = ten.trim() !== u.fullName || Object.keys(sua).length > 0 || toan !== laToanGoc;

  const luu = () => ghi.chay(async (xn) => {
    if (ten.trim() !== u.fullName) await api.patch(`/api/v1/users/${u.id}`, { fullName: ten.trim() });
    const reason = 'Phân công nơi làm việc';
    for (const ma of Object.keys(sua)) {
      const k = keHoach(ganCuaVai(ma), sua[ma]!);
      for (const id of k.thuHoi) await api.post(`/api/v1/users/${u.id}/roles/${id}/revoke`, { reason });
      for (const g of k.gan) await api.post(`/api/v1/users/${u.id}/roles`, { role: ma, scope: g, reason, ...xn });
    }
    if (toan !== laToanGoc) {
      const moi = toan ? [...toanDonVi, String(u.id)] : toanDonVi.filter((x) => x !== String(u.id));
      await api.put('/api/v1/settings/values/bizcity.authz.toan_don_vi', { value: moi, reason: toan ? 'Cho xem toàn đơn vị' : 'Bỏ xem toàn đơn vị' });
    }
    await xong();
  }).then((ok) => ok && onClose());
  const khoa = () => ghi.chay(async (xn) => {
    if (phienLoi()) await api.post(`/api/v1/users/${u.id}/${u.isActive ? 'lock' : 'unlock'}`, { reason: u.isActive ? 'Khoá tài khoản' : 'Mở khoá tài khoản', ...(u.isActive ? xn : {}) });
    else await api.patch(`/api/v1/users/${u.id}`, { isActive: !u.isActive });
    await xong();
  }).then((ok) => ok && onClose());
  const datLai = () => {
    if (!window.confirm(`Cấp mật khẩu tạm mới cho ${u.email}? Mật khẩu cũ hết dùng.`)) return;
    void ghi.chay(async (xn) => setTam((await api.post<{ temporaryPassword?: string }>(`/api/v1/users/${u.id}/reset-password`, { mode: 'temporary', ...xn })).temporaryPassword ?? null));
  };

  if (tam) return <MatKhauTam tam={tam} onClose={onClose} />;
  return (
    <Modal title={`Tài khoản ${u.fullName}`} onClose={onClose} footer={<>
      <button type="button" className="btn" disabled={ghi.ban || chu} onClick={() => void khoa()}>{u.isActive ? 'Khoá tài khoản' : 'Mở khoá'}</button>
      {phienLoi() ? <button type="button" className="btn" disabled={ghi.ban} onClick={datLai}>Đặt lại mật khẩu</button> : null}
      <button type="button" className="btn btn-primary" disabled={!doi || ghi.ban} onClick={() => void luu()}>{ghi.ban ? 'Đang lưu…' : 'Lưu'}</button>
    </>}>
      <Field label="Tên tài khoản"><input className="input" value={ten} onChange={(e) => setTen(e.target.value)} /></Field>
      <Field label="Email"><input className="input" value={u.email} readOnly /></Field>
      <Field label="Trạng thái"><input className="input" value={u.isActive ? 'Hoạt động' : 'Đã khoá'} readOnly /></Field>
      {chu ? <Field label="Phân quyền"><input className="input" value="Chủ đơn vị — mọi quyền, toàn đơn vị" readOnly /></Field> : (
        <>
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
        </>
      )}
      {ghi.o}
    </Modal>
  );
}

/** Thêm tài khoản (thay màn HT01): lõi cấp mật khẩu tạm, hiện một lần; http nội bộ thì quản trị đặt mật khẩu. */
export function ThemTaiKhoan({ onClose }: { onClose: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const ghi = useGhi();
  const [email, setEmail] = useState('');
  const [ten, setTen] = useState('');
  const [vai, setVai] = useState('accountant');
  const [matKhau, setMatKhau] = useState('');
  const [tam, setTam] = useState<string | null>(null);
  const loi = phienLoi();
  const duoc = /^\S+@\S+\.\S+$/.test(email) && ten.trim().length > 0 && (loi || matKhau.length >= 8);
  const them = () => ghi.chay(async (xn) => {
    const r = await api.post<{ temporaryPassword?: string }>('/api/v1/users', { email, fullName: ten.trim(), role: vai, ...(loi ? xn : { password: matKhau }) });
    await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
    if (r?.temporaryPassword) setTam(r.temporaryPassword); else onClose();
  });
  if (tam) return <MatKhauTam tam={tam} onClose={onClose} />;
  return (
    <Modal title="Thêm tài khoản" onClose={onClose} footer={<button type="button" className="btn btn-primary" disabled={!duoc || ghi.ban} onClick={() => void them()}>{ghi.ban ? 'Đang lưu…' : 'Lưu'}</button>}>
      <Field label="Email"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} /></Field>
      <Field label="Tên tài khoản"><input className="input" value={ten} onChange={(e) => setTen(e.target.value)} /></Field>
      <Field label="Phân quyền">
        <select className="select" value={vai} onChange={(e) => setVai(e.target.value)}>{Object.entries(ROLE_TEXT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </Field>
      {!loi ? <Field label="Mật khẩu" hint="Tối thiểu 8 ký tự"><input className="input" type="text" autoComplete="off" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties} /></Field> : null}
      {ghi.o}
    </Modal>
  );
}

function MatKhauTam({ tam, onClose }: { tam: string; onClose: () => void }) {
  return (
    <Modal title="Mật khẩu tạm" onClose={onClose} footer={<button type="button" className="btn btn-primary" onClick={onClose}>Đã chép, đóng</button>}>
      <p>Mật khẩu tạm chỉ hiện <b>một lần</b>. Gửi cho người dùng; họ đổi mật khẩu khi đăng nhập lần đầu.</p>
      <Field label="Mật khẩu tạm" full>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" readOnly value={tam} onFocus={(e) => e.target.select()} />
          <button type="button" className="btn" onClick={() => void navigator.clipboard?.writeText(tam)}>Chép</button>
        </div>
      </Field>
    </Modal>
  );
}
