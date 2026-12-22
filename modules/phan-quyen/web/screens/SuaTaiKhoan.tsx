// [2026-12-22 11:30 AM Nguyễn Văn Thủy] HT12-CHUAN — P1-2: phân công một người theo cây đơn vị — gồm shop mới / chọn lẻ / loại trừ (đóng góp)
// [2026-12-22 02:30 PM Nguyễn Văn Thủy] HT12-CHUAN — làm gọn như mẫu tham khảo: một hộp "Tài khoản" — nhóm quyền + chi nhánh làm việc theo cây (đóng góp)
// [2026-12-22 04:00 PM Nguyễn Văn Thủy] HT12-CHUAN — gộp HT01: hộp Thêm tài khoản, Khoá / Mở khoá, Đặt lại mật khẩu; bỏ ô Lý do (máy tự ghi), chỉ hỏi mật khẩu khi máy chủ đòi (đóng góp)
// [2026-12-22 06:00 PM Nguyễn Văn Thủy] HT12-CHUAN — một tài khoản nhiều nhóm quyền (tick), Quyền riêng không thuộc nhóm nào, Quyền thực tế = hợp các nhóm + nguồn từng quyền (đóng góp)
/**
 * Hộp Tài khoản: tên, email, trạng thái, Phân quyền (nhóm quyền), Chi nhánh làm việc (Toàn đơn vị hoặc chọn trên cây đơn vị),
 * Khoá / Mở khoá, Đặt lại mật khẩu (mật khẩu tạm hiện một lần). Hộp Thêm tài khoản: email, họ tên, vai trò — lõi cấp mật khẩu tạm.
 * Lý do ghi nhật ký do màn tự đặt; mật khẩu của người thao tác chỉ hỏi khi máy chủ đòi (việc rủi ro cao).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { ErrorBox, Field, Loading, Modal, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { needsPassword, ROLE_TEXT, type MatrixData } from '../lib/matrix';
import { laRieng, maRieng } from '../lib/luu-quyen';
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

/** Trang mở từ hộp Tài khoản (thay cho danh sách): sửa Quyền riêng, hoặc xem bảng quyền thực tế. */
export type TrangTk = { kind: 'rieng'; u: TaiKhoan; roleId: string | null } | { kind: 'xem'; tieuDe: string; co: Set<string>; nguon: (k: string) => string };

export function SuaTaiKhoan({ u, cua, toanDonVi, onClose, moTrang }: { u: TaiKhoan; cua: PhanCong[]; toanDonVi: string[]; onClose: () => void; moTrang: (t: TrangTk) => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const ghi = useGhi();
  const branches = useQuery({ queryKey: ['phan-quyen', 'branches'], queryFn: () => api.get<DonVi[]>('/api/v1/branches') });
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<TenantRole[]>('/api/v1/roles') });
  const matrix = useQuery({ queryKey: ['phan-quyen', 'matrix'], queryFn: () => api.get<MatrixData>('/api/v1/roles/matrix') });
  const cay = useMemo(() => dungCay((branches.data ?? []).filter((b) => b.isActive).map((b) => ({ ...b, id: String(b.id) }))), [branches.data]);

  const maVai = (p: PhanCong): string | null => p.ma ?? roles.data?.find((r) => String(r.id) === String(p.tenantRoleId))?.code ?? null;
  const tenVai = (ma: string) => ROLE_TEXT[ma] ?? roles.data?.find((r) => r.code === ma)?.label ?? ma;
  const rieng = roles.data?.find((r) => r.code === maRieng(u.id));
  const chu = u.role === 'owner';
  /** Nhóm đang giữ (đã lưu): nhóm chính trên tài khoản + nhóm được gán (Quyền riêng hiện riêng). */
  const daCo = [...new Set([...(chu || u.role === 'staff' ? [] : [u.role]), ...cua.map(maVai).filter((x): x is string => !!x && !laRieng(x))])];
  const [ten, setTen] = useState(u.fullName);
  const [vai, setVai] = useState<Set<string> | null>(null);
  const chonVai = vai ?? new Set(daCo);
  const ganCuaVai = (ma: string) => cua.filter((p) => maVai(p) === ma).map((p) => ({ ...p, scopeId: p.scopeId === null ? null : String(p.scopeId) }));
  const goc = useMemo(() => chonTuGan(cua.map((p) => ({ ...p, scopeId: p.scopeId === null ? null : String(p.scopeId) }))), [cua]);
  const [sua, setSua] = useState<BoChon | null>(null);
  const chon: BoChon = sua ?? goc;
  const laToanGoc = toanDonVi.includes(String(u.id));
  const [toan, setToan] = useState(laToanGoc);
  const [q, setQ] = useState('');
  const [mo, setMo] = useState<Record<string, boolean>>({});
  const [tam, setTam] = useState<string | null>(null);
  const xong = () => qc.invalidateQueries({ queryKey: ['phan-quyen'] });

  /** Quyền thực tế (đã lưu) = hợp quyền các nhóm đang giữ + Quyền riêng, trừ Cấm; nguồn của từng quyền để rê chuột xem. */
  const thucTe = useMemo(() => {
    const m = matrix.data;
    if (!m) return null;
    const nhom = [...new Set([u.role, ...cua.map(maVai).filter((x): x is string => !!x)])];
    const tu = new Map<string, string[]>();
    const cam = new Set<string>();
    for (const ma of nhom) {
      const r = m.roles.find((x) => x.code === ma);
      const o = r ? m.cells[r.id] : undefined;
      if (!o) continue;
      for (const k of o.allow) tu.set(k, [...(tu.get(k) ?? []), laRieng(ma) ? 'Quyền riêng' : tenVai(ma)]);
      for (const k of o.deny) cam.add(k);
    }
    for (const k of cam) tu.delete(k);
    return { co: new Set(tu.keys()), nguon: (k: string) => (tu.get(k) ?? []).join(', '), nhom: nhom.map((x) => (laRieng(x) ? 'Quyền riêng' : tenVai(x))) };
  }, [matrix.data, roles.data, cua, u.role]); // eslint-disable-line react-hooks/exhaustive-deps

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
        {n.con.length ? <button type="button" style={{ border: 'none', background: 'none', cursor: 'pointer', width: 20 }} onClick={() => setMo((x) => ({ ...x, [id]: !moRa }))}>{moRa ? '−' : '+'}</button> : <span style={{ width: 20 }} />}
        <input type="checkbox" aria-label={n.name} checked={tt === 'chon'} ref={(el) => { if (el) el.indeterminate = tt === 'mot-phan'; }}
          onChange={() => setSua(bam(cay.nut, chon, id))} />
        <span style={{ fontWeight: n.con.length ? 600 : 400 }}>{n.name}</span>
      </div>,
      ...(moRa ? n.con.flatMap(dong) : []),
    ];
  };
  const doiVai = vai !== null && (vai.size !== daCo.length || daCo.some((x) => !vai.has(x)));
  const doi = ten.trim() !== u.fullName || doiVai || sua !== null || toan !== laToanGoc;

  /**
   * Lưu: nhóm chính trên tài khoản giữ nguyên nếu còn tick (bỏ tick ⇒ về Nhân viên). Mỗi nhóm khác đang tick (kể cả Quyền riêng) được gán
   * theo Chi nhánh làm việc: Toàn đơn vị ⇒ một dòng cả đơn vị; chọn cây ⇒ từng vùng / chi nhánh. Nhóm bỏ tick ⇒ thu hồi mọi dòng.
   */
  const luu = () => ghi.chay(async (xn) => {
    if (ten.trim() !== u.fullName) await api.patch(`/api/v1/users/${u.id}`, { fullName: ten.trim() });
    if (!chu && u.role !== 'staff' && !chonVai.has(u.role)) await api.patch(`/api/v1/users/${u.id}`, { role: 'staff' });
    const reason = 'Phân quyền tài khoản';
    const gan = new Set([...chonVai].filter((x) => x !== u.role));
    if (rieng) gan.add(rieng.code);
    const cacMa = new Set([...gan, ...cua.map(maVai).filter((x): x is string => !!x)]);
    for (const ma of cacMa) {
      const hienCo = ganCuaVai(ma);
      const dongCa = hienCo.filter((p) => p.scopeType === 'tenant');
      if (!gan.has(ma)) {
        for (const p of hienCo) await api.post(`/api/v1/users/${u.id}/roles/${p.id}/revoke`, { reason });
        continue;
      }
      if (toan) {
        for (const p of hienCo.filter((x) => x.scopeType !== 'tenant')) await api.post(`/api/v1/users/${u.id}/roles/${p.id}/revoke`, { reason });
        if (!dongCa.length) await api.post(`/api/v1/users/${u.id}/roles`, { role: ma, scope: { type: 'tenant' }, reason, ...xn });
      } else {
        const k = keHoach(hienCo, chon);
        for (const id of [...k.thuHoi, ...dongCa.map((p) => p.id)]) await api.post(`/api/v1/users/${u.id}/roles/${id}/revoke`, { reason });
        for (const g of k.gan) await api.post(`/api/v1/users/${u.id}/roles`, { role: ma, scope: g, reason, ...xn });
      }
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
  const bat = (ma: string) => setVai(() => { const n = new Set(chonVai); if (n.has(ma)) n.delete(ma); else n.add(ma); return n; });
  const dsVai = [...new Set([...daCo, ...VAI_HE_THONG, ...(roles.data ?? []).filter((r) => r.isActive && !laRieng(r.code)).map((r) => r.code)])];
  const soRieng = rieng && matrix.data ? matrix.data.cells[`tenant:${rieng.id}`]?.allow.length ?? 0 : 0;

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
          <Field label="Phân quyền" full>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '2px 12px' }}>
              {dsVai.map((x) => <label key={x} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={chonVai.has(x)} onChange={() => bat(x)} /> {tenVai(x)}</label>)}
            </div>
            <div style={{ marginTop: 6 }}>
              Quyền riêng: {rieng ? `${soRieng} quyền` : 'chưa có'}{' '}
              <button type="button" className="btn btn-xs" onClick={() => moTrang({ kind: 'rieng', u, roleId: rieng ? `tenant:${rieng.id}` : null })}>{rieng ? 'Sửa' : '+ Thêm'}</button>
            </div>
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
      {thucTe ? (
        <div style={{ marginTop: 8, padding: '8px 10px', background: 'var(--bg-soft, #f4f7fb)', borderRadius: 6 }}>
          <b>Quyền thực tế: {chu ? 'mọi quyền' : `${thucTe.co.size} quyền`}</b>
          {!chu ? <> — từ {thucTe.nhom.join(', ')}{' '}
            <button type="button" className="btn btn-xs" onClick={() => moTrang({ kind: 'xem', tieuDe: `Quyền thực tế — ${u.fullName}`, co: thucTe.co, nguon: thucTe.nguon })}>Xem chi tiết</button></> : null}
        </div>
      ) : null}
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
