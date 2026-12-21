// [2026-12-21 Nguyễn Văn Thủy] HT — giá vốn trên từng phiếu: xem / sửa / ước tính dòng giá vốn (đóng góp)
/**
 * Thẻ "Giá vốn" của chứng từ: dòng giá vốn nằm ngay trên phiếu (bút toán giá vốn gắn số phiếu), lần tính giá vốn cuối
 * và lịch sử ghi đè (tính giá vốn / sửa tay). Sửa = ghi đè số tiền, không đảo bút toán; lần tính giá vốn sau sẽ ghi đè lại.
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorText } from '@/lib/api';
import { dateTime } from '@/lib/format';
import { ErrorBox, Loading, Money, NumInput, Hoi } from '@/components/ui';
import { useAuth } from '@/lib/auth';

interface CogsLine { entryId: string; pairNo: number; branchCode: string; sku: string | null; name: string; debitAccount: string; creditAccount: string; amount: number; qty: number | null; unitCost: number | null }
interface CogsHist { runId: string | null; mode: string; before: number; after: number; actor: string; note: string; at: string; branchCode: string }

const MODE: Record<string, string> = { post: 'Ghi lần đầu', fill: 'Tính giá vốn (ghi đè)', repost: 'Tính giá vốn (lập lại)', manual: 'Sửa tay' };

export function GiaVonChungTu({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const canEdit = useAuth().can('periods:lock');
  const q = useQuery({ queryKey: ['document-cogs', eventId], queryFn: () => api.get<{ lines: CogsLine[]; history: CogsHist[] }>(`/api/v1/inventory/document-cogs/${eventId}`) });
  const [sua, setSua] = useState<Record<string, number> | null>(null);
  const [note, setNote] = useState('');
  const key = (l: CogsLine) => `${l.entryId}:${l.pairNo}`;
  const save = useMutation({
    mutationFn: () => api.post('/api/v1/inventory/document-cogs', {
      eventId, note,
      lines: (q.data?.lines ?? []).filter((l) => sua && sua[key(l)] !== l.amount).map((l) => ({ entryId: l.entryId, pairNo: l.pairNo, amount: sua![key(l)] ?? l.amount })),
    }),
    onSuccess: () => { setSua(null); setNote(''); void qc.invalidateQueries(); },
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={errorText(q.error)} />;
  const lines = q.data?.lines ?? [];
  const hist = q.data?.history ?? [];
  const total = lines.reduce((s, l) => s + (sua ? (sua[key(l)] ?? l.amount) : l.amount), 0);
  const last = hist.find((h) => h.runId);
  const changed = sua ? lines.some((l) => sua[key(l)] !== l.amount) : false;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <span>Lần tính giá vốn cuối: <b>{last ? `#${last.runId} · ${dateTime(last.at)}` : 'chưa tính (giá vốn ước tính lúc ghi)'}</b></span>
        <Hoi text="Giá vốn ghi ngay trên phiếu: lúc ghi lấy đơn giá lần tính gần nhất (chưa có thì 0). Tính giá vốn (ACC49) ghi đè số tiền, không đảo bút toán." />
        <span style={{ flex: 1 }} />
        {canEdit && lines.length > 0 && !sua && <button className="btn-link" onClick={() => setSua(Object.fromEntries(lines.map((l) => [key(l), l.amount])))}>Sửa giá vốn</button>}
      </div>
      {lines.length === 0 ? <div className="muted">Phiếu không có dòng giá vốn.</div> : (
        <table className="table">
          <thead><tr><th>Chi nhánh</th><th>Mã hàng</th><th>Tên hàng</th><th>TK Nợ</th><th>TK Có</th><th className="num">SL</th><th className="num">Đơn giá vốn</th><th className="num">Giá vốn</th></tr></thead>
          <tbody>
            {lines.map((l) => (
              <tr key={key(l)}>
                <td>{l.branchCode}</td><td>{l.sku}</td><td>{l.name}</td><td>{l.debitAccount}</td><td>{l.creditAccount}</td>
                <td className="num">{l.qty ?? ''}</td>
                <td className="num"><Money value={sua && l.qty ? (sua[key(l)] ?? l.amount) / l.qty : l.unitCost} /></td>
                <td className="num">{sua ? <NumInput value={sua[key(l)] ?? l.amount} decimals={0} blankZero={false} onChange={(v) => setSua({ ...sua, [key(l)]: Number(v) || 0 })} /> : <Money value={l.amount} blankZero={false} />}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={7}><b>Cộng</b></td><td className="num"><Money value={total} bold blankZero={false} /></td></tr></tfoot>
        </table>
      )}
      {sua && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
          <input className="input" style={{ flex: 1 }} placeholder="Lý do sửa" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-primary" disabled={!changed || save.isPending} onClick={() => save.mutate()}>Ghi</button>
          <button className="btn" onClick={() => { setSua(null); save.reset(); }}>Huỷ</button>
        </div>
      )}
      {save.error && <ErrorBox error={errorText(save.error)} />}
      <div style={{ marginTop: 12, fontWeight: 600 }}>Lịch sử giá vốn</div>
      {hist.length === 0 ? <div className="muted">Chưa có lần ghi đè nào.</div> : (
        <table className="table">
          <thead><tr><th>Lúc</th><th>Chi nhánh</th><th>Lần tính</th><th>Cách ghi</th><th className="num">Trước</th><th className="num">Sau</th><th>Người</th><th>Lý do</th></tr></thead>
          <tbody>
            {hist.map((h, i) => (
              <tr key={i}><td>{dateTime(h.at)}</td><td>{h.branchCode}</td><td>{h.runId ? `#${h.runId}` : ''}</td><td>{MODE[h.mode] ?? h.mode}</td>
                <td className="num"><Money value={h.before} blankZero={false} /></td><td className="num"><Money value={h.after} blankZero={false} /></td><td>{h.actor}</td><td>{h.note}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
