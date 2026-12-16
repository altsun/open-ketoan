/** GET /api/v1/m/nhan-su/nop-bh/:id — phiếu nộp BH gộp kèm dòng quỹ × chi nhánh. */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): đơn vị BHXH, nộp BH theo đơn vị × tháng, D02-LT (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { xemNopBh } from '../bao-hiem.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nop-bh.xem', title: 'Xem phiếu nộp BH', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/nop-bh/:id' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => xemNopBh(ctx, i.id),
});
