/**
 * ĐO HIỆN TRẠNG trước khi vẽ mockup vận hành chuỗi. KHÔNG phải test nghiệm thu: mỗi ca ghi lại hành vi ĐANG CÓ, kể cả chỗ chưa đúng.
 * Cách chạy: chép tệp này vào apps/api/test/, đặt DATABASE_URL tới CSDL thử riêng rồi `npx vitest run test/do-hien-trang.test.ts`.
 * Dữ liệu giả lập. Không đưa vào bộ test của repo: khi chỗ thiếu được sửa thì các ca này phải đỏ.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx, id = '', acc: Record<string, string> = {};
const ids = new Map<string, string>();
const ghi = (ca: string, x: unknown) => console.log(`[DO] ${ca} :: ${JSON.stringify(x)}`);
const ok = <T = any>(r: { status: number; body: any }): T => { expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBeLessThan(300); return r.body.data as T; };
const doc = (b: Record<string, unknown>) => call(ctx, 'POST', '/api/v1/documents', b);
const posted = (r: { body: any }) => expect(r.body.data?.status, JSON.stringify(r.body).slice(0, 500)).toBe('posted');
const ck = (key: string, from: string, to: string, day: string, amount: number, over: Record<string, unknown> = {}) => doc({ docType: 'transfer', docKey: key, docNo: key, docDate: day, branchCode: from, toBranchCode: to, status: 'received',
  lines: [{ lineKey: 'l1', sku: 'HOP', qty: 2, amount }], totals: { total: amount }, ...over });
const tc02 = async (to: string) => ok<{ rows: any[]; totals: any }>(await call(ctx, 'GET', `/api/v1/reports/internal-pairs?to=${to}`));
const chiTiet = async (to: string, p: string) => (await sql<any>`SELECT * FROM bizcity_internal_pair_detail(${id}::bigint, ${to}::date, ${p})`.execute(db)).rows;
const ngoaiLe = async (to: string, p: string) => (await sql<any>`SELECT * FROM bizcity_internal_pair_exceptions(${id}::bigint, ${to}::date, ${p})`.execute(db)).rows;
const hh01 = async (q: string, c: TestCtx = ctx) => call(c, 'GET', `/api/v1/reports/stock-transfers?${q}`);
async function nguoi(email: string, role: string, cn?: string): Promise<TestCtx> {
  const password = 'DoThu@12345';
  const u = ok(await call(ctx, 'POST', '/api/v1/users', { email, fullName: email, role: cn ? 'viewer' : role, password }));
  if (cn) ok(await call(ctx, 'POST', `/api/v1/users/${u.id}/roles`, { role, scopeType: 'branch', scopeId: ids.get(cn), reason: 'Đo hiện trạng' }));
  return { ...ctx, token: (await ctx.app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { tenantCode: ctx.tenantCode, email, password } })).json().data.token };
}
let phieu = '';

beforeAll(async () => {
  ctx = await setupTenant();
  id = String((await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id);
  // NA, HT: CÙNG nhóm giá vốn GV-MT, KHÁC đơn vị công nợ. PT, VT: KHÁC nhóm giá vốn, CÙNG đơn vị công nợ PT. K1, S1: kho và cửa hàng dùng cho KHO01.
  for (const [code, g] of [['NA', 'GV-MT'], ['HT', 'GV-MT'], ['PT', 'GV-PT'], ['VT', 'GV-VT'], ['X', 'GV-X'], ['Y', 'GV-Y'], ['K1'], ['S1']] as const)
    ok(await call(ctx, 'POST', '/api/v1/branches', { code, name: `Nơi ${code}`, ...(g ? { accountingUnitCode: g } : {}) }));
  for (const r of await db.selectFrom('branches').select(['id', 'code']).where('tenant_id', '=', id as never).execute()) ids.set(r.code, String(r.id));
  for (const [c, b] of [['K1-1', 'K1'], ['S1-1', 'S1']]) ok(await call(ctx, 'POST', '/api/v1/warehouses', { code: c, branchCode: b, name: c, isDefault: true }));
  for (const [b, u] of [['NA', 'NA'], ['HT', 'HT'], ['PT', 'PT'], ['VT', 'PT'], ['X', 'X'], ['Y', 'Y'], ['K1', 'K1'], ['S1', 'K1']] as const)
    await sql`SELECT bizcity_put_link_version(${id}::bigint, 'internal_unit', ${ids.get(b)}::bigint, ${ids.get(u)}::bigint, '2026-01-01'::date)`.execute(db);
  acc = Object.fromEntries((await sql<{ key: string; a: string }>`SELECT key, account_code AS a FROM posting_defaults WHERE tenant_id = ${id}::bigint AND account_code <> ''`.execute(db)).rows.map((r) => [r.key, r.a]));
  posted(await doc({ docType: 'purchase', docKey: 'DO-NM', branchCode: 'K1', docNo: 'DO-NM', docDate: '2026-10-01', partner: { code: 'NCC-DO', name: 'NCC' },
    lines: [{ lineKey: 'p', sku: 'SUA', name: 'Sữa thử', unit: 'Hộp', qty: 500, amountBeforeTax: 50_000_000, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: 50_000_000, tax: 0, total: 50_000_000 } }));
  phieu = ok<{ id: string }>(await call(ctx, 'POST', '/api/v1/kho/transfers', { docDate: '2026-10-05', fromBranchCode: 'K1', toBranchCode: 'S1', lines: [{ lineKey: 'a', sku: 'SUA', name: 'Sữa thử', unit: 'Hộp', qty: 100 }] })).id;
  ok(await call(ctx, 'POST', `/api/v1/kho/transfers/${phieu}/receive`, { receivedDate: '2026-10-06', lines: [{ lineKey: 'a', receivedQty: 98 }], note: 'Thiếu 2 hộp' }));
}, 300_000);
afterAll(async () => { await ctx?.app.close(); });

describe('Đo hiện trạng HH01', () => {
  it('D1 chưa tính giá vốn: giá trị xuất trả 0, giá trị đang chờ trả null', async () => {
    const d = ok(await hh01('from=2026-10-01&to=2026-10-31'));
    ghi('D1', { row: d.rows[0], totals: d.totals });
  });
  it('D2 phiếu xuất tháng trước còn treo, xem kỳ sau', async () => {
    ok(await call(ctx, 'POST', '/api/v1/inventory/costing', { period: '2026-10' }));
    ghi('D2', { thang10: ok(await hh01('from=2026-10-01&to=2026-10-31')).totals, thang11: ok(await hh01('from=2026-11-01&to=2026-11-30')).totals });
  });
  it('D3 người chỉ có vai trò xem: có thấy giá trị không', async () => {
    for (const role of ['viewer', 'staff']) {
      const c = await nguoi(`${role}@do.local`, role);
      const me = (await call(c, 'GET', '/api/v1/auth/me')).body.data;
      const r = await hh01('from=2026-10-01&to=2026-10-31', c);
      ghi('D3', { role, coQuyenGiaVon: JSON.stringify(me).includes('gia-von-xem'), status: r.status, outValue: (r.body as any).data?.rows?.[0]?.outValue, pendingValue: (r.body as any).data?.rows?.[0]?.pendingValue });
    }
  });
  it('D4 biên bản mất 2 hộp: HH01 báo đã nhận bao nhiêu', async () => {
    const md = ok<any[]>(await call(ctx, 'GET', '/api/v1/posting/purposes')).find((x) => x.direction === 'decrease');
    const d = ok(await call(ctx, 'POST', `/api/v1/kho/transfers/${phieu}/settle`, { date: '2026-10-07', note: 'Mất 2 hộp trên đường', lines: [{ lineKey: 'a', qty: 2, cause: 'transit_loss', purposeCode: md.code }] }));
    const r = ok(await hh01('from=2026-10-01&to=2026-10-31')).rows[0];
    ghi('D4', { phieuThucNhan: d.totalReceived, hh01: { outQty: r.outQty, inQty: r.inQty, pendingQty: r.pendingQty, state: r.state ?? r.status } });
  });
});

describe('Đo hiện trạng TC02 và chẩn đoán', () => {
  it('D5 cùng nhóm giá vốn, khác đơn vị công nợ, sau ngày bật mapping', async () => {
    ok(await call(ctx, 'PUT', '/api/v1/settings/values/bizcity.ke_toan.internal_unit_boundary', { value: 'mapping', validFrom: '2026-12-01', reason: 'Đo hiện trạng' }));
    posted(await ck('DO-NH', 'NA', 'HT', '2026-12-05', 10_000_000));
    const co = (r: any) => [r.unit_code, r.counter_unit_code].includes('NA');
    ghi('D5', { tc02: (await tc02('2026-12-31')).rows.filter((r) => [r.unitCode, r.counterUnitCode].some((x: string) => /NA|HT|GV-MT/.test(x ?? ''))), theoMapping: (await chiTiet('2026-12-31', 'mapping')).filter(co) });
  });
  it('D6 khác nhóm giá vốn, cùng đơn vị công nợ', async () => {
    posted(await ck('DO-PV', 'PT', 'VT', '2026-12-06', 7_000_000));
    ghi('D6', { tc02: (await tc02('2026-12-31')).rows.filter((r) => /PT|VT/.test(`${r.unitCode}${r.counterUnitCode}`)), theoMapping: (await chiTiet('2026-12-31', 'mapping')).filter((r: any) => /PT|VT/.test(`${r.unit_code}${r.counter_unit_code}`)) });
  });
  it('D7 hai chiều cùng 100: TC02 hiện gì, hàm chi tiết có gì', async () => {
    posted(await ck('DO-XY', 'X', 'Y', '2026-12-07', 100_000_000)); posted(await ck('DO-YX', 'Y', 'X', '2026-12-08', 100_000_000));
    ghi('D7', { tc02: (await tc02('2026-12-31')).rows.filter((r) => /X|Y/.test(`${r.unitCode}`)), chiTiet: (await chiTiet('2026-12-31', 'mapping')).filter((r: any) => ['X', 'Y'].includes(r.unit_code)) });
  });
  it('D8 hai chứng từ lệch ngược nhau 10 trong cùng một cặp', async () => {
    posted(await ck('DO-L1O', 'X', 'Y', '2026-12-10', 50_000_000, { leg: 'out', extra: { transferGroup: 'L1' } })); posted(await ck('DO-L1I', 'Y', 'Y', '2026-12-10', 40_000_000, { leg: 'in', fromBranchCode: 'X', toBranchCode: undefined, extra: { transferGroup: 'L1' } }));
    posted(await ck('DO-L2O', 'X', 'Y', '2026-12-11', 50_000_000, { leg: 'out', extra: { transferGroup: 'L2' } })); posted(await ck('DO-L2I', 'Y', 'Y', '2026-12-11', 60_000_000, { leg: 'in', fromBranchCode: 'X', toBranchCode: undefined, extra: { transferGroup: 'L2' } }));
    ghi('D8', { tc02: (await tc02('2026-12-31')).rows.filter((r) => /X|Y/.test(`${r.unitCode}`)).map((r) => ({ balance: r.balance, counter: r.counterBalance, diff: r.diff, state: r.state })), detail: (await chiTiet('2026-12-31', 'mapping')).filter((r: any) => ['X', 'Y'].includes(r.unit_code)).map((r: any) => ({ state: r.state, detail_state: r.detail_state })), ngoaiLe: await ngoaiLe('2026-12-31', 'mapping') });
  });
});

describe('Đo hiện trạng hàng việc và sổ chứng từ', () => {
  it('D9 phiếu chuyển kho chờ nhận có vào Việc của tôi của bên nhận không; người bị giới hạn chi nhánh', async () => {
    ok(await call(ctx, 'POST', '/api/v1/kho/transfers', { docDate: '2026-12-12', fromBranchCode: 'K1', toBranchCode: 'S1', lines: [{ lineKey: 'a', sku: 'SUA', name: 'Sữa thử', unit: 'Hộp', qty: 10 }] }));
    const lan = await nguoi('lan@do.local', 'accountant', 'S1');
    const thu = async () => { const a = await call(lan, 'GET', '/api/v1/queue/mine'), b = await call(lan, 'GET', '/api/v1/queue/items'), c = await call(lan, 'GET', '/api/v1/queue/summary'); return { mine: a.status, viec: (a.body as any).data?.viec?.map((v: any) => `${v.text} (${v.count})`), items: b.status, summary: c.status, soDong: (b.body as any).data?.items?.length }; };
    const truoc = await thu();
    ok(await call(ctx, 'PUT', '/api/v1/settings/values/bizcity.authz.branch_scope', { value: 'on', reason: 'Đo hiện trạng' }));
    const sau = await thu();
    const ds = await call(lan, 'GET', '/api/v1/business-documents?docType=inventory.transfer'), ct = await call(lan, 'GET', `/api/v1/business-documents/detail?docRef=kho.transfer:${phieu}`), p = await call(lan, 'GET', `/api/v1/kho/transfers/${phieu}`);
    ghi('D9', { truocKhiBat: truoc, sauKhiBat: sau, ht18DanhSach: { status: ds.status, dong: (ds.body as any).data?.items?.length }, ht18ChiTiet: ct.status, kho01: p.status, tc02: (await call(lan, 'GET', '/api/v1/reports/internal-pairs?to=2026-12-31')).status });
  });
  it('D10 cùng bill QR gửi ở cả sale.payments và customer_payment', async () => {
    const KH = { code: 'KH-DO', name: 'Khách thử' };
    const r1 = await doc({ docType: 'sale', docKey: 'DO-BILL', docNo: 'DO-BILL', docDate: '2026-10-20', branchCode: 'S1', partner: KH, lines: [{ lineKey: 'l1', sku: 'SUA', name: 'Sữa thử', unit: 'Hộp', qty: 2, amountBeforeTax: 400_000, taxCode: 'R08', taxAmount: 0 }], payments: [{ methodCode: 'CK', amount: 400_000 }], totals: { beforeTax: 400_000, tax: 0, total: 400_000 } });
    const r2 = await doc({ docType: 'customer_payment', docKey: 'DO-BILL-TT', docNo: 'DO-BILL-TT', docDate: '2026-10-20', branchCode: 'S1', partner: KH, methodCode: 'CK', direction: 'in', lines: [{ lineKey: '1', amount: 400_000, refDocKey: 'DO-BILL' }], totals: { total: 400_000 } });
    const sd = (await sql<any>`SELECT left(l.account_code, 3) AS tk, sum(l.debit - l.credit)::text AS so FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events v ON v.id = e.event_id WHERE l.tenant_id = ${id}::bigint AND v.doc_key IN ('DO-BILL', 'DO-BILL-TT') GROUP BY 1 ORDER BY 1`.execute(db)).rows;
    ghi('D10', { phieuBan: r1.body.data?.status, phieuThu: r2.body.data?.status ?? r2.body, soSach: sd });
  });
});
