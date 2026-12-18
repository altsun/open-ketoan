/** GET /api/v1/m/nhan-su/chi-ctv/:id — bảng chi kèm dòng và danh sách cộng tác viên có thể thêm. */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: xem bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfCtv, chiTietChiCtv } from '../chi-ctv.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.get', title: 'Xem bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/chi-ctv/:id' }, mcp: false, ai: 'deny' },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfCtv(tx, i.id)),
  handler: async (ctx, i) => chiTietChiCtv(ctx, i.id),
});
