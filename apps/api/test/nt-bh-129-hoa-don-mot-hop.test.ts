/**
 * NT-BH-129 — một hộp "Khách xuất hoá đơn" cho mọi shop (chốt 16/12): máy bán bỏ nút Hoá đơn (nháp); đơn chờ kế toán phát hành (công tắc BH17)
 * thu ngân điền người mua ở cùng màn sau thanh toán rồi in bill — máy bán lưu ngầm (pos.order.invoice-buyer) → hàng chờ BH27 nhận đủ (tên công
 * ty, SĐT, dòng bỏ); phát hành mang đủ sang website. Sửa dòng ở BH27 thì bỏ danh sách dòng bỏ cũ.
 */
// [2026-12-16 03:30 PM Võ Hoàng] NGHIEM-THU — NT-BH-129: test tích hợp người mua thu ngân → hàng chờ phát hành (đóng góp)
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
const ID = (n: number) => `0193a1b2-0000-7000-8000-00000129${String(n).padStart(4, '0')}`;
const KEY = 'bizcity.pos.feature_invoice_hold';
type Hold = { orderId: string; buyer: Record<string, string> | null; buyerProblem: { field: string; message: string } | null };

describe.skipIf(!HAS)('NT-BH-129 — một hộp Khách xuất hoá đơn: đơn chờ kế toán phát hành nhận đủ người mua thu ngân điền', () => {
  let ctx: TestCtx;
  let app: FastifyInstance;
  let tenantId = '';
  let k = 0;
  const headers = () => ({ authorization: `Bearer ${ctx.token}` });
  const post = (url: string, payload: unknown) =>
    app.inject({ method: 'POST', url: `${M}${url}`, payload: payload as never, headers: { ...headers(), 'idempotency-key': `nt-bh-129-${++k}-${Date.now()}` } });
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
    await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:nt-bh-129', trx as never); });
    app = await buildApp();
    expect((await call(ctx, 'PUT', '/api/v1/products', { products: [{ sku: 'SUA300', name: 'Sữa 300', unit: 'Hộp' }] })).status).toBeLessThan(300);
    expect((await call(ctx, 'PUT', '/api/v1/products/SUA300', { taxOutCode: 'R08' })).status).toBe(200);
    await nhapTon(ctx, 'CN01', [['SUA300', 1000, 'Hộp']]);
    await khaiGia(tenantId, [['SUA300', 'Hộp', A]]);
    expect((await call(ctx, 'PUT', `/api/v1/settings/values/${KEY}`, { value: true, reason: 'NT-BH-129' })).status).toBeLessThan(300);
  });
  afterAll(async () => {
    await app?.close();
    await ctx?.app.close();
  });

  it('T1: bán khách lẻ (không nháp) → thu ngân điền ở màn Khách xuất hoá đơn → hàng chờ nhận tên công ty, SĐT, dòng bỏ; phát hành gửi đủ sang website', async () => {
    const r = await post('/orders', order(ID(1)));
    expect(r.statusCode, r.body).toBe(201);
    expect(await hold(ID(1))).toMatchObject({ buyer: null });
    const b = await post(`/orders/${ID(1)}/invoice-buyer`, {
      name: 'Anh Minh', companyName: 'Công ty TNHH Sữa Việt', taxCode: '0101234567', address: '1 Tràng Tiền, Hà Nội', phone: '0900129001', email: 'kt@suaviet.vn',
      excludedSkus: [], excludedItemIds: [901, 902],
    });
    expect(b.statusCode, b.body).toBe(200);
    expect(await hold(ID(1))).toMatchObject({
      buyer: { name: 'Anh Minh', companyName: 'Công ty TNHH Sữa Việt', taxCode: '0101234567', address: '1 Tràng Tiền, Hà Nội', phone: '0900129001', email: 'kt@suaviet.vn', excludedItemIds: [901, 902] },
      buyerProblem: null,
    });
    expect((await post('/einvoice-holds/issue', { orderIds: [ID(1)] })).json().data[0]).toMatchObject({ ok: true });
    expect((await events(ID(1)))[0]?.buyer).toMatchObject({ companyName: 'Công ty TNHH Sữa Việt', phone: '0900129001', excludedItemIds: [901, 902] });
  });

  it('T2: kế toán sửa dòng hàng ở BH27 → bỏ danh sách dòng bỏ cũ (mã dòng website đổi), giữ người mua', async () => {
    expect((await post('/orders', order(ID(2)))).statusCode).toBe(201);
    expect((await post(`/orders/${ID(2)}/invoice-buyer`, { name: 'Chị Lan', phone: '0900129002', excludedItemIds: [7] })).statusCode).toBe(200);
    expect((await hold(ID(2))).buyer).toMatchObject({ excludedItemIds: [7] });
    const e = await post(`/einvoice-holds/${ID(2)}/edit`, { lines: [{ lineKey: 'l1', sku: 'SUA300', unitName: 'Hộp', unitQty: 2, unitPrice: A, isGift: false }], reason: 'Khách lấy thêm 1 hộp', methodCode: 'TM' });
    expect(e.statusCode, e.body).toBe(200);
    const h = await hold(ID(2));
    expect(h.buyer).toMatchObject({ name: 'Chị Lan', phone: '0900129002' });
    expect(h.buyer).not.toHaveProperty('excludedItemIds');
  });

  it('T3: đơn đã phát hành → thu ngân lưu lại người mua không đổi hàng chờ', async () => {
    const before = (await hold(ID(1))).buyer;
    await sql`UPDATE mod_pos.einvoice_holds SET status = 'issued' WHERE order_id = ${ID(1)}`.execute(db);
    expect((await post(`/orders/${ID(1)}/invoice-buyer`, { name: 'Người khác', phone: '0911111111' })).statusCode).toBe(200);
    expect((await hold(ID(1))).buyer).toEqual(before);
  });
});
