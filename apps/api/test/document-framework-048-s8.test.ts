// [2026-12-20 08:44 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-8 đợt 1: sự việc ghi sổ mang phiên bản phiếu nguồn
/**
 * PHASE-048 S048-8 đợt 1 (ADR-0040 D048-10 = A, 21-THIET-KE-S048-8). Dữ liệu giả.
 * `sourceRef.version` = số bản của phiếu (business_documents) tại lúc dựng sự việc; bản đó là nội dung sinh ra bút toán.
 *   T-a  phiếu chuyển kho: sự việc xuất mang bản 1; sự việc nhập mang bản đang có lúc bấm nhận
 *   T-b  phiếu nhập mua: sự việc mang bản đang có lúc bấm ghi sổ (bản nháp được duyệt)
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
let tid = '';
const ok = <T>(r: { status: number; body: unknown }) => { expect([200, 201], JSON.stringify(r.body)).toContain(r.status); return (r.body as { data: T }).data; };

const docVersion = async (ref: string) => Number((await sql<{ version: number }>`
  SELECT version FROM business_documents WHERE tenant_id = ${tid}::bigint AND doc_ref = ${ref}`.execute(db)).rows[0]?.version);
const sourceRef = async (docKey: string) => (await sql<{ source_ref: { type: string; id: string; version?: number } | null }>`
  SELECT payload->'sourceRef' AS source_ref FROM accounting_events WHERE tenant_id = ${tid}::bigint AND doc_key = ${docKey}`.execute(db)).rows[0]?.source_ref;

beforeAll(async () => {
  ctx = await setupTenant();
  tid = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  ok(await call(ctx, 'POST', '/api/v1/purchase/demo/seed', { password: 'Thuy!@#' }));
  for (const b of [{ code: 'K8', name: 'Kho tổng S8' }, { code: 'C8', name: 'Cửa hàng S8' }]) await call(ctx, 'POST', '/api/v1/branches', b);
  for (const w of [{ code: 'K8-1', branchCode: 'K8', name: 'Kho hàng', isDefault: true }, { code: 'C8-1', branchCode: 'C8', name: 'Kho cửa hàng', isDefault: true }]) ok(await call(ctx, 'POST', '/api/v1/warehouses', w));
  ok(await call(ctx, 'POST', '/api/v1/documents', {
    docType: 'purchase', docKey: 'NM-S8', branchCode: 'K8', docNo: 'NM-S8', docDate: '2026-10-01', partner: { code: 'NCC-S8', name: 'NCC' },
    lines: [{ lineKey: 'p1', sku: 'S8-SUA', name: 'Sữa S8', unit: 'Lon', qty: 30, amountBeforeTax: 3000000, taxCode: 'V08', taxAmount: 0 }],
    totals: { beforeTax: 3000000, tax: 0, total: 3000000 },
  }));
}, 90_000);
afterAll(async () => { await ctx.app.close(); });

describe('PHASE-048 S048-8 — phiên bản phiếu nguồn trên sự việc', () => {
  it('T-a phiếu chuyển kho: đầu xuất bản 1, đầu nhập mang bản lúc bấm nhận', async () => {
    const t = ok<{ id: string }>(await call(ctx, 'POST', '/api/v1/kho/transfers', { docDate: '2026-10-05', fromBranchCode: 'K8', toBranchCode: 'C8', lines: [{ lineKey: 'a', sku: 'S8-SUA', name: 'Sữa S8', unit: 'Lon', qty: 6 }] }));
    const ref = `kho.transfer:${t.id}`;
    expect(await sourceRef(`erp:ck:${t.id}:out`)).toMatchObject({ type: 'stock_transfer', id: String(t.id), version: 1 });
    const truocNhan = await docVersion(ref);
    ok(await call(ctx, 'POST', `/api/v1/kho/transfers/${t.id}/receive`, { receivedDate: '2026-10-06' }));
    expect(await sourceRef(`erp:ck:${t.id}:in`)).toMatchObject({ type: 'stock_transfer', id: String(t.id), version: truocNhan });
  });

  it('T-b phiếu nhập mua: sự việc mang bản đang được duyệt', async () => {
    await call(ctx, 'PUT', '/api/v1/partners/NCC-S8B', { name: 'NCC S8', kind: 'supplier' });
    const r = ok<{ id: string }>(await call(ctx, 'POST', '/api/v1/purchase/documents', { kind: 'receipt', outsideOrder: { reason: 'Phép thử' }, docDate: '2026-10-27', branchCode: 'CN-NA', partnerCode: 'NCC-S8B', priceIncludesVat: false,
      lines: [{ lineKey: 'm1', sku: '110154035', name: 'Anlene Gold', unit: 'Lon', qty: 10, price: 100000, taxCode: 'V08', lineType: 'buy', lotNo: 'L', expDate: '2028-01-01' }] }));
    const truocDuyet = await docVersion(`mua-hang.document:${r.id}`);
    ok(await call(ctx, 'POST', `/api/v1/purchase/documents/${r.id}/approve`));
    expect(await sourceRef(`mh:${r.id}`)).toMatchObject({ type: 'purchase_document', id: String(r.id), version: truocDuyet });
  });
});
