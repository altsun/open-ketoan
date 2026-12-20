/** GET /api/v1/m/nhan-su/bao-cao/bien-dong-luong — tổng thu nhập theo người tháng xem so với tháng trước, đánh dấu khi chênh từ ngưỡng % trở lên (mặc định 10). Không gửi kỳ = tháng hiện tại. */
// [2026-12-18 10:40 PM khanhtd] PHASE-044 — G15 / NT-NS-016: biến động lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { bienDongLuong } from '../bao-cao.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.bao-cao.bien-dong-luong', title: 'Biến động lương', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), threshold: z.coerce.number().min(1).max(100).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bao-cao/bien-dong-luong' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => bienDongLuong(ctx, i),
});
