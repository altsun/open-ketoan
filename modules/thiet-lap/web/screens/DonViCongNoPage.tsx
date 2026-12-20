/**
 * TI16 — ĐƠN VỊ CÔNG NỢ NỘI BỘ: mỗi chi nhánh, cửa hàng, kho thuộc đơn vị nào khi ghi phải thu, phải trả nội bộ, từ ngày nào.
 * Hệ thống điền đề xuất, người dùng chỉ sửa dòng sai. Màn KHÔNG bật cách ghi mới: việc đó ở HT13, sau khi kế toán trưởng xác nhận.
 */
import { useMemo, useState } from 'react';
import { DataGrid, Empty, ErrorBox, Field, KpiCards, Loading, Modal, NgayInput, PageHeader, errorText, useApi, useMutation, useQuery, useQueryClient, type GridColumn } from '@ketoan/ui-kit';
import { LY_DO, NGAY_BAT_DAU, PHAT_HIEN, datDong, dienDeXuat, hieuLuc, khacDeXuat, locDong, luaChon, type DonViCongNo, type DongDonVi, type Loc, type Nhap } from '../lib/don-vi-cong-no';

const API = '/api/v1/co-cau/internal-units';
const KHONG_THUOC = '-';   // không trùng được với mã đơn vị đang chọn: giá trị của <option>, đổi ra null trước khi gửi
const ngayVN = (s: string) => s.split('-').reverse().join('/');

export function DonViCongNoPage() {
  const api = useApi();
  const qc = useQueryClient();
  const [date, setDate] = useState(NGAY_BAT_DAU);
  const [nhap, setNhap] = useState<Nhap>({});
  const [loc, setLoc] = useState<Loc>('tat-ca');
  const [hoi, setHoi] = useState(false);
  const [lyDo, setLyDo] = useState('');
  const [xong, setXong] = useState('');
  const q = useQuery({ queryKey: ['thiet-lap', 'don-vi-cong-no', date], enabled: /^\d{4}-\d{2}-\d{2}$/.test(date), queryFn: () => api.get<DonViCongNo>(API, { date }) });
  const rows = useMemo(() => q.data?.rows ?? [], [q.data]);
  const hl = useMemo(() => hieuLuc(rows, nhap), [rows, nhap]);
  const ten = useMemo(() => new Map(rows.map((r) => [r.code, r.name])), [rows]);
  const dem = (l: Loc) => locDong(rows, l, nhap, hl).length;
  const soSua = Object.keys(nhap).length;
  const luu = useMutation({
    mutationFn: () => api.put<{ saved: number }>(API, { validFrom: date, reason: lyDo.trim(), items: Object.entries(nhap).map(([branchCode, unitCode]) => ({ branchCode, unitCode })) }),
    onSuccess: (r) => { setXong(`Đã lưu ${r.saved} dòng, áp dụng từ ${ngayVN(date)}.`); setNhap({}); setHoi(false); setLyDo(''); setLoc('tat-ca'); void qc.invalidateQueries({ queryKey: ['thiet-lap', 'don-vi-cong-no'] }); },
  });
  const doi = (r: DongDonVi, v: string) => { setXong(''); setNhap((n) => datDong(n, r, v === KHONG_THUOC ? null : v)); };
  const nhan = (v: string | null | undefined) => (v === undefined ? 'Chưa khai' : v === null ? 'Không thuộc' : `${v} · ${ten.get(v) ?? ''}`);

  const cot: GridColumn<DongDonVi>[] = [
    { key: 'code', header: 'Mã', type: 'code', width: 100, bold: true },
    { key: 'name', header: 'Tên đơn vị', width: 210 },
    { key: 'levelLabel', header: 'Cấp', width: 90 },
    { key: 'parentCode', header: 'Thuộc', type: 'code', width: 90 },
    { key: 'chon', header: 'Đơn vị công nợ', width: 250, value: (r) => nhan(hl.get(r.code)), title: 'Chọn để sửa. Dòng chưa khai riêng thì theo cấp trên',
      render: (r) => {
        const v = hl.get(r.code);
        return (
          <select aria-label={`Đơn vị công nợ của ${r.code}`} value={v === undefined ? '' : v ?? KHONG_THUOC} onChange={(e) => e.target.value && doi(r, e.target.value)} style={{ width: '100%', fontWeight: r.code in nhap ? 700 : undefined }}>
            {v === undefined && <option value="">Chưa khai</option>}
            {luaChon(r, hl).map((c) => <option key={c} value={c}>{nhan(c)}</option>)}
            <option value={KHONG_THUOC}>Không thuộc đơn vị nào</option>
          </select>
        );
      } },
    { key: 'cach', header: 'Căn cứ', width: 130, value: (r) => (r.code in nhap ? 'Đang sửa' : r.basis === 'direct' || r.basis === 'unmapped' ? 'Khai riêng' : hl.get(r.code) === undefined ? 'Chưa khai' : 'Theo cấp trên') },
    { key: 'deXuat', header: 'Đề xuất', width: 110, type: 'code', value: (r) => r.suggestedUnitCode ?? '', render: (r) => <span className={khacDeXuat(r, hl.get(r.code)) ? 'badge badge-warn' : ''}>{r.suggestedUnitCode ?? '—'}</span> },
    { key: 'lyDo', header: 'Vì sao đề xuất', width: 290, value: (r) => LY_DO[r.suggestedReason] ?? r.suggestedReason },
    { key: 'taxId', header: 'MST', type: 'code', width: 130 },
    { key: 'warehouses', header: 'Kho bên trong', width: 200, value: (r) => r.warehouses.join(', '), title: 'Kho theo đơn vị chứa nó, không khai riêng' },
    { key: 'findings', header: 'Cần xem', width: 220, value: (r) => r.findings.filter((f) => f !== 'not-declared').map((f) => PHAT_HIEN[f] ?? f).join('; ') },
    { key: 'versions', header: 'Các lần khai', width: 260, value: (r) => r.versions.map((x) => `${ngayVN(x.validFrom)}: ${x.unitCode ?? 'không thuộc'}`).join('; ') },
  ];
  const ds = locDong(rows, loc, nhap, hl);

  return (
    <>
      <PageHeader title="Đơn vị công nợ nội bộ" code="TI16" helpKey="don-vi-cong-no-noi-bo"
        subtitle="Chuyển kho, chuyển tiền giữa hai đơn vị khác nhau thì ghi phải thu, phải trả nội bộ; trong cùng đơn vị thì không."
        actions={<>
          <button type="button" className="btn" disabled={!rows.length} onClick={() => { setXong(''); setNhap((n) => dienDeXuat(rows, n)); setLoc('dang-sua'); }}>Điền theo đề xuất</button>
          <button type="button" className="btn" disabled={!soSua} onClick={() => { setNhap({}); setLoc('tat-ca'); }}>Bỏ phần đang sửa</button>
          <button type="button" className="btn btn-primary" disabled={!soSua} onClick={() => { luu.reset(); setHoi(true); }}>Lưu{soSua ? ` ${soSua} dòng` : ''}</button>
        </>} />
      <div className="card">
        <Field label="Xem và áp dụng từ ngày" hint={soSua ? 'Lưu hoặc bỏ phần đang sửa trước khi đổi ngày' : undefined}>
          <NgayInput value={date} disabled={!!soSua} onChange={(e) => { setXong(''); setDate(e.target.value); }} />
        </Field>
        <p className="muted">
          {q.data?.policy === 'mapping'
            ? 'Cách ghi theo đơn vị công nợ ĐANG BẬT ở ngày này: khai báo quyết định tài khoản của phiếu chuyển kho, chuyển tiền.'
            : 'Cách ghi theo đơn vị công nợ chưa bật ở ngày này. Khai trước ở đây không đổi bút toán nào.'}
        </p>
        {xong && <p role="status"><span className="badge badge-ok">{xong}</span></p>}
      </div>
      <KpiCards items={[
        { key: 'tat-ca', label: 'Tất cả đơn vị', value: rows.length, onClick: () => setLoc('tat-ca') },
        { key: 'chua-khai', label: 'Chưa khai', value: q.data ? dem('chua-khai') : undefined, tone: !q.data ? undefined : dem('chua-khai') ? 'warn' : 'ok', onClick: () => setLoc('chua-khai') },
        { key: 'khac', label: 'Khác đề xuất', value: q.data ? dem('khac-de-xuat') : undefined, tone: 'info', onClick: () => setLoc('khac-de-xuat') },
        { key: 'phat-hien', label: 'Cần xem lại', value: q.data ? dem('phat-hien') : undefined, tone: !q.data ? undefined : dem('phat-hien') ? 'bad' : 'ok', onClick: () => setLoc('phat-hien') },
      ]} />
      <div className="card">
        <ErrorBox error={q.error ? errorText(q.error) : null} />
        {q.isLoading ? <Loading /> : q.error ? null : !ds.length ? <Empty text={rows.length ? 'Không có dòng nào thuộc nhóm đang lọc' : 'Chưa có đơn vị nào trong Cơ cấu tổ chức'} /> : (
          <DataGrid storageKey="thiet-lap.don-vi-cong-no" rows={ds} rowKey={(r) => r.code} columns={cot} footerLabel={false}
            exportName={`don-vi-cong-no-${date}`} exportTitle="ĐƠN VỊ CÔNG NỢ NỘI BỘ" />
        )}
      </div>
      {hoi && (
        <Modal title="Lưu đơn vị công nợ nội bộ" onClose={() => !luu.isPending && setHoi(false)}
          footer={<>
            <button type="button" className="btn" disabled={luu.isPending} onClick={() => setHoi(false)}>Quay lại</button>
            <button type="button" className="btn btn-primary" disabled={luu.isPending || lyDo.trim().length < 5} onClick={() => luu.mutate()}>{luu.isPending ? 'Đang lưu…' : 'Lưu'}</button>
          </>}>
          <p>Lưu <b>{soSua}</b> dòng, áp dụng từ <b>{ngayVN(date)}</b>. Sau khi lưu, lần khai kế tiếp của các dòng này không được sớm hơn ngày đó.</p>
          <Field label="Lý do" hint="Ít nhất 5 ký tự, ghi vào nhật ký kiểm soát"><input value={lyDo} maxLength={500} autoFocus onChange={(e) => setLyDo(e.target.value)} /></Field>
          <ErrorBox error={luu.error ? errorText(luu.error) : null} />
        </Modal>
      )}
    </>
  );
}
