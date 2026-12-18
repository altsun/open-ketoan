/** GET /api/v1/m/nhan-su/thue-tncn/to-khai/doi-chieu-3335 — đối chiếu thuế TNCN theo quý: khấu trừ trên bảng · đã khai · đã nộp · sổ tài khoản người xem nhập. */
// [2026-12-18 08:23 AM khanhtd] PHASE-044 — G10 / NT-NS-007: đối chiếu 3335 (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { doiChieu3335 } from '../to-khai.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-tncn.doi-chieu', title: 'Đối chiếu 3335 với tờ khai và số đã nộp', tags: ['Nhân sự'],
  permission: P.tncnXem, effect: 'read', idempotency: 'none', errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ period: z.string().trim().max(10).optional(), account: z.string().regex(/^\d{1,10}$/, 'Số tài khoản chỉ gồm chữ số').optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/thue-tncn/to-khai/doi-chieu-3335' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => doiChieu3335(ctx, i),
});
