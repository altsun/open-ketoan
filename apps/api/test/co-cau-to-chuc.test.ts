/**
 * [2026-11-13 Nguyễn Văn Thủy] Cơ cấu tổ chức một màn (0131) (đóng góp)
 * [2026-11-20 Nguyễn Văn Thủy] Viết lại theo cây đơn vị một bảng (0173, 0174): thêm / chuyển đơn vị qua /api/v1/co-cau/units (đóng góp)
 * Nhiều công ty gốc; đơn vị nhóm hiện thành nút ở /org-units/tree; chuyển nhánh tính lại cấp + đường dẫn; lịch sử sửa ghi ai, đổi gì.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { db } from '../src/db/client.js';
import { call, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
const ok = async (method: 'GET' | 'POST' | 'PUT' | 'PATCH', url: string, body?: unknown, status = method === 'POST' ? 201 : 200) => {
  const r = await call(ctx, method, url, body);
  expect(r.status, `${method} ${url}: ${JSON.stringify(r.body)}`).toBe(status);
  return r.body.data;
};
type Line = { at: string; by: string; action: string; changes: string[] };
const history = async (type: string, code: string) => (await ok('GET', `/api/v1/co-cau/history?type=${type}&code=${encodeURIComponent(code)}`)) as Line[];
const unit = (code: string, name: string, parentCode?: string, extra: Record<string, unknown> = {}) => ok('POST', '/api/v1/co-cau/units', { code, name, parentCode: parentCode ?? '', ...extra });

beforeAll(async () => { ctx = await setupTenant(); });
afterAll(async () => { await ctx.app.close(); });

describe('Cơ cấu tổ chức một bảng đơn vị', () => {
  it('hai công ty gốc song song, đơn vị con nằm trong cây; chuyển nhánh tính lại cấp và đường dẫn', async () => {
    await unit('CTA', 'Công ty A', undefined, { levelLabel: 'Công ty' });
    await unit('CTB', 'Công ty B', undefined, { levelLabel: 'Công ty', taxCode: '0101234567' });
    await unit('CTA-CON', 'Công ty con của A', 'CTA', { levelLabel: 'Công ty' });
    await unit('CTA-MB', 'Miền Bắc', 'CTA', { levelLabel: 'Miền' });
    await unit('CTA-MB-1', 'Cửa hàng 1', 'CTA-MB', { levelLabel: 'Cửa hàng' });
    await unit('CTA-CON-1', 'Cửa hàng 2', 'CTA-CON', { levelLabel: 'Cửa hàng' });
    const nodes = (await ok('GET', '/api/v1/org-units/tree')).nodes as { code: string; kind: string; level: number; parentCode: string | null; path: string }[];
    const by = new Map(nodes.map((n) => [n.code, n]));
    expect(by.get('CTA')).toMatchObject({ kind: 'company', level: 0, parentCode: null });
    expect(by.get('CTB')).toMatchObject({ kind: 'company', level: 0, parentCode: null });
    expect(by.get('CTA-CON')).toMatchObject({ level: 1, parentCode: 'CTA' });
    expect(by.get('CTA-MB')).toMatchObject({ kind: 'unit', level: 1 });
    // Chuyển nhánh sang công ty gốc khác.
    await ok('PATCH', '/api/v1/co-cau/units/CTA-MB', { parentCode: 'CTB' });
    const cc = await ok('GET', '/api/v1/co-cau');
    const u = (cc.units as { code: string; path: string; level: number; taxUsed: string; taxFrom: string | null }[]).find((x) => x.code === 'CTA-MB-1');
    expect(u).toMatchObject({ path: 'CTB/CTA-MB/CTA-MB-1', level: 3, taxUsed: '0101234567', taxFrom: 'CTB' });
    expect(((await ok('GET', '/api/v1/org-units/tree')).nodes as { code: string; path: string }[]).find((n) => n.code === 'CTA-MB')?.path).toBe('CTB\\CTA-MB');
  });

  it('lịch sử thay đổi: đơn vị, kho — ai, đổi ô nào từ gì sang gì', async () => {
    await ok('PATCH', '/api/v1/co-cau/units/CTA-MB', { name: 'Miền Bắc mới' });
    const dv = await history('branch', 'CTA-MB');
    expect(dv.some((l) => l.changes.some((c) => c.startsWith('Tên: Miền Bắc → Miền Bắc mới')))).toBe(true);
    expect(dv[0]!.by).toBeTruthy();

    await ok('POST', '/api/v1/branches', { code: '00088', name: 'Cửa hàng 88' });
    await ok('PATCH', '/api/v1/branches/00088', { name: 'Cửa hàng 88 mới', orgUnitCode: 'CTA-MB' });
    const br = await history('branch', '00088');
    expect(br.some((l) => l.changes.some((c) => c.startsWith('Tên: Cửa hàng 88 → Cửa hàng 88 mới')))).toBe(true);
    expect(br.some((l) => l.changes.some((c) => c.includes('Thuộc cơ cấu')))).toBe(true);
    expect(((await ok('GET', '/api/v1/branches')) as { code: string }[]).find((x) => x.code === '00088')).toMatchObject({ orgUnitCode: 'CTA-MB' });

    await ok('POST', '/api/v1/warehouses', { code: 'K88', branchCode: '00088', name: 'Kho 88' });
    await ok('PATCH', '/api/v1/warehouses/K88', { name: 'Kho 88 mới' });
    expect((await history('warehouse', 'K88')).some((l) => l.changes.some((c) => c.includes('Kho 88 mới')))).toBe(true);
  });
});

// [2026-12-17 09:50 PM Nguyễn Văn Thủy] DM16-GON — dữ liệu phát sinh + xoá mục đã có chứng từ bằng mật khẩu (đóng góp)
describe('Dữ liệu phát sinh và xoá mục đã có chứng từ', () => {
  const chen = async (ref: string, branch: string) => {
    await sql`INSERT INTO business_documents (tenant_id, doc_ref, module, doc_type, doc_no, doc_date, branch_code, status_raw, status)
      VALUES ((SELECT id FROM tenants WHERE code = ${ctx.tenantCode}), ${ref}, 'mua-hang', 'purchase.order', ${ref}, '2026-12-01', ${branch}, 'draft', 'draft')`.execute(db);
  };
  it('đếm gồm cả đơn vị bên trong, Sổ chứng từ lọc cùng khoá ra cùng số', async () => {
    await unit('PSA', 'Vùng PSA'); await unit('PSA-1', 'Shop PSA 1', 'PSA');
    await chen('purchase.order:ps1', 'PSA'); await chen('purchase.order:ps2', 'PSA-1');
    const cha = await ok('GET', '/api/v1/co-cau/phat-sinh?key=u:PSA');
    expect(cha).toMatchObject({ ten: 'Vùng PSA', gomCon: 1, chungTu: [{ module: 'mua-hang', docTypes: ['purchase.order'], n: 2 }], butToan: 0, nhapXuat: 0 });
    expect((await ok('GET', '/api/v1/co-cau/phat-sinh?key=u:PSA-1')).chungTu[0].n).toBe(1);
    expect((await ok('GET', '/api/v1/business-documents?coCau=u:PSA')).items).toHaveLength(2);
    expect((await ok('GET', '/api/v1/business-documents/journey?coCau=u:PSA-1')).items).toHaveLength(1);
    expect((await call(ctx, 'GET', '/api/v1/co-cau/phat-sinh?key=u:KHONG-CO')).status).toBe(404);
  });
  it('không mật khẩu hoặc sai mật khẩu thì giữ nguyên; đúng thì mất khỏi danh mục, chứng từ còn', async () => {
    const cu = process.env.CATALOG_WIPE_PASSWORD;
    process.env.CATALOG_WIPE_PASSWORD = 'mk-thu-xoa';
    try {
      const xoa = (them: object) => call(ctx, 'POST', '/api/v1/co-cau/delete', { key: 'u:PSA', dryRun: false, ...them });
      const co = async () => ((await ok('GET', '/api/v1/co-cau')).units as { code: string }[]).filter((x) => x.code.startsWith('PSA')).length;
      expect((await xoa({})).status).toBe(409);
      expect((await xoa({ force: true })).status).toBe(403);
      expect((await xoa({ force: true, password: 'sai' })).status).toBe(403);
      expect(await co()).toBe(2);
      const r = await xoa({ force: true, password: 'mk-thu-xoa' });
      expect(r.body.data).toMatchObject({ daXoa: true, chiGo: true });
      expect(await co()).toBe(0);
      expect((await sql<{ n: string }>`SELECT count(*) AS n FROM business_documents WHERE tenant_id = (SELECT id FROM tenants WHERE code = ${ctx.tenantCode}) AND branch_code LIKE 'PSA%'`.execute(db)).rows[0]!.n).toBe('2');
    } finally { if (cu === undefined) delete process.env.CATALOG_WIPE_PASSWORD; else process.env.CATALOG_WIPE_PASSWORD = cu; }
  });
});
