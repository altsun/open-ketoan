// [2026-12-16 Nguyễn Văn Thủy] CSTM — thẻ BÁO CÁO của MH04: một bảng, đổi cách gom (NCC · loại · hợp đồng · cách hạch toán · từng chính sách),
//   lọc trong / ngoài hợp đồng; bảng chung nên có Xuất Excel, chọn cột, lọc từng cột. Thay bốn thẻ tổng hợp cũ (đóng góp)
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CS_INFO, KT_NAME, csOf, ktOf, type CsCode, type KtCode, type Policy } from '@bizcity/mua-hang-domain';
import { DataGrid, type Column } from '@/components/DataGrid';
import { purchaseApi, useNames } from '../du-lieu';
import { duongChiTietCs } from './NutThemCs';
import { mucHoTro, type GiaTri } from './gia-tri';
import { TEN_TRANG_THAI, type TrangThaiCs } from './trang-thai';
import { hieuLuc, loaiText } from './loai-text';

export type KieuBc = 'ncc' | 'loai' | 'hop-dong' | 'kt' | 'tung';
export const KIEU_BC: [KieuBc, string][] = [['ncc', 'Nhà cung cấp'], ['loai', 'Loại chính sách'], ['hop-dong', 'Hợp đồng'], ['kt', 'Cách hạch toán'], ['tung', 'Từng chính sách']];
export type Nguon = '' | 'trong' | 'ngoai';
/** Cột chữ dài (className cs-cat) không tự vẽ ô: cắt gọn, rê chuột hiện đủ. */
export const catGon = <T,>(cols: Column<T>[]): Column<T>[] => cols.map((c) => (c.className?.startsWith('cs-cat') && !c.render ? { ...c, render: (r: T) => { const v = String((c.value ? c.value(r) : (r as Record<string, unknown>)[c.key]) ?? ''); return <span title={v}>{v}</span>; } } : c));
export const NGUON: [Nguon, string][] = [['', 'Tất cả'], ['trong', 'Trong HĐ'], ['ngoai', 'Ngoài HĐ']];
export const dungNguon = (p: Policy, n: Nguon) => !n || (n === 'trong') === Boolean(p.scope.contractCode);

type Gi = (p: Policy) => GiaTri; type St = (p: Policy) => TrangThaiCs;
interface Gom { k: string; ten: string; phu: string; n: number; dang: number; het: number; duKien: number; thieu: number; nhap: number; daHT: number; conLai: number }
const nhapCua = (v: GiaTri) => v.chungTu.filter((c) => !c.posted).reduce((s, c) => s + c.amount, 0);
const CAO = 'max(320px, calc(100vh - 330px))';

/** Bảng gom theo một tiêu chí — dùng cho thẻ Báo cáo. */
export function BangGom({ rows, kieu, g, st, onPick }: { rows: Policy[]; kieu: Exclude<KieuBc, 'tung'> | 'nhom'; g: Gi; st: St; onPick: (k: string) => void }) {
  const names = useNames();
  const hd = useQuery({ queryKey: ['mua-hang', 'contracts', ''], queryFn: () => purchaseApi.contracts(), staleTime: 60_000, enabled: kieu === 'hop-dong' }).data;
  const ds = useMemo(() => {
    const khoa = (p: Policy) => (kieu === 'ncc' ? p.scope.partnerCode ?? '' : kieu === 'loai' ? csOf(p) : kieu === 'nhom' ? CS_INFO[csOf(p)].group : kieu === 'hop-dong' ? p.scope.contractCode ?? '' : ktOf(p));
    const m = new Map<string, Policy[]>(); for (const p of rows) m.set(khoa(p), [...(m.get(khoa(p)) ?? []), p]);
    return [...m].map(([k, ps]): Gom => {
      const v = ps.map(g); const c = hd?.find((x) => x.code === k);
      const ten = kieu === 'ncc' ? (k ? names.partnerName(k) || k : 'Mọi nhà cung cấp') : kieu === 'loai' ? CS_INFO[k as CsCode].name : kieu === 'hop-dong' ? (k ? `${k}${c?.name ? ` · ${c.name}` : ''}` : 'Ngoài hợp đồng') : kieu === 'kt' ? KT_NAME[k as KtCode] : k;
      return { k, ten, phu: kieu === 'hop-dong' ? (k ? c?.partnerName ?? names.partnerName(ps[0]!.scope.partnerCode ?? '') : '') : kieu === 'loai' ? CS_INFO[k as CsCode].group : k,
        n: ps.length, dang: ps.filter((p) => st(p) === 'active').length, het: ps.filter((p) => st(p) === 'expired').length, duKien: v.reduce((s, x) => s + (x.duKien ?? 0), 0), thieu: v.filter((x) => x.duKien === null).length,
        nhap: v.reduce((s, x) => s + nhapCua(x), 0), daHT: v.reduce((s, x) => s + x.daHachToan, 0), conLai: v.reduce((s, x) => s + Math.max(0, x.conLai ?? 0), 0) };
    }).sort((a, b) => b.duKien - a.duKien || b.n - a.n);
  }, [rows, kieu, hd, names]); // eslint-disable-line react-hooks/exhaustive-deps
  const dau = { ncc: 'Nhà cung cấp', loai: 'Loại chính sách', nhom: 'Nhóm chính sách', 'hop-dong': 'Hợp đồng', kt: 'Cách hạch toán' }[kieu];
  const cols: Column<Gom>[] = [
    { key: 'ten', header: dau, width: 320, render: (x) => <button className="cstm-ma" title="Xem các chính sách" onClick={() => onPick(x.k)}>{x.ten}</button> },
    { key: 'phu', header: kieu === 'hop-dong' ? 'Nhà cung cấp' : kieu === 'loai' ? 'Nhóm' : 'Mã', width: 170, hidden: kieu !== 'hop-dong' },
    { key: 'n', header: 'Chính sách', type: 'number', sum: true, width: 95 },
    { key: 'dang', header: 'Đang hiệu lực', type: 'number', sum: true, width: 110 },
    { key: 'het', header: 'Đã hết hiệu lực', type: 'number', sum: true, width: 115, hidden: true },
    { key: 'duKien', header: 'Dự kiến (₫)', type: 'money', sum: true, width: 135 },
    { key: 'nhap', header: 'Chờ ghi sổ (₫)', type: 'money', sum: true, width: 125 },
    { key: 'daHT', header: 'Đã hạch toán (₫)', type: 'money', sum: true, width: 140 },
    { key: 'conLai', header: 'Còn phải trả (₫)', type: 'money', sum: true, width: 140 },
    { key: 'pt', header: 'Tiến độ (%)', type: 'number', width: 130, value: (x) => (x.duKien ? Math.round((x.daHT / x.duKien) * 100) : null), render: (x) => (x.duKien ? <TienDo v={(x.daHT / x.duKien) * 100} /> : null) },
    { key: 'thieu', header: 'Chưa ước tính', type: 'number', sum: true, width: 110, hidden: true },
  ];
  return <DataGrid key={kieu} rows={ds} columns={cols} rowKey={(x) => x.k || '-'} storageKey={`mh04.bc.${kieu}`} exportName={`chinh-sach-theo-${kieu}`} exportTitle={`TỔNG HỢP CHÍNH SÁCH THEO ${dau.toUpperCase()}`}
    onRowDoubleClick={(x) => onPick(x.k)} emptyText="Không có chính sách khớp điều kiện." maxHeight={CAO} />;
}
export const TienDo = ({ v }: { v: number }) => <span className="cs-td"><i><b style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></i>{Math.round(v)}%</span>;

function BangTung({ rows, g, st }: { rows: Policy[]; g: Gi; st: St }) {
  const names = useNames(); const navigate = useNavigate();
  const tinhTrang = (p: Policy) => { const v = g(p); const kt = ktOf(p); return kt === 'KT00' ? 'Chưa phân loại' : kt === 'KT07' ? 'Chỉ theo dõi' : nhapCua(v) ? 'Chờ ghi sổ' : v.conLai !== null && v.conLai <= 0 ? 'Đã đủ' : v.duKien === null ? 'Chưa ước tính' : 'Chờ chứng từ'; };
  const cols: Column<Policy>[] = [
    { key: 'code', header: 'Mã', width: 150, render: (p) => <Link className="cstm-ma" to={duongChiTietCs(p)}>{p.code}</Link> },
    { key: 'name', header: 'Tên chính sách', width: 260 },
    { key: 'ncc', header: 'Nhà cung cấp', width: 190, value: (p) => (p.scope.partnerCode ? names.partnerName(p.scope.partnerCode) : 'Mọi NCC') },
    { key: 'loai', header: 'Loại', width: 150, value: loaiText },
    { key: 'hd', header: 'Hợp đồng', width: 120, value: (p) => p.scope.contractCode ?? '' },
    { key: 'muc', header: 'Mức hưởng', width: 110, value: mucHoTro, hidden: true },
    { key: 'hl', header: 'Hiệu lực', width: 170, value: hieuLuc, hidden: true },
    { key: 'st', header: 'Trạng thái', width: 120, value: (p) => TEN_TRANG_THAI[st(p)], hidden: true },
    { key: 'dk', header: 'Dự kiến (₫)', type: 'money', sum: true, width: 125, value: (p) => g(p).duKien },
    { key: 'nhap', header: 'Chờ ghi sổ (₫)', type: 'money', sum: true, width: 120, value: (p) => nhapCua(g(p)) },
    { key: 'ht', header: 'Đã hạch toán (₫)', type: 'money', sum: true, width: 130, value: (p) => g(p).daHachToan },
    { key: 'cl', header: 'Còn phải trả (₫)', type: 'money', sum: true, width: 130, value: (p) => g(p).conLai },
    { key: 'tt', header: 'Tình trạng', width: 120, value: tinhTrang },
  ];
  return <DataGrid rows={rows} columns={cols} rowKey={(p) => p.id} storageKey="mh04.bc.tung" exportName="doi-chieu-chinh-sach" exportTitle="ĐỐI CHIẾU DỰ KIẾN VÀ ĐÃ HẠCH TOÁN THEO CHÍNH SÁCH"
    onRowDoubleClick={(p) => navigate(duongChiTietCs(p))} emptyText="Không có chính sách khớp điều kiện." maxHeight={CAO} />;
}

const KHAC: [string, string][] = [['/mua-hang/chi-tiet-chinh-sach', 'Từng dòng ưu đãi'], ['/mua-hang/chinh-sach-theo-hop-dong', 'Theo hợp đồng'], ['/mua-hang/thuc-hien-chinh-sach', 'Tình hình thực hiện'], ['/mua-hang/so-sanh-chinh-sach', 'So sánh chính sách']];
export function BaoCaoThe({ rows, g, st, kieu, setKieu, nguon, setNguon, onPick }: { rows: Policy[]; g: Gi; st: St; kieu: KieuBc; setKieu: (k: KieuBc) => void; nguon: Nguon; setNguon: (n: Nguon) => void; onPick: (kieu: KieuBc, k: string) => void }) {
  const ds = useMemo(() => rows.filter((p) => dungNguon(p, nguon) && !['draft', 'pending', 'rejected'].includes(st(p))), [rows, nguon]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div className="cs-thanh-loc">
      <span className="nhan">Xem theo</span><Doan ds={KIEU_BC} chon={kieu} onChon={setKieu} />
      <Doan ds={NGUON} chon={nguon} onChon={setNguon} />
    </div>
    {kieu === 'tung' ? <BangTung rows={ds} g={g} st={st} /> : <BangGom rows={ds} kieu={kieu} g={g} st={st} onPick={(k) => onPick(kieu, k)} />}
    <div className="cs-bc-khac"><button type="button" className="btn btn-sm" onClick={() => window.print()}>In</button> Báo cáo khác: {KHAC.map(([to, l], i) => <span key={to}>{i ? ' · ' : ''}<Link to={to}>{l}</Link></span>)}</div>
  </>;
}

/** Nút phân đoạn chọn một (có thể kèm số đếm). */
export function Doan<T extends string>({ ds, chon, onChon }: { ds: readonly (readonly [T, string, number?])[]; chon: T; onChon: (v: T) => void }) {
  return <div className="cs-doan" role="tablist">{ds.map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={k === chon} className={k === chon ? 'on' : ''} onClick={() => onChon(k)}>{l}{n !== undefined && <span>{n}</span>}</button>)}</div>;
}
