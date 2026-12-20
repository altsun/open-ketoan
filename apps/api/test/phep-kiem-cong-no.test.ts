// [2026-12-20 07:14 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm phát hiện vi phạm quy tắc của Silk accounting.debt-reconciliation (R01, R03–R05)
/**
 * Mỗi ca: dữ liệu đúng ⇒ phép kiểm sạch; dựng đúng một vi phạm ⇒ phép kiểm báo đúng mẫu; trả lại ⇒ sạch.
 * Vi phạm dựng trong giao dịch tắt trigger rồi huỷ giao dịch, nên không để lại dữ liệu hỏng. Dữ liệu giả lập.
 * Bản song song ở bộ kiểm chuẩn (tests/conformance/diagnostics) chạy trên cùng giao dịch và phải báo cùng mẫu (R-DIAG-9).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { DEBT_DIAGNOSTICS } from '@ketoan/kernel/modules/debts/debt.diagnostics';
import { LEDGER_DIAGNOSTICS } from '@ketoan/kernel/modules/ledger/ledger.diagnostics';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
type Trx = typeof db;
interface Lane { code: string; run: (c: unknown) => Promise<{ examined: number; findings: { key: string }[] }> }
let ctx: TestCtx;
let tenantId = '';
let lanes: Lane[] = [];

/** Chạy phép kiểm của API và bản song song trên cùng một giao dịch; hai nơi phải báo cùng mẫu. */
async function kiem(trx: Trx, code: string): Promise<string[]> {
  const r = await CHECKS.find((c) => c.code === code)!.run(trx as never, { tenantId } as never) as { examined: number; count: number; sample: string[] };
  expect(r.examined, `${code} không xét dòng nào`).toBeGreaterThan(0);
  expect(r.sample).toHaveLength(r.count);
  // Bỏ LIMIT của bản song song: CSDL thử dùng chung, đơn vị khác có thể chiếm hết 200 dòng đầu.
  const lane = await lanes.find((c) => c.code === code)!.run({
    finding: (file: null, line: null, message: string, key: string) => ({ file, line, message, key }),
    db: { query: async (q: string) => (await sql.raw(q.replace(/LIMIT 200\s*$/, '')).execute(trx)).rows },
  });
  expect(lane.findings.map((f) => f.key).filter((k) => k.startsWith(`${ctx.tenantCode}:`)).map((k) => k.slice(ctx.tenantCode.length + 1)).sort()).toEqual([...r.sample].sort());
  return r.sample;
}
const sach = (code: string) => db.transaction().execute((trx) => kiem(trx as unknown as Trx, code));
const HUY = new Error('huỷ giao dịch dựng vi phạm');
/** Dựng vi phạm, lấy kết quả kiểm rồi huỷ giao dịch. */
async function dung(code: string, viPham: (trx: Trx) => Promise<unknown>): Promise<string[]> {
  let out: string[] = [];
  await db.transaction().execute(async (trx) => {
    await sql`SET LOCAL session_replication_role = replica`.execute(trx);
    await viPham(trx as unknown as Trx);
    out = await kiem(trx as unknown as Trx, code);
    throw HUY;
  }).catch((e: unknown) => { if (e !== HUY) throw e; });
  return out;
}
const naps = async () => {
  for (const f of ['ledger.diag.mjs', 'quy-tac-silk.diag.mjs']) lanes.push(...(await import(pathToFileURL(path.join(ROOT, 'tests/conformance/diagnostics', f)).href)).checks as Lane[]);
  ctx = await setupTenant();
  tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', ctx.tenantCode).executeTakeFirstOrThrow()).id;
};
const CHECKS = [...DEBT_DIAGNOSTICS, ...LEDGER_DIAGNOSTICS];

const phieu = async (partnerCode: string, docType: string, docDate: string, debitAccount: string, creditAccount: string, amount: number) => {
  const r = await call(ctx, 'POST', '/api/v1/vouchers', { docType, branchCode: 'CN01', docDate, description: 'Dữ liệu giả lập', partnerCode, lines: [{ debitAccount, creditAccount, amount }] });
  expect(r.status, JSON.stringify(r.body)).toBe(201);
};
const banNo = (p: string, d: string, amount: number) => phieu(p, 'manual', d, '1311', '51111', amount);
interface Khoan { id: string; doc_no: string; side: string; amount: string; settled_amount: string }
const khoan = async (partnerCode: string) => (await sql<Khoan>`
  SELECT i.id, i.doc_no, i.side, i.amount, i.settled_amount FROM debt_items i JOIN partners p ON p.id = i.partner_id
   WHERE i.tenant_id = ${tenantId} AND p.code = ${partnerCode} ORDER BY i.due_date, i.id`.execute(db)).rows;

beforeAll(async () => {
  await naps();
  for (const code of ['KH-1', 'KH-2']) expect((await call(ctx, 'PUT', `/api/v1/partners/${code}`, { name: `Khách ${code}`, kind: 'customer', paymentTermDays: 30 })).status).toBeLessThan(300);
  await banNo('KH-1', '2026-09-01', 3000000);
  await banNo('KH-1', '2026-09-20', 2000000);
  await phieu('KH-1', 'receipt', '2026-10-05', '1111', '1311', 1000000);
  await banNo('KH-2', '2026-09-10', 500000);
  const auto = await call(ctx, 'POST', '/api/v1/debt-allocations/auto', { partnerCode: 'KH-1' });
  expect(auto.body.data.count, JSON.stringify(auto.body)).toBe(1);
});
afterAll(async () => { await ctx.app.close(); });

describe('R01 — tài khoản bắt buộc đối tượng', () => {
  it('dòng phải thu mất đối tượng ⇒ DEBT_LINE_NO_PARTNER báo số bút toán và tài khoản', async () => {
    expect(await sach('DEBT_LINE_NO_PARTNER')).toEqual([]);
    const l = (await sql<{ id: string; entry_no: string }>`SELECT l.id, e.entry_no FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id
      WHERE l.tenant_id = ${tenantId} AND l.account_code = '1311' ORDER BY l.id LIMIT 1`.execute(db)).rows[0]!;
    expect(await dung('DEBT_LINE_NO_PARTNER', (trx) => sql`UPDATE ledger_lines SET partner_id = NULL WHERE id = ${l.id}`.execute(trx))).toEqual([`${l.entry_no}:1311`]);
    expect(await sach('DEBT_LINE_NO_PARTNER')).toEqual([]);
  });

  it('tài khoản bật theo dõi công nợ sau khi đã ghi sổ ⇒ báo các dòng cũ chưa có đối tượng', async () => {
    const keys = await dung('DEBT_LINE_NO_PARTNER', (trx) => sql`UPDATE accounts SET track_partner = true WHERE tenant_id = ${tenantId} AND code = '1111'`.execute(trx).then(() => sql`UPDATE ledger_lines SET partner_id = NULL WHERE tenant_id = ${tenantId} AND account_code = '1111'`.execute(trx)));
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/:1111$/);
  });
});

describe('R03 — đối trừ đúng cặp', () => {
  it('số đã đối trừ khác tổng các lần đối trừ ⇒ DEBT_ALLOCATION_MISMATCH báo lech-tong', async () => {
    expect(await sach('DEBT_ALLOCATION_MISMATCH')).toEqual([]);
    const [cu] = await khoan('KH-1');
    expect(await dung('DEBT_ALLOCATION_MISMATCH', (trx) => sql`UPDATE debt_items SET settled_amount = settled_amount + 1 WHERE id = ${cu!.id}`.execute(trx))).toEqual([`${cu!.doc_no}:1311:lech-tong`]);
    expect(await sach('DEBT_ALLOCATION_MISMATCH')).toEqual([]);
  });

  it('tiền của khách này trừ nợ khách khác; ghép hai khoản cùng một bên ⇒ báo đúng loại sai', async () => {
    const [cu, moi] = (await khoan('KH-1')).filter((i) => i.side === 'debit');
    const [khac] = await khoan('KH-2');
    const chuyen = (trx: Trx, id: string) => sql`UPDATE debt_items SET settled_amount = CASE WHEN id = ${id} THEN 1000000 ELSE 0 END WHERE id IN (${cu!.id}, ${id})`.execute(trx);
    expect(await dung('DEBT_ALLOCATION_MISMATCH', async (trx) => {
      await sql`UPDATE debt_allocations SET debit_item_id = ${khac!.id} WHERE tenant_id = ${tenantId}`.execute(trx);
      await sql`UPDATE debt_items SET amount = 1000000 WHERE id = ${khac!.id}`.execute(trx);
      await chuyen(trx, khac!.id);
    })).toEqual([`${khac!.doc_no}:1311:khac-doi-tuong`]);
    expect(await dung('DEBT_ALLOCATION_MISMATCH', async (trx) => {
      const thu = (await khoan('KH-1')).find((i) => i.side === 'credit')!;
      await sql`UPDATE debt_allocations SET credit_item_id = ${moi!.id} WHERE tenant_id = ${tenantId}`.execute(trx);
      await sql`UPDATE debt_items SET settled_amount = CASE WHEN id = ${moi!.id} THEN 1000000 ELSE 0 END WHERE id IN (${thu.id}, ${moi!.id})`.execute(trx);
    })).toEqual([`${cu!.doc_no}:1311:cung-mot-ben`]);
  });
});

describe('R04 — tự đối trừ theo hạn cũ trước', () => {
  it('lượt tự đối trừ bỏ qua khoản đến hạn trước, trừ khoản đến hạn sau ⇒ DEBT_AUTO_ORDER báo cặp chứng từ', async () => {
    const [cu, moi] = (await khoan('KH-1')).filter((i) => i.side === 'debit');
    expect([Number(cu!.settled_amount), Number(moi!.settled_amount)]).toEqual([1000000, 0]);
    expect(await sach('DEBT_AUTO_ORDER')).toEqual([]);
    expect(await dung('DEBT_AUTO_ORDER', async (trx) => {
      await sql`UPDATE debt_allocations SET debit_item_id = ${moi!.id} WHERE tenant_id = ${tenantId} AND is_auto`.execute(trx);
      await sql`UPDATE debt_items SET settled_amount = 1000000 WHERE id = ${moi!.id}`.execute(trx);
      await sql`UPDATE debt_items SET settled_amount = 0, updated_at = (SELECT min(a.created_at) - interval '1 minute' FROM debt_allocations a WHERE a.tenant_id = ${tenantId} AND a.is_auto) WHERE id = ${cu!.id}`.execute(trx);
    })).toEqual([`${moi!.doc_no}>${cu!.doc_no}`]);
  });

  it('gỡ tay một lần tự đối trừ ⇒ không báo nhầm: khoản cũ còn nợ vì người dùng gỡ, không phải vì lượt chạy bỏ qua', async () => {
    await phieu('KH-1', 'receipt', '2026-10-06', '1111', '1311', 3000000);
    expect((await call(ctx, 'POST', '/api/v1/debt-allocations/auto', { partnerCode: 'KH-1' })).body.data.count).toBe(2);
    const [cu] = await khoan('KH-1');
    const al = (await call(ctx, 'GET', `/api/v1/debt-items/${cu!.id}/allocations`)).body.data as { id: string; amount: number }[];
    expect((await call(ctx, 'DELETE', `/api/v1/debt-allocations/${al.find((a) => a.amount === 2000000)!.id}`)).status).toBe(200);
    expect(await sach('DEBT_AUTO_ORDER')).toEqual([]);
    expect(await sach('DEBT_ALLOCATION_MISMATCH')).toEqual([]);
  });

  it('phiếu chi nêu đích danh chứng từ đến hạn sau ⇒ không báo nhầm: người lập đã chọn, không phải lượt tự đối trừ', async () => {
    const post = async (doc: unknown) => {
      const r = await call(ctx, 'POST', '/api/v1/documents', doc);
      expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
    };
    const mua = (key: string, docDate: string) => ({ docType: 'purchase', docKey: key, branchCode: 'CN01', docNo: key, docDate, partner: { code: 'NCC-DD', name: 'Nhà cung cấp' },
      lines: [{ lineKey: 'l1', sku: 'SUA01', name: 'Sữa bột 900g', unit: 'Hộp', qty: 10, amountBeforeTax: 600000, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: 600000, tax: 0, total: 600000 } });
    await post(mua('MUA-CU', '2026-09-01'));
    await post(mua('MUA-MOI', '2026-09-20'));
    await post({ docType: 'supplier_payment', docKey: 'CHI-DD', branchCode: 'CN01', docNo: 'CHI-DD', docDate: '2026-10-02', partner: { code: 'NCC-DD', name: 'Nhà cung cấp' },
      lines: [{ lineKey: 'l1', invoiceDocKey: 'MUA-MOI', amount: 600000 }], methodCode: 'TM', totals: { total: 600000 } });
    const ghep = (await sql<{ is_auto: boolean; note: string }>`SELECT a.is_auto, a.note FROM debt_allocations a JOIN debt_items i ON i.id IN (a.debit_item_id, a.credit_item_id)
      WHERE a.tenant_id = ${tenantId} AND i.doc_no = 'MUA-MOI'`.execute(db)).rows;
    expect(ghep).toHaveLength(1);
    expect(ghep[0]!.is_auto).toBe(true);
    expect(ghep[0]!.note).not.toBe('');
    expect((await khoan('NCC-DD')).map((i) => [i.doc_no, Number(i.settled_amount)])).toContainEqual(['MUA-CU', 0]);
    expect(await sach('DEBT_AUTO_ORDER')).toEqual([]);
  });
});

describe('R05 — biên bản khớp sổ đối tượng', () => {
  it('số dư ngày lệch dòng sổ làm biên bản sai số cuối kỳ ⇒ LEDGER_BALANCES_DAILY báo đúng tài khoản và ngày', async () => {
    const cuoiKy = async () => (await call(ctx, 'GET', '/api/v1/reports/debt-confirmation?from=2026-09-01&to=2026-09-30&partnerCodes=KH-2&account=1311')).body.data.partners[0].closing as number;
    const sua = (so: number) => sql`UPDATE ledger_balances_daily b SET debit = debit + ${so} FROM partners p
      WHERE p.id = b.partner_id AND p.code = 'KH-2' AND b.tenant_id = ${tenantId} AND b.account_code = '1311'`.execute(db);
    expect(await cuoiKy()).toBe(500000);
    expect(await sach('LEDGER_BALANCES_DAILY')).toEqual([]);
    await sua(70000);
    try {
      expect(await cuoiKy()).toBe(570000);
      const keys = await sach('LEDGER_BALANCES_DAILY');
      expect(keys).toHaveLength(1);
      expect(keys[0]).toMatch(/:1311:2026-09-10$/);
    } finally { await sua(-70000); }
    expect(await cuoiKy()).toBe(500000);
    expect(await sach('LEDGER_BALANCES_DAILY')).toEqual([]);
  });
});
