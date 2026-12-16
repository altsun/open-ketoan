/**
 * NT-BH-130 P2 — điểm trên phiếu bán BH10 (chốt 16/12 "khớp theo mã khách"): tích khi duyệt, báo trước lúc Ghi, đổi điểm lấy voucher / quà
 * (dòng quà tự thêm), dùng voucher đổi điểm (chiết khấu dòng + phiếu kế toán Nợ 5211 / Có 511), bỏ duyệt đảo điểm và mở lại voucher.
 * Cùng chính sách mẫu của NT-BH-020 (1 điểm / 10.000đ, thưởng 20 điểm đơn từ 1.000.000đ, voucher 50.000đ = 100 điểm, quà = 50 điểm).
 */
// [2026-12-16 10:30 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P2: test tích hợp điểm trên phiếu bán (đóng góp)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runModuleMigrations } from '@bizcity/platform/db/module-db';
import { dispatchOnce } from '@bizcity/platform/core/events';
import { buildApp } from '../src/app.js';
import { syncBundled } from '../src/core/module-lifecycle.js';
import { db } from '../src/db/client.js';
import { setupTenant, type TestCtx } from './helpers.js';

const PB = fileURLToPath(new URL('../../../modules/phieu-ban/', import.meta.url));
const LOY = fileURLToPath(new URL('../../../modules/loyalty/', import.meta.url));
const HAS = existsSync(path.join(PB, 'bizcity.module.json')) && existsSync(path.join(LOY, 'bizcity.module.json'));
const PB_READS = ['bizcity_read.branches', 'bizcity_read.products', 'bizcity_read.tax_codes', 'bizcity_read.payment_methods', 'bizcity_read.partners', 'bizcity_read.branch_prices', 'bizcity_read.stock_on_hand', 'bizcity_read.warehouses'];
const SKU = '100021001';
const QUA = 'QUA130';
const KH = '0901234567';
const TODAY = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const policy = (id: number, code: string, type: number, rules: Record<string, unknown>) =>
  ({ id, code, title: code, type, priority: id, status: 1, autoApply: true, startDate: 0, endDate: 0, applyToBlogIds: [], rules });
const PROGRAM = {
  version: 'lp-test-2',
  settings: { enablePosEarn: true, enablePosRedeem: true, enableTierMultiplier: true, minRedeemPoints: 0, pointLabel: 'điểm' },
  tiers: [
    { key: 'member', name: 'Thành viên', minPoints: 0, multiplier: 1 },
    { key: 'silver', name: 'Bạc', minPoints: 1000, multiplier: 1.2 },
    { key: 'gold', name: 'Vàng', minPoints: 5000, multiplier: 1.5 },
  ],
  policies: [
    policy(1, 'TICH10K', 1, { earn_rate: 1, earn_unit: 10000, point_expiry_days: 365 }),
    policy(2, 'THUONG1TR', 4, { point_expiry_days: 365, rules: [{ min_amount: 1000000, bonus_points: 20 }] }),
    policy(3, 'DOIVC', 6, { rules: { rewards: [{ reward_code: 'VC50K', name: 'Voucher 50.000đ', points_required: 100, voucher_prefix: 'TGS50-', discount_type: 'fixed', discount_value: 50000, expires_in_days: 30 }] } }),
    policy(4, 'DOIQUA', 5, { rules: { rewards: [{ reward_code: 'QUA1', name: "Me n' Mil 200ml", sku: QUA, quantity: 1, points_required: 50 }] } }),
  ],
};


/** Phiếu bán: dòng Biomil đơn giá chưa thuế (thuế 8%). */
const sale = (over: Record<string, unknown> = {}, qty = 1, unitPrice = 300_926) => ({
  docType: 'sale', docDate: TODAY, branchCode: 'CN01', partner: { code: KH }, lines: [{ lineKey: 'L1', sku: SKU, qty, unitPrice }], payments: [], ...over,
});

describe.skipIf(!HAS)('NT-BH-130 P2 — điểm trên phiếu bán BH10', () => {
  let ctx: TestCtx;
  let app: FastifyInstance;
  let tenantId = '';
  let k = 0;
  const call = (method: 'GET' | 'POST' | 'PUT', url: string, payload?: unknown) => app.inject({
    method, url, ...(payload ? { payload: payload as never } : {}),
    headers: { authorization: `Bearer ${ctx.token}`, ...(method !== 'GET' ? { 'idempotency-key': `nt-bh-130p2-${++k}-${Date.now()}` } : {}) },
  });
  const deliver = () => dispatchOnce({ tenantId, consumers: ['loyalty.phieu-ban-doc'] });
  const points = async () => (await call('GET', `/api/v1/m/loyalty/customers/${KH}?branch=CN01`)).json().data;
  const acc = async (prefix: string) => Number((await sql<{ n: string | null }>`
    SELECT sum(l.debit - l.credit) AS n FROM bizcity_read.ledger_lines l WHERE l.tenant_id = ${tenantId} AND l.account_code LIKE ${`${prefix}%`}`.execute(db)).rows[0]?.n ?? 0);
  const ghiDuyet = async (body: unknown) => {
    const g = await call('POST', '/api/v1/m/phieu-ban/docs', body);
    expect(g.statusCode, g.body).toBe(200);
    const a = await call('POST', `/api/v1/m/phieu-ban/docs/${g.json().data.id}/approve`);
    expect(a.statusCode, a.body).toBe(200);
    await deliver();
    return { draft: g.json().data, doc: a.json().data };
  };

  beforeAll(async () => {
    ctx = await setupTenant();
    tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
    await runModuleMigrations('phieu-ban', path.join(PB, 'migrations'), { reads: PB_READS });
    await runModuleMigrations('loyalty', path.join(LOY, 'migrations'), { reads: ['bizcity_read.partners', 'bizcity_read.branches'] });
    await db.transaction().execute(async (trx) => { await sql`SET LOCAL ROLE NONE`.execute(trx); await syncBundled('test:nt-bh-130p2', trx as never); });
    app = await buildApp();
    const put = await call('PUT', '/api/v1/products', { products: [
      { sku: SKU, name: 'Sữa bột Biomil Plus 1 400g', unit: 'Lon', taxOutCode: 'R08' },
      { sku: QUA, name: "Me n' Mil UHT 200ml (quà)", unit: 'Hộp', taxOutCode: 'R08' },
    ] });
    expect(put.statusCode, put.body).toBeLessThan(300);
    for (const s of [SKU, QUA]) expect((await call('PUT', `/api/v1/products/${s}`, { taxOutCode: 'R08' })).statusCode).toBe(200);
    expect((await call('POST', '/api/v1/partners', { code: KH, name: 'Chị Lan' })).statusCode).toBeLessThan(300);
    expect((await call('POST', '/api/v1/m/loyalty/program', { branchCode: 'CN01', storeId: 2, program: PROGRAM })).statusCode).toBe(200);
    const modes = (await call('GET', '/api/v1/settings/posting-modes')).json().data;
    expect((await call('PUT', '/api/v1/settings/posting-modes', { ...modes, sale: 'auto', sale_return: 'auto' })).statusCode).toBe(200);
    // Lý do phiếu kế toán voucher đổi điểm (kế toán khai ở ACC41 — như NT-BH-060).
    for (const [code, r] of Object.entries({
      'POS-VOUCHER-DIEM': { name: 'Voucher đổi điểm — chiết khấu thương mại', kind: 'journal', debitAccount: '52111', creditAccount: '51111' },
      'POS-VOUCHER-DIEM-TRA': { name: 'Trả hàng có voucher đổi điểm — giảm chiết khấu', kind: 'journal', debitAccount: '52131', creditAccount: '52111' },
    })) { const p = await call('PUT', `/api/v1/posting/reasons/${code}`, r); expect(p.statusCode, p.body).toBe(200); }
  });
  afterAll(async () => {
    await app?.close();
    await ctx?.app.close();
  });

  let first = '';
  let firstNo = '';
  it('T1: phiếu 1.300.000 có khách → Ghi báo trước +150; Duyệt tích 150 (130 + thưởng 20)', async () => {
    const { draft, doc } = await ghiDuyet(sale({}, 4));
    first = doc.id;
    firstNo = doc.docNo;
    expect(doc.totals.total).toBe(1_300_000);
    expect(draft.loyalty.quote).toMatchObject({ earned: 150, redeemed: 0 });
    expect((await points()).balance).toBe(150);
  });

  it('T2: bỏ duyệt → đảo hết điểm đã tích; duyệt lại → tích lại 150', async () => {
    expect((await call('POST', `/api/v1/m/phieu-ban/docs/${first}/unapprove`, { reason: 'Sửa' })).statusCode).toBe(200);
    await deliver();
    expect((await points()).balance).toBe(0);
    expect((await call('POST', `/api/v1/m/phieu-ban/docs/${first}/approve`)).statusCode).toBe(200);
    await deliver();
    expect((await points()).balance).toBe(150);
  });

  let voucher = '';
  it('T3: đổi DOIVC (100 điểm) ở phiếu 325.000 → voucher TGS50-… phát cho khách; còn 150 − 100 + 32 = 82', async () => {
    const { draft } = await ghiDuyet(sale({ loyalty: { redeem: ['lp_3_vc50k'] } }));
    expect(draft.loyalty.quote).toMatchObject({ redeemed: 100, earned: 32, balanceAfter: 82 });
    const p = await points();
    expect(p.balance).toBe(82);
    voucher = p.vouchers.find((v: { status: string }) => v.status === 'active').code;
    expect(voucher).toMatch(/^TGS50-[0-9A-F]{8}$/);
  });

  let used = '';
  it('T4: dùng voucher đổi điểm ở phiếu 325.000 → khách trả 275.000; phiếu kế toán Nợ 5211 / Có 511 = 46.296; voucher đã dùng', async () => {
    const before = { ck: await acc('5211'), dt: await acc('511') };
    const { doc } = await ghiDuyet(sale({ loyalty: { voucher: voucher.toLowerCase() } }));
    used = doc.id;
    expect(doc.totals.total, JSON.stringify(doc.loyalty)).toBe(275_000);
    expect(doc.loyalty.applied).toMatchObject({ voucher: { code: voucher, amount: 50_000, net: 46_296 }, journal: { status: 'posted', amount: 46_296 } });
    expect(await acc('5211') - before.ck).toBe(46_296);
    expect(await acc('511') - before.dt).toBe(-(254_630 + 46_296));
    expect((await call('GET', `/api/v1/m/loyalty/vouchers/${voucher}`)).json().data).toMatchObject({ status: 'used' });
  });

  it('T5: bỏ duyệt phiếu T4 → voucher dùng lại được, phiếu kế toán 5211 huỷ, phiếu về 325.000', async () => {
    const ck = await acc('5211');
    const u = await call('POST', `/api/v1/m/phieu-ban/docs/${used}/unapprove`, { reason: 'Khách đổi ý' });
    expect(u.statusCode, u.body).toBe(200);
    await deliver();
    expect(await acc('5211') - ck).toBe(-46_296);
    expect((await call('GET', `/api/v1/m/loyalty/vouchers/${voucher}`)).json().data).toMatchObject({ status: 'active' });
    expect((await call('GET', `/api/v1/m/phieu-ban/docs/${used}`)).json().data.totals.total).toBe(325_000);
  });

  it('T6: đổi DOIQUA (50 điểm) → Ghi tự thêm dòng quà 100045001Z 0đ; Duyệt trừ 50', async () => {
    const before = (await points()).balance;
    const { draft, doc } = await ghiDuyet(sale({ loyalty: { redeem: ['lp_4_qua1'] } }));
    expect(draft.lines).toEqual(expect.arrayContaining([expect.objectContaining({ sku: QUA, isGift: true, loyaltyReward: 'lp_4_qua1', qty: 1 })]));
    expect(doc.totals.total).toBe(325_000);
    expect((await points()).balance).toBe(before - 50 + 32);
  });

  it('T8: phiếu trả BH11 trả 2 / 4 lon của phiếu T1 → hoàn 75 điểm (150 × 650.000 / 1.300.000); bỏ duyệt phiếu trả → trả lại 75', async () => {
    const before = (await points()).balance;
    const r = await call('POST', '/api/v1/m/phieu-ban/docs', { docType: 'sale_return', docDate: TODAY, branchCode: 'CN01', partner: { code: KH }, originalDocNo: firstNo,
      lines: [{ lineKey: 'R1', sku: SKU, qty: 2, originalLineKey: 'L1' }], payments: [] });
    expect(r.statusCode, r.body).toBe(200);
    const a = await call('POST', `/api/v1/m/phieu-ban/docs/${r.json().data.id}/approve`);
    expect(a.statusCode, a.body).toBe(200);
    await deliver();
    expect((await points()).balance).toBe(Math.max(0, before - 75)); // không để số dư âm (như phiếu trả máy bán)
    expect((await call('POST', `/api/v1/m/phieu-ban/docs/${r.json().data.id}/unapprove`, { reason: 'Nhầm' })).statusCode).toBe(200);
    await deliver();
    expect((await points()).balance).toBe(before);
  });

  it('T7: khách lẻ đổi điểm → chặn', async () => {
    const r = await call('POST', '/api/v1/m/phieu-ban/docs', sale({ partner: undefined, payments: [{ methodCode: 'TM', amount: 325_000 }], loyalty: { redeem: ['lp_3_vc50k'] } }));
    expect(r.statusCode, r.body).toBe(400);
    expect(r.json().error.message).toMatch(/Đổi điểm phải chọn khách/);
  });
});
