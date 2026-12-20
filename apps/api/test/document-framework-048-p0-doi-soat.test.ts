// [2026-12-19 11:00 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0: cửa nạp cùng quyết định với giá vốn tháng (T07, S048-12b), đối soát theo nghĩa vụ (T12–T15, T25), căn cứ theo ngày (T16–T23)
/**
 * Dữ liệu giả lập. Mỗi nhóm ca một đơn vị riêng.
 *   W  chính sách mapping từ 01/01/2026. NA1, NA2 → T-NA; HT1 → T-HT; NA1 và HT1 cùng nhóm giá vốn GV-VUNG; NA2 nhóm GV-RIENG.
 *   C  chính sách mặc định cost_group; A, B hai nhóm giá vốn — đối soát nghĩa vụ không phụ thuộc chính sách.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { INVENTORY_DIAGNOSTICS } from '@ketoan/kernel/modules/inventory/inventory.diagnostics';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

type T = { ctx: TestCtx; id: string; ids: Map<string, string>; acc: Record<string, string> };
type R = { status: number; body: any };
const KEY = 'bizcity.ke_toan.internal_unit_boundary';
const posted = (r: R) => { expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted'); return r.body.data; };

async function tenant(list: { code: string; group?: string }[]): Promise<T> {
  const ctx = await setupTenant();
  const id = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  for (const b of list) {
    const r = await call(ctx, 'POST', '/api/v1/branches', { code: b.code, name: `Chi nhánh ${b.code}`, ...(b.group ? { accountingUnitCode: b.group } : {}) });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
  }
  const ids = new Map((await db.selectFrom('branches').select(['id', 'code']).where('tenant_id', '=', id as never).execute()).map((r) => [r.code, String(r.id)]));
  const acc = Object.fromEntries((await sql<{ key: string; a: string }>`SELECT key, account_code AS a FROM posting_defaults WHERE tenant_id = ${id}::bigint AND account_code <> ''`.execute(db)).rows.map((r) => [r.key, r.a]));
  return { ctx, id, ids, acc };
}
const putUnit = (t: T, ref: string, unit: string | null, from: string) =>
  sql`SELECT bizcity_put_link_version(${t.id}::bigint, 'internal_unit', ${t.ids.get(ref)}::bigint, ${unit ? t.ids.get(unit) : null}::bigint, ${from}::date)`.execute(db);
const setPolicy = async (t: T, value: string, validFrom: string) => {
  const r = await call(t.ctx, 'PUT', `/api/v1/settings/values/${KEY}`, { value, validFrom, reason: 'Kiểm thử P0' });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
};
const transfer = (t: T, key: string, from: string, to: string, amount: number, over: Record<string, unknown> = {}, qty = 1) => call(t.ctx, 'POST', '/api/v1/documents', {
  docType: 'transfer', docKey: key, docNo: key, docDate: '2026-11-10', branchCode: from, toBranchCode: to, status: 'received',
  lines: [{ lineKey: 'l1', sku: 'P0B', qty, amount }], totals: { total: amount }, ...over,
});
const legIn = (t: T, key: string, at: string, from: string, amount: number, over: Record<string, unknown> = {}) =>
  transfer(t, key, at, at, amount, { leg: 'in', fromBranchCode: from, toBranchCode: undefined, ...over });
const cash = (t: T, key: string, from: string, to: string, total: number, over: Record<string, unknown> = {}) => call(t.ctx, 'POST', '/api/v1/documents', {
  docType: 'cash_transfer', docKey: key, docNo: key, branchCode: from, toBranchCode: to, docDate: '2026-11-02', fromMethodCode: 'TM', toMethodCode: 'CK', status: 'received', totals: { total }, ...over,
});
const purchase = (t: T, key: string, branch: string, qty: number, amount: number) => call(t.ctx, 'POST', '/api/v1/documents', {
  docType: 'purchase', docKey: key, branchCode: branch, docNo: key, docDate: '2026-11-01', partner: { code: 'NCC-P0' },
  lines: [{ lineKey: '1', sku: 'P0B', qty, amountBeforeTax: amount, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: amount, tax: 0, total: amount },
});
/** Tài khoản nội bộ / đang chuyển của một chứng từ: `<chi nhánh> <khoá tài khoản> <Nợ − Có>` (cộng cả bút toán đảo). */
async function docLines(t: T, key: string) {
  const rows = (await sql<{ b: string; a: string; n: string }>`SELECT b.code AS b, l.account_code AS a, sum(l.debit - l.credit)::text AS n
    FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events v ON v.id = e.event_id JOIN branches b ON b.id = l.branch_id
    WHERE l.tenant_id = ${t.id}::bigint AND v.doc_key = ${key} GROUP BY 1, 2 HAVING sum(l.debit - l.credit) <> 0 ORDER BY 1, 2`.execute(db)).rows;
  const name = (a: string) => a === t.acc.goods_in_transit || a === t.acc.cash_in_transit ? 'transit' : a === t.acc.internal_payable ? 'payable'
    : a === (t.acc.internal_receivable_goods ?? t.acc.internal_receivable) || a === t.acc.internal_receivable ? 'recv' : null;
  return rows.filter((r) => name(r.a)).map((r) => `${r.b} ${name(r.a)} ${Number(r.n)}`);
}
const event = async (t: T, key: string) => (await sql<{ id: string; status: string; message: string | null; ud: Record<string, any> | null; n: number }>`
  SELECT v.id::text AS id, v.status, v.error_message AS message, v.unit_decision AS ud, (SELECT count(*)::int FROM ledger_entries e WHERE e.event_id = v.id) AS n
    FROM accounting_events v WHERE v.tenant_id = ${t.id}::bigint AND v.doc_key = ${key}`.execute(db)).rows[0]!;
const repost = async (t: T, key: string) => call(t.ctx, 'POST', '/api/v1/documents/post', { ids: [(await event(t, key)).id], repost: true });
const num = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v])) as Record<string, any>;
const pair = async (t: T, basis: string, a: string, b: string, to = '2026-11-30') => (await sql<Record<string, string>>`SELECT * FROM bizcity_internal_pair_detail(${t.id}::bigint, ${to}::date, ${basis})`.execute(db)).rows
  .map(num).find((r) => r.unit_code === a && r.counter_unit_code === b)!;
const exceptions = async (t: T, basis: string) => (await sql<Record<string, string>>`SELECT link_key, unit_code, counter_unit_code, diff, kind FROM bizcity_internal_pair_exceptions(${t.id}::bigint, '2026-11-30'::date, ${basis})`.execute(db)).rows
  .map((x) => `${x.link_key} ${x.unit_code}/${x.counter_unit_code} ${Number(x.diff)} ${x.kind}`);
const diag = (t: T, code: string) => db.transaction().execute((trx) => INVENTORY_DIAGNOSTICS.find((c) => c.code === code)!.run(trx as never, { tenantId: t.id, from: '2026-11-01', to: '2026-11-30' } as never)) as Promise<{ count: number; sample: string[] }>;
const voucher = async (t: T, branch: string, debit: string, credit: string, amount: number, cn: string) => {
  const r = await call(t.ctx, 'POST', '/api/v1/vouchers', { docType: 'manual', branchCode: branch, docDate: '2026-11-20', description: 'Tất toán nội bộ', partnerCode: cn,
    lines: [{ debitAccount: debit, creditAccount: credit, amount, debitPartnerCode: cn, creditPartnerCode: cn }] });
  expect([200, 201], JSON.stringify(r.body)).toContain(r.status);
  return String(r.body.data.id);
};

let W: T, C: T;
beforeAll(async () => {
  W = await tenant([{ code: 'T-NA' }, { code: 'T-HT' }, { code: 'NA1', group: 'GV-VUNG' }, { code: 'HT1', group: 'GV-VUNG' }, { code: 'NA2', group: 'GV-RIENG' }, { code: 'X1' }, { code: 'X2' }]);
  await setPolicy(W, 'mapping', '2026-01-01');
  for (const [r, u] of [['NA1', 'T-NA'], ['NA2', 'T-NA'], ['HT1', 'T-HT']] as const) await putUnit(W, r, u, '2026-01-01');
  posted(await purchase(W, 'W-NM', 'NA1', 1000, 10_000_000));
  posted(await purchase(W, 'W-NM2', 'X1', 100, 1_000_000));
  C = await tenant([{ code: 'A', group: 'DV-A' }, { code: 'B', group: 'DV-B' }, { code: 'D', group: 'DV-D' }, { code: 'E', group: 'DV-E' }]);
  posted(await purchase(C, 'C-NM', 'A', 1000, 10_000_000));
  posted(await purchase(C, 'C-NM2', 'B', 1000, 10_000_000));
}, 300_000);
afterAll(async () => { for (const t of [W, C]) await t?.ctx.app.close(); });

describe('P0 — cửa nạp và giá vốn tháng cùng một quyết định', () => {
  it('T07 + T17 + T22 + T23: cùng cặp, cùng ngày — ghi ngay và tính cuối tháng chọn cùng loại tài khoản', async () => {
    // T22: khác đơn vị công nợ, cùng nhóm giá vốn. T23: cùng đơn vị công nợ, khác nhóm giá vốn.
    posted(await transfer(W, 'T07-A', 'NA1', 'HT1', 100_000));
    posted(await transfer(W, 'T07-B', 'NA1', 'NA2', 70_000));
    expect(await docLines(W, 'T07-A')).toEqual(['HT1 payable -100000', 'NA1 recv 100000']);
    expect(await docLines(W, 'T07-B')).toEqual(['NA1 transit 70000', 'NA2 transit -70000']);
    posted(await transfer(W, 'T07-C', 'NA1', 'HT1', 0, {}, 5));
    posted(await transfer(W, 'T07-D', 'NA1', 'NA2', 0, {}, 3));
    const c = await call(W.ctx, 'POST', '/api/v1/inventory/costing', { period: '2026-11' });
    expect(c.status, JSON.stringify(c.body)).toBeLessThan(300);
    const m = (await sql<{ k: string }>`SELECT DISTINCT b.code || ' ' || p.code || ' ' || (l.account_code = ${W.acc.goods_in_transit})::text AS k
      FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id AND e.doc_type = 'cogs' AND e.status = 'posted' AND NOT e.is_reversal
      JOIN branches b ON b.id = l.branch_id JOIN partners p ON p.id = l.partner_id AND p.kind = 'internal'
      WHERE l.tenant_id = ${W.id}::bigint ORDER BY 1`.execute(db)).rows.map((r) => r.k);
    const transit = (await sql<{ b: string }>`SELECT DISTINCT b.code AS b FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id AND e.doc_type = 'cogs' AND e.status = 'posted' AND NOT e.is_reversal
      JOIN branches b ON b.id = l.branch_id WHERE l.tenant_id = ${W.id}::bigint AND l.account_code = ${W.acc.goods_in_transit} ORDER BY 1`.execute(db)).rows.map((r) => r.b);
    expect(m.filter((x) => x.endsWith('false'))).toEqual(['HT1 CN-NA1 false', 'NA1 CN-HT1 false']);
    expect(transit).toEqual(['NA1', 'NA2']);
    expect((await event(W, 'T07-A')).ud).toMatchObject({ state: 'different', policy: 'mapping', reason: 'direct/direct', fromUnit: 'T-NA', toUnit: 'T-HT', date: '2026-11-10', fromBranchId: W.ids.get('NA1'), toBranchId: W.ids.get('HT1') });
    expect((await event(W, 'T07-A')).ud!.mappingVersions.every(Boolean)).toBe(true);
    expect((await event(W, 'T07-A')).ud!.policyVersion).toBeGreaterThan(0);
  });

  it('T07 tiền: chuyển tiền theo đơn vị công nợ, không theo nhóm giá vốn', async () => {
    posted(await cash(W, 'T07-T1', 'NA1', 'HT1', 500_000));
    posted(await cash(W, 'T07-T2', 'NA1', 'NA2', 300_000));
    expect(await docLines(W, 'T07-T1')).toEqual(['HT1 payable -500000', 'NA1 recv 500000']);
    expect(await docLines(W, 'T07-T2')).toEqual(['NA1 transit 300000', 'NA2 transit -300000']);
  });

  it('S048-12b: phiếu một đầu có giá trị, mã bên kia chưa khai → lỗi xử lý lại được, không bút toán; khai mã tham chiếu rồi định khoản lại đúng một lần (cả chính sách cũ)', async () => {
    const r = await legIn(C, 'S12-IN', 'A', 'POS-LA', 50_000);
    expect(r.body.data.status, JSON.stringify(r.body)).toBe('error');
    const e = await event(C, 'S12-IN');
    expect(e).toMatchObject({ status: 'error', n: 0 });
    expect(e.message).toContain('POS-LA');
    await sql`UPDATE branches SET external_ref = 'POS-LA' WHERE id = ${C.ids.get('D')}::bigint`.execute(db);
    const again = await repost(C, 'S12-IN');
    expect(again.body.data.posted, JSON.stringify(again.body)).toBe(1);
    expect(await docLines(C, 'S12-IN')).toEqual(['A recv -50000']);
    expect((await event(C, 'S12-IN')).n).toBe(1);
  });

  it('D048-9 = c: phiếu KHÔNG giá trị vẫn nhập xuất lượng khi chưa phân loại được; chuyển trong cùng chi nhánh không bị coi là chưa xác định', async () => {
    posted(await transfer(W, 'KGT-1', 'X1', 'X2', 0, {}, 2));
    expect((await event(W, 'KGT-1')).ud).toMatchObject({ state: 'unresolved', reason: 'from_none' });
    const mv = (await sql<{ n: number }>`SELECT count(*)::int AS n FROM inventory_movements m JOIN accounting_events v ON v.id = m.event_id WHERE v.tenant_id = ${W.id}::bigint AND v.doc_key = 'KGT-1'`.execute(db)).rows[0]!.n;
    expect(mv).toBe(2);
    posted(await transfer(W, 'KGT-2', 'X1', 'X1', 0, {}, 1));
    expect((await event(W, 'KGT-2')).ud).toMatchObject({ state: 'same', reason: 'same_branch' });
  });

  it('T21: phiếu có giá trị chưa phân loại được → lỗi, khoá kỳ bị chặn; khai ánh xạ rồi định khoản lại', async () => {
    const r = await transfer(W, 'T21-1', 'X1', 'HT1', 40_000);
    expect(r.body.data.status, JSON.stringify(r.body)).toBe('error');
    expect((await event(W, 'T21-1')).message).toContain('X1');
    const lock = await call(W.ctx, 'POST', '/api/v1/periods/locks', { year: 2026, month: 11, branchCode: 'X1' });
    expect(lock.status, JSON.stringify(lock.body)).toBe(409);
    await putUnit(W, 'X1', 'T-NA', '2026-01-01');
    expect((await repost(W, 'T21-1')).body.data.posted).toBe(1);
    expect(await docLines(W, 'T21-1')).toEqual(['HT1 payable -40000', 'X1 recv 40000']);
  });

  it('T16: đổi cơ cấu giữa tháng — đầu nhận theo cặp tại ngày xuất gốc; đối soát vẫn thấy khoản nợ, không rơi vào "cùng đơn vị"', async () => {
    const before = await pair(W, 'mapping', 'T-HT', 'T-NA');
    posted(await transfer(W, 'T16-OUT', 'NA1', 'HT1', 90_000, { leg: 'out', docDate: '2026-11-15', extra: { transferGroup: 'T16' } }));
    await putUnit(W, 'HT1', 'T-NA', '2026-11-20');
    posted(await legIn(W, 'T16-IN', 'HT1', 'NA1', 90_000, { docDate: '2026-11-25', extra: { transferGroup: 'T16' } }));
    expect((await event(W, 'T16-IN')).ud).toMatchObject({ state: 'different', date: '2026-11-15' });
    expect(await docLines(W, 'T16-IN')).toEqual(['HT1 payable -90000']);
    const after = await pair(W, 'mapping', 'T-HT', 'T-NA');
    expect(after.counter_receivable - before.counter_receivable).toBe(90_000);
    expect(after.payable - before.payable).toBe(90_000);
    posted(await transfer(W, 'T16-SAU', 'NA1', 'HT1', 10_000, { docDate: '2026-11-21' }));
    expect(await docLines(W, 'T16-SAU')).toEqual(['HT1 transit -10000', 'NA1 transit 10000']);
  });

  it('T16 (giá vốn tháng): bút toán 30/11 vẫn đối soát theo đơn vị tại ngày xuất; thu hộ trong cùng đơn vị hiện riêng (same_unit), không bị bỏ im', async () => {
    expect(await pair(W, 'mapping', 'T-NA', 'T-NA')).toBeUndefined();
    posted(await call(W.ctx, 'POST', '/api/v1/documents', { docType: 'customer_payment', docKey: 'T16-TH', docNo: 'T16-TH', branchCode: 'NA1', docDate: '2026-11-05', partner: { code: 'KH-P0', name: 'Khách thử' }, methodCode: 'TM', lines: [{ lineKey: '1', branchCode: 'NA2', amount: 12_000 }], totals: { total: 12_000 } }));
    expect(await pair(W, 'mapping', 'T-NA', 'T-NA')).toMatchObject({ state: 'same_unit', receivable: 12_000, payable: 12_000 });
  });

  it('T20: khai lùi ngày sau khi đã ghi sổ → INTERNAL_UNIT_DECISION_DRIFT chỉ đúng phiếu, khoá kỳ bị chặn; định khoản lại thì đảo một lần và hết lệch; gửi lại không đổi', async () => {
    // Đầu nhận tới trước đầu xuất: lúc nạp chỉ biết ngày nhận (sau 20/11, cùng đơn vị); đầu xuất tới sau mang ngày 16/11 (khác đơn vị).
    posted(await legIn(W, 'T20-IN', 'HT1', 'NA1', 20_000, { docDate: '2026-11-26', extra: { transferGroup: 'T20' } }));
    expect(await docLines(W, 'T20-IN')).toEqual(['HT1 transit -20000']);
    expect((await diag(W, 'INTERNAL_UNIT_DECISION_DRIFT')).count).toBe(0);
    posted(await transfer(W, 'T20-OUT', 'NA1', 'HT1', 20_000, { leg: 'out', docDate: '2026-11-16', extra: { transferGroup: 'T20' } }));
    const d = await diag(W, 'INTERNAL_UNIT_DECISION_DRIFT');
    expect(d).toMatchObject({ count: 1, sample: ['HT1:2026-11-16:same→different:T20-IN'] });
    const lock = await call(W.ctx, 'POST', '/api/v1/periods/locks', { year: 2026, month: 11, branchCode: 'HT1' });
    expect(lock.status).toBe(409);
    expect(JSON.stringify(lock.body)).toContain('INTERNAL_UNIT_DECISION_DRIFT');
    expect((await repost(W, 'T20-IN')).body.data.posted).toBe(1);
    expect(await docLines(W, 'T20-IN')).toEqual(['HT1 payable -20000']);
    expect((await diag(W, 'INTERNAL_UNIT_DECISION_DRIFT')).count).toBe(0);
    const n = (await event(W, 'T20-IN')).n;
    expect(n).toBe(3); // gốc + đảo + ghi lại
    await legIn(W, 'T20-IN', 'HT1', 'NA1', 20_000, { docDate: '2026-11-26', extra: { transferGroup: 'T20' } });
    expect((await event(W, 'T20-IN')).n).toBe(n);
  });

  it('T20 (chính sách đổi): chính sách mới từ 01/12 không đổi quyết định của chứng từ tháng 11 khi định khoản lại', async () => {
    const before = await docLines(W, 'T07-A');
    await setPolicy(W, 'cost_group', '2026-12-01');
    await repost(W, 'T07-A');
    expect(await docLines(W, 'T07-A')).toEqual(before);
    posted(await transfer(W, 'T20-T12', 'NA1', 'HT1', 5_000, { docDate: '2026-12-02' }));
    expect(await docLines(W, 'T20-T12')).toEqual(['HT1 transit -5000', 'NA1 transit 5000']);
  });

  it('T18: năm lần gửi cùng sự việc đồng thời → một bộ bút toán', async () => {
    const rs = await Promise.all(Array.from({ length: 5 }, () => transfer(C, 'T18', 'A', 'D', 30_000)));
    expect(rs.some((r) => r.body.data?.status === 'posted')).toBe(true);
    expect((await event(C, 'T18')).n).toBe(2);
    expect(await docLines(C, 'T18')).toEqual(['A recv 30000', 'D recv -30000']);
  });
});

describe('P0 — đối soát theo nghĩa vụ', () => {
  const M = 1_000_000;
  it('T12: A phải thu B 100, A phải trả B 100, chưa thanh toán (tiền và hàng) → matched_open, không tất toán giả', async () => {
    posted(await cash(C, 'T12-1', 'A', 'B', 100 * M));
    posted(await cash(C, 'T12-2', 'B', 'A', 100 * M));
    expect(await pair(C, 'cost_group', 'DV-A', 'DV-B')).toMatchObject({ receivable: 100 * M, payable: 100 * M, counter_receivable: 100 * M, counter_payable: 100 * M, net_diff: 0, state: 'matched_open', settlement: 'none', detail_state: 'khop_theo_chung_tu' });
    // Hàng hai chiều: bên nhận ghi Có tài khoản PHẢI THU, nên số dư từng tài khoản về 0 — vẫn là hai nghĩa vụ mở.
    posted(await transfer(C, 'T12-3', 'D', 'E', 100_000, {}, 1));
    posted(await transfer(C, 'T12-4', 'E', 'D', 100_000, {}, 1));
    expect(await pair(C, 'cost_group', 'DV-D', 'DV-E')).toMatchObject({ receivable: 100_000, payable: 100_000, net_diff: 0, state: 'matched_open' });
    const old = (await sql<{ u: string; c: string; state: string }>`SELECT unit_code AS u, counter_unit_code AS c, state FROM bizcity_internal_pair_reconciliation(${C.id}::bigint, '2026-11-30'::date)`.execute(db)).rows;
    expect(old.filter((r) => r.state === 'matched_settled')).toEqual([]);
  });

  it('T13: thanh toán một phần 40 → còn 60, settlement = partial; mới ghi một phía thì lệch', async () => {
    const tm = '1111';
    await voucher(C, 'A', C.acc.internal_payable!, tm, 40 * M, 'CN-B');
    expect(await pair(C, 'cost_group', 'DV-A', 'DV-B')).toMatchObject({ payable: 60 * M, counter_receivable: 100 * M, state: 'mismatch' });
    await voucher(C, 'B', tm, C.acc.internal_receivable!, 40 * M, 'CN-A');
    expect(await pair(C, 'cost_group', 'DV-A', 'DV-B')).toMatchObject({ receivable: 100 * M, payable: 60 * M, payable_gross: 100 * M, settled: 40 * M, offset_amount: 0, counter_settled: 40 * M, state: 'matched_open', settlement: 'partial', detail_state: 'khop_theo_chung_tu' });
  });

  let offA = '';
  it('T14: bù trừ 60 có chứng từ ở hai phía rồi trả nốt 40 → matched_settled', async () => {
    offA = await voucher(C, 'A', C.acc.internal_payable!, C.acc.internal_receivable!, 60 * M, 'CN-B');
    await voucher(C, 'B', C.acc.internal_payable!, C.acc.internal_receivable!, 60 * M, 'CN-A');
    expect(await pair(C, 'cost_group', 'DV-A', 'DV-B')).toMatchObject({ receivable: 40 * M, payable: 0, settled: 40 * M, offset_amount: 60 * M, counter_offset: 60 * M, state: 'matched_open' });
    await voucher(C, 'B', C.acc.internal_payable!, '1111', 40 * M, 'CN-A');
    await voucher(C, 'A', '1111', C.acc.internal_receivable!, 40 * M, 'CN-B');
    expect(await pair(C, 'cost_group', 'DV-A', 'DV-B')).toMatchObject({ receivable: 0, payable: 0, counter_receivable: 0, counter_payable: 0, receivable_gross: 100 * M, payable_gross: 100 * M, state: 'matched_settled', settlement: 'full' });
  });

  it('T15: huỷ chứng từ bù trừ ở một phía sau khi đã đối trừ → nghĩa vụ mở lại, báo lệch; không xoá bút toán', async () => {
    const n = async () => (await sql<{ n: number }>`SELECT count(*)::int AS n FROM ledger_entries WHERE tenant_id = ${C.id}::bigint`.execute(db)).rows[0]!.n;
    const before = await n();
    const r = await call(C.ctx, 'POST', `/api/v1/vouchers/${offA}/cancel`, { reason: 'Bù trừ nhầm' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(await n()).toBe(before + 1);
    const p = await pair(C, 'cost_group', 'DV-A', 'DV-B', '2026-12-31');
    expect(p).toMatchObject({ receivable: 60 * M, payable: 60 * M, offset_amount: 0, net_diff: 0, state: 'mismatch' });
  });

  it('T19: một phía ghi sổ, phía kia lỗi (mã bên kia chưa khai) → one_sided có chứng từ; xử lý lại thì khớp', async () => {
    const G = await tenant([{ code: 'G1', group: 'DV-G1' }, { code: 'G2', group: 'DV-G2' }]);
    try {
      posted(await transfer(G, 'T19-OUT', 'G1', 'G2', 25_000, { leg: 'out', extra: { transferGroup: 'T19' } }));
      const bad = await legIn(G, 'T19-IN', 'G2', 'KHONG-KHAI', 25_000);
      expect(bad.body.data.status).toBe('error');
      expect(await pair(G, 'cost_group', 'DV-G1', 'DV-G2')).toMatchObject({ state: 'one_sided', receivable: 25_000, counter_payable: 0 });
      expect(await exceptions(G, 'cost_group')).toEqual(['T19 DV-G1/DV-G2 25000 one_sided']);
      posted(await legIn(G, 'T19-IN', 'G2', 'G1', 25_000, { version: 2, extra: { transferGroup: 'T19' } }));
      expect(await pair(G, 'cost_group', 'DV-G1', 'DV-G2')).toMatchObject({ state: 'matched_open', detail_state: 'khop_theo_chung_tu' });
      expect(await exceptions(G, 'cost_group')).toEqual([]);
    } finally { await G.ctx.app.close(); }
  });

  it('T25: số dư đầu kỳ + phát sinh = cuối kỳ theo từng chiều', async () => {
    const O = await tenant([{ code: 'K1', group: 'DV-K1' }, { code: 'K2', group: 'DV-K2' }]);
    try {
      posted(await cash(O, 'T25-10', 'K1', 'K2', 70_000, { docDate: '2026-10-15' }));
      posted(await cash(O, 'T25-11', 'K1', 'K2', 30_000, { docDate: '2026-11-15' }));
      posted(await cash(O, 'T25-12', 'K2', 'K1', 10_000, { docDate: '2026-11-16' }));
      const dau = await pair(O, 'cost_group', 'DV-K1', 'DV-K2', '2026-10-31');
      const cuoi = await pair(O, 'cost_group', 'DV-K1', 'DV-K2', '2026-11-30');
      expect([dau.receivable, dau.payable]).toEqual([70_000, 0]);
      expect([cuoi.receivable, cuoi.payable, cuoi.counter_receivable, cuoi.counter_payable]).toEqual([100_000, 10_000, 10_000, 100_000]);
      const so = (await sql<{ n: string }>`SELECT sum(l.debit - l.credit)::text AS n FROM ledger_lines l JOIN partners p ON p.id = l.partner_id AND p.kind = 'internal'
        WHERE l.tenant_id = ${O.id}::bigint AND l.branch_id = ${O.ids.get('K1')}::bigint AND l.posting_date <= '2026-11-30'
          AND l.account_code IN (${O.acc.internal_receivable}, ${O.acc.internal_payable})`.execute(db)).rows[0]!.n;
      expect(cuoi.receivable - cuoi.payable).toBe(Number(so));
    } finally { await O.ctx.app.close(); }
  });

  it('chưa xác định đơn vị: số nội bộ của chi nhánh chưa khai hiện thành unresolved kèm mã chi nhánh, không bị bỏ im', async () => {
    const U = await tenant([{ code: 'U1', group: 'DV-U1' }, { code: 'U2', group: 'DV-U2' }]);
    try {
      posted(await cash(U, 'U-1', 'U1', 'U2', 15_000));
      expect(await pair(U, 'mapping', '?U1', '?U2')).toMatchObject({ state: 'unresolved', receivable: 15_000, detail_state: 'chua_xac_dinh' });
    } finally { await U.ctx.app.close(); }
  });

  // T24 (tiền QR chờ, về, hoàn): document-framework-048-s21.test.ts
});
