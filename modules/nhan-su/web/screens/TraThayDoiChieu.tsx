/**
 * NSU17, thẻ Trả thay lương — đối chiếu tiền BHXH chuyển về với trợ cấp đã trả (PHASE-044 G12, NT-NS-006 quy tắc 10). Chỉ xem.
 * Tài khoản do người xem nhập (module không tự biết số tài khoản); khoảng tháng mặc định từ đầu năm tới kỳ đang chọn.
 */
// [2026-12-21 01:47 PM khanhtd] PHASE-044 — G12 / NT-NS-006: đối chiếu tiền BHXH chuyển về (đóng góp)
import { useState } from 'react';
import { DataGrid, ErrorBox, errorText, useApi, useQuery } from '@ketoan/ui-kit';
import { M, money, type BenefitReceipt, type BenefitRecon, type BenefitReconMonth } from '../lib';

export function TraThayDoiChieu({ period }: { period: string }) {
  const api = useApi();
  const [from, setFrom] = useState(`${period.slice(0, 4)}-01`);
  const [to, setTo] = useState(period);
  const [account, setAccount] = useState('');
  const [shown, setShown] = useState<{ from: string; to: string; account: string } | null>(null);
  const q = useQuery({ queryKey: ['nhan-su', 'nop-bh', 'tra-thay-doi-chieu', shown], enabled: !!shown, queryFn: () => api.get<BenefitRecon>(`${M}/tra-thay/doi-chieu`, shown!) });
  const v = q.data;
  const ready = !!from && !!to && from <= to && /^\d{3,10}$/.test(account);
  return (
    <div className="card card-body" style={{ marginTop: 12, display: 'grid', gap: 8 }}>
      <b>Đối chiếu tiền BHXH chuyển về</b>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <label>Từ tháng <input className="input" type="month" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Đến tháng <input className="input" type="month" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label>Tài khoản ghi Có khi nhận tiền <input className="input" value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, ''))} placeholder="vd 3383" style={{ width: 120 }}
          title="Tài khoản kế toán ghi Có trên phiếu thu tiền BHXH chuyển về, tính cả tài khoản con" /></label>
        <button type="button" className="btn btn-sm" disabled={!ready} onClick={() => setShown({ from, to, account })} title="So phiếu thu trong sổ với trợ cấp đã ghi sổ trả, mọi chi nhánh">Đối chiếu</button>
      </div>
      <ErrorBox error={q.error ? errorText(q.error) : null} />
      {v && v.received !== null && v.diff !== null && <>
        <div className={`alert ${v.diff === 0 ? 'alert-ok' : 'alert-warn'}`} role="status">
          BHXH chuyển về {money(v.received)} đ · đã ghi sổ trả {money(v.paid)} đ · {v.diff === 0 ? 'khớp' : v.diff > 0 ? `chuyển về nhiều hơn ${money(v.diff)} đ` : `doanh nghiệp đang ứng trước ${money(-v.diff)} đ`}
          {v.pending > 0 && <> · còn {money(v.pending)} đ trợ cấp chờ ghi sổ bảng lương, chưa tính vào số đã trả</>}
        </div>
        <DataGrid<BenefitReconMonth> gon maxHeight="none" rows={v.months} rowKey={(r) => r.month} storageKey="nhan-su-tra-thay-doi-chieu" exportName={`doi-chieu-tro-cap-bhxh-${v.from}-${v.to}`}
          columns={[
            { key: 'month', header: 'Tháng', type: 'code', width: 100 },
            { key: 'received', header: 'BHXH chuyển về', type: 'money', sum: true, width: 150 },
            { key: 'paid', header: 'Đã ghi sổ trả', type: 'money', sum: true, width: 150 },
            { key: 'diff', header: 'Chênh lệch', type: 'money', sum: true, width: 140 },
            { key: 'running', header: 'Chênh lệch cộng dồn', type: 'money', bold: true, width: 160 },
          ]} />
        <b>Phiếu thu đã tính</b>
        <DataGrid<BenefitReceipt> gon maxHeight="none" rows={v.receipts} rowKey={(r) => `${r.entryId}-${r.account}`} storageKey="nhan-su-tra-thay-phieu-thu" exportName={`phieu-thu-bhxh-${v.from}-${v.to}`}
          emptyText={`Không có phiếu thu nào ghi Có ${v.account} trong khoảng này.`}
          columns={[
            { key: 'postingDate', header: 'Ngày ghi sổ', type: 'date', width: 110 },
            { key: 'docNo', header: 'Số chứng từ', type: 'code', width: 170 },
            { key: 'partnerName', header: 'Đối tượng', width: 200 },
            { key: 'account', header: 'TK Có', type: 'code', width: 90 },
            { key: 'description', header: 'Diễn giải', width: 280 },
            { key: 'amount', header: 'Số tiền', type: 'money', sum: true, bold: true, width: 140 },
          ]} />
        <div className="muted">Chỉ để xem. Chỉ tính phiếu thu; tiền ghi bằng phiếu kế toán không có ở đây. Xem cột Đối tượng để loại phiếu thu không phải của cơ quan BHXH.</div>
      </>}
    </div>
  );
}
