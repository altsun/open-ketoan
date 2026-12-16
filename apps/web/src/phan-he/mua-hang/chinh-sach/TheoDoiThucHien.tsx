/**
 * MH04 — THEO DÕI THỰC HIỆN chính sách theo kỳ: Khai báo → (duyệt) → Thực hiện → Đối chiếu NCC → Chốt → (hạch toán sau ở MH11).
 * [2026-12-16 Nguyễn Văn Thủy] CSTM — một màn cho MỌI loại chính sách (người dùng chốt: mọi chính sách cùng luồng khai báo → báo cáo):
 *  - Trưng bày / mặt kệ (CS09, CS10): mỗi kỳ × mỗi cửa hàng đăng ký một dòng; chi nhánh nhập điểm + tỷ lệ số lượng + ảnh → % thưởng tự tính.
 *  - Marketing / PG (CS11, CS14…): nhập sản lượng bán theo từng mức → tiền = sản lượng × đơn giá.
 *  - Khai trương (CS12): lịch khai trương + nhắc trước N ngày để báo NCC; ghi nhận NCC đã thực hiện quyền lợi.
 *  - Vận chuyển (CS13): tự đếm phiếu nhập đạt ngưỡng thùng trong kỳ (đạt: NCC chịu cước; không đạt: mình chịu, phân bổ vào phiếu mua).
 *  - Chiết khấu, tặng, thưởng cũ: số thực hiện tự lấy từ chứng từ đã áp chính sách.
 * Kết quả từng dòng lưu ở phiếu Chi phí / thưởng (nháp) có rebate.policyCode + kỳ + chi nhánh — không thêm bảng; NCC xác nhận = số chốt (đóng góp)
 */
import { useMemo, useState } from 'react';
import type React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CS_INFO, REBATE_AS_OF_KT, cacBuocDuyet, chenhDoiSoat, csOf, duyetOf, ktOf, type Policy } from '@bizcity/mua-hang-domain';
import { Modal } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { luuExcel } from '@/lib/excelChuan';
import { PartnerPicker } from '@/components/pickers';
import { BranchPicker } from '@/components/filters';
import { workBranch } from '@/lib/workBranch';
import { purchaseApi, tenChiNhanh, today, useNames, type StoredDoc } from '../du-lieu';
import { ChonTim, OThang } from './ChonTim';
import { OTien } from './OTien';
import { loaiText } from './loai-text';
import { DataGrid, type Column } from '@/components/DataGrid';
import { Doan, catGon } from './BaoCaoThe';
import { duongChiTietCs } from './NutThemCs';
import { donCuaChinhSach, duongTaoDon, taoDonDuoc } from './don-dat';
import { giaTriTheoChinhSach } from './gia-tri';
import { dongDichVuMoi } from '../chung-tu/DongDichVu';

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const vnd = (n: number | null | undefined) => (n === null || n === undefined ? '—' : Math.round(n).toLocaleString('vi-VN'));
const kyCuaNgay = (d: string, cadence: string) => (cadence === 'quarter' ? `${d.slice(0, 4)}-Q${Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1}` : d.slice(0, 7));
const trongKy = (p: Policy, ky: string) => { const dau = `${ky.slice(0, 7)}-01`; const cuoi = `${ky.slice(0, 7)}-31`; return (!p.validFrom || p.validFrom <= cuoi) && (!p.validTo || p.validTo >= dau); };

/** Thưởng trưng bày theo điểm (mẫu 3A): ≥100 điểm & SL ≥100% → 100%; ≥90 & ≥90% → 90%; ≥80 & ≥90% → 50%; còn lại 0. */
export function tyLeTrungBay(diem: number, tyLeSl: number, coDiem: boolean, dat?: boolean): number {
  if (!coDiem) return dat ? 100 : 0;
  if (diem >= 100 && tyLeSl >= 100) return 100;
  if (diem >= 90 && tyLeSl >= 90) return 90;
  if (diem >= 80 && tyLeSl >= 90) return 50;
  return 0;
}

export type BuocTH = 'chua' | 'da-nhap' | 'doi-chieu' | 'chot' | 'tu-dong' | 'theo-doi';
const TEN_BUOC: Record<BuocTH, [string, string]> = {
  chua: ['Chưa có kết quả', 'cstm-b-chua'], 'da-nhap': ['Chờ NCC xác nhận', 'cstm-b-nhap'], 'doi-chieu': ['Đã đối chiếu', 'cstm-b-dc'],
  chot: ['Đã chốt', 'cstm-b-chot'], 'tu-dong': ['Tự tính', 'cstm-b-td'], 'theo-doi': ['Chỉ theo dõi', 'cstm-b-td'],
};

interface Dong { key: string; p: Policy; branch: string; muc: string; duKien: number | null; thucHien: number | null; ncc: number | null; doc?: StoredDoc; buoc: BuocTH; ghiChu: string; phieu?: { doc: StoredDoc; sl: number; dat: boolean }[]; chiPhi?: StoredDoc[]; don?: ReturnType<typeof donCuaChinhSach>[number] }

// Chính sách cũ có giá trị tiền / hàng (giảm giá, tặng, thưởng) theo dõi chung; hạn mức, kỳ hạn thanh toán, lô hàng… không có số thực hiện → không hiện
const CO_TIEN: string[] = ['trade_discount', 'item_discount', 'qty_tier', 'payment_discount', 'promo_gift', 'period_rebate', 'target_rebate', 'stage_rebate'];
const nhapDuoc = (d: Dong) => { const b = CS_INFO[csOf(d.p)].basis; return d.p.kind === 'trade_support' && (d.buoc === 'chua' || d.buoc === 'da-nhap') && b !== 'order' && b !== 'none' && !(b === 'opening' && !d.branch); };

export function TheoDoiThucHien({ policies, docs, buoc0 = '', onDone }: { policies: Policy[]; docs: StoredDoc[]; /** Bước lọc sẵn (từ Tổng quan). */ buoc0?: string; onDone: () => void }) {
  const names = useNames();
  const [ky, setKy] = useState(today().slice(0, 7));
  const [ncc, setNcc] = useState('');
  const [nhom, setNhom] = useState('');
  const [loc, setLoc] = useState(buoc0);
  const [mo, setMo] = useState<{ d: Dong; che: 'nhap' | 'doi-chieu' } | null>(null);
  const [cuoc, setCuoc] = useState<Dong | null>(null);
  const gt = useMemo(() => giaTriTheoChinhSach(policies, docs), [policies, docs]);
  const now = today();

  const ds = policies.filter((p) => p.docStatus === 'approved' && (p.kind === 'trade_support' || CO_TIEN.includes(p.kind)) && trongKy(p, ky) && (!ncc || p.scope.partnerCode === ncc) && (!nhom || CS_INFO[csOf(p)].group === nhom));
  const phieuCua = (p: Policy, branch: string, kyP: string) => docs.find((d) => d.kind === 'rebate' && d.status !== 'cancelled' && d.rebate?.policyCode === p.code && d.rebate?.period === kyP && (!branch || d.branchCode === branch));
  const buocCua = (doc?: StoredDoc): BuocTH => (!doc ? 'chua' : doc.status === 'approved' ? 'chot' : doc.rebate?.confirmed !== undefined ? 'doi-chieu' : 'da-nhap');

  const dong: Dong[] = [...ds].sort((a, b) => Number(b.kind === 'trade_support') - Number(a.kind === 'trade_support') || csOf(a).localeCompare(csOf(b))).flatMap((p): Dong[] => {
    const r = p.rule as R; const info = CS_INFO[csOf(p)]; const cadence = String(r.cadence ?? r.period ?? 'month'); const kyP = kyCuaNgay(`${ky}-01`, cadence);
    if (p.kind !== 'trade_support') {
      const v = gt.get(p.code);
      return [{ key: p.id, p, branch: '', muc: loaiText(p), duKien: v?.duKien ?? null, thucHien: v?.daHachToan ?? 0, ncc: null, buoc: 'tu-dong', ghiChu: 'Số đã áp trên chứng từ mua (luỹ kế)' }];
    }
    if (info.basis === 'shop') {
      const shops: R[] = (r.shops ?? []).filter((s: R) => s.branch);
      const list = shops.length ? shops : [{ branch: '', level: 'Toàn hệ thống', amount: r.amount }];
      return list.map((s) => { const doc = phieuCua(p, s.branch, kyP); const th = doc?.rebate?.thucHien as R | undefined;
        return { key: `${p.id}-${s.branch}`, p, branch: s.branch, muc: s.level || (r.scoring ? 'Chấm điểm' : 'Đạt / không đạt'), duKien: Number(s.amount ?? r.amount ?? 0) || null,
          thucHien: doc ? Number(th?.tgs ?? doc.amount ?? 0) : null, ncc: doc?.rebate?.confirmed ?? null, doc, buoc: buocCua(doc),
          ghiChu: th ? (r.scoring ? `${th.diem ?? 0} điểm · SL ${th.tyLeSl ?? 0}% → thưởng ${th.tyLe ?? 0}%` : th.dat ? 'Đạt' : 'Không đạt') + (th.anh !== undefined ? ` · ${th.anh}/3 ảnh` : '') : `Hạn nộp ảnh ngày ${r.photoDueDay ?? 20}` }; });
    }
    if (info.basis === 'order') {
      const nguong = Number(r.threshold ?? 0);
      const phieu = docs.filter((d) => d.kind === 'receipt' && d.status !== 'cancelled' && !(d.phanBoVao ?? []).length && d.lines.some((l) => l.sku) && d.partnerCode === p.scope.partnerCode && d.docDate.slice(0, 7) === ky);
      const ct = phieu.map((d) => { const sl = d.lines.reduce((s, l) => s + Number(l.qty ?? 0), 0); return { doc: d, sl, dat: sl >= nguong }; });
      const dat = ct.filter((x) => x.dat).length;
      const ids = new Set(phieu.map((d) => d.id));
      // Chứng từ chi phí cước đã phân bổ vào các phiếu nhập này (phiếu nhập mục đích chi phí: phanBoVao; loại cũ kind cost: refIds)
      const chiPhi = docs.filter((d) => d.status !== 'cancelled' && (d.kind === 'receipt' ? d.phanBoVao ?? [] : d.kind === 'cost' && d.purchaseCost ? d.refIds ?? [] : []).some((i) => ids.has(i)));
      const daPb = chiPhi.reduce((s, d) => s + Number(d.totals?.beforeTax ?? d.amount ?? 0), 0);
      return [{ key: p.id, p, branch: '', muc: `Đơn ≥ ${nguong} ${r.unit ?? 'Thùng'}`, duKien: null, thucHien: chiPhi.length ? daPb : null, ncc: null, buoc: ct.some((x) => !x.dat) && !chiPhi.length ? 'chua' : 'tu-dong', phieu: ct, chiPhi,
        ghiChu: phieu.length ? `${dat}/${phieu.length} phiếu nhập đạt ngưỡng (NCC chịu cước); ${phieu.length - dat} phiếu mình chịu cước${chiPhi.length ? ` · đã lập ${chiPhi.length} chứng từ chi phí cước` : ' → phân bổ vào phiếu nhập'}` : 'Chưa có phiếu nhập trong kỳ' }];
    }
    if (info.basis === 'opening') {
      const ops: R[] = (r.openings ?? []).filter((o: R) => o.branch && o.date && o.date.slice(0, 7) === ky);
      return (ops.length ? ops : [{ branch: '', date: '', note: '' }]).map((o) => { const doc = phieuCua(p, o.branch, kyP); const th = doc?.rebate?.thucHien as R | undefined;
        const items: R[] = r.items ?? []; const don = o.branch ? donCuaChinhSach(p, docs, o.branch)[0] : undefined; const xong = items.filter((x, i) => th?.[`q${i}`] || (x.sku && don?.skuNhan.has(x.sku))).length;
        return { key: `${p.id}-${o.branch}`, p, branch: o.branch, muc: o.date ? `Khai trương ${o.date.split('-').reverse().join('/')}` : 'Chưa có lịch khai trương trong kỳ', duKien: null, thucHien: null, ncc: null, doc, don,
          buoc: !o.branch ? 'theo-doi' : xong === items.length && items.length ? 'chot' : doc ? 'da-nhap' : 'chua', ghiChu: `${items.length ? `NCC đã thực hiện ${xong}/${items.length}` : 'Chưa khai quyền lợi'}${don ? ` · ${don.daNhan ? 'đã nhận hàng' : 'đã đặt'} ${don.don.docNo || '(đơn nháp)'}` : ''}` }; });
    }
    if (info.basis === 'none') return [{ key: p.id, p, branch: '', muc: loaiText(p), duKien: null, thucHien: null, ncc: null, buoc: 'theo-doi', ghiChu: 'Điều kiện phi tiền tệ, chỉ theo dõi' }];
    const doc = phieuCua(p, '', kyP);
    return [{ key: p.id, p, branch: doc?.branchCode ?? '', muc: info.basis === 'sellout' ? 'Theo sản lượng bán' : loaiText(p), duKien: Number(r.amount ?? (r.estimate as R | undefined)?.value ?? 0) || null,
      thucHien: doc ? Number((doc.rebate?.thucHien as R | undefined)?.tgs ?? doc.amount ?? 0) : null, ncc: doc?.rebate?.confirmed ?? null, doc, buoc: buocCua(doc), ghiChu: doc?.rebate?.diffReason ?? '' }];
  });

  // Nhắc khai trương: lịch trong N ngày tới của chính sách đã duyệt
  const nhac = policies.filter((p) => p.docStatus === 'approved' && CS_INFO[csOf(p)].basis === 'opening').flatMap((p) => ((p.rule as R).openings ?? [])
    .filter((o: R) => o.date && o.date >= now && (new Date(o.date).getTime() - new Date(now).getTime()) / 864e5 <= Number((p.rule as R).remindDays ?? 7))
    .map((o: R) => ({ p, o, con: Math.round((new Date(o.date).getTime() - new Date(now).getTime()) / 864e5) })));

  const tenCh = (b: string) => (b ? tenChiNhanh.get(b) ?? b : 'Toàn hệ thống');
  const lech = (d: Dong) => Boolean(chenhDoiSoat(d.thucHien, d.ncc)) && d.buoc !== 'chot';
  const LOC: [string, string, (d: Dong) => boolean][] = [['', 'Tất cả', () => true], ['chua', 'Chưa có kết quả', (d) => d.buoc === 'chua'], ['da-nhap', 'Chờ NCC xác nhận', (d) => d.buoc === 'da-nhap'], ['lech', 'Lệch với NCC', lech], ['xong', 'Đã đối chiếu', (d) => d.buoc === 'doi-chieu' || d.buoc === 'chot'], ['tu-dong', 'Tự tính', (d) => d.buoc === 'tu-dong' || d.buoc === 'theo-doi']];
  const hien = dong.filter(LOC.find(([k]) => k === loc)?.[2] ?? (() => true));

  const xuatDoiChieu = async () => {
    const head = ['Nhà cung cấp', 'Chính sách', 'Loại', 'Cửa hàng', 'Mức đăng ký', 'Kết quả thực hiện', 'Dự kiến', 'Số TGS tính', 'NCC xác nhận', 'Chênh lệch', 'Lý do chênh', 'Trạng thái'];
    const rows = dong.filter((d) => d.p.kind === 'trade_support').map((d) => [names.partnerName(d.p.scope.partnerCode ?? ''), `${d.p.code} — ${d.p.name}`, loaiText(d.p), tenCh(d.branch), d.muc, d.ghiChu, d.duKien, d.thucHien, d.ncc, chenhDoiSoat(d.thucHien, d.ncc), d.doc?.rebate?.diffReason ?? '', TEN_BUOC[d.buoc][0]]);
    await luuExcel(`doi-chieu-ho-tro-ncc-${ky}.xlsx`, [{ name: 'Đối chiếu', rows: [['BẢNG ĐỐI CHIẾU KẾT QUẢ THỰC HIỆN CHÍNH SÁCH HỖ TRỢ'], [`Kỳ ${ky}${ncc ? ` · NCC ${names.partnerName(ncc)}` : ''}`], [], head, ...rows], headerRows: [3], plainBody: true }]);
  };


  const cols: Column<Dong>[] = [
    { key: 'ten', header: 'Chính sách', width: 250, className: 'cs-cat rong', value: (d) => d.p.name, render: (d) => <Link className="cstm-ma" to={duongChiTietCs(d.p)}>{d.p.name}</Link> },
    { key: 'ma', header: 'Mã', width: 140, value: (d) => d.p.code, hidden: true },
    { key: 'nccTen', header: 'Nhà cung cấp', width: 170, className: 'cs-cat', value: (d) => names.partnerName(d.p.scope.partnerCode ?? '') || 'Mọi NCC' },
    { key: 'loai', header: 'Loại', width: 130, className: 'cs-cat', hidden: true, value: (d) => loaiText(d.p) },
    { key: 'ch', header: 'Cửa hàng', width: 160, className: 'cs-cat', value: (d) => tenCh(d.branch) },
    { key: 'muc', header: 'Mức đăng ký', width: 170, hidden: true },
    { key: 'duKien', header: 'Dự kiến (₫)', type: 'money', sum: true, width: 110 },
    { key: 'thucHien', header: 'TGS tính (₫)', type: 'money', sum: true, width: 110 },
    { key: 'ncc', header: 'NCC xác nhận (₫)', type: 'money', sum: true, width: 130 },
    { key: 'chenh', header: 'Chênh (₫)', type: 'money', sum: true, width: 105, value: (d) => chenhDoiSoat(d.thucHien, d.ncc), render: (d) => { const c = chenhDoiSoat(d.thucHien, d.ncc); return c ? <b className="cstm-do">{vnd(c)}</b> : null; } },
    { key: 'ghiChu', header: 'Kết quả', width: 200, className: 'cs-cat' },
    { key: 'buoc', header: 'Bước', width: 135, value: (d) => TEN_BUOC[d.buoc][0], render: (d) => <span className={`cstm-b ${TEN_BUOC[d.buoc][1]}`}>{TEN_BUOC[d.buoc][0]}</span> },
    { key: 'nut', header: 'Chức năng', width: 210, ghim: 'phai', noExport: true, noFilter: true, noSort: true, render: (d) => <span className="cs-nut-dong">
      {d.don ? <Link className="cstm-link" to={`/mua-hang/tong-hop?mo=${d.don.don.id}`}>Xem đơn đặt</Link> : CS_INFO[csOf(d.p)].basis === 'opening' && d.branch && taoDonDuoc(d.p) && <Link className="cstm-link dam" to={duongTaoDon(d.p, d.branch)}>Tạo đơn đặt hàng</Link>}
      {nhapDuoc(d) && <button className="cstm-link" onClick={() => setMo({ d, che: 'nhap' })}>{CS_INFO[csOf(d.p)].basis === 'opening' ? 'Xác nhận NCC làm' : d.doc ? 'Sửa kết quả' : 'Nhập kết quả'}</button>}
      {(d.buoc === 'da-nhap' || d.buoc === 'doi-chieu') && CS_INFO[csOf(d.p)].basis !== 'opening' && <button className="cstm-link" onClick={() => setMo({ d, che: 'doi-chieu' })}>Đối chiếu</button>}
      {d.phieu && d.phieu.length > 0 && <button className="cstm-link" onClick={() => setCuoc(d)} title="Phiếu nhập dưới ngưỡng mình chịu cước: chia cước vào giá nhập">{d.chiPhi?.length ? 'Xem cước' : 'Phân bổ cước'}</button>}
      {d.doc && d.buoc !== 'chua' && CS_INFO[csOf(d.p)].basis !== 'opening' && <Link className="cstm-link" to={`/mua-hang/tong-hop?mo=${d.doc.id}`} title="Mở phiếu để ghi sổ">Ghi sổ</Link>}
    </span> },
  ];

  return <>
    <div className="cs-thanh-loc">
      <OThang value={ky} onChange={(v) => setKy(v || today().slice(0, 7))} width={150} />
      <span className="cs-loc-ncc"><PartnerPicker kind="supplier" value={ncc} onChange={setNcc} placeholder="Mọi nhà cung cấp" /></span>
      <span style={{ width: 190 }}><ChonTim className="input" value={nhom} onChange={(e) => setNhom(e.target.value)}><option value="">Mọi nhóm chính sách</option>{[...new Set(Object.values(CS_INFO).map((c) => c.group))].map((g) => <option key={g} value={g}>{g}</option>)}</ChonTim></span>
      <Doan ds={LOC.filter(([k, , f]) => !k || k === loc || dong.some(f)).map(([k, l, f]) => [k, l, dong.filter(f).length] as [string, string, number])} chon={loc} onChon={setLoc} />
      <span style={{ flex: 1 }} />
      <button className="btn" onClick={() => void xuatDoiChieu()} title="Bảng gửi nhà cung cấp ký xác nhận">Xuất bảng gửi NCC</button>
    </div>
    {nhac.filter(({ p, o }) => !donCuaChinhSach(p, docs, o.branch).length).length > 0 && <div className="cs-nhac">{nhac.filter(({ p, o }) => !donCuaChinhSach(p, docs, o.branch).length).map(({ p, o, con }) => <div key={`${p.id}-${o.branch}-${o.date}`}><span>⚑ <b>{tenCh(o.branch)}</b> khai trương {o.date.split('-').reverse().join('/')} ({con === 0 ? 'hôm nay' : `còn ${con} ngày`}), chưa đặt hàng NCC tặng</span><Link className="btn btn-sm" to={duongTaoDon(p, o.branch)}>Tạo đơn đặt hàng</Link></div>)}</div>}
    <DataGrid rows={hien} columns={catGon(cols)} rowKey={(d) => d.key} storageKey="mh04.thuc-hien.v2" exportName={`thuc-hien-chinh-sach-${ky}`} exportTitle={`THỰC HIỆN VÀ ĐỐI CHIẾU CHÍNH SÁCH KỲ ${ky}`} emptyText="Kỳ này không có chính sách khớp điều kiện." />
    {cuoc && <PhanBoCuoc d={cuoc} ky={ky} onClose={() => setCuoc(null)} onDone={onDone} />}
    {mo && <NhapKetQua d={mo.d} che={mo.che} ky={ky} onClose={() => setMo(null)} onDone={() => { setMo(null); onDone(); }} />}
  </>;
}

function NhapKetQua({ d, che, ky, onClose, onDone }: { d: Dong; che: 'nhap' | 'doi-chieu'; ky: string; onClose: () => void; onDone: () => void }) {
  const p = d.p; const r = p.rule as R; const info = CS_INFO[csOf(p)];
  const cu = (d.doc?.rebate?.thucHien ?? {}) as R;
  const [th, setTh] = useState<R>({ diem: 100, tyLeSl: 100, anh: 3, dat: true, ...cu });
  const [tien, setTien] = useState<number>(Number(d.doc?.amount ?? d.duKien ?? 0));
  const [xn, setXn] = useState<number | undefined>(d.doc?.rebate?.confirmed);
  const [ly, setLy] = useState(d.doc?.rebate?.diffReason ?? '');
  const [loi, setLoi] = useState(''); const [busy, setBusy] = useState(false);
  // [2026-12-16 06:30 PM Nguyễn Văn Thủy] CSTM — chính sách "Mọi NCC · Toàn hệ thống": phiếu hỗ trợ cần một NCC + một chi nhánh → chọn ngay trong hộp (đóng góp)
  const canNcc = !d.doc?.partnerCode && !p.scope.partnerCode; const canCn = !d.doc?.branchCode && !d.branch;
  const [ncc, setNcc] = useState(''); const [cn, setCn] = useState(() => (canCn ? workBranch.get() ?? '' : ''));
  const rates: R[] = r.rates ?? []; const items: R[] = r.items ?? [];
  const tinh = info.basis === 'shop' ? Math.round((Number(d.duKien ?? 0) * tyLeTrungBay(Number(th.diem ?? 0), Number(th.tyLeSl ?? 0), Boolean(r.scoring), Boolean(th.dat))) / 100)
    : rates.length ? rates.reduce((s, x, i) => s + Number(th[`sl${i}`] ?? 0) * Number(x.rate ?? 0), 0) : info.basis === 'opening' ? 0 : tien;
  const ch = che === 'doi-chieu' ? chenhDoiSoat(Number(cu.tgs ?? d.doc?.amount ?? tinh), xn ?? null) : null;
  const ghi = async () => {
    if (che === 'doi-chieu' && ch && !ly.trim()) { setLoi('Số NCC xác nhận lệch số TGS tính — ghi lý do chênh.'); return; }
    if (che === 'nhap' && canNcc && !ncc) { setLoi('Chính sách áp mọi nhà cung cấp — chọn nhà cung cấp thực hiện.'); return; }
    if (che === 'nhap' && canCn && !cn) { setLoi('Chính sách áp toàn hệ thống — chọn chi nhánh ghi nhận.'); return; }
    setBusy(true); setLoi('');
    try {
      const kt = ktOf(p); const thucHien = { ...th, tgs: che === 'nhap' ? tinh : Number(cu.tgs ?? d.doc?.amount ?? tinh), ...(info.basis === 'shop' ? { tyLe: tyLeTrungBay(Number(th.diem ?? 0), Number(th.tyLeSl ?? 0), Boolean(r.scoring), Boolean(th.dat)) } : {}) };
      const amount = che === 'doi-chieu' ? (xn ?? tinh) : tinh;
      const base = d.doc ?? { id: `new-${Date.now()}`, kind: 'rebate', status: 'draft', docNo: '', docDate: today(), branchCode: d.branch || cn, partnerCode: p.scope.partnerCode || ncc, priceIncludesVat: false, lines: [], ...(REBATE_AS_OF_KT[kt] ? { rebateAs: REBATE_AS_OF_KT[kt] } : {}) };
      await purchaseApi.save({ ...base, partnerCode: (base as { partnerCode?: string }).partnerCode || ncc, branchCode: (base as { branchCode?: string }).branchCode || cn, amount, note: `${p.name} — kỳ ${ky}${d.branch ? ` — ${d.branch}` : ''}`,
        rebate: { ...(d.doc?.rebate ?? {}), policyCode: p.code, period: ky, base: d.duKien ?? 0, rate: 0, detail: [`${csOf(p)} · ${info.name}`, d.ghiChu], ...(d.duKien !== null ? { expected: d.duKien } : {}),
          thucHien, ...(che === 'doi-chieu' ? { confirmed: xn ?? tinh, ...(ly.trim() ? { diffReason: ly.trim() } : {}) } : {}) } } as never);
      onDone();
    } catch (e) { setLoi(errorText(e)); } finally { setBusy(false); }
  };
  // CS11: lấy sản lượng bán ra trong kỳ từ báo cáo bán hàng (theo cửa hàng của dòng; nhãn hàng của chính sách; từ khoá / mã hàng của từng mức)
  const [layDang, setLayDang] = useState(false); const [layGhi, setLayGhi] = useState('');
  const layBan = async () => {
    setLayDang(true); setLoi('');
    try {
      const [y, m] = ky.split('-').map(Number); const den = `${ky}-${String(new Date(y!, m!, 0).getDate()).padStart(2, '0')}`;
      const brand = p.scope.brandCode; const moi: R = { ...th }; const ghiChu: string[] = [];
      for (const [i, x] of rates.entries()) {
        const nhomLoc = x.sku ? '' : String(x.nhom ?? ''); const tim = String(x.sku ?? x.tim ?? '').trim() || p.scope.sku || (brand || nhomLoc ? '' : String(x.label ?? '').trim());
        const kq = await api.get<{ rows: { key: string; saleQty: number; returnQty: number }[] }>('/api/v1/reports/sales-summary', { from: `${ky}-01`, to: den, groupBy: brand ? 'brand' : 'month', kind: 'all', scope: 'all', ...(d.branch ? { branchCodes: d.branch } : {}), ...(tim ? { search: tim } : {}), ...(nhomLoc ? { groups: nhomLoc } : {}) });
        const sl = kq.rows.filter((row) => !brand || row.key === brand).reduce((s, row) => s + Number(row.saleQty ?? 0) - Number(row.returnQty ?? 0), 0);
        moi[`sl${i}`] = Math.max(0, Math.round(sl)); ghiChu.push(`${x.label || `Mức ${i + 1}`}: ${Math.round(sl).toLocaleString('vi-VN')}${brand ? ` (nhãn ${brand})` : ''}${nhomLoc ? ` · nhóm ${nhomLoc}` : tim ? ` · mã ${tim}` : ''}`);
      }
      setTh(moi); setLayGhi(`Bán ra ${d.branch || 'toàn hệ thống'} kỳ ${ky} (bán − trả lại): ${ghiChu.join('; ')}`);
    } catch (e) { setLoi(errorText(e)); } finally { setLayDang(false); }
  };
  const so = (k: string, w = 90, max?: number) => <input className="input num" style={{ width: w }} value={th[k] ?? ''} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, '')) || 0; setTh({ ...th, [k]: max ? Math.min(max, n) : n }); }} />;
  const kt0 = info.basis === 'opening';
  const hang = (nhan: string, o: React.ReactNode, sau?: React.ReactNode) => <div className="cs-nh"><span>{nhan}</span><div>{o}{sau && <em>{sau}</em>}</div></div>;
  const tich = (k: string, nhan: React.ReactNode, san = false) => <label key={k} className="cs-tich"><input type="checkbox" disabled={san} title={san ? "Tự đánh dấu theo dữ liệu có sẵn" : undefined} checked={san || Boolean(th[k])} onChange={(e) => setTh({ ...th, [k]: e.target.checked })} /><span>{nhan}</span></label>;
  return <Modal small title={che === 'doi-chieu' ? 'Đối chiếu với nhà cung cấp' : kt0 ? 'Nhà cung cấp đã thực hiện' : 'Kết quả thực hiện'} onClose={onClose}
    footer={<><button className="btn btn-primary" disabled={busy} onClick={() => void ghi()}>Ghi</button><button className="btn" onClick={onClose}>Thoát</button></>}>
    <div className="cs-nkq full">
      <div className="cs-nkq-dau"><b>{p.name}</b><small>{[d.branch ? tenChiNhanh.get(d.branch) ?? d.branch : '', `kỳ ${ky.slice(5)}/${ky.slice(0, 4)}`, d.muc, d.duKien ? `dự kiến ${vnd(d.duKien)} ₫` : ''].filter(Boolean).join(' · ')}</small></div>
      {che === 'nhap' && <>
        {canNcc && hang('Nhà cung cấp *', <PartnerPicker kind="supplier" value={ncc} onChange={setNcc} placeholder="Chính sách áp mọi NCC — chọn NCC thực hiện" />)}
        {canCn && hang('Chi nhánh *', <BranchPicker value={cn} onChange={setCn} activeOnly placeholder="Chi nhánh ghi nhận" />)}
        {info.basis === 'shop' && (r.scoring ? <>{hang('Điểm trưng bày', so('diem', 90, 100), '/ 100')}{hang('Số lượng so đăng ký', so('tyLeSl', 90, 200), '%')}</> : tich('dat', 'Đạt điều kiện'))}
        {info.basis === 'shop' && hang('Ảnh đã nộp NCC', so('anh', 90, 3), `/ 3, hạn ngày ${r.photoDueDay ?? 20}`)}
        {info.basis !== 'shop' && rates.length > 0 && <>{rates.map((x, i) => <div key={i}>{hang(x.label || `Mức ${i + 1}`, so(`sl${i}`, 110), `${x.unit ?? ''} × ${vnd(x.rate)} ₫`)}</div>)}
          <div className="cstm-lay"><button className="btn btn-sm" disabled={layDang} title={layDang ? "Đang lấy số bán ra…" : undefined} onClick={() => void layBan()}>{layDang ? 'Đang lấy…' : 'Lấy số bán ra trong kỳ'}</button>{layGhi && <span className="muted">{layGhi}</span>}</div></>}
        {kt0 && (items.length ? items.map((x, i) => { const tuNhan = Boolean(x.sku && d.don?.skuNhan.has(x.sku)); return tich(`q${i}`, <>{x.name}{x.sku && x.qty ? ` · ${x.qty} ${x.unit ?? ''}` : x.promised ? ` · ${x.promised}` : ''}{tuNhan && <em> đã nhận theo đơn đặt</em>}</>, tuNhan); }) : <div className="muted">Chính sách chưa khai quyền lợi. Mở chính sách, bấm Sửa để thêm.</div>)}
        {info.basis !== 'shop' && !kt0 && !rates.length && hang('Số tiền được hưởng', <OTien value={tien} onChange={(v) => setTien(v ?? 0)} />)}
        {hang('Ghi chú', <input className="input" value={th.ghiChu ?? ''} onChange={(e) => setTh({ ...th, ghiChu: e.target.value })} />)}
        {!kt0 && <div className="cs-nkq-kq">Được hưởng <b>{vnd(tinh)} ₫</b>{info.basis === 'shop' && r.scoring ? <small>{tyLeTrungBay(Number(th.diem ?? 0), Number(th.tyLeSl ?? 0), true)}% mức đăng ký</small> : null}</div>}
      </>}
      {che === 'doi-chieu' && <>
        {hang('TGS tính', <b>{vnd(Number(cu.tgs ?? d.doc?.amount ?? tinh))} ₫</b>)}
        {hang('NCC xác nhận', <OTien value={xn} onChange={setXn} />)}
        {ch !== null && hang('Chênh lệch', <b className={ch ? 'cstm-do' : 'mh-ok'}>{vnd(ch)} ₫</b>)}
        {ch ? hang('Lý do chênh *', <input className="input" value={ly} onChange={(e) => setLy(e.target.value)} />) : null}
        <div className="muted">Ghi sổ theo số NCC xác nhận.</div>
      </>}
      {loi && <div className="alert alert-bad">{loi}</div>}
    </div>
  </Modal>;
}

/** Hàng chờ phê duyệt: bước đang chờ, vai trò duyệt. */
export function ChoDuyet({ policies, onOpen }: { policies: Policy[]; onOpen: (p: Policy) => void }) {
  const names = useNames();
  const buoc = (p: Policy) => cacBuocDuyet(p)[duyetOf(p).buoc];
  const cols: Column<Policy>[] = [
    { key: 'code', header: 'Mã', width: 150, render: (p) => <Link className="cstm-ma" to={duongChiTietCs(p)}>{p.code}</Link> },
    { key: 'name', header: 'Tên chính sách', width: 300 },
    { key: 'ncc', header: 'Nhà cung cấp', width: 200, value: (p) => (p.scope.partnerCode ? names.partnerName(p.scope.partnerCode) || p.scope.partnerCode : 'Mọi NCC') },
    { key: 'loai', header: 'Loại', width: 140, value: loaiText },
    { key: 'hd', header: 'Hợp đồng', width: 120, value: (p) => p.scope.contractCode ?? '', hidden: true },
    { key: 'dk', header: 'Dự kiến (₫)', type: 'money', sum: true, width: 125, value: (p) => Number(((p.rule as R).estimate as R | undefined)?.value ?? 0) || null },
    { key: 'cho', header: 'Đang chờ', width: 170, value: (p) => buoc(p)?.vaiTro ?? '' },
    { key: 'b', header: 'Bước', width: 70, value: (p) => `${duyetOf(p).buoc + 1}/${cacBuocDuyet(p).length}` },
    { key: 'nguoi', header: 'Người lập', width: 130, value: (p) => p.createdBy ?? '', hidden: true },
    { key: 'nut', header: 'Chức năng', width: 110, ghim: 'phai', noExport: true, noFilter: true, noSort: true, render: (p) => <button className="btn btn-sm btn-primary" onClick={() => onOpen(p)}>Xem, duyệt</button> },
  ];
  return <DataGrid rows={policies.filter((p) => p.docStatus === 'pending')} columns={cols} rowKey={(p) => p.id} storageKey="mh04.cho-duyet" exportName="chinh-sach-cho-duyet" exportTitle="CHÍNH SÁCH CHỜ PHÊ DUYỆT" onRowDoubleClick={onOpen} emptyText="Không có chính sách nào chờ duyệt." maxHeight="max(340px, calc(100vh - 250px))" />;
}

/** CS13 Vận chuyển: phiếu nhập trong kỳ của NCC; phiếu dưới ngưỡng mình chịu cước → lập chứng từ chi phí mua hàng (nháp) phân bổ vào giá nhập các phiếu đó. */
function PhanBoCuoc({ d, ky, onClose, onDone }: { d: Dong; ky: string; onClose: () => void; onDone: () => void }) {
  const names = useNames(); const p = d.p; const r = p.rule as R;
  const mdQ = useQuery({ queryKey: ['posting-purposes'], staleTime: 60_000, queryFn: () => api.get<{ code: string; direction: string; isActive: boolean; toStock?: boolean; followUp?: string | null }[]>('/api/v1/posting/purposes') });
  const mdChiPhi = (mdQ.data ?? []).filter((m) => m.direction === 'purchase' && m.isActive && m.toStock === false && (!m.followUp || m.followUp === 'none')).map((m) => m.code);
  const ds = d.phieu ?? [];
  const [tich, setTich] = useState<string[]>(ds.filter((x) => !x.dat && x.doc.status === 'approved').map((x) => x.doc.id));
  const [tien, setTien] = useState(0); const [nccDv, setNccDv] = useState('');
  const [basis, setBasis] = useState<'qty' | 'value'>('qty');
  const [loi, setLoi] = useState(''); const [dang, setDang] = useState(false); const [moiLap, setMoiLap] = useState<StoredDoc | null>(null);
  const slChon = ds.filter((x) => tich.includes(x.doc.id)).reduce((s, x) => s + x.sl, 0);
  const lap = async () => {
    if (!tich.length) { setLoi('Tích ít nhất một phiếu nhập mình chịu cước.'); return; }
    if (!tien) { setLoi('Nhập số tiền cước (chưa thuế).'); return; }
    if (!nccDv) { setLoi('Chọn đơn vị vận chuyển (nhà xe) xuất hoá đơn cước.'); return; }
    if (!mdChiPhi.length) { setLoi('Chưa có mục đích mua "Mua dịch vụ, chi phí" đang dùng — khai ở Mục đích mua vào.'); return; }
    setDang(true); setLoi('');
    try {
      const dau = ds.find((x) => x.doc.id === tich[0])!.doc;
      const s = await purchaseApi.save({ id: `new-${Date.now()}`, kind: 'receipt', status: 'draft', docNo: '', docDate: today(), branchCode: dau.branchCode, partnerCode: nccDv,
        priceIncludesVat: false, purposeCode: mdChiPhi[0], phanBoVao: tich, basis, note: `Cước vận chuyển mình chịu — ${p.code} kỳ ${ky} (${tich.length} phiếu nhập dưới ngưỡng ${r.threshold ?? 0} ${r.unit ?? 'Thùng'})`,
        lines: [{ ...dongDichVuMoi('dv1'), name: 'Cước vận chuyển', price: tien }] } as never);
      setMoiLap(s as StoredDoc); onDone();
    } catch (e) { setLoi(errorText(e)); } finally { setDang(false); }
  };
  const dmy = (x: string) => x.split('-').reverse().join('/');
  return <Modal title={`Phân bổ cước vận chuyển — ${p.code} · ${names.partnerName(p.scope.partnerCode ?? '')} · kỳ ${ky}`} onClose={onClose}
    footer={<>{!moiLap && <button className="btn btn-primary" disabled={dang} title={dang ? "Đang lập chứng từ…" : undefined} onClick={() => void lap()}>Lập chứng từ chi phí cước</button>}<button className="btn" onClick={onClose}>Thoát</button></>}>
    <div className="cstm-nkq">
      <div className="muted">Điều kiện: đơn ≥ <b>{r.threshold ?? 0} {r.unit ?? 'Thùng'}</b> thì NCC chịu cước. Phiếu dưới ngưỡng mình chịu — cước cộng vào giá nhập các phiếu đó.</div>
      <table /* vf-ngoai-le: lưới theo dõi nhiều tầng tiêu đề theo mẫu */ className="cstm-luoi cstm-gon" style={{ width: '100%' }}>
        <thead><tr><th className="c" style={{ width: 34 }} /><th>Phiếu nhập</th><th>Ngày</th><th>Chi nhánh</th><th className="r">Số lượng</th><th>Cước</th></tr></thead>
        <tbody>{ds.map((x) => { const ghi = x.doc.status === 'approved'; return <tr key={x.doc.id}>
          <td className="c"><input type="checkbox" disabled={!ghi || Boolean(moiLap)} title={ghi ? '' : 'Ghi sổ phiếu nhập trước rồi mới phân bổ chi phí'} checked={tich.includes(x.doc.id)} onChange={(e) => setTich(e.target.checked ? [...tich, x.doc.id] : tich.filter((i) => i !== x.doc.id))} /></td>
          <td><Link className="cstm-link" to={`/mua-hang/tong-hop?mo=${x.doc.id}`}>{x.doc.docNo || 'Nháp'}</Link>{!ghi && <span className="muted"> · chưa ghi sổ</span>}</td>
          <td>{dmy(x.doc.docDate)}</td><td>{x.doc.branchCode}</td><td className="r">{x.sl.toLocaleString('vi-VN')}</td>
          <td>{x.dat ? <span className="cstm-b cstm-b-chot">NCC chịu</span> : <span className="cstm-b cstm-b-chua">Mình chịu</span>}</td></tr>; })}</tbody>
      </table>
      {(d.chiPhi ?? []).length > 0 && <div>Đã lập: {(d.chiPhi ?? []).map((c) => <Link key={c.id} className="cstm-link" style={{ marginRight: 10 }} to={`/mua-hang/tong-hop?mo=${c.id}`}>{c.docNo || 'Nháp'} · {vnd(Number(c.totals?.beforeTax ?? c.amount ?? 0))} đ</Link>)}</div>}
      {!moiLap ? <>
        <label>Tiền cước (chưa thuế) <OTien value={tien || undefined} onChange={(v) => setTien(v ?? 0)} placeholder="vd 1,2tr" /></label>
        <label>Đơn vị vận chuyển <span style={{ display: 'inline-block', minWidth: 260 }}><PartnerPicker kind="supplier" value={nccDv} onChange={setNccDv} placeholder="Chọn nhà xe / đơn vị xuất hoá đơn cước" /></span></label>
        <label>Chia theo <span className="chon-tim" style={{ display: 'inline-block', width: 160 }}><ChonTim className="input" value={basis} onChange={(e) => setBasis(e.target.value as 'qty' | 'value')}><option value="qty">Số lượng</option><option value="value">Giá trị</option></ChonTim></span></label>
        <div className="cstm-nkq-kq">{tich.length} phiếu · {slChon.toLocaleString('vi-VN')} {r.unit ?? 'Thùng'}{tien && slChon && basis === 'qty' ? ` · ≈ ${vnd(tien / slChon)} đ / ${r.unit ?? 'Thùng'}` : ''}</div>
        <div className="muted">Lập ra chứng từ Mua dịch vụ, chi phí ở trạng thái Nháp — mở ra chọn mã dịch vụ cước, số hoá đơn rồi Ghi sổ ở Chứng từ mua hàng.</div>
      </> : <div className="mh-ok">Đã lập chứng từ chi phí cước nháp — <Link className="cstm-link" to={`/mua-hang/tong-hop?mo=${moiLap.id}`}>mở để kiểm và Ghi sổ</Link>.</div>}
      {loi && <div className="alert alert-bad">{loi}</div>}
    </div>
  </Modal>;
}
