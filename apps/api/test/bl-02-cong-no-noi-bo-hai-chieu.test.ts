// [2026-12-20 08:30 PM Nguyễn Văn Thủy] BL-02 — công nợ nội bộ từng chiều, từng chứng từ: API thẻ B TC02 đọc chính sách theo ngày (UAT50, UAT51, D5, D7, D8)
/**
 * Dữ liệu giả lập (tên tỉnh chỉ để dễ đọc, không phải số thật).
 *   C  chính sách mặc định cost_group; HO, PT, NA, HT bốn nhóm giá vốn DV-HO, DV-PT, DV-NA, DV-HT.
 *   W  chính sách mapping từ 01/01/2026; NA1, HT1 CÙNG nhóm giá vốn GV-VUNG nhưng khác đơn vị công nợ T-NA, T-HT (D5).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

type T = { ctx: TestCtx; id: string; ids: Map<string, string>; acc: Record<string, string> };
type R = { status: number; body: any };
const M = 1_000_000;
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
const cash = (t: T, key: string, from: string, to: string, total: number, over: Record<string, unknown> = {}) => call(t.ctx, 'POST', '/api/v1/documents', {
  docType: 'cash_transfer', docKey: key, docNo: key, branchCode: from, toBranchCode: to, docDate: '2026-11-02', fromMethodCode: 'TM', toMethodCode: 'CK', status: 'received', totals: { total }, ...over,
});
const leg = (t: T, key: string, side: 'out' | 'in', from: string, to: string, amount: number, group: string) => call(t.ctx, 'POST', '/api/v1/documents', {
  docType: 'transfer', docKey: key, docNo: key, docDate: '2026-11-10', status: 'received', leg: side,
  ...(side === 'out' ? { branchCode: from, toBranchCode: to } : { branchCode: to, fromBranchCode: from }),
  lines: [{ lineKey: 'l1', sku: 'BL02', qty: 1, amount }], totals: { total: amount }, extra: { transferGroup: group },
});
const voucher = async (t: T, branch: string, debit: string, credit: string, amount: number, cn: string) => {
  const r = await call(t.ctx, 'POST', '/api/v1/vouchers', { docType: 'manual', branchCode: branch, docDate: '2026-11-20', description: 'Tất toán nội bộ', partnerCode: cn,
    lines: [{ debitAccount: debit, creditAccount: credit, amount, debitPartnerCode: cn, creditPartnerCode: cn }] });
  expect([200, 201], JSON.stringify(r.body)).toContain(r.status);
};
const pairs = async (t: T, to = '2026-11-30') => {
  const r = await call(t.ctx, 'GET', `/api/v1/reports/internal-pairs?to=${to}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.data;
};
const row = (d: any, a: string, b: string) => d.rows.find((x: any) => x.unitCode === a && x.counterUnitCode === b);
const detail = async (t: T, unit: string, counter: string, to = '2026-11-30') => {
  const r = await call(t.ctx, 'GET', `/api/v1/reports/internal-pairs/detail?to=${to}&unit=${encodeURIComponent(unit)}&counter=${encodeURIComponent(counter)}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.data;
};

let C: T, W: T;
beforeAll(async () => {
  C = await tenant([{ code: 'HO', group: 'DV-HO' }, { code: 'PT', group: 'DV-PT' }, { code: 'NA', group: 'DV-NA' }, { code: 'HT', group: 'DV-HT' }]);
  W = await tenant([{ code: 'T-NA' }, { code: 'T-HT' }, { code: 'NA1', group: 'GV-VUNG' }, { code: 'HT1', group: 'GV-VUNG' }]);
  const r = await call(W.ctx, 'PUT', `/api/v1/settings/values/${KEY}`, { value: 'mapping', validFrom: '2026-01-01', reason: 'Kiểm thử BL-02' });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  for (const [ref, unit] of [['NA1', 'T-NA'], ['HT1', 'T-HT']] as const) {
    await sql`SELECT bizcity_put_link_version(${W.id}::bigint, 'internal_unit', ${W.ids.get(ref)}::bigint, ${W.ids.get(unit)}::bigint, '2026-01-01'::date)`.execute(db);
  }
}, 300_000);
afterAll(async () => { for (const t of [C, W]) await t?.ctx.app.close(); });

describe('BL-02 — thẻ B: cặp đơn vị theo từng chiều', () => {
  it('UAT50 Phú Thọ và Nghệ An 100/100: thuần 0, trạng thái "Khớp, còn mở" (D7: không hiện 0 và 0)', async () => {
    posted(await cash(C, 'D7-1', 'PT', 'NA', 100 * M));
    posted(await cash(C, 'D7-2', 'NA', 'PT', 100 * M));
    const p = row(await pairs(C), 'DV-NA', 'DV-PT');
    expect(p).toMatchObject({ receivable: 100 * M, payable: 100 * M, counterReceivable: 100 * M, counterPayable: 100 * M, netDiff: 0, status: 'khop_con_mo', exceptionCount: 0 });
  });

  it('UAT50 HO và Hà Tĩnh +10/−10: chênh ròng 0 nhưng "Lệch thật", 2 chứng từ (D8)', async () => {
    posted(await leg(C, 'D8-A-OUT', 'out', 'HO', 'HT', 110 * M, 'D8-A'));
    posted(await leg(C, 'D8-A-IN', 'in', 'HO', 'HT', 100 * M, 'D8-A'));
    posted(await leg(C, 'D8-B-OUT', 'out', 'HO', 'HT', 100 * M, 'D8-B'));
    posted(await leg(C, 'D8-B-IN', 'in', 'HO', 'HT', 110 * M, 'D8-B'));
    const d = await pairs(C);
    const p = row(d, 'DV-HO', 'DV-HT');
    expect(p).toMatchObject({ netDiff: 0, status: 'lech_that', exceptionCount: 2 });
    expect(d.totals.mismatched).toBeGreaterThanOrEqual(1);
    const ct = await detail(C, 'DV-HO', 'DV-HT');
    expect(ct.exceptions.map((x: any) => `${x.linkKey} ${x.diff}`)).toEqual(['D8-A 10000000', 'D8-B -10000000']);
  });

  it('UAT51 Cộng phần còn mở của chiều bằng số ở bảng cặp; HO và Nghệ An 100 − 60 = 40 triệu', async () => {
    posted(await cash(C, 'U51-1', 'HO', 'NA', 100 * M));
    await voucher(C, 'HO', '1111', C.acc.internal_receivable!, 60 * M, 'CN-NA');
    await voucher(C, 'NA', C.acc.internal_payable!, '1111', 60 * M, 'CN-HO');
    const p = row(await pairs(C), 'DV-HO', 'DV-NA');
    expect(p).toMatchObject({ receivable: 40 * M, counterPayable: 40 * M, status: 'khop_con_mo' });
    const ct = await detail(C, 'DV-HO', 'DV-NA');
    const thu = ct.directions.find((x: any) => x.creditor === 'DV-HO' && x.debtor === 'DV-NA');
    expect(thu).toMatchObject({ gross: 100 * M, settled: 60 * M, remaining: 40 * M, counterRemaining: 40 * M, diff: 0 });
    const docs = thu.docs.filter((x: any) => x.remaining !== 0);
    expect(docs.map((x: any) => `${x.linkKey} ${x.remaining}`)).toEqual(['U51-1 40000000']);
    expect(thu.docs.reduce((s: number, x: any) => s + x.remaining, 0)).toBe(p.receivable);
    const tra = ct.directions.find((x: any) => x.creditor === 'DV-NA' && x.debtor === 'DV-HO');
    expect(tra).toMatchObject({ remaining: 0, counterRemaining: 0 });
  });
});

describe('BL-02 — đọc đúng chính sách đang áp theo ngày', () => {
  it('D5 cùng nhóm giá vốn, khác đơn vị công nợ, 10 triệu: thẻ B hiện cặp theo đơn vị công nợ', async () => {
    posted(await cash(W, 'D5-1', 'NA1', 'HT1', 10 * M));
    const d = await pairs(W);
    expect(d.basis).toBe('mapping');
    expect(row(d, 'T-HT', 'T-NA')).toMatchObject({ payable: 10 * M, counterReceivable: 10 * M, status: 'khop_con_mo' });
  });

  it('ngày xem trước ngày áp chính sách mới: đọc theo nhóm giá vốn', async () => {
    expect((await pairs(W, '2025-12-31')).basis).toBe('cost_group');
  });

  it('chưa khai đơn vị công nợ: trạng thái riêng, không xếp vào khớp', async () => {
    // Ghi sổ tháng 11 theo nhóm giá vốn; từ 01/12 áp đơn vị công nợ mà chưa khai → xem ngày 31/12 thì cặp chưa xác định.
    const U = await tenant([{ code: 'U1', group: 'DV-U1' }, { code: 'U2', group: 'DV-U2' }]);
    try {
      posted(await cash(U, 'U-1', 'U1', 'U2', 15_000));
      const r = await call(U.ctx, 'PUT', `/api/v1/settings/values/${KEY}`, { value: 'mapping', validFrom: '2026-12-01', reason: 'Kiểm thử BL-02' });
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      const d = await pairs(U, '2026-12-31');
      expect(d.rows.map((x: any) => x.status)).toEqual(['chua_xac_dinh']);
      expect(d.totals.unresolved).toBe(1);
    } finally { await U.ctx.app.close(); }
  });
});
