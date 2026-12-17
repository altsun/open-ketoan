/** GET /api/v1/m/nhan-su/lenh-chi — danh sách lệnh chi lương (lọc kỳ, trạng thái, bảng lương, chi nhánh). */
// [2026-12-16 01:56 PM khanhtd] PHASE-044 — G02 (S044-15): lệnh chi lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsLenhChi } from '../lenh-chi.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.lenh-chi.list', title: 'Lệnh chi lương', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), status: z.enum(['draft', 'submitted', 'approved', 'transferred', 'bounced', 'cancelled']).optional(), runId: z.string().regex(/^\d{1,18}$/).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/lenh-chi' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsLenhChi(ctx, i),
});
