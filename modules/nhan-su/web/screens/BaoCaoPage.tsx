/**
 * NSU18 Báo cáo nhân sự – lương (PHASE-044 G15; bản mô tả nghiệp vụ 4.6 mục 6, 6.6 mục 4). Chỉ xem, không ghi.
 * - Bảng trích bảo hiểm: bảng lương tháng đã ghi sổ — lương đóng, phần người lao động, phần doanh nghiệp, đoàn phí theo nhân viên.
 * - Người phụ thuộc: đang giảm trừ, sắp hết hạn, chưa có MST, MST trùng giữa hai nhân viên (quyền xem thuế TNCN).
 */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: màn báo cáo — bảng trích bảo hiểm, danh sách người phụ thuộc (đóng góp)
import { useState, type ReactNode } from 'react';
import { DataGrid, ErrorBox, PageHeader, TheDanhSach, ThanhDanhSach, errorText, useApi, useBoLoc, useCan, useNutBang, useQuery, type GridColumn } from '@ketoan/ui-kit';
import { M, P, money, type DanhMuc } from '../lib';

type Tab = 'trich-bh' | 'npt';

type InsLine = {
  runId: string; branchCode: string; employeeId: string; employeeCode: string; employeeName: string; socialInsuranceNo: string | null; masked: boolean;
  insSalary?: number; contributes?: boolean;
  employee?: { bhxh: number; bhyt: number; bhtn: number; total: number };
  employer?: { bhxh: number; bhyt: number; bhtn: number; kpcd: number; total: number };
  unionFee?: number;
};
type InsReport = {
  period: string; lines: InsLine[];
  totals: {
    people: number; contributing: number; insSalary: number; unionFee: number; all: number;
    employee: { bhxh: number; bhyt: number; bhtn: number; total: number };
    employer: { bhxh: number; bhyt: number; bhtn: number; kpcd: number; total: number };
  };
};
type DepState = 'active' | 'expiring' | 'ended' | 'upcoming';
type DepRow = {
  id: string; employeeId: string; employeeCode: string; employeeName: string; branchCode: string; employeeActive: boolean;
  name: string; relation: string; taxCode: string | null; fromMonth: string; toMonth: string | null;
  state: DepState; missingTaxCode: boolean; duplicateTaxCode: boolean;
};
type DepReport = {
  month: string; within: number; rows: DepRow[];
  totals: { all: number; active: number; expiring: number; ended: number; upcoming: number; missingTaxCode: number; duplicateTaxCode: number };
};

const DEP_STATE: Record<DepState, string> = { active: 'Đang giảm trừ', expiring: 'Sắp hết hạn', ended: 'Đã hết', upcoming: 'Chưa tới tháng' };

export function BaoCaoPage() {
  const api = useApi();
  const can = useCan();
  const dm = useQuery({ queryKey: ['nhan-su', 'danh-muc'], queryFn: () => api.get<DanhMuc>(`${M}/danh-muc`) });
  const today = dm.data?.today ?? new Date().toISOString().slice(0, 10);
  const canBh = can(P.blXem);
  const canNpt = can(P.tncnXem);
  const [tab, setTab] = useState<Tab>(canBh ? 'trich-bh' : 'npt');
  const [period, setPeriod] = useState(() => today.slice(0, 7));
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [within, setWithin] = useState(3);
  const [stateFilter, setStateFilter] = useState<'' | DepState | 'no-tax' | 'dup-tax'>('');
  const [branches, setBranches] = useState('');

  const bh = useQuery({
    queryKey: ['nhan-su', 'bao-cao', 'trich-bh', period, branches], enabled: tab === 'trich-bh' && canBh,
    queryFn: () => api.get<InsReport>(`${M}/bao-cao/trich-bh`, { period, branchCodes: branches || undefined }),
  });
  const npt = useQuery({
    queryKey: ['nhan-su', 'bao-cao', 'npt', month, within, branches], enabled: tab === 'npt' && canNpt,
    queryFn: () => api.get<DepReport>(`${M}/bao-cao/nguoi-phu-thuoc`, { month, within, branchCodes: branches || undefined }),
  });
  const err = bh.error ?? npt.error;
  const nbBh = useNutBang();
  const nbNpt = useNutBang();
  const blBh = useBoLoc({ period }, (v) => setPeriod(v.period), { period: today.slice(0, 7) });
  const blNpt = useBoLoc({ month, within, stateFilter }, (v) => { setMonth(v.month); setWithin(v.within); setStateFilter(v.stateFilter); },
    { month: today.slice(0, 7), within: 3, stateFilter: '' as const });

  const num = (f: (l: InsLine) => number | undefined) => (l: InsLine) => (l.masked ? null : f(l) ?? 0);
  const bhCols: GridColumn<InsLine>[] = [
    { key: 'branchCode', header: 'CN', type: 'code', width: 70 },
    { key: 'employeeCode', header: 'Mã NV', type: 'code', width: 80 },
    { key: 'employeeName', header: 'Họ tên', width: 180, value: (l) => (l.masked ? `${l.employeeName} (bảo mật)` : l.employeeName) },
    { key: 'socialInsuranceNo', header: 'Số sổ BHXH', type: 'code', width: 110, value: (l) => l.socialInsuranceNo ?? '' },
    { key: 'insSalary', header: <span title="Lương làm căn cứ đóng BHXH, BHYT (đã giới hạn trần)">Lương đóng BH</span>, title: 'Lương đóng BH', type: 'money', width: 120, sum: true, value: num((l) => l.insSalary) },
    { key: 'eBhxh', header: 'NLĐ BHXH', type: 'money', width: 100, sum: true, value: num((l) => l.employee?.bhxh) },
    { key: 'eBhyt', header: 'NLĐ BHYT', type: 'money', width: 100, sum: true, value: num((l) => l.employee?.bhyt) },
    { key: 'eBhtn', header: 'NLĐ BHTN', type: 'money', width: 100, sum: true, value: num((l) => l.employee?.bhtn) },
    { key: 'eTotal', header: 'NLĐ cộng', type: 'money', width: 110, sum: true, bold: true, value: num((l) => l.employee?.total) },
    { key: 'dBhxh', header: 'DN BHXH', type: 'money', width: 100, sum: true, value: num((l) => l.employer?.bhxh) },
    { key: 'dBhyt', header: 'DN BHYT', type: 'money', width: 100, sum: true, value: num((l) => l.employer?.bhyt) },
    { key: 'dBhtn', header: 'DN BHTN', type: 'money', width: 100, sum: true, value: num((l) => l.employer?.bhtn) },
    { key: 'dKpcd', header: 'DN KPCĐ', type: 'money', width: 100, sum: true, value: num((l) => l.employer?.kpcd) },
    { key: 'dTotal', header: 'DN cộng', type: 'money', width: 110, sum: true, bold: true, value: num((l) => l.employer?.total) },
    { key: 'unionFee', header: 'Đoàn phí', type: 'money', width: 100, sum: true, value: num((l) => l.unionFee) },
    { key: 'contributes', header: <span title="Tháng này người này có đóng BH không (nghỉ không lương từ số ngày cài đặt trở lên thì không đóng)">Đóng</span>, title: 'Đóng BH', width: 60,
      value: (l) => (l.masked ? '' : l.contributes ? '✓' : 'Không') },
  ];
  const nptCols: GridColumn<DepRow>[] = [
    { key: 'employeeCode', header: 'Mã NV', type: 'code', width: 80 },
    { key: 'employeeName', header: 'Nhân viên', width: 170, value: (r) => (r.employeeActive ? r.employeeName : `${r.employeeName} (ngừng dùng)`) },
    { key: 'branchCode', header: 'CN', type: 'code', width: 70 },
    { key: 'name', header: 'Người phụ thuộc', width: 170 },
    { key: 'relation', header: 'Quan hệ', width: 90 },
    { key: 'taxCode', header: 'MST', type: 'code', width: 110, value: (r) => r.taxCode ?? '' },
    { key: 'fromMonth', header: 'Từ tháng', type: 'code', width: 80 },
    { key: 'toMonth', header: 'Đến tháng', type: 'code', width: 80, value: (r) => r.toMonth ?? '' },
    { key: 'state', header: 'Trạng thái', width: 110, value: (r) => DEP_STATE[r.state] },
    { key: 'flags', header: 'Cần xử lý', width: 220, value: (r) => [r.missingTaxCode && (r.state === 'active' || r.state === 'expiring') ? 'Chưa có MST' : '', r.duplicateTaxCode ? 'MST trùng với nhân viên khác' : ''].filter(Boolean).join(' · ') },
  ];
  const depRows = (npt.data?.rows ?? []).filter((r) => {
    if (!stateFilter) return true;
    if (stateFilter === 'no-tax') return r.missingTaxCode && (r.state === 'active' || r.state === 'expiring');
    if (stateFilter === 'dup-tax') return r.duplicateTaxCode;
    return r.state === stateFilter;
  });
  const t = bh.data?.totals;
  const nt = npt.data?.totals;
  const tabs: [Tab, ReactNode][] = [];
  if (canBh) tabs.push(['trich-bh', <span title="Lương đóng, phần người lao động, phần doanh nghiệp theo nhân viên">Bảng trích bảo hiểm</span>]);
  if (canNpt) tabs.push(['npt', <span title="Đang giảm trừ, sắp hết hạn, chưa có MST">Người phụ thuộc</span>]);
  return (
    <div>
      <PageHeader title="Báo cáo nhân sự – lương" code="NSU18"
        subtitle="Chỉ xem. Bảng trích bảo hiểm lấy bảng lương tháng đã ghi sổ (số đúng như lúc ghi sổ, không tính lại). Người phụ thuộc lấy từ hồ sơ nhân viên (NSU02)." />
      <ErrorBox error={err ? errorText(err) : null} />
      <div className="card">
        <TheDanhSach<Tab> chon={tab} onChon={setTab} ds={tabs} />
        {tab === 'trich-bh' && canBh && <>
          <ThanhDanhSach lamMoi={() => void bh.refetch()} bang={nbBh}
            chiNhanh={{ value: branches, onChange: setBranches }}
            boLoc={blBh.boLoc(
              <label>Kỳ <input className="input" type="month" value={blBh.nhap.period} onChange={(e) => blBh.dat('period', e.target.value)} title="Kỳ lương YYYY-MM" style={{ width: 140 }} /></label>,
            )} />
          <DataGrid<InsLine> gon exportRef={nbBh.xuat} columnsRef={nbBh.cot} rows={bh.data?.lines ?? []} columns={bhCols} rowKey={(l) => `${l.runId}-${l.employeeId}`}
            storageKey="nhan-su-bao-cao-trich-bh" exportName={`trich-bao-hiem-${period}`} emptyText="Không có bảng lương tháng đã ghi sổ trong kỳ." />
          {t && <div className="muted" style={{ padding: '6px 10px' }}>
            {t.people} người, {t.contributing} người đóng BH · Người lao động {money(t.employee.total)} đ · Doanh nghiệp {money(t.employer.total)} đ · Đoàn phí {money(t.unionFee)} đ
            {' '}· Tổng trích <b>{money(t.all)} đ</b>
            {(bh.data?.lines ?? []).some((l) => l.masked) && ' · Dòng nhóm lương bảo mật không hiện số, tổng vẫn gồm các dòng đó.'}
          </div>}
          <div className="muted" style={{ padding: '6px 10px' }}>Đối chiếu: cộng NLĐ + DN theo từng quỹ khớp số phát sinh Có các tài khoản bảo hiểm của kỳ từ bảng lương; số phải nộp theo đơn vị BHXH xem ở NSU17.</div>
        </>}
        {tab === 'npt' && canNpt && <>
          <ThanhDanhSach lamMoi={() => void npt.refetch()} bang={nbNpt}
            chiNhanh={{ value: branches, onChange: setBranches }}
            boLoc={blNpt.boLoc(<>
              <label>Tháng <input className="input" type="month" value={blNpt.nhap.month} onChange={(e) => blNpt.dat('month', e.target.value)} title="Tháng xem trạng thái giảm trừ" style={{ width: 140 }} /></label>
              <label>Sắp hết hạn trong <input className="input" type="number" min={0} max={24} value={blNpt.nhap.within} onChange={(e) => blNpt.dat('within', Math.max(0, Math.min(24, Number(e.target.value) || 0)))}
                title="Người phụ thuộc có tháng kết thúc trong số tháng này (tính cả tháng đang xem) là Sắp hết hạn; 0 = không nhắc" style={{ width: 70 }} /> tháng</label>
              <label>Hiện <select className="input" value={blNpt.nhap.stateFilter} onChange={(e) => blNpt.dat('stateFilter', e.target.value as typeof stateFilter)} title="Lọc theo trạng thái" style={{ width: 170 }}>
                <option value="">Tất cả</option>
                <option value="active">Đang giảm trừ</option>
                <option value="expiring">Sắp hết hạn</option>
                <option value="ended">Đã hết</option>
                <option value="upcoming">Chưa tới tháng</option>
                <option value="no-tax">Chưa có MST</option>
                <option value="dup-tax">MST trùng</option>
              </select></label>
            </>)} />
          <DataGrid<DepRow> gon exportRef={nbNpt.xuat} columnsRef={nbNpt.cot} rows={depRows} columns={nptCols} rowKey={(r) => r.id}
            storageKey="nhan-su-bao-cao-npt" exportName={`nguoi-phu-thuoc-${month}`} emptyText="Không có người phụ thuộc." />
          {nt && <div className="muted" style={{ padding: '6px 10px' }}>
            {nt.active} đang giảm trừ · {nt.expiring} sắp hết hạn · {nt.ended} đã hết · {nt.upcoming} chưa tới tháng · {nt.missingTaxCode} chưa có MST · {nt.duplicateTaxCode} MST trùng.
            {' '}Sửa người phụ thuộc ở hồ sơ nhân viên (NSU02) hoặc nhập Excel.
          </div>}
        </>}
      </div>
    </div>
  );
}
