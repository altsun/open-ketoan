/** GET /api/v1/m/nhan-su/thue-tncn/to-khai — số chỉ tiêu 05/KK-TNCN của quý (mặc định quý hiện tại) tính từ bảng lương / đợt thưởng đã ghi sổ, kiểm trước khi nộp, hạn nộp, các lần đã nộp. */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): tờ khai 05/KK-TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { xemToKhai } from '../to-khai.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-tncn.xem', title: 'Xem tờ khai 05/KK-TNCN', tags: ['Nhân sự'],
  permission: P.tncnXem, effect: 'read', idempotency: 'none', errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ period: z.string().trim().max(10).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/thue-tncn/to-khai' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => xemToKhai(ctx, i),
});
