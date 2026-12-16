/** GET /api/v1/m/nhan-su/don-vi-bhxh — đơn vị BHXH (mã đơn vị, tỉnh, cơ quan nhận, chi nhánh) và chi nhánh chưa thuộc đơn vị nào. */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): đơn vị BHXH, nộp BH theo đơn vị × tháng, D02-LT (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsDonVi } from '../bao-hiem.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.don-vi-bhxh.list', title: 'Đơn vị BHXH', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({}),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/don-vi-bhxh' }, mcp: false, ai: 'deny' },
  handler: async (ctx) => dsDonVi(ctx),
});
