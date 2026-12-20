// [2026-12-20 07:14 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm phát hiện vi phạm quy tắc của Silk accounting.posting-traceability (R01–R07)
/**
 * Mỗi ca: dữ liệu đúng ⇒ phép kiểm sạch; dựng đúng một vi phạm ⇒ phép kiểm báo đúng mẫu; trả lại ⇒ sạch.
 * Vi phạm dựng trong giao dịch tắt trigger rồi huỷ giao dịch, nên không để lại dữ liệu hỏng. Dữ liệu giả lập.
 * Bản song song ở bộ kiểm chuẩn (tests/conformance/diagnostics) chạy trên cùng giao dịch và phải báo cùng mẫu (R-DIAG-9).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { LEDGER_DIAGNOSTICS } from '@ketoan/kernel/modules/ledger/ledger.diagnostics';
import { REGISTRY_DIAGNOSTICS } from '@ketoan/kernel/modules/ledger/registry.diagnostics';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
type Trx = typeof db;
interface Lane { code: string; run: (c: unknown) => Promise<{ examined: number; findings: { key: string }[] }> }
let ctx: TestCtx;
let tenantId = '';
let lanes: Lane[] = [];
let phieuThu = '';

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
const CHECKS = [...LEDGER_DIAGNOSTICS, ...REGISTRY_DIAGNOSTICS];

const post = async (doc: unknown) => {
  const r = await call(ctx, 'POST', '/api/v1/documents', doc);
  expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
};
const purchase = (key: string, qty: number, version = 1) => ({
  docType: 'purchase', docKey: key, version, branchCode: 'CN01', docNo: key, docDate: '2026-10-02', partner: { code: 'NCC-01', name: 'Nhà cung cấp 01' },
  lines: [{ lineKey: 'l1', sku: 'SUA01', name: 'Sữa bột 900g', unit: 'Hộp', qty, amountBeforeTax: qty * 60000, taxCode: 'V08', taxAmount: 0 }],
  totals: { beforeTax: qty * 60000, tax: 0, total: qty * 60000 },
});
const ban = (docType: string, key: string, qty: number, over: Record<string, unknown> = {}) => ({
  docType, docKey: key, version: 1, branchCode: 'CN01', docNo: key, docDate: '2026-10-06',
  lines: [{ lineKey: 'l1', sku: 'SUA01', name: 'Sữa bột 900g', unit: 'Hộp', qty, amountBeforeTax: qty * 100000, taxCode: 'R08', taxAmount: qty * 8000 }],
  payments: [{ methodCode: 'TM', amount: qty * 108000 }], totals: { beforeTax: qty * 100000, tax: qty * 8000, total: qty * 108000 }, ...over,
});
interface But { id: string; entry_no: string; status: string; reverses_entry_id: string | null }
const butToan = async (docKey: string) => (await sql<But>`
  SELECT e.id, e.entry_no, e.status, e.reverses_entry_id FROM ledger_entries e JOIN accounting_events a ON a.id = e.event_id
   WHERE a.tenant_id = ${tenantId} AND a.doc_key = ${docKey} ORDER BY e.id`.execute(db)).rows;

beforeAll(async () => {
  await naps();
  await post(purchase('MUA-A', 10));
  await post(purchase('MUA-A', 12, 2)); // sửa ⇒ bút toán cũ bị đảo, ghi bút toán mới
  await post(purchase('MUA-B', 5));
  await post(ban('sale', 'BAN-A', 3));
  await post(ban('sale_return', 'TRA-A', 1, { originalDocKey: 'BAN-A' }));
  const thu = await call(ctx, 'POST', '/api/v1/vouchers', { docType: 'receipt', branchCode: 'CN01', docDate: '2026-10-08', description: 'Thu khác', lines: [{ debitAccount: '1111', creditAccount: '5158', amount: 200000 }] });
  expect(thu.status, JSON.stringify(thu.body)).toBe(201);
  phieuThu = (await sql<{ doc_key: string }>`SELECT doc_key FROM accounting_events WHERE tenant_id = ${tenantId} AND doc_type = 'receipt' ORDER BY id DESC LIMIT 1`.execute(db)).rows[0]!.doc_key;
});
afterAll(async () => { await ctx.app.close(); });

describe('R01 — sửa bằng bút toán đảo, tối đa một lần', () => {
  it('bút toán đánh dấu đã đảo mà mất bút toán đảo ⇒ LEDGER_REVERSED_ONCE báo số bút toán', async () => {
    expect(await sach('LEDGER_REVERSED_ONCE')).toEqual([]);
    const [goc] = (await butToan('MUA-A')).filter((e) => e.status === 'reversed');
    expect(await dung('LEDGER_REVERSED_ONCE', (trx) => sql`DELETE FROM ledger_entries WHERE reverses_entry_id = ${goc!.id}`.execute(trx))).toEqual([goc!.entry_no]);
    expect(await sach('LEDGER_REVERSED_ONCE')).toEqual([]);
  });

  it('bút toán còn hiệu lực lại có bút toán đảo trỏ vào ⇒ LEDGER_REVERSED_ONCE báo bút toán đảo', async () => {
    const all = await butToan('MUA-A');
    const goc = all.find((e) => e.status === 'reversed')!;
    const dao = all.find((e) => e.reverses_entry_id === goc.id)!;
    expect(await dung('LEDGER_REVERSED_ONCE', (trx) => sql`UPDATE ledger_entries SET status = 'posted' WHERE id = ${goc.id}`.execute(trx))).toEqual([dao.entry_no]);
  });
});

describe('R02 — một cửa ghi', () => {
  it('bút toán ghi vòng, không có sự việc nguồn ⇒ LEDGER_ORPHAN báo số bút toán', async () => {
    expect(await sach('LEDGER_ORPHAN')).toEqual([]);
    const [e] = await butToan('MUA-B');
    expect(await dung('LEDGER_ORPHAN', (trx) => sql`UPDATE ledger_entries SET event_id = 9000000000000000 WHERE id = ${e!.id}`.execute(trx))).toEqual([e!.entry_no]);
    expect(await sach('LEDGER_ORPHAN')).toEqual([]);
  });
});

describe('R03 — cân Nợ Có', () => {
  it('một dòng sổ bị sửa số tiền ⇒ LEDGER_BALANCED báo số bút toán', async () => {
    expect(await sach('LEDGER_BALANCED')).toEqual([]);
    const [e] = await butToan('MUA-B');
    expect(await dung('LEDGER_BALANCED', (trx) => sql`UPDATE ledger_lines SET debit = debit + 1 WHERE id = (SELECT min(id) FROM ledger_lines WHERE entry_id = ${e!.id} AND debit > 0)`.execute(trx))).toEqual([e!.entry_no]);
    expect(await sach('LEDGER_BALANCED')).toEqual([]);
  });
});

describe('R04 — không viết cứng số tài khoản', () => {
  it('luật định khoản viết cứng số tài khoản ⇒ SC-KERNEL-5 báo đúng tệp và số tài khoản; luật định khoản thật không có', async () => {
    const load = (rel: string) => import(pathToFileURL(path.join(ROOT, 'tests/conformance', rel)).href);
    const { createContext } = await load('lib/context.mjs');
    const check = (await load('checks/kernel/kernel.check.mjs')).checks.find((c: { id: string }) => c.id === 'SC-KERNEL-5');
    const run = (root: string) => check.run(createContext({ root, core: ROOT })) as { examined: number; findings: { file: string; key: string }[] };
    const xau = run(path.join(ROOT, 'tests/conformance/fixtures/repo-bad'));
    expect(xau.findings.map((f) => f.key).sort()).toEqual(["account '131'", "account '5111'"]);
    for (const f of xau.findings) expect(f.file).toContain('/posting/rules/');
    const that = run(ROOT);
    expect(that.examined).toBeGreaterThan(0);
    // Ngoài luật định khoản còn một chỗ phân loại theo đầu số 112 (phan-he/mua-hang/posting.ts) — đã nằm trong baseline của bộ kiểm.
    expect(that.findings.filter((f) => f.file.includes('/posting/rules/'))).toEqual([]);
  });
});

describe('R05 — chứng từ vào sổ đăng ký chung', () => {
  it('sự việc đã ghi sổ mất dòng ở sổ chứng từ ⇒ EVENT_NOT_IN_REGISTRY báo khoá chứng từ', async () => {
    expect(await sach('EVENT_NOT_IN_REGISTRY')).toEqual([]);
    const ref = (await sql<{ ref: string }>`SELECT bizcity_ledger_doc_ref(doc_type, id) AS ref FROM accounting_events WHERE tenant_id = ${tenantId} AND doc_key = ${phieuThu}`.execute(db)).rows[0]!.ref;
    expect(await dung('EVENT_NOT_IN_REGISTRY', async (trx) => {
      const r = await sql`DELETE FROM business_documents WHERE tenant_id = ${tenantId} AND doc_ref = ${ref}`.execute(trx);
      expect(Number(r.numAffectedRows)).toBe(1);
    })).toEqual([phieuThu]);
    expect(await sach('EVENT_NOT_IN_REGISTRY')).toEqual([]);
  });
});

describe('R06 — truy vết mặt hàng báo chỗ đứt', () => {
  it('phiếu trả không có chứng từ bán gốc, hoặc gốc không có thật ⇒ RETURN_ORIGIN_UNLINKED báo khoá phiếu trả', async () => {
    expect(await sach('RETURN_ORIGIN_UNLINKED')).toEqual([]);
    expect(await dung('RETURN_ORIGIN_UNLINKED', (trx) => sql`UPDATE accounting_events SET payload = payload - 'originalDocKey' WHERE tenant_id = ${tenantId} AND doc_key = 'TRA-A'`.execute(trx))).toEqual(['TRA-A']);
    expect(await dung('RETURN_ORIGIN_UNLINKED', (trx) => sql`UPDATE accounting_events SET payload = payload || '{"originalDocKey":"KHONG-CO"}' WHERE tenant_id = ${tenantId} AND doc_key = 'TRA-A'`.execute(trx))).toEqual(['TRA-A']);
    expect(await sach('RETURN_ORIGIN_UNLINKED')).toEqual([]);
  });

  it('không phải giả lập: nguồn gửi phiếu trả không kèm chứng từ gốc ⇒ báo ngay khi ghi sổ', async () => {
    await post(ban('sale_return', 'TRA-B', 1));
    expect(await sach('RETURN_ORIGIN_UNLINKED')).toEqual(['TRA-B']);
  });
});

describe('R07 — không sinh phiếu kho con', () => {
  it('phiếu nhập sinh từ chứng từ mua ⇒ STOCK_DOC_DERIVED báo; phiếu lập ở Kho thì không', async () => {
    const put = (trx: Trx, ref: string) => sql`INSERT INTO business_documents (tenant_id, doc_ref, module, doc_type, doc_no, doc_date, branch_code, partner_ref, title, total, status_raw, status, version)
      VALUES (${tenantId}, ${ref}, 'kho', 'stock.receipt', ${ref}, '2026-10-02', 'CN01', '', 'Phiếu nhập', 0, 'posted', 'done', 1)`.execute(trx);
    expect(await dung('STOCK_DOC_DERIVED', (trx) => put(trx, 'kho.nhap:kho:nk:1'))).toEqual([]);
    expect(await dung('STOCK_DOC_DERIVED', async (trx) => { await put(trx, 'kho.nhap:kho:nk:1'); await put(trx, 'kho.nhap:MUA-B'); })).toEqual(['kho.nhap:MUA-B']);
  });
});
