// [2026-12-21 07:30 PM Võ Hoàng] NGHIEM-THU — NT-KHO-018: màn Nhập tồn khởi đầu (TI17) — đọc tệp 8 cột, chọn ĐVT / kho / ngày / bảng giá, quyết cặp trùng tên, ghi qua API Core (đóng góp)
/**
 * TI17 — NHẬP TỒN KHỞI ĐẦU từ tệp tồn bán lẻ 8 cột, một lần, giữ mã nguồn (phiếu NT-KHO-018).
 * Bước: đọc tệp → chọn ngày cân tồn, kho, bảng giá, ĐVT theo nhóm / từng dòng, quyết cặp trùng tên → xác nhận → ghi:
 *   1. nhóm hàng (PUT /api/v1/item-classes/:kind/:code, kind = group, ?new=1)
 *   2. mặt hàng + giá bán (POST /api/v1/catalog/import, lô 100; lô lỗi thì thử từng mặt hàng để chỉ ra mã lỗi)
 *   3. phiếu cân tồn (POST /api/v1/stock/init/reconcile/import, không cân mã ngoài tệp về 0)
 *   4. (nút riêng, quyền khoá kỳ) giá vốn đầu kỳ tháng kế tiếp (POST /api/v1/inventory/costing, imported).
 * Nhập lại cả tệp: mặt hàng đã có được cập nhật, cân tồn chỉ ghi phần chênh — không sinh thêm mặt hàng hay chênh lệch.
 */
import { useMemo, useState } from 'react';
import { BangDong, DataGrid, ErrorBox, Field, KpiCards, Modal, NgayInput, NhapExcel, PageHeader, ThanhDanhSach, errorText, useApi, useQuery, useQueryClient, useT, type CotDong, type GridColumn, type ImportKind } from '@ketoan/ui-kit';
import { COT_TEP, TEN_TOI_DA, theoLo, chuanHoa, docDong, dungCay, khoaNhom, kyGiaVon, lapKeHoach, loiDong, timCapGop, type CapGop, type DongNhap, type DongTep, type Dich, type HangGhi } from '../lib/nhap-ton';

interface Kho { code: string; name: string; branchCode: string; isActive: boolean }
interface BangGia { code: string; name: string; isAuto?: boolean; isActive?: boolean }
interface Dvt { name: string; isActive: boolean }
interface Nhom { code: string; name: string; parentCode: string | null; skuCode?: string | null; role?: string | null }
interface KetQua { nhom: number; hang: number; loiHang: string[]; phieuTon: number; loi: string | null }

const KHONG_GIA = '-';

export function NhapTonPage() {
  const api = useApi();
  const { t } = useT();
  const qc = useQueryClient();
  const T = (k: string, p?: Record<string, string | number>) => t(`nhap-ton-khoi-dau:${k}`, p);
  const [dongs, setDongs] = useState<DongNhap[]>([]);
  const [caps, setCaps] = useState<CapGop[]>([]);
  const [doc, setDoc] = useState(false);
  const [ngay, setNgay] = useState('');
  const [khoHang, setKhoHang] = useState('');
  const [khoCcdc, setKhoCcdc] = useState('');
  const [bangGia, setBangGia] = useState('');
  const [hoi, setHoi] = useState(false);
  const [dang, setDang] = useState('');
  const [kq, setKq] = useState<KetQua | null>(null);
  const [kqGiaVon, setKqGiaVon] = useState<string | null>(null);

  const quyTac = useQuery({ queryKey: ['catalog-code-rule'], queryFn: () => api.get<{ rule: 'segmented' | 'free' }>('/api/v1/catalog/code-rule') });
  const khoQ = useQuery({ queryKey: ['nhap-ton-khoi-dau', 'kho'], queryFn: () => api.get<Kho[]>('/api/v1/warehouses') });
  const giaQ = useQuery({ queryKey: ['nhap-ton-khoi-dau', 'bang-gia'], queryFn: () => api.get<BangGia[]>('/api/v1/catalog/price-lists') });
  const dvtQ = useQuery({ queryKey: ['nhap-ton-khoi-dau', 'dvt'], queryFn: () => api.get<Dvt[]>('/api/v1/unit-names') });
  const nhomQ = useQuery({ queryKey: ['nhap-ton-khoi-dau', 'nhom'], queryFn: () => api.get<Nhom[]>('/api/v1/item-classes/group') });

  const dvts = useMemo(() => (dvtQ.data ?? []).filter((d) => d.isActive).map((d) => d.name).sort((a, b) => a.localeCompare(b, 'vi')), [dvtQ.data]);
  const khos = useMemo(() => (khoQ.data ?? []).filter((k) => k.isActive), [khoQ.data]);
  const bangs = useMemo(() => (giaQ.data ?? []).filter((b) => !b.isAuto && b.isActive !== false), [giaQ.data]);
  const cay = useMemo(() => dungCay(dongs, nhomQ.data ?? []), [dongs, nhomQ.data]);
  const kh = useMemo(() => lapKeHoach(dongs, caps, cay, { hang: khoHang, ccdc: khoCcdc || khoHang }), [dongs, caps, cay, khoHang, khoCcdc]);
  const chan = [...kh.chan, ...cay.loi, ...(ngay ? [] : ['thieu_ngay']), ...(bangGia ? [] : ['thieu_bang_gia'])];
  const nhomDs = useMemo(() => {
    const m = new Map<string, { khoa: string; ten: string; dich: Dich; n: number; chuaDvt: number }>();
    for (const d of dongs) {
      if (d.dich === 'khong') continue;
      const k = khoaNhom(d);
      const x = m.get(k) ?? { khoa: k, ten: d.dich === 'ccdc' ? `${T('ccdc')} › ${d.nhom}` : `${d.loai} › ${d.nhom}`, dich: d.dich, n: 0, chuaDvt: 0 };
      x.n++; if (!d.dvt) x.chuaDvt++;
      m.set(k, x);
    }
    return [...m.values()];
  }, [dongs]); // eslint-disable-line react-hooks/exhaustive-deps

  const sua = (ma: string, p: Partial<DongNhap>) => { setKq(null); setDongs((ds) => ds.map((d) => (d.ma === ma ? { ...d, ...p } : d))); };
  const dvtNhom = (khoa: string, dvt: string) => { setKq(null); setDongs((ds) => ds.map((d) => (khoaNhom(d) === khoa ? { ...d, dvt } : d))); };
  const suaCap = (nho: string, p: Partial<CapGop>) => { setKq(null); setCaps((cs) => cs.map((c) => (c.nho === nho ? { ...c, ...p } : c))); };

  // Bước đọc tệp: trình nhập Excel của khung ghép cột, gửi dòng (kèm _row); "Ghi" ở trình nhập chỉ đưa dòng vào màn này, chưa ghi gì vào sổ.
  const loaiTep: ImportKind = {
    id: 'nhap-ton-khoi-dau', title: T('doc.title'), desc: T('doc.desc'), keyField: 'ma', modes: false, ghiChuNhap: T('doc.note'),
    fields: COT_TEP.map((c) => ({ key: c.key, header: c.header, aliases: [...c.aliases], required: c.key === 'ma' || c.key === 'ten' || c.key === 'ton' })),
    invalidate: [],
    run: async (rows, { dryRun }) => {
      const doc1 = rows.map((r) => ({ r, d: docDong(r as Partial<Record<string, string>>, Number(r._row) || 0) })).filter((x): x is { r: Record<string, string>; d: DongTep } => x.d !== null);
      const seen = new Map<string, number>();
      const out = doc1.map(({ d }) => {
        const errors = loiDong(d).map((e) => T(`loi.${e}`));
        if (d.ma && seen.has(d.ma)) errors.push(T('loi.trung_ma', { row: seen.get(d.ma)! }));
        else if (d.ma) seen.set(d.ma, d.row);
        return { row: d.row, key: d.ma, action: errors.length ? ('error' as const) : ('create' as const), errors, values: { ma: d.ma, ten: d.ten, nhom: d.nhom } };
      });
      const tot = doc1.filter((_, i) => !out[i]!.errors.length).map((x) => x.d);
      if (!dryRun) {
        const ds = chuanHoa(tot);
        setDongs(ds); setCaps(timCapGop(ds)); setKq(null); setKqGiaVon(null);
      }
      return { created: tot.length, updated: 0, failed: out.length - tot.length, rows: out };
    },
  };

  const ghi = async () => {
    setHoi(false); setKq(null);
    const r: KetQua = { nhom: 0, hang: 0, loiHang: [], phieuTon: 0, loi: null };
    try {
      setDang(T('dang.nhom'));
      for (const g of cay.tao) {
        await api.put(`/api/v1/item-classes/group/${encodeURIComponent(g.code)}?new=1`, { name: g.name, ...(g.parentCode ? { parentCode: g.parentCode } : {}), ...(g.skuCode ? { skuCode: g.skuCode } : {}) });
        r.nhom++;
      }
      const giaCua = (h: HangGhi) => (bangGia === KHONG_GIA ? [] : kh.gia.filter((g) => g.sku === h.sku).map((g) => ({ sku: g.sku, priceListCode: bangGia, unit: g.unit, price: g.price, isDefaultUnit: g.unit === h.unit })));
      const daGhi = new Set<string>();
      const lo = theoLo(kh.hang);
      for (const [i, phan] of lo.entries()) {
        setDang(T('dang.hang', { i: i + 1, n: lo.length }));
        try {
          await api.post('/api/v1/catalog/import', { products: phan, prices: phan.flatMap(giaCua) });
          phan.forEach((h) => daGhi.add(h.sku));
        } catch {
          // nuot-loi: lô lỗi thì thử từng mặt hàng để chỉ ra đúng mã lỗi; lỗi của từng mã hiện ở bảng kết quả
          for (const h of phan) {
            try { await api.post('/api/v1/catalog/import', { products: [h], prices: giaCua(h) }); daGhi.add(h.sku); }
            catch (e) { r.loiHang.push(`${h.sku}: ${errorText(e)}`); }
          }
        }
      }
      r.hang = daGhi.size;
      const ton = kh.ton.filter((x) => daGhi.has(x.sku));
      if (ton.length) {
        setDang(T('dang.ton'));
        const c = await api.post<{ created?: unknown[] }>('/api/v1/stock/init/reconcile/import', { rows: ton, zeroMissing: false, docDate: ngay });
        r.phieuTon = c.created?.length ?? 0;
      }
    } catch (e) {
      r.loi = errorText(e);
    } finally {
      setDang(''); setKq(r);
      void qc.invalidateQueries({ queryKey: ['nhap-ton-khoi-dau', 'nhom'] });
    }
  };

  const ghiGiaVon = async () => {
    setKqGiaVon(null); setDang(T('dang.gia_von'));
    try {
      await api.post('/api/v1/inventory/costing', { period: kyGiaVon(ngay), imported: kh.giaVon });
      setKqGiaVon(T('gia_von.xong', { n: kh.giaVon.length, ky: kyGiaVon(ngay) }));
    } catch (e) { setKqGiaVon(errorText(e)); } finally { setDang(''); }
  };

  const chonDvt = (v: string, on: (x: string) => void, label: string) => (
    <select aria-label={label} value={v} onChange={(e) => on(e.target.value)} style={{ width: '100%' }}>
      <option value="">{T('chon_dvt')}</option>
      {dvts.map((d) => <option key={d} value={d}>{d}</option>)}
    </select>
  );

  const cot: GridColumn<DongNhap>[] = [
    { key: 'row', header: T('col.row'), type: 'number', width: 60 },
    { key: 'ma', header: T('col.ma'), type: 'code', width: 130, bold: true },
    { key: 'tenGhi', header: T('col.ten'), width: 260, title: T('col.ten_title', { n: TEN_TOI_DA }),
      render: (d) => <input aria-label={T('col.ten_of', { ma: d.ma })} value={d.tenGhi} maxLength={TEN_TOI_DA} onChange={(e) => sua(d.ma, { tenGhi: e.target.value })} style={{ width: '100%' }} /> },
    { key: 'nhom', header: T('col.nhom'), width: 170 },
    { key: 'dich', header: T('col.dich'), width: 120, value: (d) => T(`dich.${d.dich}`),
      render: (d) => (
        <select aria-label={T('col.dich_of', { ma: d.ma })} value={d.dich} onChange={(e) => sua(d.ma, { dich: e.target.value as Dich })}>
          {(['hang', 'ccdc', 'khong'] as const).map((x) => <option key={x} value={x}>{T(`dich.${x}`)}</option>)}
        </select>
      ) },
    { key: 'dvt', header: T('col.dvt'), width: 120, render: (d) => chonDvt(d.dvt, (v) => sua(d.ma, { dvt: v }), T('col.dvt_of', { ma: d.ma })) },
    { key: 'ton', header: T('col.ton'), type: 'qty', width: 90 },
    { key: 'tonGhi', header: T('col.ton_ghi'), type: 'qty', width: 90 },
    { key: 'giaVonGhi', header: T('col.gia_von'), type: 'price', width: 110 },
    { key: 'giaBan', header: T('col.gia_ban'), type: 'price', width: 100 },
    { key: 'maVach', header: T('col.ma_vach'), type: 'code', width: 130 },
    { key: 'canhBao', header: T('col.canh_bao'), width: 260, value: (d) => d.canhBao.map((c) => T(`canh_bao.${c}`)).join('; ') },
  ];

  const cotNhom: CotDong<(typeof nhomDs)[number]>[] = [
    { key: 'ten', ten: T('nhom.col.ten'), rong: 260, o: (g) => g.ten },
    { key: 'n', ten: T('nhom.col.n'), so: true, rong: 80, o: (g) => g.n },
    { key: 'chua', ten: T('nhom.col.chua'), so: true, rong: 110, o: (g) => g.chuaDvt },
    { key: 'dvt', ten: T('nhom.col.dvt'), rong: 160, o: (g) => chonDvt('', (v) => v && dvtNhom(g.khoa, v), T('nhom.dvt_of', { ten: g.ten })) },
  ];
  const dongCua = (ma: string) => dongs.find((d) => d.ma === ma);
  const cotCap: CotDong<CapGop>[] = [
    { key: 'ten', ten: T('cap.col.ten'), rong: 220, o: (c) => dongCua(c.nho)?.ten },
    { key: 'nho', ten: T('cap.col.nho'), rong: 170, o: (c) => `${c.nho} · ${dongCua(c.nho)?.giaBan ?? '—'}` },
    { key: 'lon', ten: T('cap.col.lon'), rong: 170, o: (c) => `${c.lon} · ${dongCua(c.lon)?.giaBan ?? '—'}` },
    { key: 'tiLe', ten: T('cap.col.ti_le'), so: true, rong: 100,
      o: (c) => <input type="number" min={2} step={1} aria-label={T('cap.ti_le_of', { ma: c.nho })} placeholder={c.tiLeGoiY ? String(c.tiLeGoiY) : ''} value={c.tiLe ?? ''} onChange={(e) => suaCap(c.nho, { tiLe: e.target.value ? Number(e.target.value) : null })} style={{ width: 80 }} /> },
    { key: 'dvtLon', ten: T('cap.col.dvt_lon'), rong: 140, o: (c) => chonDvt(c.dvtLon, (v) => suaCap(c.nho, { dvtLon: v }), T('cap.dvt_of', { ma: c.nho })) },
    { key: 'quyet', ten: T('cap.col.quyet'), rong: 150,
      o: (c) => (
        <select aria-label={T('cap.quyet_of', { ma: c.nho })} value={c.trangThai} onChange={(e) => suaCap(c.nho, { trangThai: e.target.value as CapGop['trangThai'], ...(e.target.value === 'gop' && !c.tiLe && c.tiLeGoiY ? { tiLe: c.tiLeGoiY } : {}) })}>
          <option value="cho">{T('cap.cho')}</option><option value="gop">{T('cap.gop')}</option><option value="tach">{T('cap.tach')}</option>
        </select>
      ) },
  ];

  const soCanhBao = dongs.filter((d) => d.canhBao.length).length;
  const ten = (k: string) => k.split(':')[0]!;
  return (
    <div className="page">
      <PageHeader title={T('title')} code="TI17" subtitle={T('subtitle')} helpKey="nhap-ton-khoi-dau" />
      {/* [2026-12-21 09:30 PM Võ Hoàng] NGHIEM-THU — NT-KHO-018: nút đọc tệp nằm trên thanh danh sách khuôn MH11 — thanh đầu trang bị ẩn khi thẻ khác có thanh thay đầu trang (khung.css) (đóng góp) */}
      <ThanhDanhSach huongDan="nhap-ton-khoi-dau" nhapExcel={dang ? undefined : () => setDoc(true)}
        lamMoi={() => { void khoQ.refetch(); void giaQ.refetch(); void dvtQ.refetch(); void nhomQ.refetch(); void quyTac.refetch(); }} />
      {quyTac.data?.rule === 'segmented' && <div className="alert alert-warn">{T('quy_tac.segmented')} <a href="/he-thong/cau-hinh">{T('quy_tac.link')}</a></div>}
      {doc && <NhapExcel loai={loaiTep} onClose={() => setDoc(false)} />}
      {!dongs.length ? <div className="card muted">{T('trong')}</div> : (
        <>
          <KpiCards items={[
            { key: 'dong', label: T('kpi.dong'), value: dongs.length },
            { key: 'nhom', label: T('kpi.nhom_moi'), value: cay.tao.length, tone: 'info' },
            { key: 'cap', label: T('kpi.cap_cho'), value: caps.filter((c) => c.trangThai === 'cho').length, tone: 'warn' },
            { key: 'canh', label: T('kpi.canh_bao'), value: soCanhBao, tone: soCanhBao ? 'warn' : 'ok' },
            { key: 'gt', label: T('kpi.gia_tri'), value: kh.tongGiaTri },
          ]} />
          <div className="card form-grid">
            <Field label={T('f.ngay')} hint={T('f.ngay_hint')}><NgayInput value={ngay} onChange={(e) => { setKq(null); setNgay(e.target.value); }} /></Field>
            <Field label={T('f.kho_hang')}>
              <select value={khoHang} onChange={(e) => setKhoHang(e.target.value)}><option value="">{T('chon_kho')}</option>{khos.map((k) => <option key={k.code} value={k.code}>{k.code} · {k.name} ({k.branchCode})</option>)}</select>
            </Field>
            <Field label={T('f.kho_ccdc')} hint={T('f.kho_ccdc_hint')}>
              <select value={khoCcdc} onChange={(e) => setKhoCcdc(e.target.value)}><option value="">{T('f.kho_ccdc_same')}</option>{khos.map((k) => <option key={k.code} value={k.code}>{k.code} · {k.name} ({k.branchCode})</option>)}</select>
            </Field>
            <Field label={T('f.bang_gia')}>
              <select value={bangGia} onChange={(e) => setBangGia(e.target.value)}><option value="">{T('chon_bang_gia')}</option><option value={KHONG_GIA}>{T('khong_gia')}</option>{bangs.map((b) => <option key={b.code} value={b.code}>{b.code} · {b.name}</option>)}</select>
            </Field>
          </div>
          <div className="card">
            <h3>{T('nhom.title')}</h3>
            <BangDong rows={nhomDs} rowKey={(g) => g.khoa} cot={cotNhom} />
          </div>
          {caps.length > 0 && (
            <div className="card">
              <h3>{T('cap.title')}</h3>
              <p className="muted">{T('cap.desc')}</p>
              <BangDong rows={caps} rowKey={(c) => c.nho} cot={cotCap} />
            </div>
          )}
          <div className="card">
            <DataGrid storageKey="nhap-ton-khoi-dau.dong" rows={dongs} rowKey={(d) => d.ma} columns={cot} footerLabel={false} maxHeight="55vh" exportName="nhap-ton-khoi-dau" exportTitle={T('title')} />
          </div>
          <div className="card">
            {chan.length > 0 && <p className="text-bad">{T('chan.title')}: {[...new Set(chan.map(ten))].map((k) => T(`chan.${k}`, { n: chan.filter((x) => ten(x) === k).length })).join('; ')}</p>}
            {dang && <p className="muted">{dang}</p>}
            <button className="btn btn-primary" disabled={chan.length > 0 || Boolean(dang)} onClick={() => setHoi(true)}>{T('ghi.button')}</button>{' '}
            <button className="btn" disabled={!kq || Boolean(kq.loi) || !kh.giaVon.length || Boolean(dang)} title={T('gia_von.title')} onClick={() => void ghiGiaVon()}>{T('gia_von.button', { ky: ngay ? kyGiaVon(ngay) : '…' })}</button>
            {kq && (
              <div className={kq.loi || kq.loiHang.length ? 'alert alert-warn' : 'alert alert-ok'}>
                {T('kq.tom_tat', { nhom: kq.nhom, hang: kq.hang, phieu: kq.phieuTon })}
                {kq.loi && <ErrorBox error={kq.loi} />}
                {kq.loiHang.length > 0 && <ul>{kq.loiHang.slice(0, 50).map((x) => <li key={x}>{x}</li>)}</ul>}
              </div>
            )}
            {kqGiaVon && <p>{kqGiaVon}</p>}
          </div>
        </>
      )}
      {hoi && (
        <Modal title={T('xac_nhan.title')} onClose={() => setHoi(false)}
          footer={<><button className="btn" onClick={() => setHoi(false)}>{T('xac_nhan.huy')}</button><button className="btn btn-primary" onClick={() => void ghi()}>{T('xac_nhan.ghi')}</button></>}>
          <p>{T('xac_nhan.noi_dung', { nhom: cay.tao.length, hang: kh.hang.length, ton: kh.ton.length, ngay: ngay.split('-').reverse().join('/'), kho: khoHang })}</p>
          <p className="muted">{T('xac_nhan.lai')}</p>
        </Modal>
      )}
    </div>
  );
}
