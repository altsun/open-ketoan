/**
 * Thẻ Cấu hình của Chi tiết thư viện (B3b, PHASE-030 · 26 §7.1): cấu hình của đơn vị cho thư viện này — bật / tắt (thư viện tuỳ chọn),
 * đọc theo ngày chứng từ / hôm nay (thư viện tham số), hạ mức luật của thư viện, giá trị ghi đè có ngày hiệu lực. Mỗi lần lưu là một
 * phiên bản mới (chỉ thêm), lý do bắt buộc; ghi đè rơi vào kỳ đã khoá bị chặn. Không đổi thư viện gốc.
 */
import { useEffect, useState } from 'react';
// [2026-12-20 10:27 AM Võ Hoàng] PHASE-047 — SC-UI-4 lượt C: ba bảng nhập dùng BangDong (§3i), bảng Lịch sử chỉ xem dùng DataGrid của @ketoan/ui-kit; chữ qua t() (đóng góp)
import { BangDong, DataGrid, ErrorBox, Field, Loading, errorText, useApi, useCan, useMutation, useQuery, useQueryClient, useT, NgayInput } from '@ketoan/ui-kit';
import { LEVEL_LABEL, showValue, type LibraryEnvelope, type LibraryConfig, type LibraryConfigVersion } from '../lib/thu-vien';

interface ConfigResult { library: { id: string; version: string; optional: boolean }; current: LibraryConfigVersion | null; history: LibraryConfigVersion[]; bindings: { id: string; path: string; label: string }[] }
interface Row { code: string; from: string; value: string; reason: string }

export function CauHinhPanel({ lib }: { lib: LibraryEnvelope & { optional?: boolean } }) {
  const api = useApi();
  const can = useCan();
  const qc = useQueryClient();
  const { t } = useT();
  const q = useQuery({ queryKey: ['thu-vien', 'config', lib.id], queryFn: () => api.get<ConfigResult>(`/api/v1/libraries/${encodeURIComponent(lib.id)}/config`) });
  const [enabled, setEnabled] = useState(true);
  const [atPolicy, setAtPolicy] = useState<'docDate' | 'today'>('docDate');
  const [levels, setLevels] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [bind, setBind] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  useEffect(() => {
    const c: LibraryConfig = q.data?.current?.config ?? {};
    setEnabled(c.enabled !== false);
    setAtPolicy(c.atPolicy ?? 'docDate');
    setLevels(c.ruleLevels ?? {});
    setBind(c.bindings ?? {});
    setRows(Object.entries(c.overrides ?? {}).flatMap(([code, l]) => l.map((o) => ({ code, from: o.from, value: String(o.value), reason: o.reason }))));
  }, [q.data]);
  const save = useMutation({
    mutationFn: () => {
      const config: LibraryConfig = {};
      if (q.data?.library.optional) config.enabled = enabled;
      if (lib.kind === 'param') config.atPolicy = atPolicy;
      const rl = Object.fromEntries(Object.entries(levels).filter(([, v]) => v === 'warn' || v === 'info')) as Record<string, 'warn' | 'info'>;
      if (Object.keys(rl).length) config.ruleLevels = rl;
      const ov: NonNullable<LibraryConfig['overrides']> = {};
      for (const r of rows) {
        if (!r.code.trim()) continue;
        const n = Number(r.value.replace(',', '.'));
        (ov[r.code.trim()] ??= []).push({ from: r.from, value: r.value.trim() !== '' && !Number.isNaN(n) ? n : r.value, reason: r.reason });
      }
      if (Object.keys(ov).length) config.overrides = ov;
      const bd = Object.fromEntries(Object.entries(bind).filter(([, v]) => v === 'off' || v === 'info')) as Record<string, 'off' | 'info'>;
      if (Object.keys(bd).length) config.bindings = bd;
      return api.post(`/api/v1/libraries/${encodeURIComponent(lib.id)}/config`, { config, reason });
    },
    onSuccess: () => { setReason(''); void qc.invalidateQueries({ queryKey: ['thu-vien'] }); },
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={errorText(q.error)} />;
  const canWrite = can('settings:write');
  const rules = lib.rules ?? [];
  const cur = q.data!.current;
  return (
    <div className="card"><div className="card-body">
      <p className="muted" style={{ marginTop: 0 }}>
        Cấu hình của đơn vị cho thư viện này {cur ? <>— đang dùng phiên bản <strong>{cur.version}</strong> ({cur.createdBy}, {cur.createdAt.slice(0, 10)}: {cur.reason})</> : '— chưa cấu hình, dùng nguyên thư viện'}.
        Giá trị đơn vị ghi đè được bộ kiểm và ô chọn dùng trước giá trị thư viện tại ngày.{canWrite ? '' : ' Bạn chỉ xem được — đổi cấu hình cần quyền cấu hình.'}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
        {q.data!.library.optional ? (
          <Field label="Dùng thư viện này" hint="Thư viện tuỳ chọn — tắt thì đơn vị không tra / kiểm theo thư viện này.">
            <label><input type="checkbox" checked={enabled} disabled={!canWrite} onChange={(e) => setEnabled(e.target.checked)} /> bật</label>
          </Field>
        ) : <Field label="Dùng thư viện này"><span className="badge badge-info">bắt buộc</span></Field>}
        {lib.kind === 'param' ? (
          <Field label="Đọc giá trị theo">
            <select className="input" value={atPolicy} disabled={!canWrite} onChange={(e) => setAtPolicy(e.target.value as 'docDate' | 'today')}>
              <option value="docDate">ngày chứng từ</option><option value="today">hôm nay</option>
            </select>
          </Field>
        ) : null}
      </div>

      {rules.length ? (<>
        <h4>Mức luật của thư viện (chỉ hạ)</h4>
        <BangDong<(typeof rules)[number]> rows={rules} rowKey={(r) => r.code}
          cot={[
            { key: 'code', ten: t('thu-vien:tbl.code'), title: t('thu-vien:tbl.code'), o: (r) => <><code>{r.code}</code> {r.title}</> },
            { key: 'level', ten: t('thu-vien:tbl.level_base'), title: t('thu-vien:tbl.level_base'), o: (r) => <span className={`badge ${LEVEL_LABEL[r.level].badge}`}>{LEVEL_LABEL[r.level].text}</span> },
            { key: 'unit', ten: t('thu-vien:tbl.level_unit'), title: t('thu-vien:tbl.level_unit'), o: (r) => (r.level === 'info' ? <span className="muted">{t('thu-vien:tbl.cannot_lower')}</span> : (
              <select className="input" value={levels[r.code] ?? ''} disabled={!canWrite} title={canWrite ? t('thu-vien:tbl.level_unit') : t('thu-vien:tbl.need_write')} onChange={(e) => setLevels({ ...levels, [r.code]: e.target.value })}>
                <option value="">{t('thu-vien:tbl.as_base')}</option>
                {r.level === 'block' ? <option value="warn">{t('thu-vien:tbl.lv_warn')}</option> : null}
                <option value="info">{t('thu-vien:tbl.lv_info')}</option>
              </select>
            )) },
          ]} />
        <p className="muted">Bảy kiểm chuẩn <code>LIB-*</code> không hạ được (toàn vẹn dữ liệu).</p>
      </>) : null}

      {q.data!.bindings.length ? (<>
        <h4>Gắn với chứng từ (cửa nạp)</h4>
        <BangDong<ConfigResult['bindings'][number]> rows={q.data!.bindings} rowKey={(b) => b.id}
          cot={[
            { key: 'path', ten: t('thu-vien:tbl.doc_field'), title: t('thu-vien:tbl.doc_field'), o: (b) => <><code>{b.path}</code> <span className="muted">{b.label}</span></> },
            { key: 'def', ten: t('thu-vien:tbl.level_default'), title: t('thu-vien:tbl.level_default'), o: () => <span className="badge badge-warn">{t('thu-vien:tbl.lv_warn')}</span> },
            { key: 'unit', ten: t('thu-vien:tbl.level_unit'), title: t('thu-vien:tbl.level_unit'), o: (b) => (
              <select className="input" value={bind[b.id] ?? ''} disabled={!canWrite} title={canWrite ? t('thu-vien:tbl.level_unit') : t('thu-vien:tbl.need_write')} onChange={(e) => setBind({ ...bind, [b.id]: e.target.value })}>
                <option value="">{t('thu-vien:tbl.as_default')}</option><option value="info">{t('thu-vien:tbl.lv_info')}</option><option value="off">{t('thu-vien:tbl.lv_off')}</option>
              </select>
            ) },
          ]} />
        <p className="muted">Cửa nạp kiểm mã ở các trường này theo thư viện, chỉ cảnh báo — chứng từ vẫn được nhận và không đổi bút toán. Kết quả hiện ở Kiểm thử chứng từ (mục thư viện) và số đếm ở Tổng quan.</p>
      </>) : null}

      {lib.kind === 'param' ? (<>
        <h4>Giá trị đơn vị ghi đè</h4>
        <BangDong<Row> rows={rows} rowKey={(_r, i) => String(i)} trong={t('thu-vien:tbl.no_override')}
          cot={[
            { key: 'code', ten: t('thu-vien:tbl.item_code'), title: t('thu-vien:tbl.item_code'), o: (r, i) => <input className="input" value={r.code} disabled={!canWrite} title={canWrite ? t('thu-vien:tbl.item_code') : t('thu-vien:tbl.need_write')} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)))} placeholder={t('thu-vien:tbl.item_code_eg')} /> },
            { key: 'from', ten: t('thu-vien:tbl.from'), title: t('thu-vien:tbl.from'), o: (r, i) => <NgayInput className="input" value={r.from} disabled={!canWrite} title={canWrite ? t('thu-vien:tbl.from') : t('thu-vien:tbl.need_write')} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)))} /> },
            { key: 'value', ten: t('ketoan:field.value'), title: t('ketoan:field.value'), o: (r, i) => <input className="input" value={r.value} disabled={!canWrite} title={canWrite ? t('ketoan:field.value') : t('thu-vien:tbl.need_write')} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} /> },
            { key: 'reason', ten: t('thu-vien:tbl.reason_basis'), title: t('thu-vien:tbl.reason_basis'), o: (r, i) => <input className="input" value={r.reason} disabled={!canWrite} title={canWrite ? t('thu-vien:tbl.reason_basis') : t('thu-vien:tbl.need_write')} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)))} /> },
            { key: 'bo', ten: '', title: t('ketoan:action.remove_line'), an: !canWrite, rong: 48, o: (_r, i) => <button type="button" className="btn btn-xs" title={t('ketoan:action.remove_line')} onClick={() => setRows(rows.filter((_, j) => j !== i))}>{t('thu-vien:tbl.remove')}</button> },
          ]} />
        {canWrite ? <button type="button" className="btn btn-xs" style={{ marginTop: 6 }} onClick={() => setRows([...rows, { code: '', from: new Date().toISOString().slice(0, 10), value: '', reason: '' }])}>Thêm dòng ghi đè</button> : null}
        <p className="muted">Ghi đè tham số loại <strong>luật</strong> được phép nhưng bảng đánh giá sẽ nhắc; ngày rơi vào kỳ đã khoá bị chặn.</p>
      </>) : null}

      {canWrite ? (
        <div style={{ marginTop: 10 }}>
          <Field label="Lý do đổi" hint="Bắt buộc — lưu cùng phiên bản cấu hình."><input className="input" style={{ width: '100%' }} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <button type="button" className="btn btn-primary" disabled={reason.trim().length < 5 || save.isPending} onClick={() => save.mutate()}>Lưu phiên bản cấu hình mới</button>
          {save.error ? <ErrorBox error={errorText(save.error)} /> : null}
        </div>
      ) : null}

      {q.data!.history.length ? (<>
        <h4>Lịch sử</h4>
        <DataGrid<LibraryConfigVersion> rows={q.data!.history} rowKey={(h) => String(h.version)} storageKey="thu-vien.cau-hinh.lich-su" footerLabel={false}
          columns={[
            { key: 'version', header: t('ketoan:field.version_short'), type: 'code', width: 70 },
            { key: 'createdAt', header: t('ketoan:time.at'), type: 'datetime', width: 140 },
            { key: 'createdBy', header: t('ketoan:person'), width: 140 },
            { key: 'reason', header: t('thu-vien:tbl.reason'), width: 220 },
            { key: 'overrides', header: t('ketoan:field.overwrite'), width: 320, value: (h) => Object.entries(h.config.overrides ?? {}).map(([c, l]) => `${c}: ${l.map((o) => t('thu-vien:tbl.value_from', { v: showValue(o.value), from: o.from })).join(', ')}`).join('; ') || '—' },
          ]} />
      </>) : null}
    </div></div>
  );
}
