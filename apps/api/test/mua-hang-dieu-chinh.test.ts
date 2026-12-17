/**
 * [2026-11-15 Nguyễn Văn Thủy] Sửa phiếu mua đã ghi sổ (đóng góp)
 * [2026-12-12 Nguyễn Văn Thủy] ĐỔI theo luồng mới: bỏ 'Lập điều chỉnh' — sửa phiếu đã ghi sổ = Bỏ ghi sổ (đảo bút toán + kho,
 *   phiếu về nháp) → sửa → Ghi sổ lại (cùng chứng từ kế toán). /adjust giữ đường dẫn cũ, nay chạy đúng như Bỏ ghi sổ (đóng góp)
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let t: TestCtx;
let tenantId: string;
type Doc = { id: string; docNo: string; status: string; ledger?: string; lines: { qty: number }[]; links: { eventId: string; docKey: string }[]; boGhiSo?: { reason: string; ban: { lines: { qty: number }[] } }[] };
const body = (qty: number, extra: Record<string, unknown> = {}) => ({
  kind: 'receipt', outsideOrder: { reason: 'Phép thử: điều chỉnh' }, docDate: '2026-10-08', branchCode: 'CN-NA', partnerCode: 'NCC-DIEUCHINH', priceIncludesVat: false, orderDiscount: {},
  lines: [{ lineKey: 'a', sku: '110154028', name: 'Anlene Gold 5X hương vani 400g', unit: 'Lon', qty, price: 250000, taxCode: 'V08', lineType: 'buy', lotNo: 'L1', expDate: '2028-01-01' }], ...extra,
});
const get = async (id: string) => { const x = (await call(t, 'GET', `/api/v1/purchase/documents/${id}`)).body.data as Doc & { doc?: Doc }; return x.doc ?? x; };
const approve = async (id: string) => { const r = await call(t, 'POST', `/api/v1/purchase/documents/${id}/approve`); expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBe(200); return r.body.data as Doc; };
/** Số đang có hiệu lực trên sổ của một chứng từ kế toán (gốc + đảo âm + mới) và số bút toán đảo. */
async function ledger(eventId: string) {
  const r = await sql<{ debit: string; is_reversal: boolean }>`
    SELECT SUM(l.debit) AS debit, e.is_reversal FROM ledger_entries e JOIN ledger_lines l ON l.entry_id = e.id
     WHERE e.tenant_id = ${tenantId} AND e.event_id = ${eventId} AND e.status IN ('posted', 'reversed') GROUP BY e.id, e.is_reversal`.execute(db);
  const rows = r.rows.map((x) => ({ debit: Number(x.debit), rev: x.is_reversal }));
  return { net: rows.reduce((s, x) => s + x.debit, 0), reversals: rows.filter((x) => x.rev).length };
}

beforeAll(async () => {
  t = await setupTenant();
  tenantId = (await db.selectFrom('tenants').select('id').where('code', '=', t.tenantCode).executeTakeFirstOrThrow()).id;
  expect((await call(t, 'POST', '/api/v1/purchase/demo/seed', { password: 'Thuy!@#' })).status).toBe(200);
  await call(t, 'PUT', '/api/v1/partners/NCC-DIEUCHINH', { name: 'NCC điều chỉnh', kind: 'supplier' });
}, 60_000);
afterAll(async () => { await t.app.close(); });

// [2026-12-17 Nguyễn Văn Thủy] DIEUCHINH — luật 16/12: không Bỏ ghi sổ; sửa phiếu đã ghi sổ = Lập điều chỉnh (phiếu mới, số mới), ghi sổ thì phiếu
//   trước đảo âm hết (Đã được điều chỉnh); chỉ phiếu cuối có hiệu lực trên sổ, tồn, doanh số thưởng (đóng góp)
const lapDc = async (id: string, reason: string) => { const s = await call(t, 'POST', `/api/v1/purchase/documents/${id}/adjust`, { reason });
  expect(s.status, JSON.stringify(s.body).slice(0, 400)).toBe(200); return s.body.data as Doc; };
const suaDc = async (id: string, b: Record<string, unknown>) => { const cur = await get(id);
  const p = await call(t, 'PUT', `/api/v1/purchase/documents/${id}`, { ...b, adjustOf: (cur as Doc & { adjustOf?: unknown }).adjustOf });
  expect(p.status, JSON.stringify(p.body).slice(0, 400)).toBe(200); };

describe('Phiếu mua đã ghi sổ — Lập điều chỉnh (phiếu mới), phiếu cũ đảo', () => {
  it('Bỏ ghi bị chặn; Lập điều chỉnh: phiếu mới nháp, sổ bản cũ còn nguyên tới khi ghi sổ phiếu mới; ghi sổ → bản cũ đảo về 0, phiếu mới = 12 lon', async () => {
    const d = await approve(((await call(t, 'POST', '/api/v1/purchase/documents', body(10))).body.data as Doc).id);
    const ev = d.links[0]!.eventId;
    const before = await ledger(ev);
    expect(before.net).toBeGreaterThan(0);
    expect((await call(t, 'POST', `/api/v1/purchase/documents/${d.id}/unapprove`, { reason: 'thử' })).status).toBe(409);

    const dc = await lapDc(d.id, 'NCC giao thêm 2 lon theo biên bản');
    expect([dc.status, dc.docNo === d.docNo]).toEqual(['draft', false]);
    expect((await ledger(ev)).net).toBe(before.net); // nháp điều chỉnh chưa đụng sổ
    await suaDc(dc.id, body(12));
    const done = await approve(dc.id);
    expect(done.links[0]!.eventId).not.toBe(ev);
    const cu = await ledger(ev);
    expect([cu.net, cu.reversals > 0]).toEqual([0, true]); // bút toán cũ + đảo âm
    expect((await ledger(done.links[0]!.eventId)).net).toBeCloseTo(before.net * 1.2, 0);
    const goc = await get(d.id) as Doc & { adjustedBy?: { docNo: string; reason?: string } };
    expect([goc.status, goc.adjustedBy?.docNo]).toEqual(['cancelled', done.docNo]);
    expect((await get(done.id) as Doc & { adjustOf?: { id: string; reason: string } }).adjustOf).toMatchObject({ id: d.id, reason: 'NCC giao thêm 2 lon theo biên bản' });
  });

  it('nhập nhầm: Huỷ phiếu đã ghi sổ (đảo bút toán), sổ không còn gì', async () => {
    const d = await approve(((await call(t, 'POST', '/api/v1/purchase/documents', body(5, { docDate: '2026-10-09' }))).body.data as Doc).id);
    const ev = d.links[0]!.eventId;
    const c = await call(t, 'POST', `/api/v1/purchase/documents/${d.id}/cancel`, { reason: 'Nhập nhầm' });
    expect(c.status, JSON.stringify(c.body).slice(0, 400)).toBe(200);
    expect((c.body.data as Doc).status).toBe('cancelled');
    expect((await ledger(ev)).net).toBe(0);
  });

  it('đơn đặt hàng không ghi sổ', async () => {
    const o = (await call(t, 'POST', '/api/v1/purchase/documents', { ...body(3), kind: 'order', outsideOrder: undefined })).body.data as Doc;
    const a = await call(t, 'POST', `/api/v1/purchase/documents/${o.id}/approve`);
    expect(a.status, JSON.stringify(a.body).slice(0, 300)).toBe(200);
    const list = (await call(t, 'GET', '/api/v1/purchase/documents?kind=order')).body.data as Doc[] | { docs: Doc[] };
    const rows = Array.isArray(list) ? list : list.docs;
    expect(rows.find((x) => x.id === o.id)?.ledger).toBe('none');
  });

  it('doanh số thưởng chỉ tính phiếu cuối: nháp điều chỉnh chưa đổi doanh số; ghi sổ điều chỉnh 10 → 12 lon thì doanh số tính theo 12, phiếu cũ không cộng thêm', async () => {
    await call(t, 'PUT', '/api/v1/partners/NCC-DC-THUONG', { name: 'NCC điều chỉnh thưởng', kind: 'supplier' });
    const pol = await call(t, 'POST', '/api/v1/purchase/policies', { code: 'DC-THUONG', kind: 'period_rebate', name: 'Thưởng tháng thử', scope: { partnerCode: 'NCC-DC-THUONG' }, rule: { period: 'month', tiers: [{ from: 1000000, pct: 2 }] }, validFrom: '2026-10-01', isActive: true });
    expect(pol.status, JSON.stringify(pol.body).slice(0, 300)).toBeLessThan(300);
    const d = await approve(((await call(t, 'POST', '/api/v1/purchase/documents', body(10, { partnerCode: 'NCC-DC-THUONG', docDate: '2026-10-10' }))).body.data as Doc).id);
    const xem = async () => (await call(t, 'POST', '/api/v1/purchase/rebates/preview', { policyCode: 'DC-THUONG', period: '2026-10' })).body.data as { base: number };
    const truoc = await xem();
    expect(truoc.base).toBeGreaterThan(0);
    const dc = await lapDc(d.id, 'Sửa SL theo biên bản');
    expect((await xem()).base).toBe(truoc.base);
    await suaDc(dc.id, body(12, { partnerCode: 'NCC-DC-THUONG', docDate: '2026-10-10' }));
    await approve(dc.id);
    expect((await xem()).base).toBeCloseTo(truoc.base * 1.2, 0);
  });
});
