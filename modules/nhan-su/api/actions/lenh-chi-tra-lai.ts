/** POST /api/v1/m/nhan-su/lenh-chi/:id/tra-lai — trả lệnh chi về người lập (bắt buộc lý do), xoá các cấp đã duyệt. */
// [2026-12-16 01:56 PM khanhtd] PHASE-044 — G02 (S044-15): lệnh chi lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { traLaiLenhChi } from '../lenh-chi.js';
import { branchOfOrder } from '../store-lenh-chi.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.lenh-chi.tra-lai', title: 'Trả lại lệnh chi lương', tags: ['Nhân sự'],
  permission: P.lcDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1).max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/lenh-chi/:id/tra-lai' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-order', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfOrder(tx, i.id)),
  handler: async (ctx, i) => traLaiLenhChi(ctx, i),
});
