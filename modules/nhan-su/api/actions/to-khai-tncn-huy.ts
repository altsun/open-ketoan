/** POST /api/v1/m/nhan-su/thue-tncn/to-khai/:id/huy — huỷ ghi nhận nộp nhầm (chỉ lần nộp mới nhất của quý), giữ bản ghi kèm lý do. */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): tờ khai 05/KK-TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { huyToKhai } from '../to-khai.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-tncn.huy', title: 'Huỷ ghi nhận nộp tờ khai 05/KK-TNCN', tags: ['Nhân sự'],
  permission: P.tncnDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/to-khai/:id/huy' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pit-declaration', objectId: (i) => i.id },
  handler: async (ctx, i) => huyToKhai(ctx, i),
});
