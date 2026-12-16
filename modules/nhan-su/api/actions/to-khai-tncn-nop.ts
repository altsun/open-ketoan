/** POST /api/v1/m/nhan-su/thue-tncn/to-khai — ghi nhận đã nộp tờ khai 05/KK-TNCN của quý (lần đầu hoặc bổ sung), lưu bản chụp số chỉ tiêu; từ đó bảng trong quý không bỏ ghi sổ được. */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): tờ khai 05/KK-TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nopToKhai } from '../to-khai.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-tncn.nop', title: 'Ghi nhận đã nộp tờ khai 05/KK-TNCN', tags: ['Nhân sự'],
  permission: P.tncnDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'FORBIDDEN'],
  input: z.object({
    period: z.string().trim().regex(/^\d{4}-Q[1-4]$/, 'Kỳ là quý YYYY-Q1…Q4'),
    submittedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Nhập ngày nộp'),
    note: z.string().max(500).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/to-khai' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pit-declaration', objectId: (i) => i.period },
  handler: async (ctx, i) => nopToKhai(ctx, i),
});
