// [2026-12-22 11:30 AM Nguyễn Văn Thủy] HT12-CHUAN — P1-2: màn Phân công một người theo cây đơn vị (ảnh 03) — nhóm quyền trái, cây nơi làm việc phải, gồm shop mới / chọn lẻ / loại trừ / thời hạn (đóng góp)
/**
 * Phân công / <người>: trái = các nhóm quyền người đó đang có (kèm nơi), "+ Thêm công việc"; phải = cây đơn vị của nhóm đang chọn.
 * Lưu = thu hồi dòng gán bỏ đi + gán dòng mới qua API gán có sẵn của lõi (lý do, mật khẩu khi nhóm có quyền rủi ro cao).
 */
import { useMemo, useState } from 'react';
import { Empty, ErrorBox, Loading, errorText, useApi, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { ROLE_TEXT } from '../lib/matrix';
import { bam, chaBiTach, chonTuGan, dungCay, keHoach, phuBoi, tomTat, trangThaiNut, type BoChon, type DonVi } from '../lib/cay-phan-cong';
import { boDau } from '../lib/bang-quyen';
import { WriteDialog } from './WriteDialog';

interface PhanCong { id: string; ma: string | null; ten: string; tenantRoleId: string | null; scopeType: string; scopeId: string | null; noi: string | null; den: string | null }
interface TenantRole { id: string; code: string; label: string; isActive: boolean }
const VAI_HE_THONG = ['chief_accountant', 'accountant', 'viewer', 'auditor', 'staff', 'developer'];
const XANH = '#0f766e';

export function PhanCongCay({ userId, ten }: { userId: string; ten: string }) {
  const api = useApi();
  const qc = useQueryClient();
  const phanCong = useQuery({ queryKey: ['phan-quyen', 'phan-cong'], queryFn: () => api.get<Record<string, PhanCong[]>>('/api/v1/quyen-chi-nhanh/phan-cong'), retry: false });
  const branches = useQuery({ queryKey: ['phan-quyen', 'branches'], queryFn: () => api.get<DonVi[]>('/api/v1/branches') });
  const roles = useQuery({ queryKey: ['phan-quyen', 'roles'], queryFn: () => api.get<TenantRole[]>('/api/v1/roles') });
  const [vai, setVai] = useState<string | null>(null);
  const [themVai, setThemVai] = useState<string[]>([]);
  const [sua, setSua] = useState<Record<string, BoChon>>({});
  const [q, setQ] = useState('');
  const [mo, setMo] = useState<Record<string, boolean>>({});
  const [den, setDen] = useState('');
  const [luu, setLuu] = useState(false);
  const [doiToan, setDoiToan] = useState(false);
  const ra = useQuery({ queryKey: ['phan-quyen', 'ra-soat-chi-nhanh'], queryFn: () => api.get<{ cheDo?: string; toanDonVi?: string[] }>('/api/v1/quyen-chi-nhanh/ra-soat'), retry: false });
  const dsToan = ra.data?.toanDonVi ?? [];
  const laToan = dsToan.includes(String(userId));

  const cay = useMemo(() => dungCay((branches.data ?? []).filter((b) => b.isActive).map((b) => ({ ...b, id: String(b.id) }))), [branches.data]);
  const cua = phanCong.data?.[userId] ?? [];
  const maVai = (p: PhanCong): string | null => p.ma ?? roles.data?.find((r) => String(r.id) === String(p.tenantRoleId))?.code ?? null;
  const tenVai = (ma: string) => ROLE_TEXT[ma] ?? roles.data?.find((r) => r.code === ma)?.label ?? ma;
  const nhom = [...new Set([...cua.map(maVai).filter((x): x is string => !!x), ...themVai])];
  const dangVai = vai && nhom.includes(vai) ? vai : nhom[0] ?? null;
  const ganCuaVai = (ma: string) => cua.filter((p) => maVai(p) === ma).map((p) => ({ ...p, scopeId: p.scopeId === null ? null : String(p.scopeId) }));
  const goc = useMemo(() => (dangVai ? chonTuGan(ganCuaVai(dangVai)) : new Map()), [dangVai, phanCong.data, roles.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const chon: BoChon = (dangVai && sua[dangVai]) || goc;
  const caDonVi = dangVai ? ganCuaVai(dangVai).some((p) => p.scopeType === 'tenant') : false;
  const doi = Object.keys(sua).length > 0;

  if (phanCong.isLoading || branches.isLoading) return <Loading />;
  if (phanCong.error) return <ErrorBox error={`Chưa đọc được phân công (${errorText(phanCong.error)}) — máy chủ cần bản có lệnh /api/v1/quyen-chi-nhanh/phan-cong`} />;

  const tim = boDau(q.trim());
  const hienNut = (id: string): boolean => {
    if (!tim) return true;
    const n = cay.nut.get(id)!;
    return boDau(`${n.code} ${n.name}`).includes(tim) || n.con.some(hienNut);
  };
  const bamNut = (id: string) => dangVai && setSua((s) => ({ ...s, [dangVai]: bam(cay.nut, chon, id) }));
  const tach = dangVai ? chaBiTach(goc, chon) : [];

  const dong = (id: string): JSX.Element[] => {
    if (!hienNut(id)) return [];
    const n = cay.nut.get(id)!;
    const tt = trangThaiNut(cay.nut, chon, id);
    const cha = phuBoi(cay.nut, chon, id);
    const moRa = mo[id] ?? (n.cap < 1 || !!tim || tt === 'mot-phan');
    const ghiChu = chon.get(id) === 'cay' ? <span style={{ color: XANH }}>Gồm shop mới</span>
      : cha ? <span className="muted">Theo {cay.nut.get(cha)!.name} · bấm để loại trừ</span>
      : goc.has(id) && !chon.has(id) ? <button type="button" className="btn-link" style={{ border: 'none', background: 'none', color: XANH, cursor: 'pointer' }} onClick={() => dangVai && setSua((s) => ({ ...s, [dangVai]: new Map([...chon, [id, goc.get(id)!]]) }))}>Đã bỏ · Khôi phục</button>
      : chon.get(id) === 'le' && n.con.length === 0 ? <span className="muted">Chọn lẻ</span> : null;
    return [
      <tr key={id}>
        <td style={{ paddingLeft: 8 + n.cap * 24 }}>
          <input type="checkbox" aria-label={n.name} checked={tt === 'chon'} ref={(el) => { if (el) el.indeterminate = tt === 'mot-phan'; }} onChange={() => bamNut(id)} />
          {n.con.length ? <button type="button" style={{ border: 'none', background: 'none', cursor: 'pointer', width: 22 }} onClick={() => setMo((m) => ({ ...m, [id]: !moRa }))}>{moRa ? '−' : '+'}</button> : <span style={{ display: 'inline-block', width: 22 }} />}
          <span style={{ fontWeight: n.con.length ? 600 : 400 }}>{n.name}</span> <span className="muted">{n.code}</span>
        </td>
        <td style={{ textAlign: 'right' }}>{ghiChu}</td>
      </tr>,
      ...(moRa ? n.con.flatMap(dong) : []),
    ];
  };

  const keHoachVai = (ma: string) => keHoach(ganCuaVai(ma), sua[ma] ?? new Map());
  return (
    <div className="card card-body">
      <div className="row" style={{ alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <h3 style={{ margin: 0, flex: 1 }}>Phân công / {ten}</h3>
        {doi ? <button type="button" className="btn btn-sm" onClick={() => { setSua({}); setThemVai([]); }}>Bỏ thay đổi</button> : null}
        <button type="button" className="btn btn-primary btn-sm" disabled={!doi} onClick={() => setLuu(true)}>Lưu phân công</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 320px) 1fr', gap: 24 }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Nhóm quyền</div>
          {!nhom.length ? <Empty text="Chưa có nhóm quyền gán thêm — chọn ở dưới." /> : nhom.map((ma) => {
            const c = sua[ma] ?? chonTuGan(ganCuaVai(ma));
            const caDV = ganCuaVai(ma).some((p) => p.scopeType === 'tenant');
            return (
              <button key={ma} type="button" onClick={() => setVai(ma)}
                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: 8, borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                  background: ma === dangVai ? '#e6f4f1' : '#f8fafc' }}>
                <div style={{ fontWeight: 600, color: XANH }}>{tenVai(ma)}{sua[ma] ? ' *' : ''}</div>
                <div className="muted" style={{ fontSize: 12 }}>{caDV ? 'Cả đơn vị' : tomTat(cay.nut, c)}</div>
              </button>
            );
          })}
          <select className="select" value="" onChange={(e) => { const v = e.target.value; if (v) { setThemVai((t) => [...t, v]); setVai(v); } }}>
            <option value="">+ Thêm công việc</option>
            {[...VAI_HE_THONG, ...(roles.data ?? []).filter((r) => r.isActive).map((r) => r.code)].filter((x) => !nhom.includes(x)).map((x) => <option key={x} value={x}>{tenVai(x)}</option>)}
          </select>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '20px 0 0' }}>
            <input type="checkbox" checked={laToan} onChange={() => setDoiToan(true)} /> <strong>Toàn đơn vị</strong>
          </label>
          <div className="muted" style={{ fontSize: 12 }}>Xem / làm mọi chi nhánh khi giới hạn ở mức Chặt{ra.data?.cheDo === 'chat' ? '' : ' (đơn vị chưa ở mức Chặt — chưa có tác dụng)'}.</div>
          <div style={{ fontWeight: 600, margin: '20px 0 8px' }}>Thời hạn (nơi gán mới)</div>
          <input className="input" placeholder="Không thời hạn — hoặc YYYY-MM-DD" value={den} onChange={(e) => setDen(e.target.value)} />
        </div>
        <div>
          {!dangVai ? <Empty text="Chọn hoặc thêm một nhóm quyền ở bên trái." /> : (
            <>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Nơi làm việc / {tenVai(dangVai)}</div>
              {caDonVi ? <p className="muted">Nhóm này đang gán <strong>cả đơn vị</strong> — mọi nơi đã có quyền; chọn nơi ở đây là gán thêm theo nơi.</p> : null}
              <input className="input" style={{ width: '100%', marginBottom: 8 }} placeholder="Tìm chi nhánh, shop…" value={q} onChange={(e) => setQ(e.target.value)} />
              <div style={{ maxHeight: 420, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>{cay.goc.flatMap(dong)}</tbody></table>
              </div>
              <div style={{ marginTop: 12, padding: 12, background: '#e6f4f1', borderRadius: 6 }}>
                <div style={{ fontWeight: 600, color: XANH }}>{tomTat(cay.nut, chon)}</div>
                <div>Nơi "gồm shop mới" tự áp cho shop mở sau thuộc nhánh đó.
                  {tach.length ? <> <strong style={{ color: '#b45309' }}>{tach.map((id) => cay.nut.get(id)?.name).join(', ')}</strong> đã tách thành từng nơi con vì có loại trừ — shop mới mở trực tiếp dưới đó sẽ không tự có quyền.</> : null}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {doiToan ? (
        <WriteDialog title={laToan ? `Bỏ Toàn đơn vị của ${ten}` : `Cho ${ten} xem toàn đơn vị`} confirmLabel={laToan ? 'Bỏ' : 'Cho xem toàn đơn vị'} onClose={() => setDoiToan(false)}
          onSubmit={async (v) => {
            const moi = laToan ? dsToan.filter((x) => x !== String(userId)) : [...dsToan, String(userId)];
            await api.put('/api/v1/settings/values/bizcity.authz.toan_don_vi', { value: moi, reason: v.reason });
            await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
          }}>
          <p>{laToan ? 'Người này sẽ chỉ thấy dữ liệu nơi được giao.' : 'Người này xem / làm được mọi chi nhánh (theo quyền của nhóm quyền), không cần giao từng nơi.'}</p>
        </WriteDialog>
      ) : null}

      {luu ? (
        <WriteDialog title={`Lưu phân công của ${ten}`} confirmLabel="Lưu phân công" valid={!den || /^\d{4}-\d{2}-\d{2}$/.test(den)} onClose={() => setLuu(false)}
          onSubmit={async (v) => {
            for (const ma of Object.keys(sua)) {
              const k = keHoachVai(ma);
              for (const id of k.thuHoi) await api.post(`/api/v1/users/${userId}/roles/${id}/revoke`, { reason: v.reason });
              for (const g of k.gan) await api.post(`/api/v1/users/${userId}/roles`, { role: ma, scope: g, ...(den ? { validTo: den } : {}), ...v });
            }
            setSua({}); setThemVai([]);
            await qc.invalidateQueries({ queryKey: ['phan-quyen'] });
          }}>
          <ul>{Object.keys(sua).map((ma) => { const k = keHoachVai(ma); return <li key={ma}>{tenVai(ma)}: gán thêm {k.gan.length} nơi, thu hồi {k.thuHoi.length} dòng</li>; })}</ul>
        </WriteDialog>
      ) : null}
    </div>
  );
}
