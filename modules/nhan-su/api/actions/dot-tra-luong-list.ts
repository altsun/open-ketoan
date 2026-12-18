/** GET /api/v1/m/nhan-su/dot-tra-luong — các đợt trả lương đang dùng (ngày trả, cùng tháng / tháng sau, tạm ứng / chi lương) và số ngày nhắc. */
// [2026-12-17 11:40 AM khanhtd] PHASE-044 — G14 / NT-NS-002: danh mục vùng lương, đợt trả lương, việc cần làm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { dsDotTra } from '../viec-can-lam.js';

export default defineAction({
  id: 'nhan-su.dot-tra-luong.list', title: 'Đợt trả lương', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none',
  errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({}),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/dot-tra-luong' }, mcp: false, ai: 'deny' },
  handler: async (ctx) => dsDotTra(ctx),
});
