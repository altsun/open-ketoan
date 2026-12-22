// [2026-12-22 09:05 AM Võ Hoàng] BL-28 — bộ lọc dùng chung theo vai trên máy chủ thật (UAT80): kế toán trưởng chia sẻ, người khác chỉ đọc; bộ lọc chỉ là chuỗi lọc,
//   không mang số liệu; vai khác không thấy bộ lọc của vai được chọn. Ca theo vai chạy khi lõi đang ghim có `roles` (open-silk #895) (đóng góp)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sharedViewsSaveAction } from '@bizcity/platform/core/shared-views';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx, other: TestCtx, keToan: TestCtx, chiXem: TestCtx;
const MAT_KHAU = 'Pass@12345';
const MAN = 'mua-hang.chung-tu';
/** Lõi đang ghim đã có bộ lọc theo vai (open-silk #895) chưa. */
const LOI_CO_VAI = 'roles' in (sharedViewsSaveAction.input as unknown as { shape: Record<string, unknown> }).shape;

async function nguoi(email: string, role: string): Promise<TestCtx> {
  expect((await call(ctx, 'POST', '/api/v1/users', { email, fullName: email, role, password: MAT_KHAU })).status).toBe(201);
  const r = await ctx.app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { tenantCode: ctx.tenantCode, email, password: MAT_KHAU } });
  expect(r.statusCode, r.body).toBe(200);
  return { ...ctx, token: r.json().data.token };
}
const ds = async (c: TestCtx) => {
  const r = await call(c, 'GET', `/api/v1/views/shared/${MAN}`);
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.data as { items: { name: string; search: string; roles?: string[] }[]; canWrite: boolean };
};

beforeAll(async () => {
  ctx = await setupTenant();
  other = await setupTenant();
  keToan = await nguoi('kt-bl28@ketoan.local', 'accountant');
  chiXem = await nguoi('xem-bl28@ketoan.local', 'viewer');
});
afterAll(async () => { await ctx.app.close(); await other.app.close(); });

describe('BL-28 — bộ lọc dùng chung theo vai (UAT80)', () => {
  it('UAT80 chủ đơn vị chia sẻ bộ lọc cho cả đơn vị; kế toán và người chỉ xem cùng thấy, không ghi được', async () => {
    const r = await call(ctx, 'POST', `/api/v1/views/shared/${MAN}`, { name: 'Tháng này', search: 'f.ngay.gte=2026-12-01', scope: 'tenant' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    for (const c of [keToan, chiXem]) {
      const v = await ds(c);
      expect(v.items.map((x) => x.name)).toContain('Tháng này');
      expect(v.canWrite).toBe(false);
    }
    expect((await call(keToan, 'POST', `/api/v1/views/shared/${MAN}`, { name: 'X', search: '', scope: 'tenant' })).status).toBe(403);
  });

  it('UAT80 bộ lọc dùng chung chỉ lưu cách lọc: không có dòng hay số liệu, mỗi người mở ra theo quyền của mình', async () => {
    const v = (await ds(chiXem)).items.find((x) => x.name === 'Tháng này')!;
    expect(Object.keys(v).sort()).toEqual(expect.arrayContaining(['name', 'search']));
    expect(Object.keys(v).filter((k) => !['name', 'search', 'scope', 'branchId', 'branchCode', 'roles', 'by', 'at'].includes(k))).toEqual([]);
  });

  it('UAT80 đơn vị khác không thấy bộ lọc dùng chung', async () => {
    expect((await ds(other)).items).toEqual([]);
  });

  it.skipIf(!LOI_CO_VAI)('UAT80 chia sẻ cho vai kế toán: kế toán thấy, vai khác không thấy (kể cả gọi thẳng API)', async () => {
    const r = await call(ctx, 'POST', `/api/v1/views/shared/${MAN}`, { name: 'Chờ ghi sổ', search: 'f.status.eq=cho', scope: 'tenant', roles: ['accountant'] });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect((await ds(keToan)).items.map((x) => x.name)).toContain('Chờ ghi sổ');
    expect((await ds(chiXem)).items.map((x) => x.name)).not.toContain('Chờ ghi sổ');
    expect((await ds(ctx)).items.find((x) => x.name === 'Chờ ghi sổ')?.roles).toEqual(['accountant']);
  });
});
