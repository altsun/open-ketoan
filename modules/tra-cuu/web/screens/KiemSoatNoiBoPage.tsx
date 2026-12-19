/**
 * TC02 — TRUNG TÂM KIỂM SOÁT NỘI BỘ. Hai việc kế toán phải theo tới cuối, mỗi việc một thẻ, KHÔNG cộng chung:
 *   A  hàng chuyển kho còn chờ nhận (số như HH01)
 *   B  công nợ nội bộ giữa các đơn vị hạch toán: hai phía có khớp không, còn phải thanh toán bao nhiêu
 * Chỉ đọc. Bấm dòng A mở hộp xem chứng từ ngay trên màn (bộ lọc giữ nguyên). Quyền: reports:read như hai API nó gọi.
 */
import { useMemo, useState } from 'react';
import { BranchCheckList, ChungTuKeToan, DataGrid, Empty, ErrorBox, FilterLayout, KpiCards, Loading, PageHeader, PeriodField, TheDanhSach, errorText, useApi, useQuery, type GridColumn } from '@ketoan/ui-kit';
import { soNgayCho, trangThaiCap, xepCap, xepCho, type CapDonVi, type DoiSoatCap, type DongCho, type HangCho } from '../lib/kiem-soat-noi-bo';

type The = 'hang' | 'cap';
const ngay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Hàng chờ có thể xuất từ lâu: mặc định nhìn lại 12 tháng. */
const macDinh = () => { const n = new Date(); return { from: ngay(new Date(n.getFullYear() - 1, n.getMonth(), 1)), to: ngay(n), branchCodes: '' }; };

export function KiemSoatNoiBoPage() {
  const api = useApi();
  const [f, setF] = useState(macDinh);
  const [the, setThe] = useState<The>('hang');
  const [mo, setMo] = useState<string | null>(null);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const qa = useQuery({ queryKey: ['tra-cuu', 'ksnb', 'hang', f], queryFn: () => api.get<HangCho>('/api/v1/reports/stock-transfers', { ...f, status: 'pending' }) });
  // Đối soát cặp cộng cả sổ nội bộ tới ngày xem, nặng ở đơn vị nhiều cửa hàng: chỉ tải khi mở thẻ B.
  const qb = useQuery({ queryKey: ['tra-cuu', 'ksnb', 'cap', f.to], enabled: the === 'cap', staleTime: 300_000, queryFn: () => api.get<DoiSoatCap>('/api/v1/reports/internal-pairs', { to: f.to }) });
  const a = qa.data, b = qb.data;
  const dongA = useMemo(() => xepCho(a?.rows ?? []), [a]);
  const dongB = useMemo(() => xepCap(b?.rows ?? []), [b]);

  const cotA: GridColumn<DongCho>[] = [
    { key: 'outDate', header: 'Ngày xuất', type: 'date', width: 95 },
    { key: 'cho', header: 'Đã chờ (ngày)', type: 'number', width: 95, value: (r) => soNgayCho(r.outDate, f.to) },
    { key: 'docNo', header: 'Số chứng từ', type: 'code', width: 130, bold: true },
    { key: 'fromBranch', header: 'Nơi giao', type: 'code', width: 90 },
    { key: 'toBranch', header: 'Nơi nhận', type: 'code', width: 90 },
    { key: 'sku', header: 'Mã hàng', type: 'code', width: 110 },
    { key: 'name', header: 'Tên hàng', width: 230 },
    { key: 'unit', header: 'ĐVT', width: 60 },
    { key: 'outQty', header: 'SL xuất', type: 'qty', sum: true, width: 85 },
    { key: 'inQty', header: 'SL đã nhận', type: 'qty', sum: true, width: 85 },
    { key: 'pendingQty', header: 'SL còn chờ', type: 'qty', sum: true, width: 85, bold: true },
    { key: 'pendingValue', header: 'Giá trị đang chờ', type: 'money', sum: true, width: 120, title: 'Để trống khi tháng chưa tính giá vốn' },
  ];
  const cotB: GridColumn<CapDonVi>[] = [
    { key: 'state', header: 'Tình trạng', width: 190, value: (r) => trangThaiCap(r.state).text, render: (r) => <span className={`badge ${trangThaiCap(r.state).badge}`}>{trangThaiCap(r.state).text}</span> },
    { key: 'unitCode', header: 'Đơn vị', type: 'code', width: 100 },
    { key: 'unitName', header: 'Tên đơn vị', width: 190 },
    { key: 'counterUnitCode', header: 'Đơn vị đối ứng', type: 'code', width: 110 },
    { key: 'counterUnitName', header: 'Tên đơn vị đối ứng', width: 190 },
    { key: 'balance', header: 'Số dư phía đơn vị', type: 'money', width: 140, title: 'Dương: phải thu đơn vị kia; âm: phải trả' },
    { key: 'counterBalance', header: 'Số dư phía đối ứng', type: 'money', width: 140, title: 'Dương: phải thu đơn vị này; âm: phải trả' },
    { key: 'diff', header: 'Chênh lệch', type: 'money', width: 120, bold: true, title: 'Cộng số dư hai phía; khớp thì bằng 0' },
  ];

  return (
    <>
      <PageHeader title="Trung tâm kiểm soát nội bộ" code="TC02" helpKey="kiem-soat-noi-bo"
        subtitle="Hàng chuyển kho còn chờ nhận và công nợ giữa các đơn vị hạch toán. Hai số khác bản chất nên không cộng với nhau." />
      <FilterLayout boThamSo={{ value: f, onApply: setF }}
        filters={<>
          <PeriodField from={f.from} to={f.to} onChange={(from, to) => set({ from, to })} />
          <BranchCheckList value={f.branchCodes} onChange={(branchCodes) => set({ branchCodes })} />
        </>}>
        <KpiCards items={[
          { key: 'a-dong', label: 'A · Dòng hàng còn chờ nhận', value: a?.totals.pendingLines, tone: !a ? undefined : a.totals.pendingLines ? 'warn' : 'ok', onClick: () => setThe('hang') },
          { key: 'a-tien', label: 'A · Giá trị đang chờ', value: a?.totals.pendingValue, onClick: () => setThe('hang') },
          { key: 'b-lech', label: b ? 'B · Cặp đơn vị chưa khớp' : 'B · Cặp chưa khớp (bấm để tải)', value: b?.totals.mismatched, tone: !b ? undefined : b.totals.mismatched ? 'bad' : 'ok', onClick: () => setThe('cap') },
          { key: 'b-mo', label: b ? 'B · Cặp khớp, còn phải thanh toán' : 'B · Còn phải thanh toán (bấm để tải)', value: b?.totals.open, tone: 'info', onClick: () => setThe('cap') },
        ]} />
        <div className="card">
          <TheDanhSach<The> chon={the} onChon={setThe} ds={[['hang', `A · Hàng còn chờ nhận${a ? ` (${a.rows.length})` : ''}`], ['cap', `B · Cặp đơn vị hạch toán${b ? ` (${b.rows.length})` : ''}`]]} />
          {the === 'hang' ? (
            <>
              <ErrorBox error={qa.error ? errorText(qa.error) : null} />
              {qa.isLoading ? <Loading /> : qa.error ? null : !dongA.length ? <Empty text="Mọi phiếu chuyển kho trong khoảng này đã nhận đủ" /> : (
                <DataGrid storageKey="tra-cuu.ksnb-hang" rows={dongA} rowKey={(r) => `${r.eventId}-${r.sku}`} columns={cotA} onRowClick={(r) => setMo(r.docKey)}
                  exportName={`hang-cho-nhan-${f.to}`} exportTitle="HÀNG CHUYỂN KHO CÒN CHỜ NHẬN" footerLabel="Cộng"
                  note={<span>{a?.totals.pendingUnvalued ? `${a.totals.pendingUnvalued} dòng chưa có giá vốn, chưa cộng vào giá trị. ` : ''}Bấm dòng để xem chứng từ và bút toán. Xem đủ cả phiếu đã nhận: <a href="/bao-cao/chuyen-kho" target="_blank" rel="noreferrer">Bảng kê chuyển kho (HH01)</a>.</span>} />
              )}
            </>
          ) : (
            <>
              <ErrorBox error={qb.error ? errorText(qb.error) : null} />
              {qb.isLoading ? <Loading /> : qb.error ? null : !dongB.length ? <Empty text="Chưa có công nợ nội bộ giữa hai đơn vị hạch toán khác nhau" /> : (
                <DataGrid storageKey="tra-cuu.ksnb-cap" rows={dongB} rowKey={(r) => `${r.unitCode}|${r.counterUnitCode}`} columns={cotB} footerLabel={false}
                  exportName={`cap-don-vi-${f.to}`} exportTitle="ĐỐI SOÁT CẶP ĐƠN VỊ HẠCH TOÁN"
                  note={<span>Số dư tính tới hết ngày {f.to.split('-').reverse().join('/')}, mọi chi nhánh. Tìm chứng từ gây lệch: <a href="/bao-cao/so-chi-tiet-cong-no" target="_blank" rel="noreferrer">Chi tiết công nợ theo đối tượng (ACC40)</a>.</span>} />
              )}
            </>
          )}
        </div>
      </FilterLayout>
      {mo && <ChungTuKeToan docKey={mo} onClose={() => setMo(null)} />}
    </>
  );
}
