// [2026-12-20 09:01 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-19: bên nhận hàng ghi phải trả nội bộ khi chính sách = mapping (T26–T31, chữ chốt 24 §1)
/**
 * Một đơn vị, dữ liệu giả lập: A và B khác nhóm giá vốn, khác đơn vị công nợ (U1, U2); A2 cùng U1 với A.
 * Tháng 11 chính sách mặc định `cost_group`; từ 01/12 là `mapping`. Sổ có cả hai cách ghi nên thử được đối soát qua mốc chuyển.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx, id: string, acc: Record<string, string>;
const ids = new Map<string, string>();
type R = { status: number; body: any };
const posted = (r: R) => expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
const doc = (body: Record<string, unknown>) => call(ctx, 'POST', '/api/v1/documents', body);
const transfer = (key: string, from: string, to: string, day: string, amount: number, over: Record<string, unknown> = {}) => doc({
  docType: 'transfer', docKey: key, docNo: key, docDate: day, branchCode: from, toBranchCode: to, status: 'received',
  lines: [{ lineKey: 'l1', sku: 'S19', qty: 2, amount }], totals: { total: amount }, ...over,
});
const costing = async (period: string) => { const r = await call(ctx, 'POST', '/api/v1/inventory/costing', { period }); expect(r.status, JSON.stringify(r.body)).toBeLessThan(300); };
const name = (a: string) => (a === acc.goods_in_transit ? 'transit' : a === acc.internal_payable ? 'pay' : a === (acc.internal_receivable_goods ?? acc.internal_receivable) ? 'recv' : null);
/** Dòng nội bộ: chi nhánh, loại tài khoản, đối tượng, Nợ − Có. Theo một chứng từ, hoặc theo phiếu giá vốn của một tháng. */
async function lines(where: { key?: string; cogs?: string }) {
  const rows = (await sql<{ b: string; a: string; p: string | null; n: string }>`SELECT b.code AS b, l.account_code AS a, p.code AS p, sum(l.debit - l.credit)::text AS n
    FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events v ON v.id = e.event_id JOIN branches b ON b.id = l.branch_id LEFT JOIN partners p ON p.id = l.partner_id
    WHERE l.tenant_id = ${id}::bigint AND ${where.key ? sql`v.doc_key = ${where.key}` : sql`e.doc_type = 'cogs' AND to_char(v.doc_date, 'YYYY-MM') = ${where.cogs}`}
    GROUP BY 1, 2, 3 HAVING sum(l.debit - l.credit) <> 0 ORDER BY 1, 2, 3`.execute(db)).rows;
  return rows.filter((r) => name(r.a)).map((r) => `${r.b} ${name(r.a)} ${r.p} ${Number(r.n)}`);
}
const pair = async (to: string) => (await sql<Record<string, string>>`SELECT * FROM bizcity_internal_pair_detail(${id}::bigint, ${to}::date, 'mapping')`.execute(db)).rows.find((r) => r.unit_code === 'U1' && r.counter_unit_code === 'U2')!;

beforeAll(async () => {
  ctx = await setupTenant();
  id = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  for (const [code, group] of [['U1'], ['U2'], ['A', 'GV-A'], ['A2', 'GV-A2'], ['B', 'GV-B']]) {
    const r = await call(ctx, 'POST', '/api/v1/branches', { code, name: `Chi nhánh ${code}`, ...(group ? { accountingUnitCode: group } : {}) });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
  }
  for (const r of await db.selectFrom('branches').select(['id', 'code']).where('tenant_id', '=', id as never).execute()) ids.set(r.code, String(r.id));
  acc = Object.fromEntries((await sql<{ key: string; a: string }>`SELECT key, account_code AS a FROM posting_defaults WHERE tenant_id = ${id}::bigint AND account_code <> ''`.execute(db)).rows.map((r) => [r.key, r.a]));
  for (const [r, u] of [['A', 'U1'], ['A2', 'U1'], ['B', 'U2']] as const)
    await sql`SELECT bizcity_put_link_version(${id}::bigint, 'internal_unit', ${ids.get(r)}::bigint, ${ids.get(u)}::bigint, '2026-01-01'::date)`.execute(db);
  const p = await call(ctx, 'PUT', '/api/v1/settings/values/bizcity.ke_toan.internal_unit_boundary', { value: 'mapping', validFrom: '2026-12-01', reason: 'Kiểm thử S048-19' });
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  posted(await doc({ docType: 'purchase', docKey: 'S19-NM', branchCode: 'A', docNo: 'S19-NM', docDate: '2026-11-01', partner: { code: 'NCC-S19' },
    lines: [{ lineKey: '1', sku: 'S19', qty: 100, amountBeforeTax: 1_000_000, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: 1_000_000, tax: 0, total: 1_000_000 } }));
}, 300_000);
afterAll(async () => { await ctx?.app.close(); });

describe('S048-19 — bên nhận hàng khác đơn vị công nợ', () => {
  it('tiền đề: phải trả nội bộ và phải thu nội bộ là hai tài khoản khác nhau', () => {
    expect(acc.internal_payable).toBeTruthy();
    expect(acc.internal_payable).not.toBe(acc.internal_receivable_goods ?? acc.internal_receivable);
  });

  it('T26: cost_group (tháng 11) — bên nhận vẫn ghi Có phải thu nội bộ, cả ghi ngay lẫn giá vốn tháng', async () => {
    posted(await transfer('N11-A', 'A', 'B', '2026-11-10', 30_000));
    expect(await lines({ key: 'N11-A' })).toEqual(['A recv CN-B 30000', 'B recv CN-A -30000']);
    posted(await transfer('N11-B', 'A', 'B', '2026-11-12', 0));
    await costing('2026-11');
    expect(await lines({ cogs: '2026-11' })).toEqual(['A recv CN-B 20000', 'B recv CN-A -20000']);
  });

  it('T27: mapping (tháng 12), ghi ngay — bên nhận ghi Có phải trả nội bộ, đối tượng là bên xuất; phiếu hai đầu và phiếu một đầu như nhau', async () => {
    posted(await transfer('N12-A', 'A', 'B', '2026-12-05', 40_000));
    expect(await lines({ key: 'N12-A' })).toEqual(['A recv CN-B 40000', 'B pay CN-A -40000']);
    posted(await transfer('N12-OUT', 'A', 'B', '2026-12-06', 15_000, { leg: 'out', extra: { transferGroup: 'G12' } }));
    posted(await transfer('N12-IN', 'B', 'B', '2026-12-07', 15_000, { leg: 'in', fromBranchCode: 'A', toBranchCode: undefined, extra: { transferGroup: 'G12' } }));
    expect(await lines({ key: 'N12-OUT' })).toEqual(['A recv CN-B 15000']);
    expect(await lines({ key: 'N12-IN' })).toEqual(['B pay CN-A -15000']);
  });

  it('T31: cùng đơn vị công nợ — vẫn qua hàng đang chuyển', async () => {
    posted(await transfer('N12-C', 'A', 'A2', '2026-12-08', 12_000));
    const l = await lines({ key: 'N12-C' });
    expect(l.map((x) => x.split(' ').slice(0, 2).join(' '))).toEqual(['A transit', 'A2 transit']);
  });

  it('T28 + T30: giá vốn tháng 12 cùng cặp tài khoản với ghi ngay; tính lại tháng 11 không đổi tài khoản', async () => {
    posted(await transfer('N12-D', 'A', 'B', '2026-12-10', 0));
    await costing('2026-12');
    const l = await lines({ cogs: '2026-12' });
    expect(l.map((x) => x.split(' ').slice(0, 3).join(' '))).toEqual(['A recv CN-B', 'B pay CN-A']);
    expect(l.map((x) => Number(x.split(' ')[3])).reduce((a, b) => a + b, 0)).toBe(0);
    await costing('2026-11');
    expect(await lines({ cogs: '2026-11' })).toEqual(['A recv CN-B 20000', 'B recv CN-A -20000']);
  });

  it('T29: đối soát qua mốc chuyển — hai cách ghi cùng là nghĩa vụ mở, hai phía khớp, không báo tất toán', async () => {
    const p = await pair('2026-12-31');
    expect(p.state).toBe('matched_open');
    expect(Number(p.receivable)).toBeGreaterThan(105_000);
    expect(Number(p.counter_payable)).toBe(Number(p.receivable));
    expect(Number(p.payable)).toBe(0);
  });
});
