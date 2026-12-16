// [2026-12-16 10:00 PM Nguyễn Văn Thủy] DIEUCHINH — điều chỉnh phiếu thu / chi / báo nợ / báo có / phiếu kế toán (đóng góp)
//   Dải chuỗi điều chỉnh (phiếu trước, phiếu gốc, phiếu sau) + bảng lịch sử điều chỉnh; bấm số phiếu mở phiếu đó (tham khảo).
import { useQuery } from '@tanstack/react-query';
import type { VoucherInput } from '@ketoan/contracts';
import { api } from '@/lib/api';
import { money } from '@/lib/format';

export interface DongDcPhieu {
  id: string; docNo: string; docType: string; docDate: string; trangThai: 'draft' | 'posted' | 'adjusting' | 'adjusted' | 'cancelled'; total: number;
  createdBy: string; createdAt: string | null; postedAt: string | null; truoc?: { id: string; docNo: string }; reason?: string; sau?: { id: string; docNo: string; posted: boolean }; lyDoHuy?: string;
}
export const TEN_TT_DC: Record<DongDcPhieu['trangThai'], [string, string]> = {
  draft: ['Nháp', 'badge-gray'], posted: ['Đã ghi sổ', 'badge-ok'], adjusting: ['Đang điều chỉnh', 'badge-warn'], adjusted: ['Đã được điều chỉnh', 'badge-warn'], cancelled: ['Đã huỷ', 'badge-gray'],
};
type AdjustOf = NonNullable<VoucherInput['adjustOf']>;
const dmy = (s: string) => s.slice(0, 10).split('-').reverse().join('/');

export function useLichSuDcPhieu(id: string | undefined) {
  return useQuery({ queryKey: ['voucher-lich-su-dc', id], enabled: Boolean(id), queryFn: () => api.get<{ rootId: string; rows: DongDcPhieu[] }>(`/api/v1/vouchers/${id}/lich-su-dieu-chinh`) });
}

/** Bản sao phiếu đã ghi sổ làm phiếu điều chỉnh (chưa ghi): số trống, mang adjustOf. */
export function banSaoDieuChinhPhieu(e: { id: string; docNo: string; payload: VoucherInput }): VoucherInput {
  const p = e.payload;
  return { ...p, docNo: undefined, adjustOf: { id: e.id, docNo: e.docNo, rootId: p.adjustOf?.rootId || e.id, rootDocNo: p.adjustOf?.rootDocNo || e.docNo, reason: '' } };
}

/** Dải thông báo đầu phiếu + bảng lịch sử điều chỉnh. */
export function DieuChinhPhieu({ id, adjustOf, moi, onReason, onOpen }: {
  id?: string; adjustOf?: AdjustOf; moi?: boolean; onReason?: (s: string) => void; onOpen?: (id: string) => void;
}) {
  const q = useLichSuDcPhieu(id);
  const rows = q.data?.rows ?? [];
  const ban = rows.find((r) => r.id === id);
  const so = (rid: string, docNo: string) => (onOpen && rid && rid !== id ? <button type="button" className="lk mono" onClick={() => onOpen(rid)}>{docNo}</button> : <b className="mono">{docNo}</b>);
  if (!adjustOf && !ban?.sau && rows.length <= 1 && ban?.trangThai !== 'cancelled') return null;
  return (
    <div style={{ margin: '0 0 8px' }}>
      {adjustOf && <div className="alert alert-info" style={{ marginBottom: 6 }}>
        <b>{moi ? 'Lập phiếu điều chỉnh' : 'Phiếu điều chỉnh'}</b> cho {so(adjustOf.id, adjustOf.docNo)}
        {adjustOf.rootDocNo && adjustOf.rootDocNo !== adjustOf.docNo && <> · phiếu gốc {so(adjustOf.rootId, adjustOf.rootDocNo)}</>}.{' '}
        {moi ? <>Chưa bấm <b>Ghi</b> / <b>Ghi sổ điều chỉnh</b> thì chưa có gì; <b>Huỷ thao tác</b> để bỏ. Ghi sổ: phiếu {adjustOf.docNo} đảo bút toán (số âm), chuyển <b>Đã được điều chỉnh</b>; số phiếu mới cấp tiếp theo dải.</>
          : ban?.trangThai === 'draft' ? <>Còn nháp — phiếu {adjustOf.docNo} vẫn ghi sổ như cũ tới khi Ghi sổ điều chỉnh.</> : ban?.trangThai === 'cancelled' ? <>Phiếu điều chỉnh đã huỷ.</> : <>Đã ghi sổ — phiếu {adjustOf.docNo} đã đảo bút toán.</>}
        <div className="row" style={{ marginTop: 6, gap: 6, alignItems: 'center' }}><label style={{ whiteSpace: 'nowrap' }}>Lý do điều chỉnh</label>
          {moi && onReason ? <input className="input" style={{ flex: 1 }} value={adjustOf.reason} placeholder={`Điều chỉnh phiếu ${adjustOf.docNo}`} onChange={(e) => onReason(e.target.value)} /> : <span>{adjustOf.reason}</span>}</div>
      </div>}
      {ban?.sau && <div className="alert alert-warn" style={{ marginBottom: 6 }}>
        {ban.sau.posted ? <><b>Đã được điều chỉnh</b> bởi phiếu {so(ban.sau.id, ban.sau.docNo)} — bút toán phiếu này đã đảo (số âm).</>
          : <><b>Đang điều chỉnh</b>: phiếu điều chỉnh {so(ban.sau.id, ban.sau.docNo)} còn nháp — phiếu này vẫn ghi sổ tới khi phiếu điều chỉnh ghi sổ.</>}
      </div>}
      {ban?.trangThai === 'cancelled' && <div className="alert alert-warn" style={{ marginBottom: 6 }}><b>Đã huỷ</b>{ban.lyDoHuy ? ` — ${ban.lyDoHuy}` : ''}. Chứng từ đã khoá.</div>}
      {rows.length > 1 && <details open>
        <summary style={{ cursor: 'pointer' }}><b>Lịch sử điều chỉnh</b> <span className="muted">({rows.length - 1} lần — sổ theo phiếu cuối đã ghi sổ)</span></summary>
        <table /* vf-ngoai-le: bảng lịch sử nhỏ trong dải thông báo phiếu */ className="mh-mini" style={{ marginTop: 4 }}>
          <thead><tr><th>#</th><th>Số chứng từ</th><th>Điều chỉnh cho</th><th>Ngày hạch toán</th><th>Trạng thái</th><th className="num">Tổng tiền</th><th>Lý do</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.id}>
            <td>{i + 1}</td>
            <td>{so(r.id, r.docNo)}{r.id === q.data?.rootId && <span className="badge badge-gray" style={{ marginLeft: 4 }}>Gốc</span>}{r.id === id && <span className="muted"> (đang xem)</span>}</td>
            <td className="mono">{r.truoc?.docNo ?? '—'}</td><td>{dmy(r.docDate)}</td>
            <td><span className={`badge ${TEN_TT_DC[r.trangThai][1]}`}>{TEN_TT_DC[r.trangThai][0]}</span></td>
            <td className="num">{money(r.total)}</td><td>{r.reason ?? ''}</td>
          </tr>)}</tbody>
        </table>
      </details>}
    </div>
  );
}
