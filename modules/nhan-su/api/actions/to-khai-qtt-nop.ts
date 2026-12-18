/** POST /api/v1/m/nhan-su/thue-tncn/quyet-toan-qtt — ghi nhận đã nộp tờ khai 05/QTT-TNCN của năm (lần đầu hoặc bổ sung); từ đó bảng có kỳ trong năm không bỏ ghi sổ được. */
// [2026-12-18 09:02 PM khanhtd] PHASE-044 — G18 / NT-NS-012: tờ khai 05/QTT-TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nopQtt } from '../to-khai-qtt.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-qtt.nop', title: 'Ghi nhận đã nộp tờ khai 05/QTT-TNCN', tags: ['Nhân sự'],
  permission: P.tncnDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'FORBIDDEN'],
  input: z.object({
    year: z.coerce.number().int().min(2000).max(2100),
    submittedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Nhập ngày nộp'),
    note: z.string().max(500).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/quyet-toan-qtt' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pit-declaration', objectId: (i) => String(i.year) },
  handler: async (ctx, i) => nopQtt(ctx, i),
});
