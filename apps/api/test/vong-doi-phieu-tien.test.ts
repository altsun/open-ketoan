// [2026-12-14 10:30 PM Nguyễn Văn Thủy] QUY — vòng đời phiếu tiền như chứng từ mua: Nháp ⇄ Ghi sổ ⇄ Bỏ ghi sổ ⇄ Xoá nháp (đóng góp)
// [2026-12-17 Nguyễn Văn Thủy] DIEUCHINH — luật 16/12: phiếu đã ghi sổ không bỏ ghi sổ / không sửa tại chỗ; sửa = Lập điều chỉnh (phiếu mới, ghi sổ thì phiếu trước đảo về 0), Huỷ = đảo (đóng góp)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
let today = '';
type Doc = { id: string; docNo: string; status: string; version: number };
const phieu = (amount: number) => ({ docType: 'receipt', branchCode: 'CN01', docDate: today, description: 'Thu tiền khác', lines: [{ debitAccount: '1111', creditAccount: '7111', amount }] });
const soDong = async (id: string) => {
  const r = await sql<{ n: string; tien: string }>`SELECT count(*)::text AS n, COALESCE(sum(l.debit), 0)::text AS tien FROM ledger_entries e JOIN ledger_lines l ON l.entry_id = e.id
    WHERE e.event_id = ${id} AND l.account_code = '1111'`.execute(db);
  return { n: Number(r.rows[0]!.n), tien: Number(r.rows[0]!.tien) };
};
const net1111 = async (id: string) => Number((await sql<{ net: string }>`SELECT COALESCE(sum(l.debit - l.credit), 0)::text AS net FROM ledger_entries e JOIN ledger_lines l ON l.entry_id = e.id
  WHERE e.event_id = ${id} AND l.account_code = '1111'`.execute(db)).rows[0]!.net);
const trangThai = async (id: string) => (await db.selectFrom('accounting_events').select(['status', 'posted_version', 'version']).where('id', '=', id).executeTakeFirstOrThrow());

beforeAll(async () => {
  ctx = await setupTenant();
  today = (await sql<{ d: string }>`SELECT CURRENT_DATE::text AS d`.execute(db)).rows[0]!.d;
});
afterAll(async () => { await ctx.app.close(); });

describe('Vòng đời phiếu tiền', () => {
  it('nháp → sửa nháp → ghi sổ → (không bỏ ghi sổ) Lập điều chỉnh 2 lần → Huỷ phiếu cuối; sổ chỉ tính phiếu cuối; xoá nháp', async () => {
    const t = await call(ctx, 'POST', '/api/v1/vouchers/draft', phieu(100000));
    expect(t.status, JSON.stringify(t.body)).toBe(201);
    const d = t.body.data as Doc;
    expect((await trangThai(d.id)).status).toBe('pending');
    expect((await soDong(d.id)).n).toBe(0);

    const s = await call(ctx, 'PUT', `/api/v1/vouchers/${d.id}/draft`, phieu(150000));
    expect(s.status, JSON.stringify(s.body)).toBe(200);
    expect(await trangThai(d.id)).toMatchObject({ status: 'pending', posted_version: null });
    expect((await soDong(d.id)).n).toBe(0);

    const g = await call(ctx, 'POST', `/api/v1/vouchers/${d.id}/approve`, {});
    expect(g.status, JSON.stringify(g.body)).toBe(200);
    expect((await trangThai(d.id)).status).toBe('posted');
    expect((await soDong(d.id)).tien).toBe(150000);

    // Đã ghi sổ: không sửa nháp, không sửa tại chỗ, không bỏ ghi sổ
    expect((await call(ctx, 'PUT', `/api/v1/vouchers/${d.id}/draft`, phieu(1))).status).toBe(409);
    expect((await call(ctx, 'PUT', `/api/v1/vouchers/${d.id}`, phieu(1))).status).toBe(409);
    const b = await call(ctx, 'POST', `/api/v1/vouchers/${d.id}/unpost`, { reason: 'Sửa số tiền' });
    expect(b.status).toBe(409);
    expect(JSON.stringify(b.body)).toContain('Lập điều chỉnh');
    expect((await trangThai(d.id)).status).toBe('posted');

    // Lập điều chỉnh lần 1: phiếu nháp mới (số mới); phiếu cũ vẫn ghi sổ tới khi phiếu điều chỉnh ghi sổ
    const a1 = await call(ctx, 'POST', '/api/v1/vouchers/draft', { ...phieu(120000), adjustOf: { id: d.id, reason: 'Sửa số tiền' } });
    expect(a1.status, JSON.stringify(a1.body)).toBe(201);
    const d1 = a1.body.data as Doc;
    expect(d1.id).not.toBe(d.id);
    expect(d1.docNo).not.toBe(d.docNo);
    expect(await net1111(d.id)).toBe(150000);
    expect(await net1111(d1.id)).toBe(0);
    // phiếu cũ đang có phiếu điều chỉnh nháp: không lập thêm, không huỷ
    expect((await call(ctx, 'POST', '/api/v1/vouchers/draft', { ...phieu(1), adjustOf: { id: d.id } })).status).toBe(409);
    expect((await call(ctx, 'POST', `/api/v1/vouchers/${d.id}/cancel`, { reason: 'Thử' })).status).toBe(409);

    expect((await call(ctx, 'POST', `/api/v1/vouchers/${d1.id}/approve`, {})).status).toBe(200);
    expect((await trangThai(d.id)).status).toBe('cancelled');
    expect(await net1111(d.id)).toBe(0); // phiếu cũ đảo âm hết
    expect(await net1111(d1.id)).toBe(120000);

    // phiếu đã được điều chỉnh không điều chỉnh lại được — điều chỉnh tiếp từ phiếu cuối (ghi sổ luôn)
    expect((await call(ctx, 'POST', '/api/v1/vouchers', { ...phieu(1), adjustOf: { id: d.id } })).status).toBe(409);
    const a2 = await call(ctx, 'POST', '/api/v1/vouchers', { ...phieu(90000), adjustOf: { id: d1.id, reason: 'Sửa lần 2' } });
    expect(a2.status, JSON.stringify(a2.body)).toBe(201);
    const d2 = a2.body.data as Doc;
    expect((await trangThai(d1.id)).status).toBe('cancelled');
    expect([await net1111(d.id), await net1111(d1.id), await net1111(d2.id)]).toEqual([0, 0, 90000]);

    const ls = await call(ctx, 'GET', `/api/v1/vouchers/${d2.id}/lich-su-dieu-chinh`);
    expect(ls.status, JSON.stringify(ls.body)).toBe(200);
    expect(ls.body.data.rows.map((r: { docNo: string; trangThai: string }) => [r.docNo, r.trangThai])).toEqual([[d.docNo, 'adjusted'], [d1.docNo, 'adjusted'], [d2.docNo, 'posted']]);
    expect(ls.body.data.rootId).toBe(String(d.id));

    // Huỷ phiếu cuối = đảo; cả chuỗi về 0
    const h = await call(ctx, 'POST', `/api/v1/vouchers/${d2.id}/cancel`, { reason: 'Thu nhầm' });
    expect(h.status, JSON.stringify(h.body)).toBe(200);
    expect((await trangThai(d2.id)).status).toBe('cancelled');
    expect([await net1111(d.id), await net1111(d1.id), await net1111(d2.id)]).toEqual([0, 0, 0]);

    // Xoá nháp: phiếu nháp chưa ghi sổ xoá được, không có bút toán
    const n = (await call(ctx, 'POST', '/api/v1/vouchers/draft', phieu(5000))).body.data as Doc;
    const x = await call(ctx, 'POST', '/api/v1/documents/cancel', { docKey: `manual:receipt:${n.docNo}`, reason: 'Xoá phiếu nháp' });
    expect(x.status, JSON.stringify(x.body)).toBe(200);
    expect((await trangThai(n.id)).status).toBe('cancelled');
    expect((await soDong(n.id)).n).toBe(0);
  });
});
