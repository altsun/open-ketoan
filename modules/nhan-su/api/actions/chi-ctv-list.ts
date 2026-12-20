/** GET /api/v1/m/nhan-su/chi-ctv — bảng chi cộng tác viên, thuê ngoài (lọc kỳ, chi nhánh, trạng thái). */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: danh sách bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsChiCtv } from '../chi-ctv.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.list', title: 'Danh sách bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ period: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), status: z.enum(['draft', 'submitted', 'approved', 'posted', 'paid', 'cancelled']).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/chi-ctv' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsChiCtv(ctx, i),
});
