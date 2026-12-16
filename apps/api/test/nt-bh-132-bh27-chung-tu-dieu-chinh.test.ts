/**
 * NT-BH-132 — BH27 Sửa đơn lập CHỨNG TỪ ĐIỀU CHỈNH (docs/nghiep-vu/60 §3.1, chốt 17/12): mã `<gốc>:dc<n>`, số `<số đơn>-DC<n>`, `extra.adjustOf` trỏ chứng
 * từ ngay trước + gốc; sổ đảo chứng từ trước rồi ghi bản mới — không nộp lại cùng mã. Đơn trỏ chứng từ hiện hành.
 */
// [2026-12-17 11:50 AM Võ Hoàng] NGHIEM-THU — NT-BH-132: test tích hợp chứng từ điều chỉnh BH27 (đóng góp)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runModuleMigrations } from '@bizcity/platform/db/module-db';
import { buildApp } from '../src/app.js';
import { syncBundled } from '../src/core/module-lifecycle.js';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';
import { khaiGia, nhapTon } from './pos-nhap-ton.js';

const DIR = fileURLToPath(new URL('../../../modules/pos/', import.meta.url));
const HAS = existsSync(path.join(DIR, 'bizcity.module.json'));
const M = '/api/v1/m/pos';
const READS = ['bizcity_read.branches', 'bizcity_read.products', 'bizcity_read.tax_codes', 'bizcity_read.payment_methods', 'bizcity_read.partners',
  'bizcity_read.branch_prices', 'bizcity_read.stock_on_hand', 'bizcity_read.warehouses'];
const TODAY = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const A = 300_000;
const order = (id: string, extra: Record<string, unknown> = {}) => ({
  id, branchCode: 'CN01', businessDate: TODAY, shiftId: 'x', exportReasonCode: 'XBA', customer: { retail: true },
  lines: [{ lineId: 'l1', sku: 'SUA300', unitName: 'Hộp', unitQty: 1, clientUnitPrice: A }], promotionSelections: [],
  payment: { mode: 'cash', cashGiven: A }, clientTotal: A, coreVersion: '0.1.0', promotionsVersion: '', ...extra,
});
// Mã đơn đổi theo lượt chạy: CSDL test dùng lại giữa các lần chạy, đơn cùng mã đã sửa ở lần trước sẽ thành DC2.
const RUN = String(Date.now() % 100_000_000).padStart(8, '0');
const ID = (n: number) => `0193a1b2-0000-7000-8000-${RUN}${String(n).padStart(4, '0')}`;
const KEY = 'bizcity.pos.feature_invoice_hold';
type Hold = { orderId: string; buyer: Record<string, string> | null; buyerProblem: { field: string; message: string } | null };

describe.skipIf(!HAS)('NT-BH-132 — BH27 chứng từ điều chỉnh', () => {
  let ctx: TestCtx;
  let app: FastifyInstance;
  let tenantId = '';
  let k = 0;
  const headers = () => ({ authorization: `Bearer ${ctx.token}` });
  const post = (url: string, payload: unknown) =>
    app.inject({ method: 'POST', url: `${M}${url}`, payload: payload as never, headers: { ...headers(), 'idempotency-key': `nt-bh-132-${++k}-${Date.now()}` } });
  const get = (url: string) => app.inject({ method: 'GET', url: `${M}${url}`, headers: headers() });
  const hold = async (id: string): Promise<Hold> => {
    const r = await get('/einvoice-holds?branch=CN01&status=any');
    expect(r.statusCode, r.body).toBe(200);
    return (r.json().data as Hold[]).find((x) => x.orderId === id)!;
  };
  const events = async (id: string) => (await sql<{ data: { buyer?: Record<string, unknown> } }>`
    SELECT data FROM event_outbox WHERE tenant_id = ${tenantId} AND type = 'pos.einvoice.requested' AND subject = ${`pos.order:${id}`} ORDER BY id`.execute(db)).rows.map((r) => r.data);

  beforeAll(async () => {
    ctx = await setupTenant();
    tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
    await runModuleMigrations('pos', path.join(DIR, 'migrations'), { reads: READS });
    await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:nt-bh-132', trx as never); });
    app = await buildApp();
    expect((await call(ctx, 'PUT', '/api/v1/products', { products: [{ sku: 'SUA300', name: 'Sữa 300', unit: 'Hộp' }] })).status).toBeLessThan(300);
    expect((await call(ctx, 'PUT', '/api/v1/products/SUA300', { taxOutCode: 'R08' })).status).toBe(200);
    await nhapTon(ctx, 'CN01', [['SUA300', 1000, 'Hộp']]);
    await khaiGia(tenantId, [['SUA300', 'Hộp', A]]);
    expect((await call(ctx, 'PUT', `/api/v1/settings/values/${KEY}`, { value: true, reason: 'NT-BH-132' })).status).toBeLessThan(300);
  });
  afterAll(async () => {
    await app?.close();
    await ctx?.app.close();
  });

  const ev = async (docKey: string) => (await sql<{ status: string; doc_no: string; payload: { extra?: { adjustOf?: Record<string, string> } } }>`
    SELECT status, doc_no, payload FROM accounting_events WHERE tenant_id = ${tenantId} AND doc_key = ${docKey}`.execute(db)).rows[0];
  /** Số dư Nợ − Có của tài khoản trên các bút toán còn hiệu lực của mọi chứng từ của đơn (gốc + điều chỉnh). */
  const net = async (orderId: string, prefix: string) => Number((await sql<{ n: string | null }>`
    SELECT sum(l.debit - l.credit) AS n FROM accounting_events a JOIN ledger_entries e ON e.event_id = a.id JOIN ledger_lines l ON l.entry_id = e.id
     WHERE a.tenant_id = ${tenantId} AND a.doc_key LIKE ${`pos:CN01:sale:${orderId}%`} AND l.account_code LIKE ${`${prefix}%`}`.execute(db)).rows[0]?.n ?? 0);
  const docKeyOf = async (id: string) => (await sql<{ doc_key: string }>`SELECT doc_key FROM mod_pos.orders WHERE order_id = ${id}`.execute(db)).rows[0]!.doc_key;

  it('T1: sửa giá ở BH27 → chứng từ điều chỉnh -DC1 (mã mới, adjustOf trỏ gốc), chứng từ gốc đảo (huỷ); đơn trỏ mã mới; doanh thu chỉ theo bản mới', async () => {
    const r = await post('/orders', order(ID(1)));
    expect(r.statusCode, r.body).toBe(201);
    const code = r.json().data.order.code as string;
    const root = `pos:CN01:sale:${ID(1)}`;
    const d = (await get(`/einvoice-holds/${ID(1)}`)).json().data;
    const e = await post(`/einvoice-holds/${ID(1)}/edit`, { lines: [{ ...d.lines[0], unitPrice: 270_000 }], reason: 'Sai giá bán', methodCode: 'TM' });
    expect(e.statusCode, e.body).toBe(200);
    expect((await ev(root))!.status).toBe('cancelled');
    const dc1 = await ev(`${root}:dc1`);
    expect(dc1).toMatchObject({ status: 'posted', doc_no: `${code}-DC1` });
    expect(dc1!.payload.extra?.adjustOf).toMatchObject({ docKey: root, docNo: code, rootDocKey: root, rootDocNo: code, reason: 'Sai giá bán' });
    expect(await docKeyOf(ID(1))).toBe(`${root}:dc1`);
    expect(await net(ID(1), '511') + await net(ID(1), '3331')).toBe(-270_000);
    expect(e.json().data.edits.at(-1)).toMatchObject({ adjust: { docNo: `${code}-DC1`, prevDocNo: code } });
  });

  it('T2: sửa lần hai → -DC2 trỏ DC1 (trước) + gốc; DC1 đảo; sổ chỉ còn bản cuối; bản chụp đơn có lịch sử điều chỉnh', async () => {
    const root = `pos:CN01:sale:${ID(1)}`;
    const d = (await get(`/einvoice-holds/${ID(1)}`)).json().data;
    const e = await post(`/einvoice-holds/${ID(1)}/edit`, { lines: [{ ...d.lines[0], unitQty: 2, unitPrice: 270_000 }], reason: 'Khách lấy thêm 1', methodCode: 'TM' });
    expect(e.statusCode, e.body).toBe(200);
    expect((await ev(`${root}:dc1`))!.status).toBe('cancelled');
    const dc2 = await ev(`${root}:dc2`);
    expect(dc2!.status).toBe('posted');
    expect(dc2!.payload.extra?.adjustOf).toMatchObject({ docKey: `${root}:dc1`, rootDocKey: root });
    expect(await net(ID(1), '511') + await net(ID(1), '3331')).toBe(-540_000);
    const snap = (await sql<{ s: { adjustments?: { docNo: string }[]; adjustOf?: { docKey: string } } }>`SELECT snapshot AS s FROM mod_pos.orders WHERE order_id = ${ID(1)}`.execute(db)).rows[0]!.s;
    expect(snap.adjustments?.map((x) => x.docNo.slice(-4))).toEqual(['-DC1', '-DC2']);
    expect(snap.adjustOf?.docKey).toBe(`${root}:dc1`);
  });

  it('T3: chỉ đổi người mua (không đổi dòng) → không lập chứng từ điều chỉnh', async () => {
    const before = await docKeyOf(ID(1));
    expect((await post(`/einvoice-holds/${ID(1)}/edit`, { reason: 'Đổi người mua', buyer: { name: 'Cty A' } })).statusCode).toBe(200);
    expect(await docKeyOf(ID(1))).toBe(before);
  });
});
