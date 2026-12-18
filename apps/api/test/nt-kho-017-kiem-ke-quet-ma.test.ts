/**
 * [2026-12-17 09:30 PM kiennt] NT-KHO-017 — ô quét / tra mã trên biên bản kiểm kê (đóng góp)
 *   GET /api/v1/kho/kiem-ke/tra-ma?q= : khớp đúng tuyệt đối mã hàng → mã vạch ("a/b") → mã hàng NCC (bảng giá NCC, mã đã ghép);
 *   không khớp tuyệt đối → gợi ý theo mã / tên không dấu (đủ mọi từ); một mã trỏ nhiều mặt hàng → exact nhiều dòng để chọn.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let t: TestCtx;
const ack = { warnAck: { reason: 'thử NT-KHO-017', codes: ['ITEM-HINT-001', 'ITEM-HINT-003'] } };
type Hang = { sku: string; name: string; unit: string; via: string };
const tra = async (q: string) => {
  const r = await call(t, 'GET', `/api/v1/kho/kiem-ke/tra-ma?q=${encodeURIComponent(q)}`);
  expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBe(200);
  return r.body.data as { exact: Hang[]; goiY: Hang[] };
};

beforeAll(async () => {
  t = await setupTenant();
  const sp = async (sku: string, name: string, unit: string, barcode = '') => {
    const r = await call(t, 'PUT', `/api/v1/catalog/products/${sku}?new=1`, { name, unit, barcode, taxInCode: 'V10', taxOutCode: 'R10', units: [{ unit, ratio: 1, isDefault: true, isPurchaseDefault: true }], ...ack });
    expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBe(200);
  };
  await sp('KK17-SUA', 'Sữa tươi 180ml', 'Hộp', '8930001/8930002');
  await sp('KK17-BQ', 'Bánh quy bơ', 'Gói');
  await sp('KK17-NS', 'Nước suối', 'Chai', '8930003');
  await sp('KK17-NS2', 'Nước suối lớn', 'Chai', '8930003');
  const tenant = await db.selectFrom('tenants').select('id').where('code', '=', t.tenantCode).executeTakeFirstOrThrow();
  await db.insertInto('supplier_products').values({ tenant_id: tenant.id, partner_code: 'NCC-A', sku: 'KK17-BQ', unit: 'Gói', ncc_sku: 'A-BQ01' } as never).execute();
  await db.insertInto('supplier_item_aliases').values({ tenant_id: tenant.id, partner_code: 'NCC-B', ncc_sku: 'b-sua-9', ncc_name: 'Sua tuoi', ncc_unit: 'Thùng', sku: 'KK17-SUA', unit: 'Hộp' } as never).execute();
}, 60_000);
afterAll(async () => { await t.app.close(); });

describe('Ô quét biên bản kiểm kê — tra mã', () => {
  it('mã vạch (một trong các mã "a/b") → đúng một mặt hàng, không kèm gợi ý', async () => {
    const d = await tra('8930002');
    expect(d.exact).toEqual([{ sku: 'KK17-SUA', name: 'Sữa tươi 180ml', unit: 'Hộp', via: 'barcode' }]);
    expect(d.goiY).toEqual([]);
  });

  it('mã hàng, không phân biệt hoa thường', async () => {
    expect((await tra('kk17-bq')).exact).toEqual([expect.objectContaining({ sku: 'KK17-BQ', via: 'sku', unit: 'Gói' })]);
  });

  it('mã hàng NCC: bảng giá NCC và mã đã ghép từ hoá đơn → mã mình, ĐVT theo mặt hàng', async () => {
    expect((await tra('A-BQ01')).exact).toEqual([expect.objectContaining({ sku: 'KK17-BQ', via: 'ncc', unit: 'Gói' })]);
    expect((await tra('B-SUA-9')).exact).toEqual([expect.objectContaining({ sku: 'KK17-SUA', via: 'ncc', unit: 'Hộp' })]);
  });

  it('một mã vạch trỏ hai mặt hàng → exact hai dòng để chọn', async () => {
    expect((await tra('8930003')).exact.map((h) => h.sku)).toEqual(['KK17-NS', 'KK17-NS2']);
  });

  it('gõ tên không dấu nhiều từ → gợi ý; mã lạ → rỗng', async () => {
    const d = await tra('sua tuoi');
    expect(d.exact).toEqual([]);
    expect(d.goiY.map((h) => h.sku)).toEqual(['KK17-SUA']);
    expect((await tra('nuoc')).goiY.map((h) => h.sku)).toEqual(['KK17-NS', 'KK17-NS2']);
    expect(await tra('KHONG-CO-MA-NAY')).toEqual({ exact: [], goiY: [] });
  });

  it('ký tự đặc biệt của LIKE không làm khớp bừa', async () => {
    expect((await tra('%')).goiY).toEqual([]);
    expect((await tra('_')).goiY).toEqual([]);
  });
});
