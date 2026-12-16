/** GET /api/v1/m/nhan-su/lenh-chi/:id — lệnh chi lương kèm bảng kê. */
// [2026-12-16 01:56 PM khanhtd] PHASE-044 — G02 (S044-15): lệnh chi lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { xemLenhChi } from '../lenh-chi.js';
import { branchOfOrder } from '../store-lenh-chi.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.lenh-chi.xem', title: 'Xem lệnh chi lương', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/lenh-chi/:id' }, mcp: false, ai: 'deny' },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfOrder(tx, i.id)),
  handler: async (ctx, i) => xemLenhChi(ctx, i.id),
});
