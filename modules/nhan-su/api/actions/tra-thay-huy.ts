/** POST /api/v1/m/nhan-su/tra-thay/:id/huy — huỷ dòng trợ cấp chưa ghi sổ (có lý do, không xoá). */
// [2026-12-17 03:06 PM khanhtd] PHASE-044 — G12 / NT-NS-006: huỷ trợ cấp BHXH trả thay (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { branchOfBenefit } from '../store-tt.js';
import { huyTraThay } from '../tra-thay.js';

export default defineAction({
  id: 'nhan-su.tra-thay.huy', title: 'Huỷ trợ cấp BHXH trả thay lương', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    id: z.string().regex(/^\d{1,18}$/), rowVersion: z.number().int().positive(), reason: z.string().trim().min(1, 'Ghi lý do huỷ').max(300),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/tra-thay/:id/huy' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-benefit', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfBenefit(tx, i.id)),
  handler: async (ctx, i) => huyTraThay(ctx, i),
});
