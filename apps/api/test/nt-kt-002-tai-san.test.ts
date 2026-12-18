/**
 * [2026-12-17 08:30 PM kiennt] NT-KT-002 — Sổ tài sản ACC85 theo sổ cái, điều chuyển CCDC / TSCĐ, lập thẻ từ chứng từ mua điền sẵn SL / ĐVT (đóng góp)
 *   - TSCĐ điều chuyển giữa tháng: số khấu hao chia theo ngày; ACC85 lọc từng chi nhánh = đúng phần ghi sổ; thẻ hiện ở cả hai nơi.
 *   - CCDC điều chuyển giữa tháng: tháng điều chuyển vẫn phân bổ cho nơi cũ (BR-08c.1), từ tháng sau cho nơi nhận; cột Chi nhánh theo nơi chịu chi phí cuối kỳ.
 *   - Dòng phân bổ chỉ định chi nhánh: ACC85 lọc chi nhánh nhận chỉ hiện phần của nó.
 *   - Lập thẻ từ chứng từ mua (Chờ ghi tăng): ứng viên mang số lượng, đơn vị tính của dòng phiếu mua.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { call, setupTenant, type TestCtx } from './helpers.js';

let t: TestCtx;
const NCC = 'NCC-KT002';
const SKU = 'KT002-BUT';
const ack = { warnAck: { reason: 'thử NT-KT-002', codes: ['ITEM-HINT-001', 'ITEM-HINT-003'] } };

type Dong = { code: string; branchCode: string; quantity: number; unit: string; originalCost: number; opening: number; charge: number; closing: number; chargeNote: string };
const so = async (from: string, to: string, cn?: string) => {
  const r = await call(t, 'GET', `/api/v1/assets/register?from=${from}&to=${to}${cn ? `&branchCodes=${cn}` : ''}`);
  expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBe(200);
  return r.body.data as { rows: Dong[]; totals: { charge: number } };
};
const dong = (d: { rows: Dong[] }, code: string) => d.rows.find((r) => r.code === code);
const chay = async (period: string) => {
  const r = await call(t, 'POST', '/api/v1/assets/depreciation', { period });
  expect(r.status, JSON.stringify(r.body).slice(0, 500)).toBe(200);
  return (cn: string) => (r.body.data.branches as { branchCode: string; total: number }[]).find((b) => b.branchCode === cn)?.total ?? 0;
};

beforeAll(async () => {
  t = await setupTenant();
  expect((await call(t, 'POST', '/api/v1/branches', { code: 'CN02', name: 'Chi nhánh 02' })).status).toBe(201);
  await call(t, 'PUT', `/api/v1/partners/${NCC}`, { name: 'NCC thử NT-KT-002', kind: 'supplier' });
  const p = await call(t, 'PUT', `/api/v1/catalog/products/${SKU}?new=1`, { name: 'Bút bi nhiều màu', unit: 'Cái', taxInCode: 'V10', taxOutCode: 'R10', units: [{ unit: 'Cái', ratio: 1, isDefault: true, isPurchaseDefault: true }], ...ack });
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  await call(t, 'GET', '/api/v1/posting/purposes');
}, 60_000);
afterAll(async () => { await t.app.close(); });

describe('Lập thẻ từ chứng từ mua: điền sẵn số lượng, đơn vị tính', () => {
  it('phiếu mua CCDC Chờ ghi tăng 100 Cái → ứng viên và số dư chờ ghi tăng có qty 100, unit Cái, mã hàng', async () => {
    const s = await call(t, 'POST', '/api/v1/purchase/documents', { kind: 'receipt', branchCode: 'CN01', partnerCode: NCC, priceIncludesVat: false, orderDiscount: {}, outsideOrder: { reason: 'thử' },
      docDate: '2026-12-05', invoice: { no: 'KT002-01', date: '2026-12-05' }, purposeCode: 'MUA-CCDC', cachGhiTang: 'cho',
      lines: [{ lineKey: 'a', sku: SKU, name: 'Bút bi nhiều màu', unit: 'Cái', qty: 100, price: 3_000, taxCode: 'V10', lineType: 'buy' }] });
    expect(s.status, JSON.stringify(s.body)).toBe(201);
    const id = String(s.body.data.id);
    await call(t, 'POST', `/api/v1/purchase/documents/${id}/submit`, {});
    const d = await call(t, 'POST', `/api/v1/purchase/documents/${id}/approve`, {});
    expect(d.status, JSON.stringify(d.body).slice(0, 800)).toBe(200);
    const ds = (await call(t, 'GET', '/api/v1/assets/from-purchases?kind=tool')).body.data as { choGhiTang: boolean; amount: number; qty: number | null; unit: string | null; sku: string | null }[];
    const uv = ds.find((u) => u.choGhiTang);
    expect(uv).toMatchObject({ amount: 300_000, qty: 100, unit: 'Cái', sku: SKU });
    // Báo cáo Số dư chờ ghi tăng (nút Chờ ghi tăng (n) → Lập thẻ) cũng mang SL / ĐVT / tên hàng.
    const sd = (await call(t, 'GET', '/api/v1/assets/pending-increase?to=2026-12-31')).body.data as { rows: { qty: number | null; unit: string | null; productName: string | null }[] };
    expect(sd.rows[0]).toMatchObject({ qty: 100, unit: 'Cái', productName: 'Bút bi nhiều màu' });
  }, 120_000);
});

describe('Sổ tài sản ACC85 theo sổ cái', () => {
  let cnThang12: (cn: string) => number;

  it('khai thẻ: TSCĐ điều chuyển 11/12, CCDC điều chuyển 20/12, TSCĐ phân bổ 60/40; tính tháng 12', async () => {
    const tao = async (body: Record<string, unknown>) => { const r = await call(t, 'POST', '/api/v1/assets', body); expect(r.status, JSON.stringify(r.body)).toBe(201); };
    await tao({ code: 'TS01', name: 'Kệ trưng bày', kind: 'fixed_asset', branchCode: 'CN01', startDate: '2026-12-01', originalCost: 31_000_000, usefulLifeMonths: 10, assetAccount: '2118', depreciationAccount: '2141', expenseAccount: '6414' });
    await tao({ code: 'CC01', name: 'Tủ mát', kind: 'tool', branchCode: 'CN01', startDate: '2026-12-01', originalCost: 1_200_000, usefulLifeMonths: 12, depreciationAccount: '24218', expenseAccount: '64231' });
    await tao({ code: 'PB01', name: 'Biển hiệu dùng chung', kind: 'fixed_asset', branchCode: 'CN01', startDate: '2026-12-01', originalCost: 6_200_000, usefulLifeMonths: 2,
      assetAccount: '2118', depreciationAccount: '2141', expenseAccount: '6424',
      allocations: [{ percent: 60, branchCode: 'CN01', expenseAccount: '6424' }, { percent: 40, branchCode: 'CN02', expenseAccount: '6414' }] });
    expect((await call(t, 'POST', '/api/v1/assets/TS01/events', { kind: 'transfer', date: '2026-12-11', docNo: 'DC-TS01', toBranchCode: 'CN02' })).status).toBe(201);
    expect((await call(t, 'POST', '/api/v1/assets/CC01/events', { kind: 'transfer', date: '2026-12-20', docNo: 'DC-CC01', toBranchCode: 'CN02' })).status).toBe(201);
    cnThang12 = await chay('2026-12');
    // TS01: 10/31 ngày CN01, 21/31 ngày CN02; CC01: cả tháng 12 ở CN01; PB01: 60/40.
    expect(cnThang12('CN01')).toBe(1_000_000 + 100_000 + 1_860_000);
    expect(cnThang12('CN02')).toBe(2_100_000 + 1_240_000);
  });

  it('không lọc: Chi nhánh = nơi chịu chi phí cuối kỳ (CCDC tháng 12 vẫn CN01), trích = toàn bộ', async () => {
    const d = await so('2026-12-01', '2026-12-31');
    expect(dong(d, 'TS01')).toMatchObject({ branchCode: 'CN02', charge: 3_100_000, originalCost: 31_000_000, closing: 3_100_000 });
    expect(dong(d, 'CC01')).toMatchObject({ branchCode: 'CN01', charge: 100_000 });
    expect(d.totals.charge).toBe(cnThang12('CN01') + cnThang12('CN02'));
  });

  it('lọc từng chi nhánh: Trích trong kỳ = đúng phần ghi sổ; thẻ điều chuyển hiện ở cả hai nơi', async () => {
    const cn1 = await so('2026-12-01', '2026-12-31', 'CN01');
    const cn2 = await so('2026-12-01', '2026-12-31', 'CN02');
    expect(cn1.totals.charge).toBe(cnThang12('CN01'));
    expect(cn2.totals.charge).toBe(cnThang12('CN02'));
    // TS01 đã sang CN02: ở CN01 chỉ phần trích 10 ngày, không nguyên giá / luỹ kế.
    expect(dong(cn1, 'TS01')).toMatchObject({ branchCode: 'CN02', charge: 1_000_000, originalCost: 0, closing: 0, quantity: 0 });
    expect(dong(cn1, 'TS01')!.chargeNote).toContain('Đã điều chuyển sang CN02');
    expect(dong(cn2, 'TS01')).toMatchObject({ branchCode: 'CN02', charge: 2_100_000, originalCost: 31_000_000, closing: 3_100_000, quantity: 1 });
    expect(dong(cn2, 'TS01')!.chargeNote).toContain('CN01');
    // CCDC tháng điều chuyển chưa sang CN02.
    expect(dong(cn1, 'CC01')).toMatchObject({ charge: 100_000, originalCost: 1_200_000 });
    expect(dong(cn2, 'CC01')).toBeUndefined();
    // Dòng phân bổ chỉ định CN02: CN02 thấy 40%.
    expect(dong(cn1, 'PB01')).toMatchObject({ charge: 1_860_000, originalCost: 6_200_000 });
    expect(dong(cn2, 'PB01')).toMatchObject({ charge: 1_240_000, originalCost: 0 });
  });

  it('CCDC tháng sau: phân bổ cho nơi nhận; cả kỳ 12–01 mỗi nơi phần của mình', async () => {
    const cnThang1 = await chay('2027-01');
    expect(cnThang1('CN02')).toBe(3_100_000 + 100_000 + 1_240_000);
    const thang1 = await so('2027-01-01', '2027-01-31', 'CN02');
    expect(dong(thang1, 'CC01')).toMatchObject({ branchCode: 'CN02', charge: 100_000, originalCost: 1_200_000, closing: 200_000 });
    expect(thang1.totals.charge).toBe(cnThang1('CN02'));
    const caKy1 = await so('2026-12-01', '2027-01-31', 'CN01');
    expect(dong(caKy1, 'CC01')).toMatchObject({ branchCode: 'CN02', charge: 100_000, originalCost: 0 });
    expect(caKy1.totals.charge).toBe(cnThang12('CN01') + cnThang1('CN01'));
  });
});
