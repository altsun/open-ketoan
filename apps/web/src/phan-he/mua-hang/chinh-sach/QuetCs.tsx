// [2026-12-16 Nguyễn Văn Thủy] CSTM — ĐỌC CHÍNH SÁCH TỪ BẢN SCAN / ẢNH thông báo của NCC: chọn tệp → AI đọc → bấm từng chính sách đọc được → form điền sẵn (đóng góp)
//   Dùng chung AI nhận diện hợp đồng (Hệ thống › Cấu hình AI). Ghi xong, tệp gốc tự gắn vào Tài liệu của chính sách đó.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { POLICY_LABEL, type CsCode, type Policy, type PolicyKind } from '@bizcity/mua-hang-domain';
import { Modal } from '@/components/ui';
import { errorText } from '@/lib/api';
import { TienDoAi } from '@/components/TienDoAi';
import { a, aiApi, d, n, o, s, taoMaTienDo, tepBase64, type J, type KetQuaNhanDien } from '@/lib/ai';
import { PartnerPicker } from '@/components/pickers';
import { api } from '@/lib/api';
import { P, purchaseApi, useNames } from '../du-lieu';
import { PolicyForm, newPolicy } from './PolicyForm';
import { defaultRule, ruleText } from './quyTac';
import { mauCs } from './NutThemCs';

import { hieuLuc, loaiText } from './loai-text';
import { dmy } from '../chung';

/** AI chỉ trả "khac" / loại chung: đoán loại hỗ trợ thương mại theo chữ trong tên, mô tả. */
const TU_KHOA: [RegExp, CsCode][] = [[/khai trương/i, 'CS12'], [/trưng bày/i, 'CS09'], [/mặt kệ|kệ|quầy|standee/i, 'CS10'], [/\bPG\b|marketing|tiếp thị|quảng c|livestream|KOL|sampling/i, 'CS11'], [/vận chuyển|cước|giao hàng/i, 'CS13'], [/bảo vệ giá|chênh giá|giảm giá tồn/i, 'CS06']];
// [2026-12-17 11:45 AM Nguyễn Văn Thủy] CSTM — AI không đọc ra số thì để trống, KHÔNG lấy số của mẫu điền nhanh (trước đây mục không ghi tiền hiện 900.000 đ của mẫu) (đóng góp)
const KHUNG_TRONG: Partial<Record<PolicyKind, Record<string, unknown>>> = {
  trade_discount: { pct: 0 }, payment_discount: { pct: 0 }, qty_tier: { tiers: [] }, period_rebate: { period: 'month', tiers: [] }, target_rebate: { period: 'month', target: 0, tiers: [] },
  stage_rebate: { mode: 'stage', stages: [] }, credit_limit: { limit: 0, warnPct: 90, branches: {} }, payment_term: { basis: 'receipt_date', days: 0, workingDays: false }, gift_budget: { program: '', amount: 0 },
};
export function tuScan(x: J, kq: J, ncc: string, hd: string): Policy | null {
  const chu = [x.ten, x.mo_ta, x.dieu_kien].map(s).join(' ');
  const doan = TU_KHOA.find(([re]) => re.test(chu))?.[1];
  let kind = s(x.loai_de_xuat) as PolicyKind; let rule: Record<string, unknown> | undefined = Object.keys(o(x.rule)).length ? o(x.rule) : undefined;
  if (!(kind in POLICY_LABEL)) { if (!doan) kind = n(x.ty_le) !== null ? 'trade_discount' : 'trade_support'; else kind = 'trade_support'; rule = undefined; }
  if (kind === 'trade_support') rule = { cs: (s(rule?.cs) as CsCode) || doan || 'CS20', cadence: mauCs((s(rule?.cs) as CsCode) || doan || 'CS20').cadence ?? 'month', ...(rule ?? {}), ...(n(x.so_tien) ? { amount: n(x.so_tien) } : {}), note: [s(x.mo_ta), s(x.dieu_kien)].filter(Boolean).join(' · ').slice(0, 900) || undefined };
  else if (!rule && kind === 'trade_discount' && n(x.ty_le) !== null) rule = { pct: n(x.ty_le) };
  rule ??= KHUNG_TRONG[kind] ?? defaultRule(kind);
  const p = newPolicy(kind, { ...(ncc ? { partnerCode: ncc } : {}), ...(hd ? { contractCode: hd } : {}) }, rule);
  const tu = d(x.tu) ?? d(o(kq.hieu_luc).tu); const den = d(x.den) ?? d(o(kq.hieu_luc).den);
  return { ...p, ...(s(x.ten) ? { name: s(x.ten).slice(0, 250) } : {}), ...(tu ? { validFrom: tu } : {}), ...(den ? { validTo: den } : {}) };
}

/** Gắn tệp scan gốc vào chính sách vừa ghi. */
export async function ganTepScan(code: string, tep: File[]): Promise<void> {
  const p = (await api.get<Policy[]>(`${P}/policies`)).find((x) => x.code === code); if (!p) return;
  for (const f of tep) await purchaseApi.addAttachment({ ownerType: 'policy', ownerId: p.id, kind: 'khac', fileName: f.name, mime: f.type, dataBase64: await tepBase64(f) });
}

interface TruongDoc { key: string; ten: string; cu: string; moi: string; ap: (p: Policy) => Policy }
/** Các trường đọc được so với đang có trên form — người dùng tích trường nào thì điền trường đó. */
function truongDoc(cu: Policy | undefined, moi: Policy, x: J, tenNcc: (c: string) => string, khoaNcc: boolean): TruongDoc[] {
  const moTa = [s(x.mo_ta), s(x.dieu_kien)].filter(Boolean).join(' · ').slice(0, 1000);
  const ncc = moi.scope.partnerCode ?? ''; const ds: TruongDoc[] = [];
  if (ncc && !khoaNcc) ds.push({ key: 'ncc', ten: 'Nhà cung cấp', cu: cu?.scope.partnerCode ? tenNcc(cu.scope.partnerCode) : '', moi: tenNcc(ncc), ap: (p) => ({ ...p, scope: { ...p.scope, partnerCode: ncc } }) });
  if (s(x.ten)) ds.push({ key: 'ten', ten: 'Tên chính sách', cu: cu?.name ?? '', moi: moi.name, ap: (p) => ({ ...p, name: moi.name }) });
  ds.push({ key: 'loai', ten: 'Loại, cách tính', cu: cu ? ruleText(cu) : '', moi: ruleText(moi), ap: (p) => ({ ...p, kind: moi.kind, rule: { ...moi.rule, ...(p.rule.desc ? { desc: p.rule.desc } : {}), ...(p.rule.estimate ? { estimate: p.rule.estimate } : {}) } }) });
  if (moi.validFrom || moi.validTo) ds.push({ key: 'hl', ten: 'Hiệu lực', cu: cu ? hieuLuc(cu) : '', moi: hieuLuc(moi), ap: (p) => ({ ...p, validFrom: moi.validFrom ?? p.validFrom, validTo: moi.validTo ?? p.validTo }) });
  if (moTa) ds.push({ key: 'mota', ten: 'Mô tả, điều kiện', cu: String(cu?.rule.desc ?? ''), moi: moTa, ap: (p) => ({ ...p, rule: { ...p.rule, desc: moTa } }) });
  return ds;
}

export function QuetCs({ partnerCode = '', contractCode = '', kinds, all, hienCo, onDien, onClose, onDone }: { /** Đang mở từ form: chính sách đang khai — xem lại xong thì điền vào đó. */ hienCo?: Policy; onDien?: (p: Policy, tep: File[]) => void; partnerCode?: string; contractCode?: string; kinds: PolicyKind[]; all: Policy[]; onClose: () => void; onDone?: () => void }) {
  const names = useNames();
  const tt = useQuery({ queryKey: ['ai', 'trang-thai'], queryFn: aiApi.trangThai, staleTime: 10_000 });
  const [tep, setTep] = useState<File[]>([]); const [keo, setKeo] = useState(false); const [giay, setGiay] = useState(0); const [ma, setMa] = useState('');
  const [ncc, setNcc] = useState(partnerCode);
  const [mo, setMo] = useState<{ i: number; p: Policy } | null>(null);
  const [xong, setXong] = useState<Record<number, string>>({});
  const [loiTep, setLoiTep] = useState('');
  const [xem, setXem] = useState<number | null>(null); const [bo, setBo] = useState<string[]>([]);
  const chon = useRef<HTMLInputElement>(null);
  const them = (ds: FileList | null) => { const moi = ds ? [...ds].filter((f) => /\.(pdf|png|jpe?g|webp|gif)$/i.test(f.name)) : []; if (moi.length) setTep((x) => [...x, ...moi]); };
  const run = useMutation({
    mutationFn: async (): Promise<KetQuaNhanDien> => { const maTienDo = taoMaTienDo(); setMa(maTienDo); return aiApi.nhanDien({ maTienDo, goiY: 'Chỉ cần đọc kỹ phần chính sách: chiết khấu, khuyến mại, thưởng, trưng bày, hỗ trợ, khai trương, vận chuyển.', tep: await Promise.all(tep.map(async (f) => ({ ten: f.name, mime: f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg'), base64: await tepBase64(f) }))) }); },
    onSuccess: (kq) => { if (!partnerCode) setNcc(kq.goiY?.doiTac?.khop?.code ?? ''); },
  });
  useEffect(() => { if (!run.isPending) return; setGiay(0); const t = setInterval(() => setGiay((x) => x + 1), 1000); return () => clearInterval(t); }, [run.isPending]);
  const sanSang = Boolean(tt.data?.batDat && tt.data.coKhoa);
  const kq = run.data?.ketQua; const ds = kq ? a(kq.chinh_sach) : [];
  const gan = async (code: string) => { // tệp gốc gắn luôn vào chính sách vừa ghi
    try { await ganTepScan(code, tep); } catch (e) { setLoiTep(`Đã ghi chính sách, chưa gắn được tệp: ${errorText(e)}`); }
  };
  if (mo) return <PolicyForm ngoaiHopDong={!contractCode} lockPartner={Boolean(partnerCode)} lockContract={Boolean(contractCode)} value={mo.p} all={all} kinds={kinds} onClose={() => setMo(null)}
    onSaved={(code) => { setXong((x) => ({ ...x, [mo.i]: code })); setMo(null); void gan(code); onDone?.(); }} />;
  const chi = kq && ds.length === 1 && onDien ? 0 : xem; // mở từ form mà tệp chỉ có một chính sách → vào thẳng bước xem lại
  const moiCs = kq && chi !== null && ds[chi] ? tuScan(ds[chi]!, kq, ncc, contractCode) : null;
  if (kq && chi !== null && moiCs) {
    const x = ds[chi]!; const tr = truongDoc(hienCo, moiCs, x, (c) => { const t = names.partnerName(c) || s(o(a(kq!.cac_ben).find((b) => s(b.phia) === 'doi_tac')).ten); return t ? `${c} · ${t}` : c; }, Boolean(partnerCode && !hienCo) || Boolean(contractCode));
    const khac = tr.filter((t) => t.cu !== t.moi); const chonDc = khac.filter((t) => !bo.includes(t.key));
    const dien = () => {
      const nen = hienCo ?? newPolicy(moiCs.kind, { ...(partnerCode ? { partnerCode } : {}), ...(contractCode ? { contractCode } : {}) }, moiCs.rule);
      const p = chonDc.reduce((y, t) => t.ap(y), nen);
      if (onDien) onDien(p, tep); else { setXem(null); setMo({ i: chi, p }); }
    };
    return <Modal title="Xem lại kết quả đọc được" onClose={onClose} footer={<>
      <button type="button" className="btn btn-primary" disabled={!chonDc.length} title={!chonDc.length ? "Tích ít nhất một mục để điền" : undefined} onClick={dien}>Điền {chonDc.length} mục vào form</button>
      {ds.length > 1 && <button type="button" className="btn" onClick={() => { setXem(null); setBo([]); }}>Quay lại</button>}
      <button type="button" className="btn" onClick={onClose}>Thoát</button></>}>
      <div className="full cs-quet">
        {!partnerCode && !hienCo?.scope.partnerCode && <div className="cs-quet-ncc"><span>Nhà cung cấp</span><PartnerPicker kind="supplier" value={ncc} onChange={setNcc} placeholder={s(o(a(kq.cac_ben).find((b) => s(b.phia) === 'doi_tac')).ten) || 'Chọn nhà cung cấp'} /></div>}
        <table /* vf-ngoai-le: bảng rà soát tích chọn từng mục AI đọc ra */ className="cstm-mini cs-tra cs-soat"><thead><tr><th style={{ width: 34 }} /><th style={{ width: 150 }}>Mục</th>{hienCo && <th style={{ width: '32%' }}>Đang có trên form</th>}<th>Đọc từ tệp</th></tr></thead>
          <tbody>{tr.map((t) => { const giong = t.cu === t.moi; return <tr key={t.key} className={giong ? 'giong' : ''}>
            <td><input type="checkbox" disabled={giong} title={giong ? "Giống giá trị đang có trên form — không cần điền" : undefined} checked={!giong && !bo.includes(t.key)} onChange={(e) => setBo(e.target.checked ? bo.filter((k) => k !== t.key) : [...bo, t.key])} aria-label={t.ten} /></td>
            <td>{t.ten}</td>{hienCo && <td className="muted">{t.cu || 'Trống'}</td>}<td>{giong ? <span className="muted">Giống trên form</span> : <b>{t.moi}</b>}</td></tr>; })}</tbody></table>
        {s(x.pham_vi_hang) && <div className="muted">Hàng áp dụng ghi trong tệp: {s(x.pham_vi_hang)}. Chọn nhãn, mặt hàng tương ứng trên form.</div>}
        {d(o(kq.hieu_luc).tu) && !d(x.tu) && <div className="muted">Ngày hiệu lực lấy theo văn bản ({dmy(d(o(kq.hieu_luc).tu)!)}).</div>}
        <div className="muted">Bỏ tích mục đọc sai. Điền xong vẫn sửa được trên form, chưa ghi vào hệ thống.</div>
      </div>
    </Modal>;
  }
  return <Modal title="Đọc chính sách từ bản scan" onClose={onClose} footer={<>
    {!kq && <button type="button" className="btn btn-primary" disabled={!tep.length || !sanSang || run.isPending} title={run.isPending ? "Đang đọc tệp…" : !tep.length ? "Chọn tệp scan / ảnh / PDF trước" : !sanSang ? "Chưa cấu hình AI đọc tài liệu — vào Hệ thống › AI để bật" : undefined} onClick={() => run.mutate()}>{run.isPending ? `Đang đọc… ${giay}s` : 'Đọc tệp'}</button>}
    {kq && <button type="button" className="btn" onClick={() => { run.reset(); setTep([]); setXong({}); }}>Đọc tệp khác</button>}
    <button type="button" className="btn" onClick={onClose}>{Object.keys(xong).length ? 'Xong' : 'Thoát'}</button></>}>
    <div className="full cs-quet">
      {tt.data && !sanSang && <div className="alert alert-warn">AI nhận diện chưa bật. Mở <Link to="/he-thong/ai">Cấu hình AI</Link> để bật.</div>}
      {!kq && <>
        <div className={`cs-quet-tha ${keo ? 'on' : ''}`} onClick={() => !run.isPending && chon.current?.click()} onDragOver={(e) => { e.preventDefault(); setKeo(true); }} onDragLeave={() => setKeo(false)} onDrop={(e) => { e.preventDefault(); setKeo(false); them(e.dataTransfer.files); }}>
          <b>Kéo thả hoặc bấm để chọn tệp</b><span className="muted">Thông báo chương trình, phụ lục, ảnh chụp — PDF hoặc ảnh</span>
          <input ref={chon} type="file" multiple hidden accept="image/*,.pdf" onChange={(e) => { them(e.target.files); e.target.value = ''; }} />
        </div>
        {tep.map((f, i) => <div key={`${f.name}-${i}`} className="cs-quet-tep">{f.name} <span className="muted">{(f.size / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB</span>{!run.isPending && <button type="button" className="cstm-link" onClick={() => setTep((x) => x.filter((_, j) => j !== i))}>Bỏ</button>}</div>)}
        {run.isPending && <TienDoAi ma={ma} giay={giay} />}
        {run.error && <div className="alert alert-bad">{errorText(run.error)}</div>}
      </>}
      {kq && <>
        <div className="cs-quet-ncc"><span>Nhà cung cấp</span>{partnerCode ? <b>{names.partnerName(partnerCode) || partnerCode}</b> : <PartnerPicker kind="supplier" value={ncc} onChange={setNcc} placeholder={s(o(a(kq.cac_ben).find((b) => s(b.phia) === 'doi_tac')).ten) || 'Chọn nhà cung cấp'} />}</div>
        <b>Đọc được {ds.length} chính sách{onDien ? ', chọn một để điền' : ''}</b>
        {ds.map((x, i) => { const p = tuScan(x, kq, ncc, contractCode); return <div key={i} className={`cs-quet-o ${xong[i] ? 'xong' : ''}`}>
          <div><b>{s(x.ten) || (p ? loaiText(p) : 'Chính sách')}</b><small>{p ? `${loaiText(p)} · ${ruleText(p)}` : ''}</small><small className="muted">{[s(x.pham_vi_hang), s(x.dieu_kien) || s(x.mo_ta)].filter(Boolean).join(' · ')}</small></div>
          {xong[i] ? <span className="cstm-tt badge-ok">Đã ghi {xong[i]}</span> : <button type="button" className="btn btn-sm btn-primary" disabled={!p} title={!p ? "Mục này không đọc ra chính sách nào" : undefined} onClick={() => { setBo([]); setXem(i); }}>Xem và điền</button>}
        </div>; })}
        {!ds.length && <div className="muted">Không thấy chính sách nào trong tệp. Thử ảnh rõ hơn hoặc khai tay.</div>}
        {loiTep && <div className="alert alert-warn">{loiTep}</div>}
      </>}
    </div>
  </Modal>;
}
