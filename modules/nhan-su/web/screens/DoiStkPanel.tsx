/**
 * NSU02 — yêu cầu đổi số tài khoản nhận lương chờ duyệt (PHASE-044 G03). Người gửi không tự duyệt (máy chủ chặn NS_STK_SOD);
 * duyệt xong hồ sơ mới đổi số và chi chuyển khoản bị chặn trong số ngày cài đặt ở NSU09.
 */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G03 (S044-16): danh sách yêu cầu đổi số tài khoản, duyệt / từ chối / huỷ (đóng góp)
import { useState } from 'react';
import { DataGrid, ErrorBox, errorText, useApi, useCan, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { M, P, type BankChange } from '../lib';

export function DoiStkPanel({ branches }: { branches: string }) {
  const api = useApi();
  const can = useCan();
  const qc = useQueryClient();
  const [sel, setSel] = useState<BankChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ['nhan-su', 'so-tai-khoan', branches],
    queryFn: () => api.get<{ items: BankChange[] }>(`${M}/so-tai-khoan`, { status: 'submitted', branchCodes: branches || undefined }),
  });
  const rows = list.data?.items ?? [];
  if (!rows.length && !list.error) return null;

  async function act(verb: 'duyet' | 'tu-choi' | 'huy') {
    if (!sel) return;
    let reason: string | undefined;
    if (verb !== 'duyet') {
      reason = window.prompt(verb === 'tu-choi' ? 'Lý do từ chối' : 'Lý do huỷ yêu cầu')?.trim();
      if (!reason) return;
    }
    setBusy(true); setError(null);
    try {
      await api.post(`${M}/so-tai-khoan/${sel.id}/${verb}`, { version: sel.version, ...(reason ? { reason } : {}) });
      setSel(null);
      await qc.invalidateQueries({ queryKey: ['nhan-su'] });
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }

  return (
    <div className="card" style={{ marginTop: 12 }}>
      <h3 style={{ margin: '0 0 8px' }}>Yêu cầu đổi số tài khoản chờ duyệt</h3>
      <ErrorBox error={error ?? (list.error ? errorText(list.error) : null)} />
      <div className="catalog-toolbar">
        {can(P.stkDuyet) && <button type="button" className="btn btn-sm btn-primary" disabled={!sel || busy} title="Duyệt: hồ sơ đổi sang số mới; người gửi không tự duyệt" onClick={() => void act('duyet')}>Duyệt</button>}
        {can(P.stkDuyet) && <button type="button" className="btn btn-sm" disabled={!sel || busy} title="Từ chối kèm lý do; hồ sơ giữ số cũ" onClick={() => void act('tu-choi')}>Từ chối</button>}
        {can(P.nvSua) && <button type="button" className="btn btn-sm" disabled={!sel || busy} title="Huỷ yêu cầu gửi nhầm" onClick={() => void act('huy')}>Huỷ yêu cầu</button>}
      </div>
      <DataGrid<BankChange> rows={rows} rowKey={(r) => r.id} storageKey="nhan-su-doi-stk" exportName="doi-so-tai-khoan" onRowClick={(r) => setSel(r)}
        columns={[
          { key: 'employeeCode', header: 'Mã NV', type: 'code', width: 100 },
          { key: 'employeeName', header: 'Họ tên', width: 180 },
          { key: 'branchCode', header: 'Chi nhánh', type: 'code', width: 90 },
          { key: 'old', header: 'Số cũ', width: 200, value: (r) => [r.oldAccount, r.oldBank].filter(Boolean).join(' — ') },
          { key: 'new', header: 'Số mới', width: 200, value: (r) => [r.newAccount, r.newBank].filter(Boolean).join(' — ') || '(bỏ số tài khoản)' },
          { key: 'createdAt', header: 'Lúc gửi', type: 'date', width: 110 },
        ]} />
    </div>
  );
}
