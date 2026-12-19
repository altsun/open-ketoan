// [2026-12-19 08:57 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-9 test ghim phiên bản đích cho liên kết settles / adjusts (D048-7, chữ chốt 20)
/**
 * PHASE-048 S048-9 — document_links.to_version (0258) và phép kiểm DOC_LINK_VERSION_STALE. Dữ liệu giả lập.
 *   1  thu tiền đối trừ phiếu bán nợ → liên kết settles ghim phiên bản phiếu bán lúc đó
 *   2  nộp lại phiếu bán (phiên bản 2, số tiền tăng) → bản ghim giữ nguyên, phép kiểm báo một mẫu; gỡ rồi đối trừ lại → hết báo
 *   3  vai khác không được mang phiên bản; không tra được đích → NULL
 *   4  chèn thẳng vào bảng (documents.link() của gói lõi) cũng được ghim; liên kết cũ NULL không bị báo
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { documents } from '@bizcity/platform/core/documents';
import { LEDGER_DIAGNOSTICS } from '@ketoan/kernel/modules/ledger/ledger.diagnostics';
import { db } from '../src/db/client.js';
import { call, saleDoc, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
let tid = '';
const saleKey = 'pos:CN01:S9';
let cashKey = '', saleItem = '', cashItem = '';
beforeAll(async () => {
  ctx = await setupTenant();
  tid = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  await call(ctx, 'PUT', '/api/v1/partners/KH-S9', { name: 'Khách S9', kind: 'customer', paymentTermDays: 30 });
  await call(ctx, 'PUT', '/api/v1/products', { products: [{ sku: 'SUA01', name: 'Sữa bột 900g', unit: 'Hộp' }] });
});
afterAll(async () => { await ctx.app.close(); });

/** Nộp phiếu bán nợ qua cửa nạp; nộp lại với version cao hơn là luồng sửa chứng từ (phiếu tay đã ghi sổ không sửa tại chỗ). */
const sale = async (version: number, beforeTax: number, tax: number) => {
  const r = await call(ctx, 'POST', '/api/v1/documents', saleDoc({ docKey: saleKey, docNo: 'BH-S9', docDate: '2026-09-01', version, invoice: undefined, payments: [], partner: { code: 'KH-S9' },
    lines: [{ lineKey: 'l1', sku: 'SUA01', name: 'Sữa bột 900g', unit: 'Hộp', qty: 1, amountBeforeTax: beforeTax, taxCode: 'R08', taxAmount: tax }], totals: { beforeTax, tax, total: beforeTax + tax } }));
  expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
};
type Item = { id: string; side: string; amount: number; remaining: number };
const items = async () => (await call(ctx, 'GET', '/api/v1/debt-items?partnerCode=KH-S9&status=all')).body.data as Item[];
const event = async (item: string) => (await sql<{ id: string; doc_key: string; version: number }>`SELECT e.id::text, e.doc_key, e.version FROM debt_items i JOIN accounting_events e ON e.id = i.event_id WHERE i.id = ${item}::bigint`.execute(db)).rows[0]!;
const pins = async () => (await sql<{ to_ref: string; to_version: number | null }>`SELECT to_ref, to_version FROM document_links WHERE tenant_id = ${tid}::bigint AND role = 'settles' AND (to_ref = ${`ledger.event:${saleKey}`} OR from_ref = 'thu.phieu:2') ORDER BY id`.execute(db)).rows;
const check = LEDGER_DIAGNOSTICS.find((c) => c.code === 'DOC_LINK_VERSION_STALE')!;
const diag = (scope: Record<string, string> = {}) => db.transaction().execute((trx) => check.run(trx as never, { tenantId: tid, ...scope } as never)) as Promise<{ examined: number; count: number; sample: string[] }>;

describe('S048-9 — ghim phiên bản đích', () => {
  it('phép kiểm đăng ký đúng: L3, cảnh báo, PC-013', () => {
    expect(check).toMatchObject({ layer: 'L3', level: 'warn', closeRef: 'PC-013', scoped: true });
  });

  it('1: thu tiền đối trừ phiếu bán nợ → settles ghim phiên bản 1; phép kiểm sạch', async () => {
    await sale(1, 185_185, 14_815);
    saleItem = (await items())[0]!.id;
    expect(await event(saleItem)).toMatchObject({ doc_key: saleKey, version: 1 });
    const t = await call(ctx, 'POST', '/api/v1/vouchers', { docType: 'receipt', branchCode: 'CN01', docDate: '2026-09-05', description: 'Thu S9', partnerCode: 'KH-S9',
      lines: [{ debitAccount: '1111', creditAccount: '1311', amount: 150_000 }], settle: [{ debtItemId: saleItem, amount: 150_000 }] });
    expect(t.status, JSON.stringify(t.body)).toBe(201);
    cashItem = (await items()).find((x) => x.side === 'credit')!.id;
    cashKey = (await event(cashItem)).doc_key;
    expect(await pins()).toEqual([{ to_ref: `ledger.event:${saleKey}`, to_version: 1 }]);
    expect(await diag()).toEqual({ examined: 1, count: 0, sample: [] });
  });

  it('2: sửa phiếu bán lên phiên bản 2 → bản ghim giữ 1, báo một mẫu; gỡ rồi đối trừ lại → hết báo', async () => {
    await sale(2, 277_778, 22_222);
    expect((await event(saleItem)).version).toBe(2);
    expect(await pins()).toEqual([{ to_ref: `ledger.event:${saleKey}`, to_version: 1 }]);
    expect(await diag()).toEqual({ examined: 1, count: 1, sample: [`${cashKey}→${saleKey}:v1/v2`] });
    expect((await diag({ from: '2000-01-01', to: '2000-12-31' })).examined).toBe(0);
    expect((await diag({ branchId: '0' })).examined).toBe(0);

    const alloc = (await call(ctx, 'GET', `/api/v1/debt-items/${saleItem}/allocations`)).body.data as { id: string }[];
    expect(alloc).toHaveLength(1);
    expect((await call(ctx, 'DELETE', `/api/v1/debt-allocations/${alloc[0]!.id}`)).status).toBe(200);
    expect((await diag()).examined).toBe(0);
    const again = await call(ctx, 'POST', '/api/v1/debt-allocations', { pairs: [{ debitItemId: saleItem, creditItemId: cashItem, amount: 150_000 }] });
    expect(again.status, JSON.stringify(again.body)).toBe(201);
    expect(await pins()).toEqual([{ to_ref: `ledger.event:${saleKey}`, to_version: 1 }]);
    expect(await diag()).toEqual({ examined: 1, count: 0, sample: [] });
  });

  it('3: chỉ settles / adjusts mang phiên bản; không tra được đích → NULL', async () => {
    const add = (to: string, role: string, v: number | null = null) => sql<{ to_version: number | null }>`INSERT INTO document_links (tenant_id, from_ref, to_ref, role, created_by, to_version)
      VALUES (${tid}::bigint, 'thu.phieu:1', ${to}, ${role}, 'test', ${v}) RETURNING to_version`.execute(db).then((r) => r.rows[0]!.to_version);
    expect(await add(`ledger.event:${saleKey}`, 'source')).toBeNull();
    expect(await add(`ledger.event:${saleKey}`, 'adjusts')).toBe(2);
    expect(await add('ledger.event:khong-co', 'settles')).toBeNull();
    await expect(add(`ledger.event:${saleKey}`, 'uses', 1)).rejects.toThrow(/document_links_to_version_check/);
  });

  it('4: documents.link() của gói lõi cũng được ghim (đích ở business_documents); liên kết NULL không bị báo', async () => {
    const doc = (await sql<{ doc_ref: string; version: number }>`SELECT doc_ref, version FROM business_documents WHERE tenant_id = ${tid}::bigint ORDER BY version DESC, id LIMIT 1`.execute(db)).rows[0]!;
    await db.transaction().execute((trx) => documents.link(trx as never, tid, 'thu.phieu:2', doc.doc_ref, 'settles', 'test'));
    expect((await pins()).at(-1)).toEqual({ to_ref: doc.doc_ref, to_version: doc.version });

    // Liên kết trước 0258 (NULL): sửa phiếu bán lần nữa, không ghim thì không có căn cứ để báo.
    await sql`UPDATE document_links SET to_version = NULL WHERE tenant_id = ${tid}::bigint AND to_ref = ${`ledger.event:${saleKey}`}`.execute(db);
    await sale(3, 370_370, 29_630);
    expect(await diag()).toEqual({ examined: 0, count: 0, sample: [] });
  });
});
