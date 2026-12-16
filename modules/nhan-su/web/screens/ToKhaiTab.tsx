/**
 * NSU11 thẻ "Tờ khai 05/KK" (PHASE-044 G08, mockup "Tờ khai 05/KK-TNCN"): số chỉ tiêu của quý theo mẫu TT 89/2026 tách cư trú / không cư trú,
 * khối kiểm trước khi nộp, hạn nộp (cuối tháng đầu quý sau, tô vàng còn ≤ 5 ngày, đỏ quá hạn), các lần đã nộp. Nút Ghi nhận đã nộp (lần đầu /
 * khai bổ sung) và Huỷ ghi nhận (lần mới nhất) cho người có quyền duyệt thuế TNCN. Xuất XML chờ mẫu / XSD — chưa có nút.
 */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): thẻ tờ khai 05/KK-TNCN ở NSU11 (đóng góp)
import { useState } from 'react';
import { DataGrid, ThanhDanhSach, errorText, useApi, useBoLoc, useCan, useChonDong, useNutBang, useQuery, useQueryClient, type GridColumn } from '@ketoan/ui-kit';
import { DEADLINE, M, P, PIT_ROWS, money, type PitDeclView, type PitDeclaration } from '../lib';
import { ToKhaiNopForm } from './ToKhaiNopForm';

const quarterOf = (d: string) => `${d.slice(0, 4)}-Q${Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1}`;
const so = (n: number, count?: boolean) => (count ? String(n) : money(n));
type Line = (typeof PIT_ROWS)[number];

export function ToKhaiTab({ today, onNotice, onError }: { today: string; onNotice: (m: string) => void; onError: (m: string | null) => void }) {
  const api = useApi();
  const can = useCan();
  const qc = useQueryClient();
  const [period, setPeriod] = useState(() => quarterOf(today));
  const [nop, setNop] = useState(false);
  const [busy, setBusy] = useState(false);
  const nb = useNutBang();
  const nbLs = useNutBang();
  const q = useQuery({ queryKey: ['nhan-su', 'to-khai-tncn', period], queryFn: () => api.get<PitDeclView>(`${M}/thue-tncn/to-khai`, { period }) });
  const v = q.data;
  const history = v?.history ?? [];
  const ch = useChonDong(history, (d) => d.id);
  const pick = ch.so === 1 ? ch.daChon[0]! : null;
  const bl = useBoLoc({ period }, (x) => { setPeriod(x.period); ch.boChon(); }, { period: quarterOf(today) });
  const latest = history.find((d) => d.status === 'submitted') ?? null;

  async function huy(d: PitDeclaration) {
    const reason = window.prompt(`Lý do huỷ ghi nhận nộp tờ khai quý ${d.period} (${d.seq ? `bổ sung lần ${d.seq}` : 'lần đầu'})`)?.trim();
    if (!reason) return;
    setBusy(true); onError(null);
    try {
      await api.post(`${M}/thue-tncn/to-khai/${d.id}/huy`, { version: d.rowVersion, reason });
      ch.boChon();
      onNotice(`Đã huỷ ghi nhận nộp tờ khai quý ${d.period}`);
      await qc.invalidateQueries({ queryKey: ['nhan-su', 'to-khai-tncn'] });
    } catch (e) { onError(errorText(e)); } finally { setBusy(false); }
  }

  const changed = new Set(v?.changed ?? []);
  const cols: GridColumn<Line>[] = [
    { key: 'no', header: 'Chỉ tiêu', type: 'code', width: 90 },
    { key: 'label', header: 'Nội dung', width: 360, value: (l) => `${l.label}${l.note ? ` (${l.note})` : ''}${changed.has(l.total) ? ' ●' : ''}` },
    { key: 'res', header: 'Cư trú', type: 'money', width: 140, value: (l) => (v && l.res ? v.figures[l.res] : null), render: (l) => (v && l.res ? so(v.figures[l.res], l.count) : '—') },
    { key: 'non', header: 'Không cư trú', type: 'money', width: 140, value: (l) => (v && l.non ? v.figures[l.non] : null), render: (l) => (v && l.non ? so(v.figures[l.non], l.count) : '—') },
    { key: 'total', header: 'Cộng', type: 'money', width: 150, bold: true, value: (l) => (v ? v.figures[l.total] : null), render: (l) => (v ? so(v.figures[l.total], l.count) : '') },
  ];
  const hCols: GridColumn<PitDeclaration>[] = [
    ch.cot,
    { key: 'seq', header: 'Lần khai', width: 110, value: (d) => (d.seq ? `Bổ sung lần ${d.seq}` : 'Lần đầu') },
    { key: 'submittedDate', header: 'Ngày nộp', type: 'code', width: 100 },
    { key: 'c42', header: 'Thuế đã khấu trừ [42]', type: 'money', width: 150, value: (d) => d.figures.c42 },
    { key: 'c15', header: 'Số người [15]', width: 90, value: (d) => String(d.figures.c15) },
    { key: 'status', header: 'Trạng thái', width: 110, value: (d) => (d.status === 'submitted' ? 'Đã nộp' : 'Đã huỷ') },
    { key: 'note', header: 'Ghi chú', width: 220, value: (d) => d.cancelledReason ?? d.note },
    { key: 'createdBy', header: 'Người ghi nhận', width: 140 },
  ];
  const blocks = v?.findings.filter((f) => f.level === 'block') ?? [];
  const warns = v?.findings.filter((f) => f.level === 'warn') ?? [];
  const lan = v ? (v.next.kind === 'lan-dau' ? 'lần đầu' : `bổ sung lần ${v.next.seq}`) : '';
  return (
    <>
      <ThanhDanhSach lamMoi={() => void q.refetch()} bang={nb}
        them={can(P.tncnDuyet) && v ? { chinh: { key: 'nop', label: `Ghi nhận đã nộp (${lan})`, onClick: () => { onError(null); setNop(true); } }, luaChon: [] } : undefined}
        boLoc={bl.boLoc(
          <label>Quý <input className="input" value={bl.nhap.period} onChange={(e) => bl.dat('period', e.target.value.trim())} placeholder="YYYY-Q1" title="Quý YYYY-Q1…Q4" style={{ width: 100 }} /></label>,
        )} />
      {q.error && <div className="alert alert-error" role="alert">{errorText(q.error)}</div>}
      {v && <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <div>[01] Kỳ tính thuế: <b>quý {v.period.slice(6)} năm {v.period.slice(0, 4)}</b></div>
        <div>[02] / [03]: <b>{latest ? `đã nộp ${latest.seq ? `bổ sung lần ${latest.seq}` : 'lần đầu'}` : 'chưa nộp'}</b> · lần tới: {lan}</div>
        <div>Hạn nộp <span className="badge" style={DEADLINE[v.state].style}>{v.deadline} · {v.state === 'da-nop' ? 'Đã nộp' : DEADLINE[v.state].label}</span></div>
        <div className="muted">[04]–[10] người nộp thuế lấy từ hồ sơ sổ khi khai trên cổng thuế; [14] phân bổ chi nhánh khác tỉnh làm ở G09.</div>
      </div>}
      <DataGrid<Line> gon exportRef={nb.xuat} columnsRef={nb.cot} rows={v ? PIT_ROWS : []} columns={cols} rowKey={(l) => l.no} storageKey="nhan-su-to-khai-tncn"
        exportName={`to-khai-05kk-${period}`} emptyText="Đang tải…" />
      {v && <div className="card-body" style={{ display: 'grid', gap: 4 }}>
        <b>Kiểm tra trước khi nộp</b>
        {blocks.map((f) => <div key={f.code} style={{ color: '#8C1D18' }}>✗ {f.title}</div>)}
        {!blocks.length && <div style={{ color: '#165C35' }}>✓ [16] ≤ [15]; [23] ≤ [20]; [42] &lt; [29] và [42] &lt; [32]</div>}
        {warns.map((f) => <div key={f.code} style={{ color: '#5C3B00' }}>⚠ {f.title}</div>)}
        {!warns.length && v.figures.c42 > 0 && <div style={{ color: '#165C35' }}>✓ Đã nộp thuế (3335) đủ {money(v.paid)} đ</div>}
        {v.next.kind === 'bo-sung' && (v.changed.length
          ? <div style={{ color: '#5C3B00' }}>⚠ Số liệu đổi so với lần đã nộp (dòng có ●) — cần khai bổ sung lần {v.next.seq}</div>
          : <div className="muted">Số liệu khớp lần đã nộp.</div>)}
        <div className="muted">Nguồn: bảng lương / đợt thưởng đã ghi sổ có kỳ chi {v.from} → {v.to}, cả đơn vị (xem chi tiết ở thẻ Bảng kê). Quý đã nộp: không bỏ ghi sổ bảng trong quý được. Tệp XML chờ mẫu / XSD của cơ quan thuế.</div>
      </div>}
      {history.length > 0 && <>
        <ThanhDanhSach lamMoi={() => void q.refetch()} bang={nbLs}
          chon={{ so: ch.so, boChon: ch.boChon, thaoTac: <>
            {can(P.tncnDuyet) && <button type="button" className="btn btn-sm" disabled={busy || !pick || pick.status !== 'submitted' || pick.id !== latest?.id}
              title={pick && pick.id !== latest?.id ? 'Chỉ huỷ được lần nộp mới nhất' : 'Huỷ ghi nhận nộp nhầm (giữ bản ghi, kèm lý do)'} onClick={() => pick && void huy(pick)}>Huỷ ghi nhận</button>}
          </> }} />
        <DataGrid<PitDeclaration> gon exportRef={nbLs.xuat} columnsRef={nbLs.cot} rows={history} columns={hCols} rowKey={(d) => d.id} storageKey="nhan-su-to-khai-tncn-lan"
          exportName={`to-khai-05kk-lan-nop-${period}`} emptyText="Chưa nộp lần nào." />
      </>}
      {nop && v && <ToKhaiNopForm view={v} onClose={() => setNop(false)} onDone={onNotice} />}
    </>
  );
}
