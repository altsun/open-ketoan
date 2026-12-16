/**
 * MH39 — thẻ BÁN HÀNG: so sánh hiệu quả chương trình khuyến mại giữa các đơn vị (đặc tả mục 5).
 * [2026-12-16 Nguyễn Văn Thủy] SSCS2 — trái: danh sách chương trình (doanh thu tăng / lãi gộp tăng thêm); phải: 3 chỉ số + xếp hạng đơn vị theo tăng trưởng (đóng góp)
 */
import { NgayInput } from '@/components/NgayInput';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ListPicker } from '@/components/pickers';
import { ErrorBox, Loading } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { luuExcel } from '@/lib/excelChuan';
import { today } from '../../du-lieu';
import { OChiNhanh } from '@/components/ThanhLocChuan';

interface Unit { code: string; name: string; revenueKm: number; revenueBase: number; baseScaled: number; cost: number; margin: number; noCost: boolean; grossUplift: number; growthPct: number | null; orders: number }
interface Pol { policyKey: string; name: string; type: string; validFrom: string | null; validTo: string | null; nUnits: number; lowData: boolean; revenueKm: number; revenueBase: number; cost: number; grossUplift: number; growthPct: number | null; units: Unit[] }
interface KetQua { level: 'branch'; lKm: number; lGoc: number; policies: Pol[] }

const vn = (n: number, d = 0) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
const tr = (n: number) => { const a = Math.abs(n); const s = a >= 1e9 ? `${vn(a / 1e9, 2)} tỷ` : a >= 1e6 ? `${vn(a / 1e6, 1)} tr` : vn(a); return `${n < 0 ? '−' : ''}${s}`; };
const pt = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${vn(Math.abs(n), 1)}%`);
const dmy = (d: string | null) => (d ? d.split('-').reverse().join('/') : '…');
const cong = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const soNgay = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1;
const luiNam = (d: string) => { const [y, m, dd] = d.split('-'); return m === '02' && dd === '29' ? `${Number(y) - 1}-02-28` : `${Number(y) - 1}-${m}-${dd}`; };
const cuoiThang = (d: string) => { const x = new Date(`${d.slice(0, 7)}-01T12:00:00Z`); x.setUTCMonth(x.getUTCMonth() + 1); x.setUTCDate(0); return x.toISOString().slice(0, 10); };

export function BanHangKm({ capCongTy, xuatRef }: { capCongTy: boolean; xuatRef: React.MutableRefObject<(() => void) | null> }) {
  const now = today(); const dau = `${now.slice(0, 8)}01`;
  const [kmTu, setKmTu] = useState(dau); const [kmDen, setKmDen] = useState(cuoiThang(now));
  const lienTruoc = (a: string, b: string) => { const to = cong(a, -1); return [cong(to, -(soNgay(a, b) - 1)), to] as const; };
  const [gocTu, setGocTu] = useState(lienTruoc(dau, cuoiThang(now))[0]); const [gocDen, setGocDen] = useState(lienTruoc(dau, cuoiThang(now))[1]);
  const [nhom, setNhom] = useState('');
  const [chon, setChon] = useState<string | null>(null);
  const [dt, setDt] = useState<string[] | null>(null);
  const [top, setTop] = useState(true);
  const groups = useQuery({ queryKey: ['item-classes', 'group'], queryFn: () => api.get<{ code: string; name: string; isActive: boolean }[]>('/api/v1/item-classes/group'), staleTime: 300_000 });
  const loi = kmTu > kmDen ? 'Kỳ khuyến mại: từ ngày phải trước đến ngày.' : gocTu > gocDen ? 'Kỳ gốc: từ ngày phải trước đến ngày.' : gocDen >= kmTu ? 'Kỳ gốc phải kết thúc trước kỳ khuyến mại.' : '';
  const q = useQuery({ queryKey: ['mh39-km', kmTu, kmDen, gocTu, gocDen, nhom], enabled: !loi,
    queryFn: () => api.get<KetQua>('/api/v1/purchase/reports/promo-compare', { kmFrom: kmTu, kmTo: kmDen, baseFrom: gocTu, baseTo: gocDen, group: nhom || undefined }) });
  const ds = useMemo(() => [...(q.data?.policies ?? [])].sort((a, b) => b.grossUplift - a.grossUplift), [q.data]);
  const p = ds.find((x) => x.policyKey === chon) ?? ds[0];
  const dv = capCongTy ? 'chi nhánh' : 'cửa hàng';
  const dtChon = dt ?? p?.units.map((u) => u.code) ?? [];
  const units = (p?.units ?? []).filter((u) => dtChon.includes(u.code));
  const tong = units.reduce((s, u) => ({ km: s.km + u.revenueKm, cp: s.cp + u.cost, lg: s.lg + u.grossUplift, goc: s.goc + u.baseScaled }), { km: 0, cp: 0, lg: 0, goc: 0 });
  const xep = [...units].sort((a, b) => (b.growthPct ?? -Infinity) - (a.growthPct ?? -Infinity));
  const hien = top ? xep.slice(0, 5) : xep;
  const chonP = (k: string) => { setChon(k); setDt(null); };
  const datKm = (a: string, b: string) => { setKmTu(a); setKmDen(b); const [x, y] = lienTruoc(a, b); setGocTu(x); setGocDen(y); };

  xuatRef.current = () => void luuExcel(`so-sanh-khuyen-mai-${now}.xlsx`, [{ name: 'So sánh KM', headerRows: [3], rows: [
    ['SO SÁNH HIỆU QUẢ CHƯƠNG TRÌNH KHUYẾN MẠI'], [`Kỳ KM ${dmy(kmTu)} – ${dmy(kmDen)} · kỳ gốc ${dmy(gocTu)} – ${dmy(gocDen)}`], [],
    ['Chương trình', 'Loại', capCongTy ? 'Chi nhánh' : 'Cửa hàng', 'Doanh thu kỳ KM', 'Doanh thu gốc quy đổi', 'Tăng trưởng %', 'Chi phí KM', 'Lãi gộp tăng thêm'],
    ...ds.flatMap((x) => x.units.map((u) => [x.name, x.type, u.name, u.revenueKm, u.baseScaled, u.growthPct === null ? '' : Math.round(u.growthPct * 10) / 10, u.cost, u.grossUplift])),
  ] }]);

  return <>
    <div className="ss-loc">
      <div className="ss-nhom-hang"><span>Nhóm hàng</span><ListPicker value={nhom} onChange={(v) => { setNhom(v); setChon(null); setDt(null); }} placeholder="Tất cả" strict items={(groups.data ?? []).filter((g) => g.isActive).map((g) => ({ code: g.code, name: g.name }))} /></div>
      <div className="ss-tg" role="group" aria-label="Kỳ khuyến mại">Kỳ khuyến mại
        <NgayInput className={`ss-di${kmTu > kmDen ? ' err' : ''}`} value={kmTu} onChange={(e) => e.target.value && datKm(e.target.value, kmDen)} aria-label="Kỳ khuyến mại từ" />
        <span aria-hidden>–</span>
        <NgayInput className={`ss-di${kmTu > kmDen ? ' err' : ''}`} value={kmDen} onChange={(e) => e.target.value && datKm(kmTu, e.target.value)} aria-label="Kỳ khuyến mại đến" />
        <button type="button" className={`ss-seg nho${kmTu === dau && kmDen === cuoiThang(now) ? ' on' : ''}`} onClick={() => datKm(dau, cuoiThang(now))}>Tháng này</button>
      </div>
      <span className="ss-vach" aria-hidden />
      <div className="ss-tg" role="group" aria-label="Kỳ gốc">Kỳ gốc
        <NgayInput className={`ss-di${gocTu > gocDen || gocDen >= kmTu ? ' err' : ''}`} value={gocTu} onChange={(e) => e.target.value && setGocTu(e.target.value)} aria-label="Kỳ gốc từ" />
        <span aria-hidden>–</span>
        <NgayInput className={`ss-di${gocTu > gocDen || gocDen >= kmTu ? ' err' : ''}`} value={gocDen} onChange={(e) => e.target.value && setGocDen(e.target.value)} aria-label="Kỳ gốc đến" />
        {(() => { const [a, b] = lienTruoc(kmTu, kmDen); return <button type="button" className={`ss-seg nho${gocTu === a && gocDen === b ? ' on' : ''}`} onClick={() => { setGocTu(a); setGocDen(b); }}>Kỳ liền trước</button>; })()}
        <button type="button" className={`ss-seg nho${gocTu === luiNam(kmTu) && gocDen === luiNam(kmDen) ? ' on' : ''}`} onClick={() => { setGocTu(luiNam(kmTu)); setGocDen(luiNam(kmDen)); }}>Cùng kỳ năm trước</button>
      </div>
    </div>
    {loi && <div className="ss-loi">{loi}</div>}
    <ErrorBox error={q.error ? errorText(q.error) : null} />
    {loi ? null : q.isLoading ? <Loading /> : !ds.length ? <div className="ss-trong"><b>Không có chương trình khuyến mại</b><span>{nhom ? 'Nhóm hàng đang chọn' : 'Không'} có chương trình khuyến mại nào trong kỳ {dmy(kmTu)} – {dmy(kmDen)}.</span>{nhom && <button type="button" className="btn" onClick={() => setNhom('')}>Xem tất cả nhóm hàng</button>}</div> : <div className="ss-km">
      <div className="ss-the ss-km-ds">
        <div className="ss-the-dau"><h2>Chính sách khuyến mại · {ds.length}</h2></div>
        <div className="ss-km-cuon">{ds.map((x) => <button key={x.policyKey} type="button" className={`ss-km-the${p?.policyKey === x.policyKey ? ' on' : ''}`} onClick={() => chonP(x.policyKey)}>
          <b className="ten">{x.name}</b>
          <span className="ss-km-chips"><span className="ss-chip">{x.type}</span><span className="muted">{x.nUnits} {dv}</span>{x.lowData && <span className="ss-chip cam">Dưới 3 {dv} · ít dữ liệu</span>}</span>
          <span className="ss-km-so"><span>Doanh thu <b className={(x.growthPct ?? 0) >= 0 ? 'xanh' : 'do'}>{pt(x.growthPct)}</b></span><span>Lãi gộp tăng thêm <b className={x.grossUplift >= 0 ? 'xanh' : 'do'}>{x.grossUplift > 0 ? '+' : ''}{tr(x.grossUplift)}</b></span></span>
        </button>)}</div>
      </div>
      {p && <div className="ss-the ss-km-ct">
        <div className="ss-km-dau">
          <div><small className="muted">{p.type} · {dmy(p.validFrom)} – {dmy(p.validTo)}</small><h2>{p.name}</h2></div>
          <Link className="btn" to={`/app/pos/khuyen-mai?ma=${encodeURIComponent(p.policyKey)}`}>Mở chương trình KM</Link>
        </div>
        <div className="ss-kpi">
          <div><small>Doanh thu kỳ KM</small><b>{tr(tong.km)}</b><span className={tong.km - tong.goc >= 0 ? 'xanh' : 'do'}>{pt(tong.goc ? ((tong.km - tong.goc) / tong.goc) * 100 : null)} so với kỳ gốc</span></div>
          <div><small>Chi phí khuyến mại</small><b>{tr(tong.cp)}</b><span className="muted">chiết khấu + giá vốn quà</span></div>
          <div><small>Lãi gộp tăng thêm</small><b className={tong.lg >= 0 ? 'xanh' : 'do'}>{tong.lg > 0 ? '+' : ''}{tr(tong.lg)}</b><span className="muted">{units.some((u) => u.noCost) ? 'có đơn vị chưa có giá vốn, tạm biên 25%' : 'theo biên lãi gộp kỳ gốc'}</span></div>
        </div>
        <div className="ss-km-loc">
          {/* [2026-12-16 08:30 PM Nguyễn Văn Thủy] SSCS2 — ô đơn vị dạng cây chung như mọi bộ lọc chi nhánh (đóng góp) */}
          <OChiNhanh nguon={{ value: dt === null ? "" : dt.length ? dt.join(",") : "-", onChange: (v) => setDt(v === "" ? null : v === "-" ? [] : v.split(",")) }} />
          <div className="ss-seg-nhom">{[[true, 'Top 5'], [false, `Tất cả (${units.length})`]].map(([v, l]) => <button key={String(v)} type="button" className={`ss-seg nho${top === v ? ' on' : ''}`} onClick={() => setTop(v as boolean)}>{l as string}</button>)}</div>
        </div>
        {!units.length ? <div className="ss-trong-nho">Chưa chọn {dv} nào để so sánh.</div> : <>
          <table /* vf-ngoai-le: bảng xếp hạng theo mẫu MH39 */ className="ss-xh"><thead><tr><th className="c">#</th><th>{capCongTy ? 'Chi nhánh' : 'Cửa hàng'}</th><th className="r">Doanh thu kỳ KM</th><th className="r">Chi phí KM</th><th className="r">Lãi gộp tăng thêm</th></tr></thead>
            <tbody>{hien.map((u, i) => <tr key={u.code} className={i === 0 ? 'nhat' : ''}>
              <td className="c">{i + 1}</td><td><b>{u.name}</b><small className="muted"> {pt(u.growthPct)}</small></td>
              <td className="r" title={`Kỳ gốc quy đổi ${vn(u.baseScaled)} ₫`}>{vn(u.revenueKm)}</td><td className="r">{vn(u.cost)}</td>
              <td className={`r ${u.grossUplift >= 0 ? 'xanh' : 'do'}`}><b>{u.grossUplift > 0 ? '+' : ''}{vn(u.grossUplift)}</b></td></tr>)}</tbody></table>
          <div className="ss-xh-chan muted">Đang hiện {top ? `top ${hien.length}` : 'tất cả'} / {units.length} {dv} · xếp theo tăng trưởng doanh thu</div>
        </>}
      </div>}
    </div>}
  </>;
}
