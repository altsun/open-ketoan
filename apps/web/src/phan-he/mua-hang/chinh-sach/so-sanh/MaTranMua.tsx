/**
 * MH39 — thẻ MUA HÀNG: ma trận chính sách mua theo nhà cung cấp × chi nhánh (theo thiết kế MH39 Dashboard so sánh chính sách).
 * [2026-12-16 Nguyễn Văn Thủy] SSCS2 — mỗi NCC một nhóm, mỗi tiêu chí (chiết khấu, thưởng, giá mua, công nợ, giao hàng) một dòng, mỗi chi nhánh một cột (đóng góp):
 *  - ô tốt nhất tô xanh (chỉ khi các chi nhánh khác nhau và so được), "!" = có điều kiện, bấm ô = chọn để tạo đơn mua;
 *  - đầu nhóm NCC: "Nên mua tại …" khi chi nhánh của mình chưa được mức tốt nhất, ước tính lợi thêm / tháng theo lượng mua 30 ngày gần nhất;
 *  - Tạo đơn mua: mỗi NCC × chi nhánh mua một đơn nháp, hàng lấy theo lần mua gần nhất, sửa số lượng trước khi tạo.
 * Không bảng riêng: đọc chính sách mua đã duyệt, giá mua NCC theo đơn vị, phiếu nhập đã ghi sổ.
 */
import { NgayInput } from '@/components/NgayInput';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CS_INFO, TAX_RATE, csOf, giftItemsOf, scopeBranches, type GiftItem, type PDoc, type Policy } from '@bizcity/mua-hang-domain';
import { Modal } from '@/components/ui';
import { errorText } from '@/lib/api';
import { luuExcel } from '@/lib/excelChuan';
import { useCayDonVi } from '@/lib/cayDonVi';
import { purchaseApi, today, useNames, type StoredDoc } from '../../du-lieu';
import { ruleText } from '../quyTac';
import { docStatusOf } from '../trang-thai';
import { OChiNhanh } from '@/components/ThanhLocChuan';
import { PartnerPicker } from '@/components/pickers';

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Nhom = 'ck' | 'gia' | 'cn';
export const NHOM: [Nhom, string][] = [['ck', 'Chiết khấu & thưởng'], ['gia', 'Giá mua'], ['cn', 'Công nợ & thanh toán']]; // đặc tả: bỏ chip Giao hàng
const vn = (n: number, d = 0) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n: number) => `${vn(n, n % 1 ? 1 : 0)}%`;
const tr = (n: number) => (n >= 1e9 ? `${vn(n / 1e9, 1)} tỷ` : n >= 1e6 ? `${vn(n / 1e6, n >= 1e8 ? 0 : 1)} tr` : vn(n));
const congNgay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

/** Một chính sách quy về tiêu chí so sánh: ô hiện gì, điểm để xếp hạng (càng lớn càng tốt), điều kiện. */
interface Tieu { key: string; nhan: string; nhom: Nhom; ghi?: string; o: string; diem?: number; dk?: string; tang?: GiftItem[] }
/** Có điều kiện (đặc tả 2.5.2): đơn / SL tối thiểu, bậc, điều kiện kích hoạt, áp riêng, chỉ theo hợp đồng — ô có "!" và không xếp hạng. */
function coDk(p: Policy): boolean { const r = p.rule as R; return Boolean(r.minOrder || r.minQty || r.activation || (r.tiers ?? []).length > 1 || (r.stages ?? []).length || (p as R).apply === 'exclusive' || p.kind === 'stage_rebate' || (p.kind === 'payment_term' && r.basis === 'fixed')); }
function tieuChi(p: Policy): Tieu | null {
  const r = p.rule as R; const t0 = ruleText(p); const t = coDk(p) ? t0 : undefined;
  switch (p.kind) {
    case 'trade_discount': return r.pct ? { key: 'ck', nhan: 'Chiết khấu trên hoá đơn', nhom: 'ck', o: pct(Number(r.pct)), diem: Number(r.pct), dk: r.activation ? t : undefined } : r.amount ? { key: 'ck-tien', nhan: 'Chiết khấu số tiền trên đơn', nhom: 'ck', o: `${tr(Number(r.amount))} ₫`, diem: Number(r.amount), dk: t } : null;
    case 'item_discount': return { key: 'ck-ma', nhan: 'Chiết khấu theo mặt hàng', nhom: 'ck', o: `${(r.items ?? []).length} mã`, dk: t0 };
    case 'qty_tier': { const ti = (r.tiers ?? []) as R[]; const mx = Math.max(0, ...ti.map((x) => Number(x.pct ?? 0))); return { key: 'ck-bac', nhan: 'Chiết khấu bậc thang', nhom: 'ck', o: `đến ${pct(mx)}`, dk: t0 }; }
    case 'payment_discount': return { key: 'cktt', nhan: 'Chiết khấu thanh toán', nhom: 'ck', o: r.pct ? pct(Number(r.pct)) : '—', diem: Number(r.pct ?? 0) || undefined, dk: t };
    case 'period_rebate': case 'target_rebate': case 'stage_rebate': { const ti = ((r.tiers ?? r.stages ?? []) as R[])[0]; return { key: 'thuong', nhan: 'Thưởng doanh số', nhom: 'ck', o: ti ? `${pct(Number(ti.pct ?? 0))}${ti.from ? ` khi đạt ≥ ${tr(Number(ti.from))}` : ti.min ? ` khi đạt ≥ ${tr(Number(ti.min))}` : ''}` : t0, dk: t }; }
    // [2026-12-16 07:30 PM Nguyễn Văn Thủy] SSCS2 — ô hàng tặng ghi luôn mua gì tặng gì; nhiều dòng rê chuột mở danh sách nhỏ (đóng góp)
    case 'promo_gift': { const it = giftItemsOf({ rule: r, scope: p.scope ?? {} }); return { key: 'tang', nhan: 'Khuyến mại hàng tặng', nhom: 'ck', o: it.length ? `${it.length} dòng tặng` : 'Hàng tặng', dk: t0, tang: it }; }
    case 'payment_term': return r.days ? { key: 'hantt', nhan: 'Điều khoản thanh toán', nhom: 'cn', o: `${vn(Number(r.days))} ngày${r.workingDays || r.dayType === 'working' ? ' làm việc' : ''}`, diem: Number(r.days) } : null;
    case 'credit_limit': return { key: 'hanmuc', nhan: 'Hạn mức công nợ', nhom: 'cn', ghi: r.warnPct ? `cảnh báo từ ${r.warnPct}%` : undefined, o: r.limit ? `${tr(Number(r.limit))}` : '—', diem: Number(r.limit ?? 0) || undefined };
    case 'trade_support': {
      const cs = csOf(p); const info = CS_INFO[cs];
      if (cs === 'CS13') return null; // giao hàng: đặc tả không so sánh
      if (info.basis === 'opening' || info.basis === 'none') return null;
      return { key: `ht-${cs}`, nhan: `Hỗ trợ ${info.name.toLowerCase()}`, nhom: 'ck', o: r.amount ? `${tr(Number(r.amount))} ₫${info.basis === 'shop' ? ' / tháng' : ''}` : (r.rates ?? []).length ? `${vn(Number(r.rates[0].rate))} ₫/${r.rates[0].unit || 'ĐVT'}` : '—', diem: Number(r.amount ?? 0) || undefined, dk: t };
    }
  }
  return null;
}

interface Cot { code: string; ten: string; cua?: boolean }
interface O { has: boolean; text: string; diem?: number; dk?: string; best?: boolean; p?: Policy; contract?: string; tang?: GiftItem[] }
interface Dong { key: string; nhan: string; nhom: Nhom; ghi?: string; o: Record<string, O> }
interface NhomNcc { ncc: string; ten: string; dong: Dong[]; goiY?: { cot: string; gia: string; tien: number | null; chenh: number; dongKey: string } }

/** Ô chọn nhiều có gõ tìm (NCC, chi nhánh). */
export function ChonNhieu({ nhan, ds, chon, onChon, them, rong = 220 }: { nhan: string; ds: { code: string; ten: string; phu?: string }[]; chon: string[]; onChon: (v: string[]) => void; them?: { chu: string; lam: () => void }; rong?: number }) {
  const [mo, setMo] = useState(false); const [q, setQ] = useState(''); const vung = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!mo) return; const t = (e: MouseEvent) => { if (!vung.current?.contains(e.target as Node)) setMo(false); }; document.addEventListener('mousedown', t); return () => document.removeEventListener('mousedown', t); }, [mo]);
  const bo = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const loc = ds.filter((x) => !q || bo(`${x.code} ${x.ten}`).includes(bo(q)));
  const nhanO = chon.length === ds.length ? 'Tất cả' : !chon.length ? 'Chưa chọn' : chon.length === 1 ? ds.find((x) => x.code === chon[0])?.ten ?? chon[0] : `${chon.length} / ${ds.length} đã chọn`;
  return <div className="ss-dd-vung" ref={vung}>
    <button type="button" className={`ss-dd${mo ? ' open' : ''}`} style={{ minWidth: rong }} onClick={() => setMo(!mo)} aria-expanded={mo}><span><b>{nhan} </b>{nhanO}</span><i aria-hidden>▾</i></button>
    {mo && <div className="ss-pop" style={{ width: Math.max(rong + 60, 300) }}>
      <input type="search" className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Tìm ${nhan.toLowerCase()}`} />
      <div className="ss-pop-ds">{loc.map((x) => <label key={x.code} className="ss-opt"><input type="checkbox" checked={chon.includes(x.code)} onChange={() => onChon(chon.includes(x.code) ? chon.filter((c) => c !== x.code) : [...chon, x.code])} /><span>{x.ten}{x.phu && <small> {x.phu}</small>}</span></label>)}
        {!loc.length && <div className="muted" style={{ padding: 8 }}>Không thấy.</div>}</div>
      <div className="ss-pop-chan">{them && <button type="button" className="ss-link" onClick={them.lam}>{them.chu}</button>}<button type="button" className="ss-link" onClick={() => onChon(ds.map((x) => x.code))}>Chọn tất cả</button><button type="button" className="ss-link" onClick={() => onChon([])}>Bỏ chọn</button></div>
    </div>}
  </div>;
}

export function MaTranMua({ policies, docs, cua, tenCua, xuatRef }: { policies: Policy[]; docs: StoredDoc[]; cua: string; tenCua: string; xuatRef: React.MutableRefObject<(() => void) | null> }) {
  const names = useNames(); const cay = useCayDonVi(); const now = today();
  const thangNay = [`${now.slice(0, 8)}01`, now] as const;
  const [tu, setTu] = useState<string>(thangNay[0]); const [den, setDen] = useState<string>(thangNay[1]);
  const [nhom, setNhom] = useState<Nhom[]>(NHOM.map(([k]) => k));
  const [chon, setChon] = useState<Record<string, true>>({});
  const [dk, setDk] = useState<string | null>(null);
  const [moDon, setMoDon] = useState(false);
  // tên hàng mua / hàng tặng để ô "Khuyến mại hàng tặng" ghi rõ tặng gì
  const maTang = useMemo(() => [...new Set(policies.filter((p) => p.kind === 'promo_gift').flatMap((p) => giftItemsOf({ rule: p.rule as R, scope: p.scope ?? {} })).flatMap((i) => [i.sku, i.giftSku ?? '']).filter(Boolean))].sort(), [policies]);
  const tenHangQ = useQuery({ queryKey: ['mua-hang', 'ten-hang-tang', maTang], enabled: maTang.length > 0, staleTime: 300_000, queryFn: () => purchaseApi.lookupProducts(maTang) });
  const tenHang = (sku: string) => tenHangQ.data?.find((x) => x.sku === sku)?.name || sku;
  const dongTang = (i: GiftItem) => `Mua ${i.buyQty} ${i.buyUnit || ''} ${i.sku ? tenHang(i.sku) : 'hàng trong phạm vi'} → tặng ${i.getQty} ${i.getUnit || i.buyUnit || ''} ${i.giftSku && i.giftSku !== i.sku ? tenHang(i.giftSku) : 'cùng mã'}`.replace(/\s+/g, ' ');
  const giaQ = useQuery({ queryKey: ['mua-hang', 'supplier-products', 'all'], queryFn: () => purchaseApi.supplierProducts({ all: true }), staleTime: 120_000 });

  // Chính sách đã duyệt, đang dùng, có hiệu lực trong khoảng thời gian
  const ds = useMemo(() => policies.filter((p) => docStatusOf(p) === 'approved' && p.isActive && p.scope.partnerCode && (!p.validFrom || p.validFrom <= den) && (!p.validTo || p.validTo >= tu)), [policies, tu, den]);
  // Cột: chi nhánh (đơn vị có cửa hàng con) + mọi mã chi nhánh có ghi trên chính sách / giá; chi nhánh của mình luôn có
  const tatCaCot = useMemo((): Cot[] => {
    const goc = cay.list.filter((u) => u.isActive && u.hasKids && u.depth > 0);
    const co = new Map<string, Cot>((goc.length ? goc : cay.list.filter((u) => u.isActive)).map((u) => [u.code, { code: u.code, ten: u.name }]));
    for (const p of ds) for (const b of scopeBranches(p.scope)) if (!co.has(b)) co.set(b, { code: b, ten: names.branchName(b) || b });
    for (const g of giaQ.data?.rows ?? []) if (g.branchCode && !co.has(g.branchCode)) co.set(g.branchCode, { code: g.branchCode, ten: names.branchName(g.branchCode) || g.branchCode });
    if (cua && !co.has(cua)) co.set(cua, { code: cua, ten: tenCua || cua });
    return [...co.values()].map((c) => ({ ...c, cua: c.code === cua }));
  }, [cay.list, ds, giaQ.data, cua, tenCua, names]);
  const tatCaNcc = useMemo(() => [...new Set(ds.map((p) => p.scope.partnerCode!))].map((c) => ({ code: c, ten: names.partnerName(c) || c, phu: c })).sort((a, b) => a.ten.localeCompare(b.ten, 'vi')), [ds, names]);
  const [nccChon, setNccChon] = useState<string[] | null>(null);
  const [cotChon, setCotChon] = useState<string[] | null>(null);
  const nccs = nccChon ?? tatCaNcc.map((x) => x.code);

  /** Chính sách áp cho chi nhánh: không ghi chi nhánh = mọi nơi; ghi chi nhánh cha thì gồm cửa hàng con. */
  const apCho = (p: Policy, c: string) => { const b = scopeBranches(p.scope); return !b.length || (cay.phamVi(b) ?? b).includes(c); };
  // Toàn bộ dòng của mọi NCC (mọi cột), rồi mới lọc theo cột đang chọn
  const toanBo = useMemo(() => {
    const out = new Map<string, Dong[]>();
    for (const ncc of tatCaNcc.map((x) => x.code)) {
      const cs = ds.filter((p) => p.scope.partnerCode === ncc); const dongs = new Map<string, Dong>();
      for (const p of cs) {
        const t = tieuChi(p); if (!t) continue;
        const d = dongs.get(t.key) ?? { key: t.key, nhan: t.nhan, nhom: t.nhom, ghi: t.ghi, o: {} }; dongs.set(t.key, d);
        for (const c of tatCaCot) {
          if (!apCho(p, c.code)) continue;
          const cu = d.o[c.code]; const rieng = scopeBranches(p.scope).length > 0;
          const giaTri = p.kind === 'credit_limit' && (p.rule as R).branches?.[c.code] ? Number((p.rule as R).branches[c.code]) : undefined;
          const o: O = { has: true, text: giaTri ? tr(giaTri) : t.o, diem: giaTri ?? t.diem, dk: t.dk, p, contract: p.scope.contractCode, tang: t.tang };
          // Cùng tiêu chí nhiều chính sách: chính sách khai riêng chi nhánh thắng chính sách chung; cùng loại thì lấy mức cao hơn
          if (!cu || (rieng && !scopeBranches(cu.p!.scope).length) || ((cu.diem ?? -Infinity) < (o.diem ?? -Infinity) && rieng === scopeBranches(cu.p!.scope).length > 0)) d.o[c.code] = o;
        }
      }
      // Giá mua theo đơn vị: chỉ mặt hàng có giá khác nhau giữa các đơn vị (giá công ty áp nơi không khai riêng)
      const gia = (giaQ.data?.rows ?? []).filter((g) => g.partnerCode === ncc && g.isActive && g.price && (!g.validFrom || g.validFrom <= den) && (!g.validTo || g.validTo >= tu));
      for (const sku of [...new Set(gia.filter((g) => g.branchCode).map((g) => g.sku))]) {
        const cuaSku = gia.filter((g) => g.sku === sku); const chung = cuaSku.find((g) => !g.branchCode);
        const d: Dong = { key: `gia-${sku}`, nhan: `Giá mua ${cuaSku[0]?.nccName || sku}`, nhom: 'gia', ghi: `${cuaSku[0]?.priceIncludesVat ? 'gồm' : 'chưa'} VAT, ₫/${cuaSku[0]?.unit ?? ''}`, o: {} };
        for (const c of tatCaCot) { const g = cuaSku.find((x) => x.branchCode === c.code) ?? chung; if (g?.price) d.o[c.code] = { has: true, text: vn(g.price), diem: -g.price, contract: g.contractCode }; }
        dongs.set(d.key, d);
      }
      out.set(ncc, [...dongs.values()]);
    }
    return out;
  }, [ds, tatCaNcc, tatCaCot, giaQ.data, tu, den, cay.phamVi]); // eslint-disable-line react-hooks/exhaustive-deps

  // "4 tốt nhất": chi nhánh được mức tốt nhất nhiều lần nhất; bằng nhau thì chi nhánh của mình trước
  const totNhat = useMemo(() => {
    const dem = new Map<string, number>();
    for (const dongs of toanBo.values()) for (const d of dongs) {
      const v = tatCaCot.map((c) => (d.o[c.code]?.dk ? undefined : d.o[c.code]?.diem)).filter((x): x is number => x !== undefined); if (new Set(v).size < 2) continue;
      const mx = Math.max(...v); for (const c of tatCaCot) if (!d.o[c.code]?.dk && d.o[c.code]?.diem === mx) dem.set(c.code, (dem.get(c.code) ?? 0) + 1);
    }
    return [...tatCaCot].sort((a, b) => (dem.get(b.code) ?? 0) - (dem.get(a.code) ?? 0) || (a.cua ? -1 : b.cua ? 1 : 0)).slice(0, 4).map((c) => c.code);
  }, [toanBo, tatCaCot]);
  const cotCodes = cotChon ?? (totNhat.includes(cua) || !cua ? totNhat : [cua, ...totNhat.slice(0, 3)]);
  const cots = tatCaCot.filter((c) => cotCodes.includes(c.code)).sort((a, b) => (a.cua ? -1 : b.cua ? 1 : 0));

  // Lượng mua 30 ngày gần nhất của chi nhánh mình theo NCC (trước thuế) — để ước tính lợi thêm / tháng
  const muaThang = useMemo(() => {
    const m = new Map<string, number>(); const tu30 = congNgay(now, -30); const cuaVung = new Set(cay.phamVi(cua ? [cua] : []) ?? []);
    for (const d of docs) if (d.kind === 'receipt' && d.status === 'approved' && d.docDate >= tu30 && (!cua || cuaVung.has(d.branchCode))) m.set(d.partnerCode, (m.get(d.partnerCode) ?? 0) + Number(d.totals?.beforeTax ?? 0));
    return m;
  }, [docs, cua, now, cay.phamVi]); // eslint-disable-line react-hooks/exhaustive-deps

  const nhomNcc = useMemo((): NhomNcc[] => nccs.filter((n) => toanBo.has(n)).map((ncc) => {
    const dong = (toanBo.get(ncc) ?? []).filter((d) => nhom.includes(d.nhom) && cots.some((c) => d.o[c.code]))
      .map((d) => { const v = cots.map((c) => (d.o[c.code]?.dk ? undefined : d.o[c.code]?.diem)).filter((x): x is number => x !== undefined); const mx = v.length > 1 && new Set(v).size > 1 ? Math.max(...v) : undefined;
        return { ...d, o: Object.fromEntries(cots.map((c) => [c.code, d.o[c.code] ? { ...d.o[c.code]!, best: mx !== undefined && !d.o[c.code]!.dk && d.o[c.code]!.diem === mx } : { has: false, text: '' }])) }; });
    // Gợi ý: chiết khấu trên hoá đơn / giá mua của mình kém mức tốt nhất (so cả chi nhánh đang ẩn)
    let goiY: NhomNcc['goiY'];
    for (const d of (toanBo.get(ncc) ?? []).filter((x) => (x.key === 'ck' || x.nhom === 'gia') && nhom.includes(x.nhom))) {
      const tot = cots.filter((c) => c.code !== cua && d.o[c.code]?.diem !== undefined).sort((a, b) => d.o[b.code]!.diem! - d.o[a.code]!.diem!)[0];
      const minh = d.o[cua]?.diem; if (!tot || minh === undefined || d.o[tot.code]!.diem! <= minh) continue;
      const chenh = d.key === 'ck' ? d.o[tot.code]!.diem! - minh : ((minh - d.o[tot.code]!.diem!) / -minh) * 100; // điểm % hoặc % giá rẻ hơn
      const luong = muaThang.get(ncc) ?? 0; const tien = luong ? Math.round((luong * chenh) / 100) : null;
      if (!goiY || (tien ?? 0) > (goiY.tien ?? 0)) goiY = { cot: tot.code, gia: d.key === 'ck' ? `CK ${d.o[tot.code]!.text}` : `${d.o[tot.code]!.text} ₫`, tien, chenh, dongKey: d.key };
    }
    return { ncc, ten: names.partnerName(ncc) || ncc, dong, goiY };
  }).filter((g) => g.dong.length), [nccs, toanBo, nhom, cots, cua, muaThang, names]); // eslint-disable-line react-hooks/exhaustive-deps

  const chonKey = (ncc: string, d: string, c: string) => `${ncc}|${d}|${c}`;
  const soDon = new Set(Object.keys(chon).map((k) => { const [n, , c] = k.split('|'); return `${n}|${c}`; })).size;
  const datLai = () => { setTu(thangNay[0]); setDen(thangNay[1]); setNhom(NHOM.map(([k]) => k)); setNccChon(null); setCotChon(null); setChon({}); };
  const sai = tu > den;
  const chuaDu = sai ? 'Khoảng thời gian chưa hợp lệ: từ ngày phải trước đến ngày.' : !nccs.length ? 'Chọn ít nhất 1 nhà cung cấp.' : cots.length < 2 ? 'Chọn ít nhất 2 chi nhánh để có thể so sánh.' : !nhom.length ? 'Chọn ít nhất 1 loại chính sách.' : '';

  xuatRef.current = () => void luuExcel(`so-sanh-chinh-sach-mua-${now}.xlsx`, [{ name: 'So sánh mua', headerRows: [3], rows: [
    ['SO SÁNH CHÍNH SÁCH MUA HÀNG GIỮA CÁC CHI NHÁNH'], [`Từ ${tu.split('-').reverse().join('/')} đến ${den.split('-').reverse().join('/')}`], [],
    ['Nhà cung cấp', 'Tiêu chí', ...cots.map((c) => c.ten)],
    ...nhomNcc.flatMap((g) => g.dong.map((d) => [g.ten, d.nhan, ...cots.map((c) => (d.o[c.code]?.has ? `${d.o[c.code]!.text}${d.o[c.code]!.best ? ' (tốt nhất)' : ''}` : 'Chưa có'))])),
  ] }]);

  const presets: [string, string, string][] = [['Tháng này', thangNay[0], thangNay[1]], ['30 ngày', congNgay(now, -29), now], ['Quý này', `${now.slice(0, 5)}${String(Math.floor((Number(now.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, '0')}-01`, now]];
  return <>
    <div className="ss-loc">
      {/* [2026-12-16 08:30 PM Nguyễn Văn Thủy] SSCS2 — ô NCC cùng kiểu các bộ lọc khác: gõ tìm, trống = mọi NCC (đóng góp) */}
      <span className="ss-ncc"><PartnerPicker kind="supplier" value={nccChon?.[0] ?? ""} onChange={(v) => setNccChon(v ? [v] : null)} placeholder="Mọi nhà cung cấp" /></span>
      {/* [2026-12-16 07:15 PM Nguyễn Văn Thủy] SSCS2 — ô chi nhánh dạng cây chung như mọi màn; cột so sánh = chi nhánh có cửa hàng con đã tích (đóng góp) */}
      <OChiNhanh nguon={{ value: cotChon === null ? cotCodes.join(',') : cotChon.length ? cotChon.join(',') : '-', onChange: (v) => setCotChon(v === '' ? tatCaCot.map((c) => c.code) : v === '-' ? [] : v.split(',')) }} />
      <button type="button" className={`ss-seg nho${cotChon === null ? ' on' : ''}`} onClick={() => setCotChon(null)} title="4 chi nhánh được mức tốt nhất nhiều lần nhất (luôn gồm chi nhánh của bạn)">4 tốt nhất</button>
      <div className="ss-tg" role="group" aria-label="Khoảng thời gian">Thời gian
        <NgayInput className={`ss-di${sai ? ' err' : ''}`} value={tu} onChange={(e) => setTu(e.target.value)} aria-label="Từ ngày" />
        <span aria-hidden>–</span>
        <NgayInput className={`ss-di${sai ? ' err' : ''}`} value={den} onChange={(e) => setDen(e.target.value)} aria-label="Đến ngày" />
        {presets.map(([l, a, b]) => <button key={l} type="button" className={`ss-seg nho${tu === a && den === b ? ' on' : ''}`} onClick={() => { setTu(a); setDen(b); }}>{l}</button>)}
      </div>
      <span className="ss-vach" aria-hidden />
      <div className="ss-nhom" role="group" aria-label="Loại chính sách">{NHOM.map(([k, l]) => <button key={k} type="button" className={`ss-seg${nhom.includes(k) ? ' on' : ''}`} aria-pressed={nhom.includes(k)} onClick={() => setNhom(nhom.includes(k) ? nhom.filter((x) => x !== k) : [...nhom, k])}>{l}</button>)}</div>
      <button type="button" className="ss-link" onClick={datLai}>Đặt lại</button>
    </div>

    {chuaDu ? <div className="ss-trong"><b>Chưa đủ điều kiện để so sánh</b><span>{chuaDu}</span><button type="button" className="btn" onClick={datLai}>Đặt lại bộ lọc</button></div> : <div className="ss-the">
      <div className="ss-the-dau">
        <h2>Ma trận chính sách</h2>
        <div className="ss-chu-giai"><span><i className="tot" />Tốt nhất</span><span><i className="ss-cond tinh">!</i>Có điều kiện</span><span><i className="chon" />Đã chọn</span></div>
        <div className="ss-the-nut">{soDon > 0 && <><span className="muted">Đã chọn {Object.keys(chon).length} tiêu chí</span><button type="button" className="ss-link" onClick={() => setChon({})}>Bỏ chọn</button></>}
          <button type="button" className="btn btn-primary" disabled={!soDon} title={soDon ? `Tạo ${soDon} đơn` : 'Chọn tiêu chí trong ma trận để tạo đơn mua'} onClick={() => setMoDon(true)}>Tạo đơn mua ({soDon})</button></div>
      </div>
      <div className="ss-cuon">
        <table /* vf-ngoai-le: ma trận NCC × mặt hàng theo mẫu MH39 */ className="ss-mx" style={{ minWidth: 340 + cots.length * 170 }}>
          <thead><tr><th style={{ width: '30%' }}>Nhà cung cấp / tiêu chí</th>{cots.map((c) => <th key={c.code}>{c.ten}{c.cua ? <small> · của bạn</small> : null}</th>)}</tr></thead>
          <tbody>{nhomNcc.map((g) => [
            <tr key={g.ncc} className="grp"><th><div className="ss-grp">
              <b>{g.ten}</b>
              {g.goiY && <span className="ss-goi-y"><span className="mui" aria-hidden>↗</span><span>Nên mua tại <b>{tatCaCot.find((c) => c.code === g.goiY!.cot)?.ten}</b> · {g.goiY.gia}</span>
                {g.goiY.tien ? <span className="so"><b>+{tr(g.goiY.tien)}</b><small>/tháng ước tính</small></span> : <span className="so"><small>chênh {vn(g.goiY.chenh, 1)} {g.goiY.dongKey === 'ck' ? 'điểm %' : '%'}</small></span>}
                <button type="button" className="btn btn-sm" onClick={() => { setChon({ ...chon, [chonKey(g.ncc, g.goiY!.dongKey, g.goiY!.cot)]: true }); setMoDon(true); }}>Tạo đơn mua</button></span>}
            </div></th>{cots.map((c) => <td key={c.code} />)}</tr>,
            ...g.dong.map((d) => <tr key={`${g.ncc}-${d.key}`} className="crit"><th><span className="ss-tc">{d.nhan}{d.ghi && <small>{d.ghi}</small>}</span></th>
              {cots.map((c) => { const o = d.o[c.code]!; const k = chonKey(g.ncc, d.key, c.code); const kdk = `dk:${k}`;
                return <td key={c.code}><div className="ss-o">
                  <button type="button" className={`ss-cell${o.best ? ' best' : ''}${chon[k] ? ' pk' : ''}`} disabled={!o.has} aria-pressed={Boolean(chon[k])} title={`${d.nhan}, ${c.ten}: ${o.has ? o.text : 'Chưa có'}${o.best ? ', tốt nhất' : ''}${o.has ? '. Bấm để chọn tạo đơn mua' : ''}`}
                    onClick={() => { const x = { ...chon }; if (x[k]) delete x[k]; else x[k] = true; setChon(x); }}>{!o.has ? <i>Chưa có</i> : o.tang?.length ? <span className="ss-tang"><span className="ss-tang-tt">{dongTang(o.tang[0]!)}{o.tang.length > 1 && <span className="ss-tang-them">+{o.tang.length - 1}</span>}</span>
                      <span className="ss-tang-pop" role="tooltip">{o.tang.map((i, n) => <span key={n} style={{ display: 'block' }} className="ss-tang-dong">{dongTang(i)}</span>)}</span></span> : o.text}</button>
                  {o.dk && <><button type="button" className="ss-cond" aria-expanded={dk === kdk} aria-label={`Xem điều kiện: ${d.nhan} tại ${c.ten}`} onClick={() => setDk(dk === kdk ? null : kdk)}>!</button>
                    {dk === kdk && <div /* vf-ngoai-le: ô nổi điều kiện áp dụng cạnh ô giá, không phải hộp thoại */ role="dialog" className="ss-cpop"><b>Điều kiện áp dụng</b><span>{o.dk}</span>{o.p && <small className="muted">{o.p.code}{o.contract ? ` · hợp đồng ${o.contract}` : ' · ngoài hợp đồng'}</small>}</div>}</>}
                </div></td>; })}</tr>),
          ])}</tbody>
        </table>
        {!nhomNcc.length && <div className="ss-trong-nho">Không có tiêu chí nào thuộc loại chính sách đang chọn.</div>}
      </div>
    </div>}
    {dk && <div className="ss-man" onClick={() => setDk(null)} />}
    {moDon && <TaoDon chon={chon} toanBo={toanBo} cots={tatCaCot} docs={docs} cua={cua} tenCua={tenCua} onBo={(ncc, c) => setChon(Object.fromEntries(Object.entries(chon).filter(([k]) => { const [n, , cc] = k.split('|'); return !(n === ncc && cc === c); })))}
      onClose={(xong) => { setMoDon(false); if (xong) setChon({}); }} />}
  </>;
}

interface DongDon { sku: string; name: string; unit: string; qty: string; price: number; taxCode: string }
/** Xác nhận tạo đơn mua: mỗi NCC × chi nhánh mua một đơn nháp; hàng theo lần mua gần nhất của NCC. */
function TaoDon({ chon, toanBo, cots, docs, cua, tenCua, onBo, onClose }: { chon: Record<string, true>; toanBo: Map<string, Dong[]>; cots: Cot[]; docs: StoredDoc[]; cua: string; tenCua: string; onBo: (ncc: string, cot: string) => void; onClose: (xong: boolean) => void }) {
  const names = useNames(); const now = today(); const qc = useQueryClient();
  const giaQ = useQuery({ queryKey: ['mua-hang', 'supplier-products', 'all'], queryFn: () => purchaseApi.supplierProducts({ all: true }), staleTime: 120_000 });
  const nhom = useMemo(() => {
    const m = new Map<string, { ncc: string; cot: string; tieu: string[] }>();
    for (const k of Object.keys(chon)) { const [ncc, dk, c] = k.split('|') as [string, string, string]; const g = m.get(`${ncc}|${c}`) ?? { ncc, cot: c, tieu: [] }; m.set(`${ncc}|${c}`, g);
      const d = toanBo.get(ncc)?.find((x) => x.key === dk); if (d) g.tieu.push(`${d.nhan}: ${d.o[c]?.text ?? 'Chưa có'}`); }
    return [...m.values()];
  }, [chon, toanBo]);
  // Hàng: các dòng của phiếu nhập / đơn đặt gần nhất của NCC (ưu tiên chi nhánh của mình)
  const hangCua = (ncc: string, cot: string): DongDon[] => {
    const cs = docs.filter((d) => (d.kind === 'receipt' || d.kind === 'order') && d.partnerCode === ncc && d.status !== 'cancelled').sort((a, b) => (b.branchCode === cua ? 1 : 0) - (a.branchCode === cua ? 1 : 0) || b.docDate.localeCompare(a.docDate));
    const out = new Map<string, DongDon>();
    for (const d of cs.slice(0, 3)) for (const l of d.lines) if (l.sku && l.lineType === 'buy' && !out.has(l.sku)) out.set(l.sku, { sku: l.sku, name: l.name, unit: l.unit, qty: String(l.qty), price: d.priceIncludesVat ? Math.round(l.price / (1 + (TAX_RATE[l.taxCode] ?? 8) / 100)) : l.price, taxCode: l.taxCode });
    // NCC chưa mua lần nào: liệt kê mặt hàng NCC bán (giá theo chi nhánh mua, không có thì giá chung), số lượng tự nhập
    if (!out.size) for (const g of (giaQ.data?.rows ?? []).filter((x) => x.partnerCode === ncc && x.isActive && x.price && (!x.branchCode || x.branchCode === cot)).sort((a, b) => (b.branchCode ? 1 : 0) - (a.branchCode ? 1 : 0))) {
      if (out.has(g.sku)) continue;
      out.set(g.sku, { sku: g.sku, name: g.nccName || g.sku, unit: g.unit, qty: '', price: g.priceIncludesVat ? Math.round(Number(g.price) / 1.08) : Number(g.price), taxCode: '8' });
    }
    return [...out.values()].slice(0, 30);
  };
  const [sl, setSl] = useState<Record<string, DongDon[]>>(() => Object.fromEntries(nhom.map((g) => [`${g.ncc}|${g.cot}`, hangCua(g.ncc, g.cot)])));
  const maDs = [...new Set(Object.values(sl).flat().map((l) => l.sku))];
  const tenQ = useQuery({ queryKey: ['mua-hang', 'lookup', maDs.join(',')], enabled: maDs.length > 0, staleTime: 60_000, queryFn: () => purchaseApi.lookupProducts(maDs) });
  const tenHang = (l: DongDon) => (l.name && l.name !== l.sku ? l.name : tenQ.data?.find((x) => x.sku === l.sku)?.name ?? l.name);
  const [busy, setBusy] = useState(false); const [loi, setLoi] = useState(''); const [xong, setXong] = useState<{ id: string; no: string; ncc: string; cot: string; n: number; tong: number }[] | null>(null);
  const ckTai = (ncc: string, c: string) => Number(toanBo.get(ncc)?.find((d) => d.key === 'ck')?.o[c]?.diem ?? 0);
  const tinh = (ncc: string, c: string) => (sl[`${ncc}|${c}`] ?? []).map((l) => { const ok = !l.qty.trim() || /^\d+([.,]\d+)?$/.test(l.qty.trim()); const q = ok ? Number(l.qty.replace(',', '.')) : 0; const gia = Math.round(l.price * (1 - ckTai(ncc, c) / 100)); const vat = TAX_RATE[l.taxCode] ?? 8; const truoc = q * gia; return { ...l, ok, q, gia, vat, truoc, sau: Math.round(truoc * (1 + vat / 100)) }; });
  const nhomTinh = nhom.map((g) => { const ls = tinh(g.ncc, g.cot); const tong = ls.reduce((s, l) => s + l.sau, 0); const truoc = ls.reduce((s, l) => s + l.truoc, 0);
    const hm = toanBo.get(g.ncc)?.find((d) => d.key === 'hanmuc')?.o[g.cot]?.diem; const hd = toanBo.get(g.ncc)?.find((d) => d.key === 'ck')?.o[g.cot]?.contract ?? toanBo.get(g.ncc)?.flatMap((d) => Object.values(d.o)).find((o) => o.contract)?.contract;
    return { ...g, ls, tong, truoc, vuot: hm !== undefined && tong > hm ? hm : null, hd }; });
  const sai = nhomTinh.some((g) => g.ls.some((l) => !l.ok)); const vuot = nhomTinh.some((g) => g.vuot !== null); const coSo = nhomTinh.filter((g) => g.ls.some((l) => l.q > 0));
  const chan = sai ? 'Có số lượng không hợp lệ' : vuot ? 'Có đơn vượt hạn mức công nợ' : !coSo.length ? 'Chưa có số lượng' : '';
  const tao = async () => {
    setBusy(true); setLoi(''); const ra: NonNullable<typeof xong> = [];
    try {
      for (const g of coSo) {
        const t = Date.now(); const lines = g.ls.filter((l) => l.q > 0).map((l, i) => ({ lineKey: `ss-${t}-${i + 1}`, sku: l.sku, name: tenHang(l), unit: l.unit, qty: l.q, price: l.price, taxCode: l.taxCode, lineType: 'buy' })) as PDoc['lines'];
        const d = await purchaseApi.save({ id: `new-${t}`, kind: 'order', status: 'draft', docNo: '', docDate: now, branchCode: g.cot, deliveryBranch: g.cot, partnerCode: g.ncc, ...(g.hd ? { contractCode: g.hd } : {}), priceIncludesVat: false, lines,
          note: `Lập từ MH39 – so sánh chính sách: mua tại ${cots.find((c) => c.code === g.cot)?.ten ?? g.cot} — ${g.tieu.join('; ')}`.slice(0, 500) } as unknown as PDoc);
        ra.push({ id: d.id, no: d.docNo, ncc: g.ncc, cot: g.cot, n: lines.length, tong: g.tong });
      }
      setXong(ra);
    } catch (e) { setLoi(errorText(e)); if (ra.length) setXong(ra); } finally {
      // nạp lại chứng từ để "Mở đơn" tìm thấy đơn vừa tạo
      if (ra.length) await qc.invalidateQueries({ queryKey: ['mua-hang'] });
      setBusy(false);
    }
  };
  const tenCot = (c: string) => cots.find((x) => x.code === c)?.ten ?? c;
  return <Modal wide title={xong ? 'Đã tạo đơn mua hàng' : 'Xác nhận tạo đơn mua hàng'} onClose={() => onClose(Boolean(xong))}
    footer={xong ? <button type="button" className="btn btn-primary" onClick={() => onClose(true)}>Xong</button> : <>{chan && <span className="cstm-do" style={{ marginRight: 'auto', fontSize: 13 }}>{chan}</span>}
      <button type="button" className="btn btn-primary" disabled={Boolean(chan) || busy} title={busy ? "Đang tạo đơn…" : chan || undefined} onClick={() => void tao()}>{busy ? 'Đang tạo…' : `Tạo ${coSo.length} đơn nháp`}</button><button type="button" className="btn" onClick={() => onClose(false)}>Thoát</button></>}>
    <div className="full ss-don">
      <div className="muted">{tenCua || 'Công ty'} · {now.split('-').reverse().join('/')}</div>
      {loi && <div className="alert alert-bad">{loi}</div>}
      {xong ? <>
        <div className="alert alert-ok">Đã tạo {xong.length} đơn mua hàng nháp. Mở đơn để kiểm, duyệt rồi gửi NCC.</div>
        {xong.map((d) => <div key={d.id} className="ss-da"><span><b>{d.no || 'Đơn nháp'} · {names.partnerName(d.ncc) || d.ncc}</b><small>Mua tại {tenCot(d.cot)} · {d.n} mặt hàng</small></span><span><b>{vn(d.tong)} ₫</b><Link className="btn btn-sm" to={`/mua-hang/tong-hop?mo=${d.id}`}>Mở đơn</Link></span></div>)}
      </> : <>
        {nhomTinh.map((g) => <div key={`${g.ncc}|${g.cot}`} className="ss-og">
          <div className="ss-og-h">
            <div><b className="ten">{names.partnerName(g.ncc) || g.ncc}</b><span className="muted">Mua tại <b>{tenCot(g.cot)}</b>{g.hd ? ` · Hợp đồng ${g.hd}` : ' · Ngoài hợp đồng'}</span>
              <span className="ss-chips">{g.tieu.map((t) => <span key={t} className="ss-chip">{t}</span>)}</span>
              {g.vuot !== null && <span className="ss-chip do">Vượt hạn mức công nợ {tr(g.vuot)} (đã gồm thuế GTGT)</span>}</div>
            <div className="ss-og-tong"><b>{vn(g.tong)} ₫</b><small>Trước thuế {vn(g.truoc)}</small><button type="button" className="btn btn-sm" title="Bỏ khỏi đơn" onClick={() => onBo(g.ncc, g.cot)}>Bỏ</button></div>
          </div>
          {g.ls.length ? <table /* vf-ngoai-le: ma trận NCC × mặt hàng theo mẫu MH39 */ className="ss-ot"><thead><tr><th>Mã hàng</th><th>Mặt hàng</th><th className="r">Số lượng</th><th>ĐVT</th><th className="r">Đơn giá sau CK</th><th className="r">Thành tiền trước thuế</th><th className="r">Thuế suất</th><th className="r">Thành tiền sau thuế</th></tr></thead>
            <tbody>{g.ls.map((l, i) => <tr key={l.sku}><td className="mono">{l.sku}</td><td>{tenHang(l)}</td>
              <td className="r"><input className={`ss-qn${l.ok ? '' : ' err'}`} inputMode="decimal" value={l.qty} aria-label={`Số lượng ${l.name}`} onChange={(e) => { const k = `${g.ncc}|${g.cot}`; setSl({ ...sl, [k]: (sl[k] ?? []).map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)) }); }} /></td>
              <td>{l.unit}</td><td className="r">{vn(l.gia)}</td><td className="r">{vn(l.truoc)}</td><td className="r">{l.vat}%</td><td className="r"><b>{vn(l.sau)}</b></td></tr>)}</tbody></table>
            : <div className="muted" style={{ padding: '10px 14px' }}>Chưa mua hàng của NCC này. Tạo đơn rồi thêm hàng trong đơn.</div>}
        </div>)}
        {!nhomTinh.length && <div className="muted" style={{ padding: 24, textAlign: 'center' }}>Chưa có nhà cung cấp nào được chọn.</div>}
      </>}
    </div>
  </Modal>;
}
