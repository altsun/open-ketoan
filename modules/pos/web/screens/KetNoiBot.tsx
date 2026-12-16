/**
 * BH17 — khối Kết nối bot (phiếu NT-BH-126), hiện khi bật "Đơn online": địa chỉ kết nối, khoá API của bot (tạo / thu hồi), chép thông tin
 * và tải tài liệu API gửi bên triển khai bot. Dùng lại khoá API của lõi (GET / POST / DELETE /api/v1/api-keys, quyền users:write);
 * khoá luôn chỉ có phạm vi `pos:online`, hiện đầy đủ một lần lúc tạo, không lưu ở trình duyệt.
 */
// [2026-12-16 12:20 AM Võ Hoàng] NGHIEM-THU — NT-BH-126 (đóng góp)
import { useState } from 'react';
import { DataGrid, ErrorBox, Field, Loading, errorText, useApi, useCan, useMutation, useQuery, useQueryClient, useT } from '@ketoan/ui-kit';
import taiLieu from '../../docs/api-don-online.md?raw';
import { BOT_SCOPE, diaChiBot, diaChiNoiBo, khoaBot, taiLieuGui, thongTinGui, type KhoaApi } from './ket-noi-bot';

export function KetNoiBot({ saved }: { saved: boolean }) {
  const api = useApi();
  const qc = useQueryClient();
  const { t } = useT();
  const manage = useCan()('users:write');
  const origin = window.location.origin;
  const [name, setName] = useState(t('ketoan:bot.key_name_default'));
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState<'key' | 'all' | 'failed' | null>(null);
  const q = useQuery({ queryKey: ['api-keys'], queryFn: () => api.get<KhoaApi[]>('/api/v1/api-keys'), enabled: manage });
  const refresh = () => qc.invalidateQueries({ queryKey: ['api-keys'] });
  const create = useMutation({
    mutationFn: () => api.post<{ key: string }>('/api/v1/api-keys', { name: name.trim(), scopes: [BOT_SCOPE] }),
    onSuccess: (r) => { setFresh(r.key); setCopied(null); return refresh(); },
  });
  const revoke = useMutation({ mutationFn: (id: string) => api.delete(`/api/v1/api-keys/${id}`), onSuccess: refresh });
  const copy = async (what: 'key' | 'all', text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); } catch { setCopied('failed'); } // nuot-loi: trình duyệt chặn chép (không https) → báo chép tay
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([taiLieuGui(taiLieu, origin)], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'tai-lieu-api-bot.md'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'grid', gap: 12, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
      <div><b>{t('ketoan:bot.title')}</b><div className="muted">{t('ketoan:bot.hint')}</div></div>
      {!saved && <div className="alert alert-warn">{t('ketoan:bot.save_first')}</div>}
      <Field label={t('ketoan:bot.address')}>
        <code className="mono">{diaChiBot(origin)}</code>
        {diaChiNoiBo(origin) && <div className="muted">{t('ketoan:bot.address_private')}</div>}
      </Field>
      <div><button type="button" className="btn" title={t('ketoan:bot.download_doc_tip')} onClick={download}>{t('ketoan:bot.download_doc')}</button></div>
      {!manage ? <div className="muted">{t('ketoan:bot.no_permission')}</div> : (
        <>
          {fresh && (
            <div className="alert alert-ok" role="status">
              <b>{t('ketoan:bot.fresh')}</b>
              <div style={{ margin: '6px 0' }}><code className="mono" style={{ wordBreak: 'break-all' }}>{fresh}</code></div>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => void copy('all', thongTinGui(origin, fresh))}>{t(copied === 'all' ? 'ketoan:bot.copied' : 'ketoan:bot.copy_all')}</button>
                <button type="button" className="btn btn-sm" onClick={() => void copy('key', fresh)}>{t(copied === 'key' ? 'ketoan:bot.copied' : 'ketoan:bot.copy_key')}</button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setFresh(null); setCopied(null); }}>{t('ketoan:bot.hide')}</button>
              </div>
              {copied === 'failed' && <div>{t('ketoan:bot.copy_failed')}</div>}
            </div>
          )}
          <Field label={t('ketoan:bot.keys')}>
            {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={errorText(q.error)} /> : (
              <DataGrid gon rows={khoaBot(q.data ?? [])} rowKey={(k) => k.id} storageKey="pos.khoa-bot" footerLabel={false} emptyText={t('ketoan:bot.keys_empty')} columns={[
                { key: 'name', header: t('ketoan:bot.key_name'), width: 170 },
                { key: 'keyPrefix', header: t('ketoan:bot.key_prefix'), type: 'code', width: 120, value: (k) => `${k.keyPrefix}…` },
                { key: 'lastUsedAt', header: t('ketoan:bot.last_used'), type: 'datetime', width: 140 },
                { key: 'createdAt', header: t('ketoan:bot.created'), type: 'datetime', width: 140 },
                { key: 'revoke', header: '', title: t('ketoan:action.revoke'), width: 90, noFilter: true, noSort: true, value: () => '', render: (k) => (
                  <button type="button" className="btn btn-sm btn-danger" disabled={revoke.isPending}
                    onClick={() => { if (window.confirm(t('ketoan:bot.revoke_ask', { name: k.name }))) revoke.mutate(k.id); }}>{t('ketoan:action.revoke')}</button>
                ) },
              ]} />
            )}
          </Field>
          <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input className="input" style={{ width: 240 }} maxLength={120} aria-label={t('ketoan:bot.key_name')} title={t('ketoan:bot.key_name_tip')} value={name} onChange={(e) => setName(e.target.value)} />
            <button type="button" className="btn btn-primary" disabled={create.isPending || !!fresh || !name.trim()} onClick={() => create.mutate()}>{t('ketoan:bot.create')}</button>
          </div>
          {(create.error || revoke.error) && <ErrorBox error={errorText(create.error ?? revoke.error)} />}
        </>
      )}
    </div>
  );
}
