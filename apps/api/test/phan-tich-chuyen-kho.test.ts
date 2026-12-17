// [2026-12-17 11:00 PM Nguyễn Văn Thủy] KHO13 — test phân tích chuyển kho + lịch chuyển kho (đóng góp)
/**
 * Kho tổng 09000 có 50 lon SUA9. Cửa hàng 09001 max 20 tồn 0; 09002 max 10 tồn 8; 09003 chưa khai max.
 *  - Cần chuyển 20 + 2; mức thiếu hết hàng / thiếu ít; cửa hàng chưa khai max không vào bảng.
 *  - Phiếu nháp 12 lon cho 09001: cần chuyển còn 8, kho xuất còn 38, có 1 phiếu nháp, hôm nay tính là đã lập.
 *    Huỷ phiếu nháp thì trở lại 20.
 *  - Duyệt xuất (chờ nhận): vẫn trừ phần đang về, không trừ hai lần.
 *  - Lịch: lưu từng phần giữ cửa hàng khác, bỏ hết thứ = bỏ lịch, lưu công thức MH18 không mất lịch, giờ ngược bị chặn.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_FORMULA } from '@bizcity/mua-hang-domain';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
const goi = async (method: 'GET' | 'POST' | 'PUT', url: string, body?: unknown) => {
  const r = await call(ctx, method, url, body);
  expect(r.status, `${method} ${url}: ${JSON.stringify(r.body).slice(0, 400)}`).toBeLessThan(300);
  return r.body.data;
};
const homNay = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const thu = new Date(`${homNay}T00:00:00Z`).getUTCDay() || 7;
const xem = (shop = '') => goi('GET', `/api/v1/stock/transfer-analysis?branchCode=09000${shop && `&shopCode=${shop}`}`);
const phieu = (qty: number, mode: 'draft' | 'ship') => goi('POST', '/api/v1/kho/transfers', { docDate: homNay, fromBranchCode: '09000', toBranchCode: '09001', mode, lines: [{ lineKey: 'a', sku: 'SUA9', name: 'Sữa 9', unit: 'Lon', qty }] });
const L = (o: Record<string, unknown>) => ({ thu: [], tuGio: '', denGio: '', phuTrach: '', soXe: '', ghiChu: '', ...o });

beforeAll(async () => {
  ctx = await setupTenant();
  for (const [code, name] of [['09000', 'Kho tổng'], ['09001', 'Một'], ['09002', 'Hai'], ['09003', 'Ba']]) {
    await goi('POST', '/api/v1/branches', { code, name });
    await goi('POST', '/api/v1/warehouses', { code: `K${code}`, branchCode: code, name: `Kho ${name}`, isDefault: true });
  }
  await goi('PUT', '/api/v1/catalog/products/SUA9?new=true', { name: 'Sữa 9', unit: 'Lon', taxInCode: 'V08', units: [{ unit: 'Lon', ratio: 1, isDefault: true }] });
  const nhap = (docNo: string, branchCode: string, qty: number) => goi('POST', '/api/v1/documents', { docType: 'purchase', docKey: docNo, branchCode, docNo, docDate: homNay, partner: { code: 'NCC9', name: 'NCC' },
    lines: [{ lineKey: 'l1', sku: 'SUA9', name: 'Sữa 9', unit: 'Lon', qty, amountBeforeTax: qty * 1000, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: qty * 1000, tax: 0, total: qty * 1000 } });
  await nhap('NM-PT1', '09000', 50); await nhap('NM-PT2', '09002', 8);
  await goi('PUT', '/api/v1/stock/hierarchy', { items: [{ code: '09000', level: 'branch' }, ...['09001', '09002', '09003'].map((code) => ({ code, level: 'shop', parentCode: '09000' }))] });
  await goi('PUT', '/api/v1/stock/levels', { items: [{ branchCode: '09001', sku: 'SUA9', max: 20 }, { branchCode: '09002', sku: 'SUA9', max: 10 }] });
}, 60_000);
afterAll(async () => { await ctx.app.close(); });

describe('KHO13 — phân tích chuyển kho', () => {
  it('cần chuyển = max − tồn; mức thiếu; cửa hàng chưa khai max đếm riêng', async () => {
    const d = await xem();
    expect(d.cuaHang).toMatchObject([{ code: '09001', thieu: 1, het: 1, can: 20, dat: 0 }, { code: '09002', thieu: 1, het: 0, it: 1, can: 2, dat: 80 }]);
    expect([d.can, d.khoCo, d.chuaKhaiMax, d.lines.length]).toEqual([22, 22, 1, 0]);
    expect((await xem('09001')).lines).toMatchObject([{ sku: 'SUA9', max: 20, ton: 0, can: 20, capDuoc: 20, khoTon: 50, muc: 'het' }]);
  });

  it('phiếu nháp trừ khỏi số cần và tồn kho xuất; huỷ nháp thì trở lại', async () => {
    const p = await phieu(12, 'draft');
    const d = await xem('09001');
    expect(d.lines).toMatchObject([{ nhap: 12, can: 8, khoTon: 38 }]);
    expect(d.phieu).toMatchObject([{ docNo: p.docNo, shopCode: '09001', status: 'draft', sl: 12 }]);
    expect(d.lich.map((l: { daLap: boolean }) => l.daLap)).toEqual([true, false, false]);
    await goi('POST', `/api/v1/kho/transfers/${p.id}/cancel`, { reason: 'Lập nhầm' });
    const s = await xem('09001');
    expect([s.lines[0].can, s.phieu.length, s.lich[0].daLap]).toEqual([20, 0, false]);
  });

  it('đã duyệt xuất, chờ nhận: tính là đang về, không trừ hai lần', async () => {
    await phieu(5, 'ship');
    const d = await xem('09001');
    expect(d.lines).toMatchObject([{ nhap: 0, dangVe: 5, can: 15, khoTon: 45 }]);
    expect(d.phieu).toMatchObject([{ status: 'shipped' }]);
  });

  it('lịch chuyển kho: lưu từng phần, bỏ lịch, không mất khi lưu công thức đặt hàng; chặn dữ liệu sai', async () => {
    const luu = (items: unknown[]) => goi('PUT', '/api/v1/stock/transfer-schedules', { branchCode: '09000', items });
    const lich = async () => Object.fromEntries((await xem()).lich.map((l: { code: string; lich: { thu: number[] } | null }) => [l.code, l.lich?.thu ?? null]));
    await luu([{ shopCode: '09001', lich: L({ thu: [thu, thu], tuGio: '08:00', denGio: '10:00', phuTrach: 'Anh Tài' }) }, { shopCode: '09002', lich: L({ thu: [5, 2] }) }]);
    expect(await lich()).toEqual({ '09001': [thu], '09002': [2, 5], '09003': null });
    expect((await goi('GET', '/api/v1/stock/formulas/09000')).saved).toBe(false);
    await goi('PUT', '/api/v1/stock/formulas/09000', DEFAULT_FORMULA);
    expect((await goi('GET', '/api/v1/stock/formulas/09000')).saved).toBe(true);
    await luu([{ shopCode: '09002', lich: L({}) }]);
    const d = await xem();
    expect(d.lich[0].lich).toMatchObject({ tuGio: '08:00', denGio: '10:00', phuTrach: 'Anh Tài' });
    expect(await lich()).toEqual({ '09001': [thu], '09002': null, '09003': null });
    for (const body of [{ shopCode: '09001', lich: L({ thu: [1], tuGio: '10:00', denGio: '08:00' }) }, { shopCode: '09001', lich: L({ thu: [8] }) }, { shopCode: 'CN01', lich: L({ thu: [1] }) }]) {
      expect((await call(ctx, 'PUT', '/api/v1/stock/transfer-schedules', { branchCode: '09000', items: [body] })).status).toBe(400);
    }
  });

  it('kho tổng không có cửa hàng / không phải kho tổng / kho xuất lạ → báo lỗi rõ', async () => {
    expect((await call(ctx, 'GET', '/api/v1/stock/transfer-analysis?branchCode=09001')).status).toBe(400);
    expect((await call(ctx, 'GET', '/api/v1/stock/transfer-analysis?branchCode=09000&fromWarehouse=LA')).status).toBe(400);
  });
});
