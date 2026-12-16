/**
 * NT-BH-130 P1 — BH10 chứng từ đủ nghiệp vụ: nhân viên bán (mặc định người lập, gửi sổ), lý do giảm tay, người mua hoá đơn, ship thu hộ
 * (phiếu thu Nợ 111 / Có 131 + phiếu kế toán POS-SHIP-THU-HO Nợ 1311 / Có 33888; bỏ duyệt huỷ theo; duyệt lại nộp lại).
 */
// [2026-12-16 08:50 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P1: test tích hợp BH10 chứng từ (đóng góp)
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

const DIR = fileURLToPath(new URL('../../../modules/phieu-ban/', import.meta.url));
const HAS = existsSync(path.join(DIR, 'bizcity.module.json'));
const M = '/api/v1/m/phieu-ban';
const READS = ['bizcity_read.branches', 'bizcity_read.products', 'bizcity_read.tax_codes', 'bizcity_read.payment_methods', 'bizcity_read.partners', 'bizcity_read.branch_prices', 'bizcity_read.stock_on_hand', 'bizcity_read.warehouses'];
const TODAY = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const PERIOD = `${TODAY.slice(2, 4)}${TODAY.slice(5, 7)}`;

/** Phiếu bán 2 hộp SUA330 giá trước thuế 300.000 (thuế 8 %) = 648.000, ghi nợ khách KH001. */
const sale = (over: Record<string, unknown> = {}) => ({
  docType: 'sale', docDate: TODAY, branchCode: 'CN01', partner: { code: 'KH001' },
  lines: [{ lineKey: 'L1', sku: 'SUA330', qty: 2, unitPrice: 300_000 }], payments: [], note: 'Bán buôn', ...over,
});

describe.skipIf(!HAS)('NT-BH-130 P1 — BH10 chứng từ đủ nghiệp vụ', () => {
  let ctx: TestCtx;
  let app: FastifyInstance;
  let tenantId = '';
  let k = 0;
  const auth = () => ({ authorization: `Bearer ${ctx.token}` });
  const req = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: unknown) => app.inject({
    method, url: `${M}${url}`, ...(payload ? { payload: payload as never } : {}), headers: { ...auth(), ...(method === 'GET' ? {} : { 'idempotency-key': `nt-bh-130-${++k}-${Date.now()}` }) },
  });
  /** Số dư Nợ − Có theo tài khoản của mọi bút toán (kể cả đảo) của một chứng từ. */
  const net = async (docKey: string) => {
    const rows = (await sql<{ account: string; n: string }>`
      SELECT l.account_code AS account, SUM(l.debit - l.credit) AS n
        FROM accounting_events a JOIN ledger_entries e ON e.event_id = a.id JOIN ledger_lines l ON l.entry_id = e.id
       WHERE a.tenant_id = ${tenantId} AND a.doc_key = ${docKey}
       GROUP BY l.account_code ORDER BY l.account_code`.execute(db)).rows;
    return Object.fromEntries(rows.map((r) => [r.account, Number(r.n)] as const).filter(([, n]) => n !== 0)) as Record<string, number>;
  };
  const event = async (docKey: string) => (await sql<{ status: string; version: number }>`
    SELECT status, version FROM accounting_events WHERE tenant_id = ${tenantId} AND doc_key = ${docKey}`.execute(db)).rows[0];

  beforeAll(async () => {
    ctx = await setupTenant();
    tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
    await runModuleMigrations('phieu-ban', path.join(DIR, 'migrations'), { reads: READS });
    await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:nt-bh-130', trx as never); });
    app = await buildApp();
    await sql`INSERT INTO branches (tenant_id, code, name) VALUES (${tenantId}, 'CN02', 'Cửa hàng 02') ON CONFLICT DO NOTHING`.execute(db);
    expect((await call(ctx, 'PUT', '/api/v1/products', { products: [{ sku: 'SUA330', name: 'Sữa 330', unit: 'Hộp' }] })).status).toBeLessThan(300);
    expect((await call(ctx, 'PUT', '/api/v1/products/SUA330', { taxOutCode: 'R08' })).status).toBe(200);
    expect((await call(ctx, 'POST', '/api/v1/partners', { code: 'KH001', name: 'Đại lý An' })).status).toBeLessThan(300);
    const modes = (await call(ctx, 'GET', '/api/v1/settings/posting-modes')).body.data;
    expect((await call(ctx, 'PUT', '/api/v1/settings/posting-modes', { ...modes, sale: 'auto', sale_return: 'auto' })).status).toBe(200);
  });
  afterAll(async () => {
    await app?.close();
    await ctx?.app.close();
  });

  /** Số dư Nợ − Có theo tiền tố tài khoản trên mọi bút toán của đơn vị. */
  const acc = async (prefix: string) => Number((await sql<{ n: string | null }>`
    SELECT sum(l.debit - l.credit) AS n FROM bizcity_read.ledger_lines l WHERE l.tenant_id = ${tenantId} AND l.account_code LIKE ${`${prefix}%`}`.execute(db)).rows[0]?.n ?? 0);

  let id = '';
  it('T1: Ghi — nhân viên bán mặc định người lập; người mua, ship thu hộ, lý do giảm tay lưu trên phiếu; ship không vào tổng', async () => {
    const r = await req('POST', '/docs', sale({
      lines: [{ lineKey: 'L1', sku: 'SUA330', qty: 2, unitPrice: 300_000, discount: 10_000, manualReason: 'Khách quen' }],
      buyer: { name: 'Anh Minh', companyName: 'Công ty A', taxCode: '0101234567', address: 'HN', phone: '0900130001' },
      shipCollect: { amount: 30_000, methodCode: 'TM' },
    }));
    expect(r.statusCode, r.body).toBe(200);
    const d = r.json().data;
    id = d.id;
    expect(d.employee?.code).toBeTruthy();
    expect(d.buyer).toMatchObject({ companyName: 'Công ty A', phone: '0900130001' });
    expect(d.shipCollect).toEqual({ amount: 30_000, methodCode: 'TM' });
    expect(d.lines[0]).toMatchObject({ manualReason: 'Khách quen' });
    expect(d.totals.total).toBe(637_200);
  });

  it('T2: Duyệt — sổ ghi nhân viên bán; ship 30.000: Nợ 111 / Có 33888 (131 của ship về 0); chứng từ bán như cũ', async () => {
    const before = { tm: await acc('111'), ship: await acc('3388') };
    const a = await req('POST', `/docs/${id}/approve`);
    expect(a.statusCode, a.body).toBe(200);
    const d = a.json().data;
    expect(d.shipCollect.docs).toEqual([
      expect.objectContaining({ kind: 'receipt', status: 'posted', amount: 30_000 }),
      expect.objectContaining({ kind: 'journal', status: 'posted', amount: 30_000 }),
    ]);
    expect(await acc('111') - before.tm).toBe(30_000);
    expect(await acc('3388') - before.ship).toBe(-30_000);
    expect(await net(`phieu-ban:${id}`)).toMatchObject({ '1311': 637_200 });
    const emp = (await sql<{ e: string | null }>`
      SELECT l.dims->>'employee' AS e FROM accounting_events a JOIN ledger_entries x ON x.event_id = a.id JOIN ledger_lines l ON l.entry_id = x.id
       WHERE a.tenant_id = ${tenantId} AND a.doc_key = ${`phieu-ban:${id}`} LIMIT 1`.execute(db)).rows[0]?.e;
    expect(emp).toBeTruthy();
  });

  it('T3: Bỏ duyệt — huỷ phiếu thu + phiếu kế toán ship (33888 về như trước); phiếu giữ số tiền ship; duyệt lại nộp lại (khoá mới)', async () => {
    const ship0 = await acc('3388');
    const u = await req('POST', `/docs/${id}/unapprove`, { reason: 'Sửa ship' });
    expect(u.statusCode, u.body).toBe(200);
    expect(await acc('3388') - ship0).toBe(30_000);
    const g = await req('GET', `/docs/${id}`);
    expect(g.json().data.shipCollect).toEqual({ amount: 30_000, methodCode: 'TM' });
    const a = await req('POST', `/docs/${id}/approve`);
    expect(a.statusCode, a.body).toBe(200);
    expect(a.json().data.shipCollect.docs[0].docKey).toMatch(/:ship:v2$/);
    expect(await acc('3388') - ship0).toBe(0);
  });
});
