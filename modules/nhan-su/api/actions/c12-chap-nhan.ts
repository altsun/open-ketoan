/** POST /api/v1/m/nhan-su/c12/chap-nhan — kế toán trưởng / chủ đơn vị ghi lý do chấp nhận lệch C12-TS để nộp BH theo số trên bảng lương. */
// [2026-12-17 02:41 PM khanhtd] PHASE-044 — G11 / NT-NS-005: chấp nhận lệch C12-TS (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { chapNhanC12 } from '../c12.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.c12.chap-nhan', title: 'Chấp nhận lệch C12-TS', tags: ['Nhân sự'],
  permission: P.chiHuy, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    unitId: z.string().regex(/^\d{1,18}$/), period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    reason: z.string().trim().min(1).max(500), rowVersion: z.number().int().positive(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/c12/chap-nhan' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-unit', objectId: (i) => i.unitId },
  handler: async (ctx, i) => chapNhanC12(ctx, i),
});
