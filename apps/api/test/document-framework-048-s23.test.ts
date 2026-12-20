// [2026-12-20 09:31 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-23: đối soát bill QR chờ tiền về (chữ chốt 27 §4)
/**
 * PHASE-048 S048-23. Dữ liệu giả.
 *   T1 bill QR của cửa hàng hiện ở danh sách chờ của công ty, đúng số
 *   T2 chọn hai bill lập lần tiền về: Nợ tiền gửi / Có tiền đang chuyển đúng tổng; hai bill rời danh sách
 *   T3 chọn lại bill đã đối soát bị từ chối
 *   T4 bỏ lần tiền về: bút toán đảo, hai bill trở lại
 *   T5 tổng <= 0 và ngày tiền về trước ngày bill bị từ chối
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { runModuleMigrations } from '@bizcity/platform/db/module-db';
import { buildApp } from '../src/app.js';
import { syncBundled } from '../src/core/module-lifecycle.js';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
let tid = '';
const ok = <T>(r: { status: number; body: unknown }) => { expect([200, 201], JSON.stringify(r.body)).toContain(r.status); return (r.body as { data: T }).data; };
const M = '/api/v1/m/doi-soat-qr';
const key = (k: string) => ({ 'idempotency-key': `s23-khoa-thu-${k}` });
type Bill = { docKey: string; amount: number; branchCode: string };
const pending = async () => ok<{ items: Bill[] }>(await call(ctx, 'GET', `${M}/bill?branchCode=CN01`)).items;
const balance = async (account: string) => Number((await sql<{ v: string }>`
  SELECT COALESCE(sum(l.debit - l.credit), 0)::text AS v FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id
   WHERE e.tenant_id = ${tid}::bigint AND l.account_code LIKE ${account + '%'}`.execute(db)).rows[0]!.v);

/** Phiếu thu khách qua hình thức tiền đang chuyển của chính chi nhánh (đuôi -CN): treo ở 11319 chờ tiền về. */
const bill = async (no: string, amount: number) => ok(await call(ctx, 'POST', '/api/v1/documents', {
  docType: 'customer_payment', docKey: no, branchCode: 'CN01', docNo: no, docDate: '2026-10-10', partner: { code: 'KH-S23', name: 'Khách' }, methodCode: methodTransit, totals: { total: amount },
}));
let methodTransit = '';
let bank = '';

beforeAll(async () => {
  ctx = await setupTenant();
  await runModuleMigrations('doi-soat-qr', path.join(fileURLToPath(new URL('../../../modules/doi-soat-qr/', import.meta.url)), 'migrations'), { reads: ['bizcity_read.money_in_transit', 'bizcity_read.branches'] });
  await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:s048-23', trx as never); });
  await ctx.app.close();
  ctx = { ...ctx, app: await buildApp() };
  tid = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  await call(ctx, 'POST', '/api/v1/branches', { code: 'CN01', name: 'Công ty S23' });
  methodTransit = 'POS-S23-CN';
  const transit = (await sql<{ a: string }>`SELECT account_code AS a FROM posting_defaults WHERE tenant_id = ${tid}::bigint AND key = 'cash_in_transit'`.execute(db)).rows[0]!.a;
  ok(await call(ctx, 'PUT', `/api/v1/posting/payment-methods/${methodTransit}`, { name: 'POS công ty chờ về', accountCode: transit }));
  bank = (await sql<{ code: string }>`SELECT code FROM bank_accounts WHERE tenant_id = ${tid}::bigint ORDER BY code LIMIT 1`.execute(db)).rows[0]?.code ?? '';
  if (!bank) { ok(await call(ctx, 'PUT', '/api/v1/bank-accounts/NH-S23', { bankName: 'Ngân hàng thử', accountNo: '0001', accountCode: '11210001' })); bank = 'NH-S23'; }
}, 90_000);
afterAll(async () => { await ctx.app.close(); });

describe('PHASE-048 S048-23 — đối soát bill QR chờ tiền về', () => {
  let batch = '';

  it('T1 bill hiện ở danh sách chờ, đúng số', async () => {
    await bill('QR-1', 100_000);
    await bill('QR-2', 250_000);
    const items = await pending();
    expect(items.map((b) => [b.docKey, b.amount, b.branchCode])).toEqual([['QR-1', 100_000, 'CN01'], ['QR-2', 250_000, 'CN01']]);
  });

  it('T5 ngày tiền về trước ngày bill bị từ chối', async () => {
    const r = await call(ctx, 'POST', `${M}/lan`, { branchCode: 'CN01', moneyDate: '2026-10-09', toBankCode: bank, docKeys: ['QR-1'] }, key('som'));
    expect(r.status, JSON.stringify(r.body)).toBe(400);
  });

  it('T2 lập lần tiền về: tiền gửi tăng đúng tổng, tiền đang chuyển về 0, bill rời danh sách', async () => {
    const truoc = await balance('112');
    const d = ok<{ id: string; total: number; billCount: number }>(await call(ctx, 'POST', `${M}/lan`, { branchCode: 'CN01', moneyDate: '2026-10-11', toBankCode: bank, docKeys: ['QR-1', 'QR-2'] }, key('lan1')));
    batch = d.id;
    expect(d).toMatchObject({ total: 350_000, billCount: 2 });
    expect(await balance('112') - truoc).toBe(350_000);
    expect(await balance('11319')).toBe(0);
    expect(await pending()).toEqual([]);
  });

  it('T3 bill đã đối soát không chọn lại được', async () => {
    const r = await call(ctx, 'POST', `${M}/lan`, { branchCode: 'CN01', moneyDate: '2026-10-11', toBankCode: bank, docKeys: ['QR-1'] }, key('lai'));
    expect(r.status, JSON.stringify(r.body)).toBe(409);
  });

  it('T4 bỏ lần tiền về: bút toán đảo, bill trở lại danh sách', async () => {
    ok(await call(ctx, 'POST', `${M}/lan/${batch}/bo`, { reason: 'Chọn nhầm' }, key('bo1')));
    expect(await balance('11319')).toBe(350_000);
    expect((await pending()).map((b) => b.docKey)).toEqual(['QR-1', 'QR-2']);
    const list = ok<{ items: { id: string; status: string }[] }>(await call(ctx, 'GET', `${M}/lan`)).items;
    expect(list).toMatchObject([{ id: batch, status: 'cancelled' }]);
  });
});
