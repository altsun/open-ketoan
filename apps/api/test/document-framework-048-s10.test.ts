// [2026-12-19 05:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-10 test đối soát cặp đơn vị hạch toán 136 / 336 (chữ chốt 18)
/**
 * PHASE-048 S048-10 — hàm bizcity_internal_pair_reconciliation (0257) và phép kiểm INTERNAL_PAIR_MISMATCH:
 *   B2          cấp tiền 100 triệu giữa hai đơn vị hạch toán, trả lại 60 triệu → còn phải thanh toán, hai phía khớp (40 / −40).
 *   trả nốt   trả nốt 40 triệu → số thuần hai phía về 0, vẫn matched_open (0259: số thuần 0 không chứng minh tất toán).
 *   lệch        một phía đã ghi, phía kia chưa nhận → lệch đúng số tiền, phép kiểm có mẫu; nhận xong → khớp lại.
 *   đổi TK      đổi tài khoản phải trả nội bộ của quy tắc: số dư trên tài khoản cũ vẫn được cộng (tra theo mọi phiên bản chính sách).
 * Dữ liệu giả lập.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { LEDGER_DIAGNOSTICS } from '@ketoan/kernel/modules/ledger/ledger.diagnostics';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
let tenantId: string;

beforeAll(async () => {
  ctx = await setupTenant();
  tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
  expect((await call(ctx, 'POST', '/api/v1/branches', { code: 'HN-A', name: 'Chi nhánh Hà Nội', accountingUnitCode: 'DV-HN' })).status).toBe(201);
  expect((await call(ctx, 'POST', '/api/v1/branches', { code: 'HCM-B', name: 'Chi nhánh Hồ Chí Minh', accountingUnitCode: 'DV-HCM' })).status).toBe(201);
});
afterAll(async () => {
  await ctx.app.close();
});

const transfer = (key: string, from: string, to: string, total: number, over: Record<string, unknown> = {}) => ({
  docType: 'cash_transfer', docKey: key, docNo: key, branchCode: from, toBranchCode: to, docDate: '2026-11-02',
  fromMethodCode: 'TM', toMethodCode: 'CK', status: 'received', totals: { total }, ...over,
});
const post = async (doc: unknown) => {
  const r = await call(ctx, 'POST', '/api/v1/documents', doc);
  expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
};

type Pair = { unit_code: string; counter_unit_code: string; balance: number; counter_balance: number; diff: number; state: string };
async function pairs(to = '2026-11-30'): Promise<Pair[]> {
  const r = await sql<Record<string, string>>`SELECT * FROM bizcity_internal_pair_reconciliation(${tenantId}, ${to}::date)`.execute(db);
  return r.rows.map((x) => ({ unit_code: x.unit_code!, counter_unit_code: x.counter_unit_code!, balance: Number(x.balance), counter_balance: Number(x.counter_balance), diff: Number(x.diff), state: x.state! }));
}
const check = LEDGER_DIAGNOSTICS.find((c) => c.code === 'INTERNAL_PAIR_MISMATCH')!;
const diag = () => db.transaction().execute((trx) => check.run(trx as never, { tenantId, to: '2026-11-30' } as never)) as Promise<{ examined: number; count: number; sample: string[] }>;

describe('S048-10 — đối soát cặp đơn vị hạch toán', () => {
  it('phép kiểm đăng ký đúng: L3, cảnh báo, PC-013', () => {
    expect(check).toMatchObject({ layer: 'L3', level: 'warn', closeRef: 'PC-013' });
  });

  it('B2: cấp 100 triệu, trả lại 60 triệu → còn phải thanh toán, hai phía khớp', async () => {
    await post(transfer('S10-1', 'HN-A', 'HCM-B', 100_000_000));
    await post(transfer('S10-2', 'HCM-B', 'HN-A', 60_000_000));
    expect(await pairs()).toEqual([{ unit_code: 'DV-HCM', counter_unit_code: 'DV-HN', balance: -40_000_000, counter_balance: 40_000_000, diff: 0, state: 'matched_open' }]);
    // Trước ngày phát sinh: chưa có cặp nào.
    expect(await pairs('2026-11-01')).toEqual([]);
    expect(await diag()).toMatchObject({ examined: 1, count: 0, sample: [] });
  });

  // [2026-12-19 07:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 (0258 M8): số thuần 0 không còn là matched_settled — tiền trả lại đi thành phải thu chiều ngược, phải thu / phải trả gộp còn nguyên
  it('trả nốt 40 triệu → số thuần hai phía về 0 nhưng chưa chứng minh tất toán (matched_open, 0259)', async () => {
    await post(transfer('S10-3', 'HCM-B', 'HN-A', 40_000_000));
    expect(await pairs()).toEqual([{ unit_code: 'DV-HCM', counter_unit_code: 'DV-HN', balance: 0, counter_balance: 0, diff: 0, state: 'matched_open' }]);
  });

  it('lệch: nơi chuyển đã ghi, nơi nhận chưa nhận → lệch đúng số tiền; nhận xong khớp lại', async () => {
    await post(transfer('S10-4', 'HN-A', 'HCM-B', 25_000_000, { status: 'sent' }));
    const [p] = await pairs();
    expect(p).toMatchObject({ unit_code: 'DV-HCM', counter_unit_code: 'DV-HN', counter_balance: 25_000_000, diff: 25_000_000, state: 'mismatch' });
    expect(await diag()).toMatchObject({ count: 1, sample: ['DV-HCM↔DV-HN:lech 25000000'] });
    await post(transfer('S10-4', 'HN-A', 'HCM-B', 25_000_000, { version: 2 }));
    expect(await pairs()).toEqual([expect.objectContaining({ balance: -25_000_000, counter_balance: 25_000_000, diff: 0, state: 'matched_open' })]);
    expect((await diag()).count).toBe(0);
  });

  it('đổi tài khoản phải trả nội bộ của quy tắc: số dư trên tài khoản cũ vẫn được cộng', async () => {
    const acc = await call(ctx, 'POST', '/api/v1/accounts', { code: '33688', parentCode: '3368', name: 'Phải trả nội bộ khác (thử)', normalSide: 'both', trackPartner: true, isDebt: true, isLedger: true, trackInternalDebt: true });
    expect([201, 409], JSON.stringify(acc.body)).toContain(acc.status);
    const put = await call(ctx, 'PUT', '/api/v1/posting/defaults', { internal_payable: '33688' });
    expect(put.status, JSON.stringify(put.body)).toBe(200);
    await post(transfer('S10-5', 'HN-A', 'HCM-B', 10_000_000));
    const r = await sql<{ account_code: string }>`SELECT DISTINCT l.account_code FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id
      JOIN accounting_events a ON a.id = e.event_id WHERE a.tenant_id = ${tenantId} AND a.doc_key = 'S10-5' AND l.account_code LIKE '336%'`.execute(db);
    expect(r.rows.map((x) => x.account_code)).toEqual(['33688']);
    // Phía HCM: −25 triệu trên 33681 (tài khoản cũ, chỉ còn trong phiên bản chính sách) và −10 triệu trên 33688.
    expect(await pairs()).toEqual([expect.objectContaining({ balance: -35_000_000, counter_balance: 35_000_000, diff: 0, state: 'matched_open' })]);
  });
});
