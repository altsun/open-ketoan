/** GET /api/v1/m/nhan-su/thue-tncn/chung-tu — chứng từ khấu trừ thuế TNCN đã cấp trong năm (mặc định năm nay), kèm đánh dấu lệch với số hiện tại. */
// [2026-12-18 08:45 AM khanhtd] PHASE-044 — G16 / NT-NS-008: chứng từ khấu trừ thuế TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsChungTu } from '../chung-tu-kt.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chung-tu-kt.list', title: 'Danh sách chứng từ khấu trừ thuế TNCN', tags: ['Nhân sự'],
  permission: P.tncnXem, effect: 'read', idempotency: 'none', errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/thue-tncn/chung-tu' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsChungTu(ctx, i),
});
