/**
 * [2026-12-17 07:30 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P5 (góp ý thử tay): phần định khoản dùng chung của chứng từ kế toán (đóng góp)
 * — trạng thái + nút Định khoản / Định khoản lại + xem trước bút toán, danh sách bút toán (kể cả đã đảo), nhật ký định khoản.
 * Dùng ở màn chứng từ kế toán (DocumentDetail) và ở thẻ "Bút toán" / "Nhật ký định khoản" ngay trong form phiếu (BH10, BH11):
 * bấm phiếu chỉ còn MỘT màn, không mở màn chứng từ riêng.
 */
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, RefreshCcw } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { ACTION_TEXT, statusText, type LogRow } from './DocumentsPage';
import { PostingPreview } from './PostingPreview';
import type { DocType } from '@ketoan/contracts';
import { api, errorText } from '@/lib/api';
import { date, dateTime, money } from '@/lib/format';
import { ErrorBox, Loading, StatusBadge } from '@/components/ui';
import type { EntryLine } from '../ledger/EntryLinesTable';
import { EntryLinesById } from '../ledger/EntryDetailGrid';
import type { LinkedPayment, Offset, OffsetBy } from './SaleDocumentForm';
import { BangNho } from '@/components/khung';

export interface DocDetail {
  id: string;
  docKey: string;
  sourceSystem: string;
  cancelRequestedAt?: string | null;
  /** Chuyển tiền nội bộ: kế toán xác nhận nơi nhận đã nhận tiền (valid = còn khớp nội dung mới nhất). */
  receiptConfirmation?: { amount: number; toBranchCode: string; toBankCode: string; note: string; confirmedBy: string; confirmedAt: string; valid: boolean } | null;
  cancelReason?: string | null;
  linkedPayments?: LinkedPayment[];
  offsets?: Offset[];
  offsetBy?: OffsetBy[];
  /** Phiếu thanh toán: hoá đơn mà phiếu này thanh toán. */
  linkedInvoices?: { id: string | null; docKey: string; docNo: string | null; docDate: string | null; docType: string | null; invoiceNo: string | null; total: number | null; status: string | null; amount: number }[];
  version: number;
  docType: DocType;
  docNo: string;
  docDate: string;
  invoiceNo: string | null;
  total: number;
  status: string;
  postedVersion: number | null;
  errorMessage: string | null;
  branch: { code: string; name: string } | null;
  payload: any;
  receivedAt: string;
  postedAt: string | null;
  entries: { id: string; entryNo: string; postingDate: string; status: string; isReversal: boolean; description: string; total: number; sourceVersion: number; lines: EntryLine[] }[];
}

export const useChungTu = (id: string | null | undefined) =>
  useQuery({ queryKey: ['document', id], enabled: Boolean(id), queryFn: () => api.get<DocDetail>(`/api/v1/documents/${id}`) });

/** Trạng thái định khoản + nút Định khoản / Định khoản lại riêng chứng từ này + xem trước bút toán sẽ ghi. */
export function TrangThaiDinhKhoan({ d, actions }: { d: DocDetail; actions?: ReactNode }) {
  const qc = useQueryClient();
  const canPost = useAuth().can('documents:write');
  const post = useMutation({
    mutationFn: (repost: boolean) => api.post<{ posted: number; unchanged?: number; skipped: { message: string }[]; errors: { message: string }[] }>('/api/v1/documents/post', { ids: [d.id], repost }),
    onSettled: () => { void qc.invalidateQueries(); },
  });
  const postResult = post.data
    ? (post.data.posted ? 'Đã ghi vào sổ nhật ký chung.'
      : post.data.unchanged ? 'Không có thay đổi — bút toán dựng lại giống hệt bút toán đang có hiệu lực, giữ nguyên (không ghi số âm).'
      : [...post.data.skipped, ...post.data.errors].map((x) => x.message).join('; '))
    : null;
  const p = d.payload ?? {};
  const khongQuyen = 'Cần quyền ghi chứng từ kế toán (documents:write)';
  return (
    <>
      <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <b>{statusText(d)}</b>
        <span className="muted">phiên bản {d.version}{d.postedVersion ? ` · sổ theo phiên bản ${d.postedVersion}` : ''}</span>
        <span className="spacer" />
        {actions}
        {d.status !== 'cancelled' && d.status !== 'posted' && <button type="button" className="btn btn-sm btn-primary" disabled={!canPost || post.isPending} title={!canPost ? khongQuyen : post.isPending ? 'Đang định khoản…' : undefined} onClick={() => window.confirm(d.cancelRequestedAt ? 'Phiếu đã xoá ở hệ thống nguồn. Huỷ chứng từ này (ghi số âm các bút toán đang có)?' : 'Định khoản chứng từ này vào sổ nhật ký chung?') && post.mutate(false)}><CheckCheck size={14} /> {d.cancelRequestedAt ? 'Định khoản huỷ' : 'Định khoản'}</button>}
        {d.status === 'posted' && <button type="button" className="btn btn-sm" disabled={!canPost || post.isPending} title={!canPost ? khongQuyen : post.isPending ? 'Đang định khoản…' : undefined} onClick={() => window.confirm('Định khoản lại chứng từ này theo cấu hình hiện tại?\nBút toán nào thay đổi thì ghi số âm để đảo rồi ghi bút toán mới; bút toán không đổi giữ nguyên.') && post.mutate(true)}><RefreshCcw size={14} /> Định khoản lại</button>}
      </div>
      {postResult && <div className={post.data?.posted ? 'alert alert-ok' : 'alert alert-warn'} style={{ marginBottom: 8 }}>{postResult}</div>}
      {post.error && <div className="alert alert-bad" style={{ marginBottom: 8 }}>{errorText(post.error)}</div>}
      {d.status === 'error' && <div className="alert alert-bad" style={{ marginBottom: 12 }}>{d.errorMessage} — sửa cấu hình rồi bấm Định khoản.</div>}
      {d.status !== 'cancelled' && d.sourceSystem !== 'manual' && <PostingPreview key={`${d.status}-${d.version}`} id={d.id} version={d.version} auto={d.status !== 'posted'} docLabel={p.extra?.exportAdjust ? (p.sourceRef?.label ?? 'Phiếu xuất điều chỉnh') : undefined} />}
    </>
  );
}

/** Bút toán của chứng từ — kể cả bút toán đã đảo (ghi số âm) của các phiên bản trước. */
export function DanhSachButToan({ d }: { d: DocDetail }) {
  return (
    <>
      <div className="muted" style={{ margin: '2px 0 8px', fontSize: 12 }}>Kể cả bút toán đã đảo (ghi số âm) của các phiên bản trước.</div>
      {d.entries.length === 0 && (
        <div className="muted">
          {d.status === 'posted'
            // Đã định khoản mà 0 bút toán: phiếu không có giá trị (chuyển kho, điều chỉnh chưa có giá) — chỉ ghi thẻ kho;
            // giá trị theo giá vốn vào phiếu "Giá vốn hàng xuất" tháng khi tính giá vốn (ACC49).
            ? 'Phiếu không có giá trị nên không có bút toán — hàng đã ghi vào thẻ kho; giá trị theo giá vốn nằm trong phiếu giá vốn tháng khi tính giá vốn (ACC49).'
            : 'Chưa có bút toán — chứng từ chưa định khoản.'}
        </div>
      )}
      {d.entries.map((e) => (
        <div key={e.id} className="card" style={{ marginBottom: 12 }}>
          <div className="card-body row" style={{ paddingBottom: 8 }}>
            <span className="mono">{e.entryNo}</span>
            {e.isReversal ? <span className="badge badge-warn">Ghi số âm</span> : <StatusBadge status={e.status} />}
            <span className="muted">phiên bản {e.sourceVersion}</span>
            <span className="spacer" />
            <span className="muted">{date(e.postingDate)}</span>
          </div>
          {/* Đủ cột như "Thông tin hạch toán chi tiết" / sổ nhật ký chung: bộ phận, mã hàng, tên hàng, nhân viên, KH/NCC… */}
          <EntryLinesById id={e.id} />
        </div>
      ))}
    </>
  );
}

/** Nhật ký định khoản: từng lần nhận phiên bản, định khoản, định khoản lại, lỗi, huỷ — ai, lúc nào, bút toán nào. */
export function NhatKyDinhKhoan({ id }: { id: string }) {
  const log = useQuery({ queryKey: ['posting-log', 'doc', id], queryFn: () => api.get<LogRow[]>(`/api/v1/documents/${id}/posting-log`) });
  if (log.isLoading) return <Loading />;
  if (log.error) return <ErrorBox error={errorText(log.error)} />;
  if ((log.data ?? []).length === 0) return <div className="muted">Chưa có.</div>;
  return (
    <BangNho rows={log.data!} rowKey={(x) => x.id} columns={[
      { key: 'createdAt', header: 'Thời gian', render: (x) => dateTime(x.createdAt) },
      { key: 'action', header: 'Hành động', value: (x) => ACTION_TEXT[x.action], render: (x) => <span className={x.action === 'error' ? 'text-bad' : undefined}>{ACTION_TEXT[x.action]}</span> },
      { key: 'version', header: 'Phiên bản', className: 'num', render: (x) => x.version },
      { key: 'entryNos', header: 'Bút toán ghi', className: 'mono', value: (x) => x.entryNos.join(', ') },
      { key: 'reversed', header: 'Đảo', className: 'num', render: (x) => x.reversed || '' },
      { key: 'total', header: 'Tổng tiền', className: 'num', render: (x) => (x.total !== null ? money(x.total) : '') },
      { key: 'actorName', header: 'Người làm' },
      { key: 'message', header: 'Ghi chú', value: (x) => x.message ?? '' },
    ]} />
  );
}

/** Tra chứng từ kế toán theo mã chứng từ nguồn (docKey, vd phieu-ban:<id>) — null khi chưa có trong sổ. */
export async function timChungTuTheoKhoa(docKey: string): Promise<string | null> {
  const res = await api.getPage<{ id: string; docKey: string }[]>('/api/v1/documents', { search: docKey, pageSize: 5 });
  const hit = (res.data ?? []).find((x) => x.docKey === docKey);
  return hit ? String(hit.id) : null;
}

const CHUA_CO = 'Phiếu chưa có chứng từ trong sổ kế toán (còn nháp, chưa gửi sổ, hoặc bạn không có quyền xem loại chứng từ này) — chưa có bút toán.';

/** Thẻ "Bút toán" / "Nhật ký định khoản" trong form phiếu: tra chứng từ theo docKey rồi hiện phần tương ứng. */
export function DinhKhoanTheoKhoa({ docKey, phan }: { docKey: string; phan: 'but-toan' | 'nhat-ky' }) {
  const k = useQuery({ queryKey: ['document-by-key', docKey], queryFn: () => timChungTuTheoKhoa(docKey) });
  const q = useChungTu(phan === 'but-toan' ? k.data : null);
  if (k.isLoading || (phan === 'but-toan' && q.isLoading)) return <Loading />;
  const err = k.error ?? q.error;
  if (err) return <ErrorBox error={errorText(err)} />;
  if (!k.data) return <div className="muted">{CHUA_CO}</div>;
  if (phan === 'nhat-ky') return <NhatKyDinhKhoan id={k.data} />;
  if (!q.data) return null;
  return <><TrangThaiDinhKhoan d={q.data} /><DanhSachButToan d={q.data} /></>;
}
