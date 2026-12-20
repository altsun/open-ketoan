// [2026-12-20 11:57 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-21: phía công ty của tiền QR (T39–T47, T24; chữ chốt 26)
/**
 * HO và CN (đơn vị công nợ khác nhau), S1 thuộc CN, S0 thuộc thẳng HO. Hình thức QR: 13681, đối tượng NC600000 ở tháng 11; từ 01/12 bản chính sách
 * mới trỏ CN-HO và chính sách đơn vị công nợ là `mapping`. Dữ liệu giả lập.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, saleDoc, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx, id: string, acc: Record<string, string>;
type R = { status: number; body: any };
const posted = (r: R) => { expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted'); return r; };
const doc = (body: Record<string, unknown>) => call(ctx, 'POST', '/api/v1/documents', body);
const KH = { code: 'KH-QR', name: 'Khách thử' };
const receipt = (key: string, day: string, amount: number, over: Record<string, unknown> = {}) => doc({ docType: 'customer_payment', docKey: key, version: 1, branchCode: 'S1', docNo: key, docDate: day,
  partner: KH, methodCode: 'QR', direction: 'in', lines: [{ lineKey: '1', amount }], totals: { total: amount }, ...over });
const sale = (key: string, day: string, over: Record<string, unknown> = {}) => doc(saleDoc({ docKey: key, docNo: key, docDate: day, branchCode: 'S1', invoice: undefined, partner: KH, payments: [{ methodCode: 'QR', amount: 200_000 }], ...over }));
const name = (a: string) => (a === acc.cash_in_transit ? 'transit' : a === acc.internal_payable ? 'pay' : a === acc.internal_receivable ? 'recv' : a === acc.receivable ? 'cust' : a.startsWith('112') ? 'bank' : null);
/** Chi nhánh, loại tài khoản, đối tượng, Nợ − Có của một chứng từ (bỏ doanh thu, thuế, kho). */
async function lines(key: string) {
  const rows = (await sql<{ b: string; a: string; p: string | null; n: string }>`SELECT b.code AS b, l.account_code AS a, p.code AS p, sum(l.debit - l.credit)::text AS n
    FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events v ON v.id = e.event_id JOIN branches b ON b.id = l.branch_id LEFT JOIN partners p ON p.id = l.partner_id
    WHERE l.tenant_id = ${id}::bigint AND v.doc_key = ${key} GROUP BY 1, 2, 3 HAVING sum(l.debit - l.credit) <> 0 ORDER BY 1, 2, 3`.execute(db)).rows;
  return rows.filter((r) => name(r.a)).map((r) => `${r.b} ${name(r.a)} ${name(r.a) === 'transit' ? '' : (r.p ?? '')} ${Number(r.n)}`.replace('  ', ' ')).sort();
}
const unbalanced = async () => (await sql`SELECT e.branch_id FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id WHERE l.tenant_id = ${id}::bigint GROUP BY e.branch_id HAVING sum(l.debit) <> sum(l.credit)`.execute(db)).rows;
const holder = async (code: string, partnerCode: string) => { const r = await call(ctx, 'PUT', `/api/v1/posting/payment-methods/${code}`, { name: code, accountCode: acc.internal_receivable, partnerCode }); expect(r.status, JSON.stringify(r.body)).toBeLessThan(300); };

beforeAll(async () => {
  ctx = await setupTenant();
  id = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  acc = Object.fromEntries((await sql<{ key: string; a: string }>`SELECT key, account_code AS a FROM posting_defaults WHERE tenant_id = ${id}::bigint AND account_code <> ''`.execute(db)).rows.map((r) => [r.key, r.a]));
  for (const code of ['HO', 'CN', 'S0', 'S1', 'S2', 'S3', 'S4']) expect((await call(ctx, 'POST', '/api/v1/branches', { code, name: `Nơi ${code}` })).status).toBe(201);
  const ids = new Map((await db.selectFrom('branches').select(['id', 'code']).where('tenant_id', '=', id as never).execute()).map((r) => [r.code, String(r.id)]));
  for (const [b, u] of [['HO', 'HO'], ['S0', 'HO'], ['CN', 'CN'], ['S1', 'CN'], ['S2', 'CN'], ['S3', 'CN'], ['S4', 'CN']] as const)
    await sql`SELECT bizcity_put_link_version(${id}::bigint, 'internal_unit', ${ids.get(b)}::bigint, ${ids.get(u)}::bigint, '2026-01-01'::date)`.execute(db);
  for (const [code, kind] of [['NC600000', 'internal'], ['CN-HO', 'internal'], ['HANG-VC', 'supplier']] as const)
    await sql`INSERT INTO partners (tenant_id, code, name, kind) VALUES (${id}::bigint, ${code}, ${code}, ${kind}) ON CONFLICT DO NOTHING`.execute(db);
  await holder('QR', 'NC600000');
  posted(await receipt('T11-R', '2026-11-10', 50_000));
  // Đúng thứ tự người dùng làm: phát hành chế độ từ ngày bật, rồi mới sửa DM05 (sửa vào bản mới, bản cũ giữ nguyên).
  const pub = await call(ctx, 'POST', '/api/v1/posting/policy/publish', { effectiveFrom: '2026-12-01', note: 'Kiểm thử S048-21' });
  expect(pub.status, JSON.stringify(pub.body)).toBe(201);
  const p = await call(ctx, 'PUT', '/api/v1/settings/values/bizcity.ke_toan.internal_unit_boundary', { value: 'mapping', validFrom: '2026-12-01', reason: 'Kiểm thử S048-21' });
  expect(p.status, JSON.stringify(p.body)).toBe(200);
}, 300_000);
afterAll(async () => { await ctx?.app.close(); });

describe('S048-21 — tiền QR vào tài khoản công ty', () => {
  it('T39: từ ngày bật mà đối tượng nhận hộ chưa chỉ ra chi nhánh — không ghi một phía; sửa DM05 rồi gửi lại thì đủ hai phía', async () => {
    const r = await receipt('T12-R', '2026-12-05', 70_000);
    expect(r.body.data.status).toBe('error');
    expect(r.body.data.error.message).toContain('DM05');
    expect(await lines('T12-R')).toEqual([]);
    const ti16 = async () => (await call(ctx, 'GET', '/api/v1/co-cau/internal-units?date=2026-12-05')).body.data.unresolvedMethods.map((m: { code: string }) => m.code);
    expect(await ti16()).toContain('QR');
    await holder('QR', 'CN-HO');
    expect(await ti16()).not.toContain('QR');
    posted(await receipt('T12-R', '2026-12-05', 70_000));
    expect(await lines('T12-R')).toEqual(['HO pay CN-S1 -70000', 'HO transit 70000', 'S1 cust KH-QR -70000', 'S1 recv CN-HO 70000']);
  });

  it('T40: phiếu bán có phần thu QR, phiếu trả lại hoàn qua QR — hai phía đối xứng', async () => {
    posted(await sale('T12-B', '2026-12-06'));
    expect((await lines('T12-B')).filter((l) => !l.includes('cust'))).toEqual(['HO pay CN-S1 -200000', 'HO transit 200000', 'S1 recv CN-HO 200000']);
    posted(await doc({ ...saleDoc({ docKey: 'T12-TL', docNo: 'T12-TL', docDate: '2026-12-07', branchCode: 'S1', invoice: undefined, partner: KH, payments: [{ methodCode: 'QR', amount: 200_000 }] }), docType: 'sale_return', originalDocKey: 'T12-B' }));
    expect((await lines('T12-TL')).filter((l) => !l.includes('cust'))).toEqual(['HO pay CN-S1 200000', 'HO transit -200000', 'S1 recv CN-HO -200000']);
  });

  it('T41: trước ngày bật — không có phía công ty, gửi bản mới của phiếu cũ vẫn ghi như cũ', async () => {
    expect(await lines('T11-R')).toEqual(['S1 cust KH-QR -50000', 'S1 recv KH-QR 50000']);
    posted(await receipt('T11-R', '2026-11-10', 60_000, { version: 2 }));
    expect(await lines('T11-R')).toEqual(['S1 cust KH-QR -60000', 'S1 recv KH-QR 60000']);
  });

  it('T42: gửi trùng đồng thời chỉ một cặp; huỷ đảo đủ hai phía', async () => {
    await Promise.all([1, 2, 3].map(() => receipt('T12-H', '2026-12-08', 30_000)));
    expect(await lines('T12-H')).toEqual(['HO pay CN-S1 -30000', 'HO transit 30000', 'S1 cust KH-QR -30000', 'S1 recv CN-HO 30000']);
    const c = await call(ctx, 'POST', '/api/v1/documents/cancel', { docKey: 'T12-H', reason: 'Kiểm thử huỷ' });
    expect(c.status, JSON.stringify(c.body)).toBeLessThan(300);
    expect(await lines('T12-H')).toEqual([]);
  });

  it('T43: công ty tự thu QR — Nợ tiền đang chuyển / Có khách, không ghi nội bộ với chính mình', async () => {
    posted(await receipt('T12-HO', '2026-12-08', 40_000, { branchCode: 'HO' }));
    expect(await lines('T12-HO')).toEqual(['HO cust KH-QR -40000', 'HO transit 40000']);
  });

  it('T44: người nhận hộ là bên ngoài (hãng voucher) — chỉ phía cửa hàng', async () => {
    await holder('VC-HANG', 'HANG-VC');
    posted(await receipt('T12-VC', '2026-12-08', 10_000, { methodCode: 'VC-HANG' }));
    expect((await lines('T12-VC')).every((l) => l.startsWith('S1 '))).toBe(true);
  });

  it('T24: chờ tiền thì chưa ghi tiền; tiền về thì 113 của bill được xoá treo, bill giữ nguyên', async () => {
    posted(await sale('T12-CHO', '2026-12-09', { payments: [] })); // chờ tiền: chưa có phiếu thu
    expect((await lines('T12-CHO')).filter((l) => !l.includes('cust'))).toEqual([]);
    posted(await receipt('T12-CHO-QR', '2026-12-09', 200_000, { lines: [{ lineKey: '1', amount: 200_000, invoiceDocKey: 'T12-CHO' }] }));
    const bank = (await sql<{ c: string }>`SELECT code AS c FROM accounts WHERE tenant_id = ${id}::bigint AND code LIKE '112%' AND is_posting AND is_active ORDER BY code LIMIT 1`.execute(db)).rows[0]!.c;
    for (const [code, accountCode] of [['NH-CT', bank], ['CHO-VE', acc.cash_in_transit]]) expect((await call(ctx, 'PUT', `/api/v1/posting/payment-methods/${code}`, { name: code, accountCode })).status).toBeLessThan(300);
    posted(await doc({ docType: 'cash_transfer', docKey: 'T12-VE', docNo: 'T12-VE', docDate: '2026-12-10', branchCode: 'HO', toBranchCode: 'HO', fromMethodCode: 'CHO-VE', toMethodCode: 'NH-CT', status: 'received', lines: [{ lineKey: '1', amount: 200_000 }], totals: { total: 200_000 } }));
    expect(await lines('T12-VE')).toEqual(['HO bank 200000', 'HO transit -200000']);
    expect((await lines('T12-CHO-QR')).filter((l) => l.startsWith('HO'))).toEqual(['HO pay CN-S1 -200000', 'HO transit 200000']);
  });

  it('T45: đối soát cặp CN ↔ HO — phải thu bằng phải trả; S0 cùng đơn vị với HO không vào bảng', async () => {
    posted(await receipt('T12-S0', '2026-12-11', 25_000, { branchCode: 'S0' }));
    const rows = (await sql<Record<string, string>>`SELECT * FROM bizcity_internal_pair_detail(${id}::bigint, '2026-12-31'::date, 'mapping')`.execute(db)).rows.filter((r) => r.state !== 'same_unit');
    const p = rows.find((r) => r.unit_code === 'CN' && r.counter_unit_code === 'HO')!;
    expect(Number(p.receivable)).toBeGreaterThan(0);
    expect(Number(p.counter_payable)).toBe(Number(p.receivable));
    expect(p.state).not.toMatch(/mismatch|one_sided/);
    expect(await unbalanced()).toEqual([]);
  });

  it('T46: bốn cửa hàng cùng ghi vào một công ty — không khoá chết, đủ bill', async () => {
    const run = async (key: string, day: string) => {
      const t0 = performance.now();
      (await Promise.all(Array.from({ length: 80 }, (_, i) => receipt(`${key}-${i}`, day, 1_000, { branchCode: `S${(i % 4) + 1}` })))).forEach(posted);
      return (80_000 / (performance.now() - t0)).toFixed(1);
    };
    // Chạy xen kẽ hai lượt mỗi bên để máy bận không lệch về một phía; chỉ in ra, không đặt ngưỡng.
    const cu = [await run('T11-SS', '2026-11-12')], moi = [await run('T12-SS', '2026-12-12')];
    cu.push(await run('T11-ST', '2026-11-13')); moi.push(await run('T12-ST', '2026-12-13'));
    console.info(`S048-21 bill/giây, 80 bill, 4 cửa hàng: trước ngày bật ${cu.join(', ')}; từ ngày bật ${moi.join(', ')}`);
    const [s] = (await sql<{ n: string }>`SELECT sum(l.debit)::text AS n FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events v ON v.id = e.event_id WHERE l.tenant_id = ${id}::bigint AND v.doc_key LIKE 'T12-SS-%' AND l.account_code = ${acc.cash_in_transit}`.execute(db)).rows;
    expect(Number(s!.n)).toBe(80_000);
    expect(await unbalanced()).toEqual([]);
  }, 120_000);
});
