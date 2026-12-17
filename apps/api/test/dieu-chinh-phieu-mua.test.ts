// [2026-12-17 Nguyễn Văn Thủy] DIEUCHINH — luật 16/12: chứng từ mua đã ghi sổ KHÔNG bỏ ghi sổ. Sửa = Lập điều chỉnh (phiếu mới, số mới,
//   tham chiếu phiếu trước); ghi sổ phiếu điều chỉnh thì phiếu trước bị đảo bút toán âm + đảo tồn, thành "Đã được điều chỉnh".
//   Điều chỉnh bao nhiêu lần thì tồn / công nợ / sổ cái cũng chỉ còn phiếu cuối (đóng góp)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx, khaiKho } from './helpers.js';

let t: TestCtx;
let tid = '';
const NCC = 'NCC-BGS';
const SKU = 'BGS1';
const body = (qty: number, docDate = '2026-11-10') => ({
  kind: 'receipt', outsideOrder: { reason: 'Phép thử bỏ ghi sổ' }, docDate, branchCode: 'CN01', partnerCode: NCC, priceIncludesVat: false, orderDiscount: {},
  lines: [{ lineKey: 'a', sku: SKU, name: 'Hàng thử', unit: 'Thùng', qty, price: 480_000, taxCode: 'V08', lineType: 'buy' }],
});
const ton = async () => Number((await sql<{ q: string }>`SELECT coalesce(sum(qty),0)::text AS q FROM inventory_movements WHERE tenant_id = ${tid} AND sku = ${SKU}`.execute(db)).rows[0]!.q);
const tonTheoNgay = async () => (await sql<{ d: string; q: string }>`SELECT to_char(doc_date,'YYYY-MM-DD') AS d, sum(qty)::int::text AS q FROM inventory_movements WHERE tenant_id = ${tid} AND sku = ${SKU} GROUP BY 1 HAVING sum(qty) <> 0 ORDER BY 1`.execute(db)).rows;

beforeAll(async () => {
  t = await setupTenant();
  await khaiKho(t);
  tid = (await db.selectFrom('tenants').select('id').where('code', '=', t.tenantCode).executeTakeFirstOrThrow()).id;
  await call(t, 'PUT', `/api/v1/partners/${NCC}`, { name: 'NCC bỏ ghi sổ', kind: 'supplier' });
  await call(t, 'PUT', `/api/v1/catalog/products/${SKU}?new=true`, { name: 'Hàng thử', unit: 'Hộp', taxInCode: 'V08', units: [{ unit: 'Hộp', ratio: 1, isDefault: true }, { unit: 'Thùng', ratio: 48, isPurchaseDefault: true }] });
}, 90_000);
afterAll(async () => { await t.app.close(); });

const lapDieuChinh = async (id: string, reason: string) => { const r = await call(t, 'POST', `/api/v1/purchase/documents/${id}/adjust`, { reason });
  expect(r.status, JSON.stringify(r.body).slice(0, 400)).toBe(200); return r.body.data as { id: string; docNo: string; status: string; adjustOf?: { id: string } }; };
const sua = async (id: string, b: Record<string, unknown>) => { const cur = (await call(t, 'GET', `/api/v1/purchase/documents/${id}`)).body.data.doc;
  const r = await call(t, 'PUT', `/api/v1/purchase/documents/${id}`, { ...cur, ...b, status: 'draft' }); expect(r.status, JSON.stringify(r.body).slice(0, 400)).toBe(200); };
const ghiSo = async (id: string) => { const r = await call(t, 'POST', `/api/v1/purchase/documents/${id}/approve`, {}); expect(r.status, JSON.stringify(r.body).slice(0, 600)).toBe(200); return r.body.data; };
const xem = async (id: string) => (await call(t, 'GET', `/api/v1/purchase/documents/${id}`)).body.data.doc;
/** Tổng Nợ − Có trên sổ cái của các chứng từ kế toán sinh từ một phiếu mua (theo số chứng từ). */
const soCaiCua = async (docNo: string) => (await sql<{ k: string; v: string }>`SELECT l.account_code AS k, sum(l.debit - l.credit)::numeric(18,0)::text AS v
  FROM ledger_lines l JOIN ledger_entries e ON e.id = l.entry_id JOIN accounting_events a ON a.id = e.event_id
  WHERE l.tenant_id = ${tid} AND a.doc_no LIKE ${docNo + '%'} GROUP BY 1 HAVING sum(l.debit - l.credit) <> 0 ORDER BY 1`.execute(db)).rows;
const congNo = async () => (await call(t, 'GET', `/api/v1/debt-items?partnerCode=${NCC}&status=all`)).body.data as { docNo: string; amount: number; remaining: number }[];

describe('Điều chỉnh phiếu nhập mua (không bỏ ghi sổ)', () => {
  it('ghi sổ 5 thùng → Bỏ ghi bị chặn → Lập điều chỉnh 6 thùng (ngày mới) → điều chỉnh lần 2 thành 7 thùng: phiếu cũ đảo hết, chỉ phiếu cuối tính tồn / công nợ / sổ cái', async () => {
    const r = await call(t, 'POST', '/api/v1/purchase/documents', body(5));
    expect(r.status, JSON.stringify(r.body).slice(0, 400)).toBe(201);
    const p1 = await ghiSo(r.body.data.id);
    expect(await ton()).toBe(240);
    const bo = await call(t, 'POST', `/api/v1/purchase/documents/${p1.id}/unapprove`, {});
    expect(bo.status).toBe(409);
    expect(bo.body.error.message).toMatch(/Lập điều chỉnh/);

    const d1 = await lapDieuChinh(p1.id, 'NCC giao thêm 1 thùng');
    expect([d1.status, d1.docNo === p1.docNo]).toEqual(['draft', false]);
    expect(await ton()).toBe(240); // nháp điều chỉnh chưa đụng sổ
    await sua(d1.id, { lines: body(6).lines, docDate: '2026-11-12' });
    const p2 = await ghiSo(d1.id);
    expect(await ton()).toBe(288);
    expect(await tonTheoNgay()).toEqual([{ d: '2026-11-12', q: '288' }]);
    const cu1 = await xem(p1.id);
    expect([cu1.status, cu1.adjustedBy?.docNo]).toEqual(['cancelled', p2.docNo]);
    expect(await soCaiCua(p1.docNo)).toEqual([]); // bút toán cũ + bút toán đảo âm = 0

    const d2 = await lapDieuChinh(p2.id, 'Kiểm lại thực nhận 7 thùng');
    await sua(d2.id, { lines: body(7).lines, docDate: '2026-11-12' });
    const p3 = await ghiSo(d2.id);
    expect(await ton()).toBe(336);
    expect(await tonTheoNgay()).toEqual([{ d: '2026-11-12', q: '336' }]);
    for (const [cu, sau] of [[p1, p2], [p2, p3]] as const) {
      const x = await xem(cu.id);
      expect([x.docNo, x.status, x.adjustedBy?.docNo]).toEqual([cu.docNo, 'cancelled', sau.docNo]);
      expect(await soCaiCua(cu.docNo)).toEqual([]);
    }
    // phiếu cuối mang tham chiếu phiếu trước + phiếu gốc
    expect((await xem(p3.id)).adjustOf).toMatchObject({ id: p2.id, rootId: p1.id });
    // công nợ: phiếu cũ không còn treo; chỉ phiếu cuối = 7 × 480.000 × 1,08
    const no = await congNo();
    expect(no.filter((x) => [p1.docNo, p2.docNo].includes(x.docNo)).every((x) => x.remaining === 0)).toBe(true);
    expect(no.filter((x) => x.docNo === p3.docNo).map((x) => x.remaining)).toEqual([3_628_800]);
    // điều chỉnh phiếu đã được điều chỉnh bị chặn — phải điều chỉnh phiếu cuối
    expect((await call(t, 'POST', `/api/v1/purchase/documents/${p1.id}/adjust`, { reason: 'thử điều chỉnh phiếu cũ' })).status).toBeGreaterThanOrEqual(400);
  });

  it('điều chỉnh giảm SL sau khi hàng đã xuất → tồn sau khi ghi (không tính phiếu đang bị điều chỉnh) báo âm, vẫn ghi sổ được', async () => {
    const r = await call(t, 'POST', '/api/v1/purchase/documents', { ...body(10, '2026-11-20') });
    const goc = await ghiSo(r.body.data.id);
    // Hàng đã bán 576 hộp ngày 25/11 (dòng xuất kho giả lập cùng kho của phiếu nhập)
    const mv = (await sql<{ event_id: string; branch_id: string; warehouse_code: string }>`SELECT event_id::text, branch_id::text, warehouse_code FROM inventory_movements WHERE tenant_id = ${tid} AND sku = ${SKU} LIMIT 1`.execute(db)).rows[0]!;
    await sql`INSERT INTO inventory_movements (tenant_id, event_id, branch_id, doc_type, doc_date, line_no, kind, sku, unit, warehouse_code, qty)
      VALUES (${tid}, ${mv.event_id}, ${mv.branch_id}, 'sale', '2026-11-25', 1, 'sale', ${SKU}, 'Hộp', ${mv.warehouse_code}, -576)`.execute(db);
    const truoc = await ton();
    expect(truoc).toBe(336 + 480 - 576);
    const d = await lapDieuChinh(goc.id, 'NCC xuất HĐ thay thế, thực giao 2 thùng');
    await sua(d.id, { lines: body(2, '2026-11-20').lines, docDate: '2026-11-20' });
    const ts = await call<{ data: { rows: { sku: string; truoc: number; phieu: number; sau: number; thapNhat: number; ngayThapNhat: string; am: boolean }[] } }>(t, 'POST', '/api/v1/purchase/ton-sau-ghi', await xem(d.id));
    expect(ts.status, JSON.stringify(ts.body).slice(0, 400)).toBe(200);
    // không kể phiếu gốc (sẽ bị đảo): 336 − 576 = −240; phiếu điều chỉnh +96 → −144, thấp nhất từ 20/11 là −144 ngày 25/11
    expect(ts.body.data.rows[0]).toMatchObject({ sku: SKU, truoc: -240, phieu: 96, sau: -144, thapNhat: -144, ngayThapNhat: '2026-11-25', am: true });
    await ghiSo(d.id);
    expect(await ton()).toBe(-144);
  });
  it('cảnh báo vượt hạn mức / ngoài đơn không còn chặn Ghi sổ (bỏ duyệt ngoại lệ)', async () => {
    await call(t, 'PUT', `/api/v1/partners/${NCC}`, { name: 'NCC bỏ ghi sổ', kind: 'supplier', creditLimit: 1000 });
    const r = await call(t, 'POST', '/api/v1/purchase/documents', body(1, '2026-11-26'));
    const ap = await call(t, 'POST', `/api/v1/purchase/documents/${r.body.data.id}/approve`, {});
    expect(ap.status, JSON.stringify(ap.body).slice(0, 600)).toBe(200);
  });
});
