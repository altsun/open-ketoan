/** POST /api/v1/m/nhan-su/thue-tncn/chung-tu/:id/huy — huỷ chứng từ khấu trừ (lý do bắt buộc); số không tái dùng. */
// [2026-12-18 08:45 AM khanhtd] PHASE-044 — G16 / NT-NS-008: chứng từ khấu trừ thuế TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { huyChungTu } from '../chung-tu-kt.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chung-tu-kt.huy', title: 'Huỷ chứng từ khấu trừ thuế TNCN', tags: ['Nhân sự'],
  permission: P.tncnLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.number().int().positive(), reason: z.string().trim().min(1, 'Ghi lý do huỷ chứng từ').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/chung-tu/:id/huy' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pit-certificate', objectId: (i) => i.id },
  handler: async (ctx, i) => huyChungTu(ctx, i),
});
