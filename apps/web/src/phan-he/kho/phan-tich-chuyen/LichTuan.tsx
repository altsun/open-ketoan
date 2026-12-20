// [2026-12-17 11:00 PM Nguyễn Văn Thủy] KHO13 — bảng lên lịch chuyển kho theo thứ cho từng cửa hàng; khung giờ, người phụ trách xe, số xe, ghi chú không bắt buộc (đóng góp)
// [2026-12-20 08:30 PM Nguyễn Văn Thủy] KHO13 — ô khung giờ dùng GioInput thay ô giờ gốc của trình duyệt (rào O-NGAY, sếp báo test web đỏ từ 8e8717cd0)
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorText } from '@/lib/api';
import { DataGrid, type Column } from '@/components/DataGrid';
import { ErrorBox } from '@/components/ui';
import { PhanDoan } from '@/components/bieu-do/nho';
import { GioInput } from '@/components/NgayInput';
import { THU, luuLich, tenThu, type Lich, type LichCuaHang, type PhanTich } from './api';

const TRONG: Lich = { thu: [], tuGio: '', denGio: '', phuTrach: '', soXe: '', ghiChu: '' };

export function LichTuan({ d, duocSua }: { d: PhanTich; duocSua: boolean }) {
  const qc = useQueryClient();
  const [doi, setDoi] = useState<Record<string, Lich>>({});
  const [loc, setLoc] = useState<'tat' | 'co' | 'chua'>('tat');
  const cua = (r: LichCuaHang) => doi[r.code] ?? r.lich ?? TRONG;
  const dat = (r: LichCuaHang, p: Partial<Lich>) => setDoi((o) => ({ ...o, [r.code]: { ...(o[r.code] ?? r.lich ?? TRONG), ...p } }));
  const so = Object.keys(doi).length;
  const luu = useMutation({
    mutationFn: () => luuLich(d.parent.code, Object.entries(doi).map(([shopCode, lich]) => ({ shopCode, lich }))),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['kho', 'phan-tich-chuyen'] }); setDoi({}); },
  });
  const coLich = d.lich.filter((r) => r.lich).length;
  const rows = d.lich.filter((r) => loc === 'tat' || (loc === 'co' ? Boolean(r.lich) : !r.lich));
  const chu = (key: 'phuTrach' | 'soXe' | 'ghiChu', header: string, width: number): Column<LichCuaHang> => ({
    key, header, width, value: (r) => cua(r)[key],
    render: (r) => (duocSua ? <input className="input ptck-o" aria-label={`${header} ${r.code}`} list={key === 'phuTrach' ? 'ptck-phu-trach' : undefined} value={cua(r)[key]} onChange={(e) => dat(r, { [key]: e.target.value })} /> : cua(r)[key]),
  });
  const cols: Column<LichCuaHang>[] = [
    { key: 'code', header: 'Cửa hàng', width: 230, value: (r) => `${r.code} ${r.name}`, render: (r) => <><b>{r.code}</b> {r.name}</> },
    ...THU.map((ten, i): Column<LichCuaHang> => {
      const t = i + 1;
      return { key: `t${t}`, title: tenThu(t), width: 52, noFilter: true, noSort: true, value: (r) => (cua(r).thu.includes(t) ? 'x' : ''),
        header: <span className={t === d.thu ? 'ptck-hom-nay' : undefined} title={t === d.thu ? `${tenThu(t)} — hôm nay` : tenThu(t)}>{ten}</span>,
        footer: (rs) => rs.filter((r) => cua(r).thu.includes(t)).length || '',
        render: (r) => { const on = cua(r).thu.includes(t); return (
          <button type="button" className={`ptck-thu${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${r.code} ${tenThu(t)}`} disabled={!duocSua} title={duocSua ? `${tenThu(t)}: bấm để ${on ? 'bỏ' : 'chọn'}` : 'Chưa có quyền xếp lịch chuyển kho'}
            onClick={() => dat(r, { thu: on ? cua(r).thu.filter((x) => x !== t) : [...cua(r).thu, t].sort((a, b) => a - b) })}>✓</button>); } };
    }),
    { key: 'gio', header: 'Khung giờ', width: 210, noFilter: true, value: (r) => [cua(r).tuGio, cua(r).denGio].filter(Boolean).join(' – '),
      render: (r) => (duocSua ? <span className="ptck-gio"><GioInput className="input" aria-label={`Từ giờ ${r.code}`} value={cua(r).tuGio} onChange={(e) => dat(r, { tuGio: e.target.value })} />–<GioInput className="input" aria-label={`Đến giờ ${r.code}`} value={cua(r).denGio} onChange={(e) => dat(r, { denGio: e.target.value })} /></span> : [cua(r).tuGio, cua(r).denGio].filter(Boolean).join(' – ')) },
    chu('phuTrach', 'Phụ trách xe', 150), chu('soXe', 'Số xe', 110), chu('ghiChu', 'Ghi chú', 180),
  ];
  return (
    <div className="card ptck-bang">
      <div className="ptck-thanh">
        <PhanDoan ds={[{ ma: 'tat', nhan: `Tất cả (${d.lich.length})` }, { ma: 'co', nhan: `Đã có lịch (${coLich})` }, { ma: 'chua', nhan: `Chưa có lịch (${d.lich.length - coLich})` }]} chon={loc} onChon={setLoc} />
        <span className="ptck-phai">
          {so > 0 && <button type="button" className="btn" onClick={() => setDoi({})}>Bỏ thay đổi</button>}
          <button type="button" className="btn btn-primary" disabled={!so || luu.isPending} title={luu.isPending ? 'Đang lưu…' : !so ? 'Chưa có thay đổi' : undefined} onClick={() => luu.mutate()}>Lưu lịch{so ? ` (${so})` : ''}</button>
        </span>
      </div>
      <ErrorBox error={luu.error ? errorText(luu.error) : null} />
      <datalist id="ptck-phu-trach">{[...new Set(d.lich.map((r) => r.lich?.phuTrach).filter(Boolean))].map((x) => <option key={x} value={x} />)}</datalist>
      <DataGrid gon rows={rows} columns={cols} rowKey={(r) => r.code} storageKey="kho13-lich" footerLabel="Số cửa hàng" exportName={`lich-chuyen-kho-${d.parent.code}`} emptyText="Không có cửa hàng." />
    </div>
  );
}
