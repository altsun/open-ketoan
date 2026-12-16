/**
 * NSU15 Tạm ứng lương (PHASE-044 G07): danh sách phiếu tạm ứng theo kỳ × chi nhánh, lập tạm ứng nhiều người một lần, huỷ phiếu.
 * Tạm ứng ghi Nợ 334 của từng nhân viên ngay khi lập; bảng lương kỳ đó trừ khi tính. Trần, chặn nghỉ việc, kiểm số tài khoản do máy chủ kiểm
 * (form ChiLuongForm, chế độ tạm ứng).
 */
// [2026-12-16 09:59 AM khanhtd] PHASE-044 — G07 (S044-20): màn tạm ứng lương riêng trên menu (đóng góp)
import { useState } from 'react';
import { BranchCheckList, DataGrid, ErrorBox, FilterLayout, PageHeader, errorText, useApi, useCan, useQuery, useQueryClient } from '@ketoan/ui-kit';
import { M, P, money, type Payment } from '../lib';
import { ChiLuongForm, type ChiMode } from './ChiLuongForm';

const thisPeriod = () => new Date().toISOString().slice(0, 7);

export function TamUngPage() {
  const api = useApi();
  const can = useCan();
  const qc = useQueryClient();
  const [branches, setBranches] = useState('');
  const [period, setPeriod] = useState(thisPeriod());
  const [all, setAll] = useState(false);
  const [sel, setSel] = useState<Payment | null>(null);
  const [mode, setMode] = useState<ChiMode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ['nhan-su', 'tam-ung', branches, period, all],
    queryFn: () => api.get<{ items: Payment[] }>(`${M}/chi-luong`, { kind: 'advance', period: period || undefined, branchCodes: branches || undefined, all: all ? 'true' : undefined }),
  });
  const branch = branches.split(',').filter(Boolean);

  async function huy() {
    if (!sel) return;
    const reason = window.prompt(`Huỷ tạm ứng ${sel.docNo} của ${sel.employeeCode} (${money(sel.amount)})? Nhập lý do — bút toán sẽ bị đảo.`)?.trim();
    if (!reason) return;
    setError(null); setNotice(null);
    try {
      await api.post(`${M}/chi-luong/${sel.id}/huy`, { reason });
      setNotice(`Đã huỷ ${sel.docNo}`); setSel(null);
      await qc.invalidateQueries({ queryKey: ['nhan-su'] });
    } catch (e) { setError(errorText(e)); }
  }

  return (
    <div>
      <PageHeader title="Tạm ứng lương" code="NSU15"
        subtitle="Tạm ứng giữa kỳ cho nhiều người một lần: không vượt công đã làm tới ngày chi × lương ngày (cần bảng công kỳ đó), không tạm ứng người đã có hồ sơ nghỉ việc duyệt. Chỉ lập khi bảng lương kỳ đó còn nháp." />
      <ErrorBox error={error ?? (list.error ? errorText(list.error) : null)} />
      {notice && <div className="alert alert-ok" role="status">{notice}</div>}
      <FilterLayout onSearch={() => list.refetch()} filters={<>
        <BranchCheckList value={branches} onChange={setBranches} />
        <label>Kỳ lương <input className="input" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} title="Kỳ lương sẽ trừ tạm ứng" /></label>
        <label><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Gồm phiếu đã huỷ</label>
      </>}>
        <div className="card">
          <div className="catalog-toolbar">
            {can(P.chiLap) && <button type="button" className="btn btn-sm btn-primary" disabled={branch.length !== 1 || !period}
              title={branch.length !== 1 ? 'Chọn đúng một chi nhánh ở bộ lọc để lập bảng tạm ứng' : 'Lập tạm ứng cho nhân viên của chi nhánh'}
              onClick={() => { setNotice(null); setMode({ kind: 'advance', branchCode: branch[0]!, period }); }}>+ Tạm ứng</button>}
            {can(P.chiHuy) && <button type="button" className="btn btn-sm" disabled={!sel || sel.status !== 'active'} title="Huỷ phiếu đang chọn (đảo bút toán, giữ bản ghi)" onClick={() => void huy()}>Huỷ phiếu</button>}
            <button type="button" className="btn btn-sm btn-nap" title="Nạp lại danh sách" onClick={() => void list.refetch()}>⟳ Nạp</button>
          </div>
          <DataGrid<Payment> rows={list.data?.items ?? []} rowKey={(r) => r.id} storageKey="nhan-su-tam-ung" exportName="tam-ung-luong"
            emptyText="Chưa có phiếu tạm ứng trong kỳ." onRowClick={(r) => setSel(r)}
            columns={[
              { key: 'docNo', header: 'Số phiếu', type: 'code', width: 150 },
              { key: 'payDate', header: 'Ngày chi', type: 'date', width: 100 },
              { key: 'employeeCode', header: 'Mã NV', type: 'code', width: 100 },
              { key: 'employeeName', header: 'Họ tên', width: 180 },
              { key: 'branchCode', header: 'Chi nhánh', type: 'code', width: 90 },
              { key: 'amount', header: 'Số tiền', type: 'money', sum: true, width: 120 },
              { key: 'method', header: 'Cách chi', width: 110, value: (r) => (r.method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản') },
              { key: 'status', header: 'Trạng thái', width: 100, value: (r) => (r.status === 'active' ? 'Hiệu lực' : 'Đã huỷ') },
              { key: 'note', header: 'Ghi chú', width: 200 },
            ]} />
        </div>
      </FilterLayout>
      {mode && <ChiLuongForm mode={mode} onClose={() => setMode(null)} onDone={(m) => setNotice(m)} />}
    </div>
  );
}
