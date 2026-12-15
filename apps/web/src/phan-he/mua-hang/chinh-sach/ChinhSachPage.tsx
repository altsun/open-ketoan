/**
 * CHÍNH SÁCH MUA HÀNG (MH04) — Danh mục › Mua hàng › Chính sách mua hàng.
 * [2026-12-15 01:30 PM Nguyễn Văn Thủy] CSMUA — làm lại theo khuôn danh sách chứng từ (MH11) (đóng góp):
 *  - Chính sách là CHỨNG TỪ (sổ chứng từ pricing.policy), không có sự kiện kinh tế, không ghi sổ: vòng đời Nháp → Đã duyệt
 *    (đang áp / chưa tới / hết hiệu lực) → Ngừng áp dụng ⇄ Áp dụng lại; có đính kèm tệp, nhật ký thay đổi, các bản nội dung.
 *  - Cột Hợp đồng (không bắt buộc): chính sách thuộc hợp đồng thì xếp con dưới dòng hợp đồng (thụt lùi); chính sách ngoài hợp
 *    đồng gom theo NCC, gắn nhãn "Ngoài hợp đồng".
 *  - Lập mới ở đây = chính sách NGOÀI hợp đồng (đủ mọi loại như trong hợp đồng, kể cả giá mua ngoài hợp đồng của NCC); chính sách
 *    của hợp đồng khai trong hợp đồng (Hợp đồng › Giá và chính sách) và cũng hiện ở danh sách này.
 *  - Cách áp lên đơn đặt / phiếu nhập: quét chính sách ngoài hợp đồng của NCC trước, rồi chính sách của hợp đồng đơn chọn;
 *    cùng thứ tự áp thì chính sách của hợp đồng thắng (bộ máy @bizcity/mua-hang-domain — soUuTien).
 */
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { POLICY_LABEL, STACK_KINDS, canRepeat, giftFlags, isRepeat, scopeBranches, type ItemDiscount, type Policy, type PolicyKind } from '@bizcity/mua-hang-domain';
import { PageHeader } from '@/components/PageHeader';
import { Loading, Modal } from '@/components/ui';
import { DataGrid, type Column } from '@/components/DataGrid';
import { PartnerPicker } from '@/components/pickers';
import { useQuery } from '@tanstack/react-query';
import { errorText } from '@/lib/api';
import { KIND_HINT, ruleText } from './quyTac';
import { logSummary } from '../thanh-phan/LichSu';
import { ALL_KINDS, PolicyForm, newPolicy } from './PolicyForm';
import { CAC_TRANG_THAI, TEN_AP_RIENG, TEN_CONG_DON, TEN_TRANG_THAI, badgeTrangThai, mucCo, trangThaiCs, type MucCo, type TrangThaiCs } from './trang-thai';
import { thuTuText } from './thuTu';
import { purchaseApi, today, useMuaHang, useNames, type LogRow } from '../du-lieu';
import { dmy } from '../chung';
import { GiaVaChinhSach } from '../hop-dong/GiaVaChinhSach';
import '../mua-hang.css';
import { useThaoTac } from '@/lib/manHinh';
import { BangNho, TheDanhSach, ThanhDanhSach, useBoLoc, useChonDong, useNutBang } from '@/components/khung';
import { useT } from '@bizcity/web-shell/i18n';

/** Loại lập được ở đây (ngoài hợp đồng); hạn thanh toán, hạn mức công nợ là điều khoản — khai ở hợp đồng / hồ sơ NCC. */
const KHAI_O_DAY: PolicyKind[] = ALL_KINDS.filter((k) => k !== 'payment_term' && k !== 'credit_limit');

/** Dòng bảng: dòng nhóm (hợp đồng / ngoài hợp đồng của một NCC) hoặc dòng chính sách (con của nhóm khi xem theo hợp đồng). */
type Row = {
  id: string; cap: 0 | 1; nhom: boolean;
  /** Khoá nhóm: mã hợp đồng, hoặc "~<mã NCC>" = ngoài hợp đồng của NCC đó. */
  nhomKey: string;
  p?: Policy; state?: TrangThaiCs; so?: number; soNhap?: number;
};

const itemRows = (p: Policy) => ((p.rule.items as ItemDiscount[] | undefined) ?? []);
const apRieng = (p: Policy): MucCo => (p.kind === 'promo_gift' ? mucCo(giftFlags(p).exclusive, giftFlags(p).rows)
  : p.kind === 'item_discount' && p.rule.apply !== 'exclusive' && itemRows(p).some((i) => i.apply === 'exclusive') ? mucCo(itemRows(p).filter((i) => i.apply === 'exclusive').length, itemRows(p).length) : STACK_KINDS.includes(p.kind) ? (p.rule.apply === 'exclusive' ? 'all' : 'none') : '');
const congDon = (p: Policy): MucCo => (p.kind === 'promo_gift' ? mucCo(giftFlags(p).repeat, giftFlags(p).rows) : canRepeat(p) ? (isRepeat(p) ? 'all' : 'none') : '');
const stamp = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour12: false }) : '');
const nhomCua = (p: Policy) => p.scope.contractCode || `~${p.scope.partnerCode ?? ''}`;

type The = '' | TrangThaiCs;
type HopDongLoc = '' | 'co' | 'ngoai';

export function ChinhSachPage() {
  const navigate = useNavigate();
  const { data, isLoading, refresh } = useMuaHang();
  const tt = useThaoTac('mua-hang.chinh-sach');
  const names = useNames();
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const [the, setThe] = useState<The>((params.get('tt') as The) ?? '');
  const [kind, setKind] = useState<PolicyKind | ''>((params.get('loai') as PolicyKind) ?? '');
  const [partner, setPartner] = useState(params.get('ncc') ?? '');
  const [hd, setHd] = useState<HopDongLoc>((params.get('hd') as HopDongLoc) ?? '');
  const [theoHd, setTheoHd] = useState(true);
  const [dong, setDong] = useState<ReadonlySet<string>>(() => new Set());
  const [hint, setHint] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [giaNgoai, setGiaNgoai] = useState(false);
  const [justSaved, setJustSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState('');
  const now = today();
  const contracts = useQuery({ queryKey: ['mua-hang', 'contracts', ''], queryFn: () => purchaseApi.contracts(), staleTime: 60_000 }).data ?? [];
  const hdOf = (code?: string) => (code ? contracts.find((c) => c.code === code) : undefined);
  // Thay đổi gần nhất của từng chính sách (nhật ký JSONL: ai, lúc nào, đổi gì).
  const logs = useQuery({ queryKey: ['mua-hang', 'history', 'policies'], queryFn: () => purchaseApi.history({}) });
  const lastLog = useMemo(() => { const m = new Map<string, LogRow>(); for (const l of logs.data ?? []) if (l.event.startsWith('policy_') && !m.has(l.docNo)) m.set(l.docNo, l); return m; }, [logs.data]);

  const all = data?.policies ?? [];
  const stateOf = (p: Policy) => trangThaiCs(p, now);
  /** Lọc trừ thẻ trạng thái (để đếm từng thẻ). */
  const quaLoc = useMemo(() => all.filter((p) => (!kind || p.kind === kind) && (!partner || p.scope.partnerCode === partner)
    && (!hd || (hd === 'co' ? Boolean(p.scope.contractCode) : !p.scope.contractCode))), [all, kind, partner, hd]);
  const dem = useMemo(() => { const m = new Map<The, number>([['', quaLoc.length]]); for (const p of quaLoc) m.set(stateOf(p), (m.get(stateOf(p)) ?? 0) + 1); return m; }, [quaLoc]); // eslint-disable-line react-hooks/exhaustive-deps
  const loc = useMemo(() => quaLoc.filter((p) => !the || stateOf(p) === the), [quaLoc, the]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows: Row[] = useMemo(() => {
    const sorted = [...loc].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.code.localeCompare(a.code));
    const leaf = (p: Policy, cap: 0 | 1): Row => ({ id: p.id, cap, nhom: false, nhomKey: nhomCua(p), p, state: stateOf(p) });
    if (!theoHd) return sorted.map((p) => leaf(p, 0));
    // Ngoài hợp đồng trước (bộ máy luôn quét chính sách ngoài hợp đồng trước), rồi từng hợp đồng; trong nhóm mới nhất lên đầu.
    const groups = new Map<string, Policy[]>();
    for (const p of sorted) { const k = nhomCua(p); groups.set(k, [...(groups.get(k) ?? []), p]); }
    const keys = [...groups.keys()].sort((a, b) => {
      const pa = groups.get(a)![0]!.scope.partnerCode ?? '', pb = groups.get(b)![0]!.scope.partnerCode ?? '';
      return Number(!a.startsWith('~')) - Number(!b.startsWith('~')) || names.partnerName(pa).localeCompare(names.partnerName(pb), 'vi') || a.localeCompare(b);
    });
    return keys.flatMap((k) => {
      const ps = groups.get(k)!;
      const head: Row = { id: `nhom:${k}`, cap: 0, nhom: true, nhomKey: k, p: ps[0], so: ps.length, soNhap: ps.filter((p) => p.docStatus === 'draft').length };
      return [head, ...(dong.has(k) ? [] : ps.map((p) => leaf(p, 1)))];
    });
  }, [loc, theoHd, dong, names]); // eslint-disable-line react-hooks/exhaustive-deps

  const lat = (k: string) => setDong((x) => { const n = new Set(x); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const partnerOf = (r: Row) => r.p?.scope.partnerCode ?? '';
  const columns: Column<Row>[] = [
    { key: 'code', header: 'Mã chính sách', type: 'code', width: 190, title: 'Mã chính sách; dòng in đậm là hợp đồng (bấm ▸ / ▾ để mở / gập)',
      value: (r) => (r.nhom ? r.nhomKey.startsWith('~') ? 'Ngoài hợp đồng' : r.nhomKey : r.p!.code),
      render: (r) => r.nhom
        ? <span className="row" style={{ gap: 4, alignItems: 'center' }}><button type="button" className="btn btn-xs" style={{ padding: '0 5px' }} onClick={(e) => { e.stopPropagation(); lat(r.nhomKey); }} title={dong.has(r.nhomKey) ? 'Mở các chính sách' : 'Gập lại'}>{dong.has(r.nhomKey) ? '▸' : '▾'}</button>
          {r.nhomKey.startsWith('~') ? <b className="cs-ngoai-hd">Ngoài hợp đồng</b> : <b className="mono">{r.nhomKey}</b>}</span>
        : <span className="mono" style={{ paddingLeft: r.cap ? 22 : 0 }}>{r.cap ? <span className="muted">└ </span> : null}{r.p!.code}</span> },
    { key: 'name', header: 'Tên chính sách', width: 260,
      value: (r) => (r.nhom ? (r.nhomKey.startsWith('~') ? '' : hdOf(r.nhomKey)?.name ?? '') : r.p!.name),
      render: (r) => r.nhom
        ? <span className="muted" title={r.nhomKey.startsWith('~') ? 'Chương trình NCC báo riêng, thoả thuận bổ sung… không nằm trong hợp đồng — áp cho mọi đơn / phiếu của NCC' : hdOf(r.nhomKey)?.name}>
            {r.nhomKey.startsWith('~') ? 'Áp cho mọi đơn / phiếu của NCC' : hdOf(r.nhomKey)?.name ?? ''} · {r.so} chính sách{r.soNhap ? `, ${r.soNhap} nháp` : ''}</span>
        : <span title={r.p!.name}>{r.p!.name}</span> },
    { key: 'contract', header: 'Hợp đồng', type: 'code', width: 150, title: 'Chính sách thuộc hợp đồng mua nào (không bắt buộc). Ngoài hợp đồng: áp cho mọi đơn / phiếu của NCC; cùng thứ tự áp thì chính sách hợp đồng được ưu tiên',
      value: (r) => (r.nhom ? (r.nhomKey.startsWith('~') ? 'Ngoài hợp đồng' : r.nhomKey) : r.p!.scope.contractCode ?? 'Ngoài hợp đồng'),
      render: (r) => { const c = r.nhom ? (r.nhomKey.startsWith('~') ? '' : r.nhomKey) : r.p!.scope.contractCode ?? '';
        if (!c) return r.nhom ? null : <span className="badge cs-ngoai-hd-badge" title="Chính sách không nằm trong hợp đồng mua nào">Ngoài HĐ</span>;
        const h = hdOf(c);
        return <><Link to={`/mua-hang/hop-dong/chi-tiet?so=${encodeURIComponent(c)}&the=gia`} onClick={(e) => e.stopPropagation()} title="Mở hợp đồng (thẻ Giá và chính sách)">{c}</Link>{r.nhom && h ? <span className="muted" style={{ fontSize: 11.5 }}> · {h.statusText}</span> : null}</>; } },
    { key: 'partnerCode', header: 'Mã NCC', type: 'code', width: 100, value: (r) => partnerOf(r), render: (r) => (partnerOf(r) ? <Link to={`/danh-muc/nha-cung-cap?ma=${encodeURIComponent(partnerOf(r))}`} onClick={(e) => e.stopPropagation()}>{partnerOf(r)}</Link> : <span className="muted">Mọi NCC</span>) },
    { key: 'partnerName', header: 'Nhà cung cấp', width: 220, value: (r) => (partnerOf(r) ? names.partnerName(partnerOf(r)) : ''), render: (r) => (partnerOf(r) ? <span title={names.partnerName(partnerOf(r))}>{names.partnerName(partnerOf(r))}</span> : null) },
    { key: 'kind', header: 'Loại chính sách', width: 170, value: (r) => (r.nhom ? '' : POLICY_LABEL[r.p!.kind]) },
    { key: 'content', header: 'Nội dung', width: 340, value: (r) => (r.nhom ? '' : ruleText(r.p!)), render: (r) => (r.nhom ? null : <span title={ruleText(r.p!)}>{ruleText(r.p!)}</span>) },
    { key: 'branches', header: 'Chi nhánh áp dụng', width: 170, title: 'Trống hợp đồng / NCC: mọi chi nhánh (trong phạm vi hợp đồng)',
      value: (r) => { if (r.nhom) { const h = hdOf(r.nhomKey); return h?.branchCodes.length ? h.branchCodes.map(names.branchName).join(', ') : ''; } const b = scopeBranches(r.p!.scope); return b.length ? b.map(names.branchName).join(', ') : 'Mọi chi nhánh'; } },
    { key: 'scope', header: 'Nhãn / mã hàng', width: 150, value: (r) => (r.nhom ? '' : [r.p!.scope.brandCode && `Nhãn ${r.p!.scope.brandCode}`, r.p!.scope.sku && `Mã ${r.p!.scope.sku}`].filter(Boolean).join(' · ')) },
    { key: 'validFrom', header: 'Hiệu lực từ', width: 92, value: (r) => (r.nhom ? dmy(hdOf(r.nhomKey)?.startDate ?? undefined) : dmy(r.p!.validFrom)) },
    { key: 'validTo', header: 'Đến', width: 92, value: (r) => (r.nhom ? dmy(hdOf(r.nhomKey)?.endDate ?? undefined) : dmy(r.p!.validTo)) },
    { key: 'thuTu', header: 'Thứ tự áp', width: 90, title: 'Khi nhiều chương trình cùng khớp: 1 xét trước; cùng thứ tự thì chính sách của hợp đồng được ưu tiên', value: (r) => (r.nhom ? '' : thuTuText(r.p!.priority)) },
    { key: 'apRieng', header: 'Áp riêng', width: 80, hidden: true, value: (r) => (r.nhom ? '' : TEN_AP_RIENG[apRieng(r.p!)]) },
    { key: 'congDon', header: 'Cộng dồn', width: 80, hidden: true, value: (r) => (r.nhom ? '' : TEN_CONG_DON[congDon(r.p!)]) },
    { key: 'state', header: 'Trạng thái', width: 120, value: (r) => (r.nhom ? '' : TEN_TRANG_THAI[r.state!]), render: (r) => (r.nhom ? null : <span className={`badge ${badgeTrangThai(r.state!)}`}>{TEN_TRANG_THAI[r.state!]}</span>) },
    { key: 'createdBy', header: 'Người lập', width: 110, value: (r) => (r.nhom ? '' : r.p!.createdBy ?? '') },
    { key: 'createdAt', header: 'Ngày giờ lập', width: 140, hidden: true, value: (r) => (r.nhom ? '' : stamp(r.p!.createdAt)) },
    { key: 'approvedBy', header: 'Người duyệt', width: 110, value: (r) => (r.nhom ? '' : r.p!.approvedBy ?? '') },
    { key: 'approvedAt', header: 'Ngày giờ duyệt', width: 140, hidden: true, value: (r) => (r.nhom ? '' : stamp(r.p!.approvedAt)) },
    { key: 'lastChange', header: 'Thay đổi gần nhất', width: 320, value: (r) => { if (r.nhom) return ''; const l = lastLog.get(r.p!.code); return l ? `${l.user} ${stamp(l.ts)}: ${logSummary(l) || l.event}` : ''; } },
  ];

  const datNcc = (c: string) => { setPartner(c); setParams((x) => { const n = new URLSearchParams(x); if (c) n.set('ncc', c); else n.delete('ncc'); return n; }, { replace: true }); };
  const bl = useBoLoc({ partner, kind, hd }, (v) => { if (v.partner !== partner) datNcc(v.partner); setKind(v.kind); setHd(v.hd); }, { partner: '', kind: '' as PolicyKind | '', hd: '' as HopDongLoc });
  const nb = useNutBang();
  const dsChon = rows.filter((r) => !r.nhom);
  const ch = useChonDong(dsChon, (r) => r.id);
  const cotChon: Column<Row> = { ...ch.cot, render: (r) => (r.nhom ? null : ch.cot.render!(r)) };
  const mot = ch.so === 1 ? ch.daChon[0]?.p : undefined;
  const nhapDaChon = ch.daChon.filter((r) => r.p!.docStatus === 'draft');
  const moDong = (r: Row) => (r.nhom ? (r.nhomKey.startsWith('~') ? lat(r.nhomKey) : navigate(`/mua-hang/hop-dong/chi-tiet?so=${encodeURIComponent(r.nhomKey)}&the=gia`)) : setEditing(r.p!));
  const duyetNhieu = async () => {
    if (!window.confirm(`Duyệt ${nhapDaChon.length} chính sách nháp đã chọn? Sau khi duyệt, đơn đặt / phiếu nhập trong phạm vi sẽ áp các chính sách này.`)) return;
    setBusy(true); setLoi('');
    const hong: string[] = [];
    for (const r of nhapDaChon) { try { await purchaseApi.policyLifecycle(r.p!.id, 'approve'); } catch (e) { hong.push(`${r.p!.code}: ${errorText(e)}`); } }
    setBusy(false); ch.boChon(); void refresh();
    if (hong.length) setLoi(hong.join(' · '));
  };
  const them = (k: PolicyKind) => setEditing(newPolicy(k, partner ? { partnerCode: partner } : {}));
  const dsThe: [The, string][] = [['', 'Tất cả'], ...CAC_TRANG_THAI.map((s) => [s, TEN_TRANG_THAI[s]] as [The, string])];

  // Đường dẫn cũ ?xem=bao-cao → màn báo cáo chi tiết riêng (MH14).
  if (params.get('xem') === 'bao-cao') return <Navigate to="/mua-hang/chi-tiet-chinh-sach" replace />;
  return (
    <>
      <PageHeader title="Chính sách mua hàng" code="MH04" helpKey="mua-hang-chinh-sach"
        subtitle="Chính sách mua theo hợp đồng và ngoài hợp đồng: chiết khấu, khuyến mại, thưởng, giá mua… Lập → duyệt mới áp vào đơn đặt / phiếu nhập" />
      <div className="card">
        <TheDanhSach ds={dsThe.map(([k, l]) => [k, <span key={k}>{l} <span className="muted">({(dem.get(k) ?? 0).toLocaleString('vi-VN')})</span></span>] as const)} chon={the}
          onChon={(k) => { setThe(k); setParams((x) => { const n = new URLSearchParams(x); if (k) n.set('tt', k); else n.delete('tt'); return n; }, { replace: true }); }} />
        <ThanhDanhSach huongDan="mua-hang-chinh-sach" inDs={false} lamMoi={() => void refresh()} bang={nb}
          trai={<label className="checkbox" style={{ fontSize: 12.5 }} title="Xếp chính sách dưới hợp đồng của nó (thụt lùi); chính sách ngoài hợp đồng gom theo nhà cung cấp">
            <input type="checkbox" checked={theoHd} onChange={(e) => setTheoHd(e.target.checked)} /> Xem theo hợp đồng</label>}
          them={tt.them ? {
            chinh: { key: 'trade_discount', label: 'Thêm chính sách ngoài hợp đồng', onClick: () => them('trade_discount') },
            luaChon: [
              ...KHAI_O_DAY.map((k) => ({ key: k, label: `${POLICY_LABEL[k]} (ngoài hợp đồng)`, onClick: () => them(k) })),
              { key: 'gia-ngoai', label: 'Giá mua ngoài hợp đồng của NCC…', onClick: () => setGiaNgoai(true) },
              { key: 'hop-dong', label: 'Khai chính sách trong hợp đồng →', onClick: () => navigate('/mua-hang/hop-dong') },
              { key: 'mh14', label: 'Chi tiết từng dòng ưu đãi (MH14) →', onClick: () => navigate('/mua-hang/chi-tiet-chinh-sach') },
              { key: 'y-nghia', label: `${hint ? 'Ẩn' : 'Xem'} ý nghĩa các loại`, onClick: () => setHint(!hint) },
            ],
          } : undefined}
          chon={{ so: ch.so, boChon: ch.boChon, thaoTac: <>
            <button type="button" className="btn btn-sm" disabled={!mot} title={mot ? undefined : t('ketoan:hint.select_row')} onClick={() => mot && setEditing(mot)}>{t('ketoan:action.view')}</button>
            {tt.duyet && <button type="button" className="btn btn-sm btn-primary" disabled={busy || !nhapDaChon.length} title={nhapDaChon.length ? `Duyệt ${nhapDaChon.length} chính sách nháp` : 'Chưa chọn chính sách nháp nào'} onClick={() => void duyetNhieu()}>Duyệt{nhapDaChon.length ? ` (${nhapDaChon.length})` : ''}</button>}
          </> }}
          boLoc={bl.boLoc(<>
            <select className="select input" value={bl.nhap.hd} onChange={(e) => bl.dat('hd', e.target.value as HopDongLoc)} title="Chính sách thuộc hợp đồng hay ngoài hợp đồng"><option value="">Có và ngoài hợp đồng</option><option value="co">Thuộc hợp đồng</option><option value="ngoai">Ngoài hợp đồng</option></select>
            <PartnerPicker kind="supplier" value={bl.nhap.partner} onChange={(c) => bl.dat('partner', c)} placeholder="Lọc theo nhà cung cấp" />
            <select className="select input" value={bl.nhap.kind} onChange={(e) => bl.dat('kind', e.target.value as PolicyKind | '')}><option value="">Mọi loại chính sách</option>{ALL_KINDS.map((k) => <option key={k} value={k}>{POLICY_LABEL[k]}</option>)}</select>
          </>)} />
        {loi && <div className="alert alert-bad" style={{ margin: '0 12px 8px', fontSize: 12.5 }}>{loi}</div>}
        {kind && !hint && <div className="alert alert-info" style={{ margin: '0 12px 8px', fontSize: 12.5 }}><b>{POLICY_LABEL[kind]}:</b> {KIND_HINT[kind]}</div>}
        {hint && <YNghia counts={all} onPick={(k) => { setKind(k); setHint(false); }} />}
        {isLoading || !data ? <Loading /> : (
          <DataGrid gon exportRef={nb.xuat} columnsRef={nb.cot} storageKey="mh-chinh-sach-v4" exportName="chinh-sach-mua-hang" exportTitle="CHÍNH SÁCH MUA HÀNG"
            note={<span className="muted" style={{ fontSize: 12 }}>{loc.length} chính sách{theoHd ? ' · xếp theo hợp đồng, ngoài hợp đồng ở trên' : ' · mới nhất ở trên'} · nhấp đúp để mở</span>}
            rows={rows} rowKey={(r) => r.id} columns={[cotChon, ...columns]} onRowDoubleClick={moDong}
            rowKind={(r) => (r.nhom ? 'group' : 'data')}
            rowClassName={(r) => (r.nhom ? 'cs-dong-hd' : `${r.p!.code === justSaved ? 'mh-row-new' : ''} ${r.state === 'active' || r.state === 'draft' ? '' : 'muted'}`)}
            footerLabel={false} emptyText="Chưa có chính sách khớp bộ lọc" />
        )}
      </div>
      {editing && <PolicyForm ngoaiHopDong value={editing} all={all} kinds={editing.id.startsWith('new-') ? KHAI_O_DAY : ALL_KINDS} onClose={() => setEditing(null)} onSaved={(code, stay) => { if (!stay) setEditing(null); setJustSaved(code); void refresh(); }} />}
      {giaNgoai && <GiaNgoaiHopDong onClose={() => { setGiaNgoai(false); void refresh(); }} ncc={partner} />}
    </>
  );
}

/** Giá mua + chính sách + điều khoản ngoài hợp đồng của một NCC — cùng khối như trong hợp đồng (contractCode trống). */
function GiaNgoaiHopDong({ ncc: ncc0, onClose }: { ncc: string; onClose: () => void }) {
  const [ncc, setNcc] = useState(ncc0);
  return (
    <Modal wide title="Giá mua và chính sách ngoài hợp đồng của nhà cung cấp" onClose={onClose} footer={<button className="btn" onClick={onClose}>Đóng</button>}>
      <div className="alert alert-warn full" style={{ fontSize: 12.5 }}>
        <b>Ngoài hợp đồng</b> — giá và chính sách khai ở đây không thuộc hợp đồng mua nào; áp cho đơn / phiếu của NCC. Đơn theo hợp đồng thì giá hợp đồng được dùng trước, không có mới lấy giá ngoài hợp đồng.
      </div>
      <div className="field full"><label>Nhà cung cấp</label><PartnerPicker kind="supplier" activeOnly value={ncc} onChange={setNcc} /></div>
      {ncc ? <div className="full"><GiaVaChinhSach partnerCode={ncc} contractCode="" /></div> : <div className="muted full">Chọn nhà cung cấp để khai giá mua và chính sách ngoài hợp đồng.</div>}
    </Modal>
  );
}

/** Bảng ý nghĩa từng loại chính sách + hai ô tích Áp riêng / Cộng dồn; bấm một loại là lọc theo loại đó. */
function YNghia({ counts, onPick }: { counts: Policy[]; onPick: (k: PolicyKind) => void }) {
  return (
    <div className="card" style={{ margin: '0 12px 8px', padding: 10 }}>
      <BangNho rows={[...ALL_KINDS]} rowKey={(k) => k} onRowClick={onPick} columns={[
        { key: 'kind', header: 'Loại chính sách', width: 200, value: (k) => POLICY_LABEL[k], render: (k) => <b title="Bấm để lọc theo loại này">{POLICY_LABEL[k]}</b> },
        { key: 'hint', header: 'Ý nghĩa', value: (k) => KIND_HINT[k], render: (k) => <span style={{ fontSize: 12.5 }}>{KIND_HINT[k]}</span> },
        { key: 'stack', header: 'Áp riêng', title: 'Có ô tích Áp riêng không', width: 80, render: (k) => (STACK_KINDS.includes(k) ? 'có' : <span className="muted">—</span>) },
        { key: 'cong', header: 'Cộng dồn', title: 'Có ô tích Cộng dồn không', width: 150, render: (k) => (k === 'promo_gift' ? 'có (mặc định tích)' : k === 'trade_discount' ? 'CK số tiền có mức tổng đơn' : <span className="muted">—</span>) },
        { key: 'so', header: 'Số CS', width: 70, className: 'num', value: (k) => counts.filter((p) => p.kind === k).length, render: (k) => counts.filter((p) => p.kind === k).length },
      ]} />
      <div className="muted" style={{ fontSize: 12, marginTop: 6, lineHeight: 1.5 }}>
        <b>Ngoài hợp đồng</b>: áp cho mọi đơn / phiếu của NCC, kể cả đơn theo hợp đồng; <b>thuộc hợp đồng</b>: chỉ áp cho đơn / phiếu chọn hợp đồng đó. Cùng thứ tự áp thì chính sách của hợp đồng được ưu tiên.<br />
        <b>Áp riêng</b>: mã hàng nhận chương trình này thì không nhận chương trình chiết khấu / khuyến mại nào khác. <b>Cộng dồn</b>: đủ điều kiện mấy lần hưởng mấy lần.
      </div>
    </div>
  );
}
