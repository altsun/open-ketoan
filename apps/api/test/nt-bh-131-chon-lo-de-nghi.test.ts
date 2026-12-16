/**
 * NT-BH-131 — đề nghị điều chuyển (KHO04 / máy bán): lô tự lấy hạn gần trước; Chọn lô từ lô đang còn tồn của shop; không gõ tay
 * (chốt 16/12 phương án B). Tồn CH02-K1: lô L1 hạn 31/01/2027 × 4, lô L2 hạn 30/06/2027 × 6.
 */
// [2026-12-17 09:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-131: test tích hợp chọn lô đề nghị điều chuyển (đóng góp)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { beforeAll, describe, expect, it } from 'vitest';
import { runModuleMigrations } from '@bizcity/platform/db/module-db';
import { buildApp } from '../src/app.js';
import { syncBundled } from '../src/core/module-lifecycle.js';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

const DIR = fileURLToPath(new URL('../../../modules/de-nghi-dieu-chuyen/', import.meta.url));
const HAS = existsSync(path.join(DIR, 'bizcity.module.json'));
const READS = ['bizcity_read.branches', 'bizcity_read.warehouses', 'bizcity_read.products', 'bizcity_read.stock_on_hand', 'bizcity_read.partners', 'bizcity_read.lot_on_hand'];
const SKU = 'LO131';
const M = '/api/v1/m/de-nghi-dieu-chuyen';

describe.skipIf(!HAS)('NT-BH-131 — chọn lô đề nghị điều chuyển', () => {
  let ctx: TestCtx;
  let app: FastifyInstance;
  let k = 0;
  const req = (method: 'GET' | 'POST', url: string, payload?: unknown) => app.inject({
    method, url, ...(payload ? { payload: payload as never } : {}),
    headers: { authorization: `Bearer ${ctx.token}`, ...(method === 'GET' ? {} : { 'idempotency-key': `nt-bh-131-${++k}-${Date.now()}` }) },
  });
  const codes = (r: { json: () => { error?: { details?: { findings?: { code: string }[] } } } }) => (r.json().error?.details?.findings ?? []).map((f) => f.code);
  const base = (lines: unknown[]) => ({ branchCode: 'CH02', toBranchCode: 'CN01', source: 'pos', lines });

  beforeAll(async () => {
    ctx = await setupTenant();
    const tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
    await runModuleMigrations('de-nghi-dieu-chuyen', path.join(DIR, 'migrations'), { reads: READS });
    await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:nt-bh-131', trx as never); });
    app = await buildApp();
    expect((await call(ctx, 'POST', '/api/v1/branches', { code: 'CH02', name: 'Cửa hàng 02' })).status).toBe(201);
    await sql`UPDATE branches SET unit_parent_id = (SELECT id FROM branches WHERE tenant_id = ${tenantId} AND code = 'CN01'), level = 'shop'
               WHERE tenant_id = ${tenantId} AND code = 'CH02'`.execute(db);
    expect((await call(ctx, 'PUT', '/api/v1/products', { products: [{ sku: SKU, name: 'Sữa lô 131', unit: 'Lon' }] })).status).toBeLessThan(300);
    for (const [code, branchCode] of [['CN01-KT', 'CN01'], ['CH02-K1', 'CH02']] as const) {
      expect((await call(ctx, 'POST', '/api/v1/warehouses', { code, branchCode, name: code, isDefault: true })).status).toBe(201);
    }
    const lines = [
      { lineKey: 'l1', sku: SKU, name: SKU, unit: 'Lon', qty: 4, lotNo: 'L1', expDate: '2027-01-31', warehouseCode: 'CH02-K1', taxCode: 'V08', taxAmount: 0, amountBeforeTax: 40_000 },
      { lineKey: 'l2', sku: SKU, name: SKU, unit: 'Lon', qty: 6, lotNo: 'L2', expDate: '2027-06-30', warehouseCode: 'CH02-K1', taxCode: 'V08', taxAmount: 0, amountBeforeTax: 60_000 },
    ];
    const r = await call(ctx, 'POST', '/api/v1/documents', { docType: 'purchase', docKey: 'NHAP-131', branchCode: 'CH02', docNo: 'NHAP-131', docDate: '2026-10-01',
      partner: { code: 'NCC-131', name: 'NCC 131' }, lines, totals: { beforeTax: 100_000, tax: 0, total: 100_000 } });
    expect(r.body?.data?.status, JSON.stringify(r.body)).toBe('posted');
  });

  it('Chọn lô: lô đang còn tồn của shop, hạn gần trước (lô đầu = lô tự lấy)', async () => {
    const r = await req('GET', `${M}/lo?branchCode=CH02&skus=${SKU}`);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data).toEqual({ warehouseCode: 'CH02-K1', items: [{ sku: SKU, lots: [{ lotNo: 'L1', expDate: '2027-01-31', qty: 4 }, { lotNo: 'L2', expDate: '2027-06-30', qty: 6 }] }] });
  });

  it('lô gõ linh tinh → chặn DNDC_LOT_UNKNOWN; vượt tồn lô → DNDC_LOT_OVER', async () => {
    expect(codes(await req('POST', `${M}/phieu`, base([{ sku: SKU, qty: 1, lotNo: 'XYZ' }])))).toContain('DNDC_LOT_UNKNOWN');
    expect(codes(await req('POST', `${M}/phieu`, base([{ sku: SKU, qty: 5, lotNo: 'L1' }])))).toContain('DNDC_LOT_OVER');
  });

  it('chọn lô → hạn dùng theo lô (bỏ ô gõ); không chọn lô → để trống, sổ tự lấy hạn gần trước', async () => {
    const r = await req('POST', `${M}/phieu`, base([{ sku: SKU, qty: 2, lotNo: 'l2', expDate: '2099-01-01' }, { sku: SKU, qty: 1, expDate: '2099-01-01' }]));
    expect(r.statusCode, r.body).toBeLessThan(300);
    expect(r.json().data.lines).toEqual([
      expect.objectContaining({ lotNo: 'L2', expDate: '2027-06-30', qty: 2 }),
      expect.objectContaining({ lotNo: '', expDate: null, qty: 1 }),
    ]);
  });
});
