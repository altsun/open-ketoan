/** GET /api/v1/m/nhan-su/vung-luong — danh mục vùng lương doanh nghiệp tự khai (mã, tên, vùng pháp lý I–IV, số hồ sơ đang gắn). */
// [2026-12-17 11:40 AM khanhtd] PHASE-044 — G14 / NT-NS-002: danh mục vùng lương, đợt trả lương, việc cần làm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { dsVung } from '../viec-can-lam.js';

export default defineAction({
  id: 'nhan-su.vung-luong.list', title: 'Danh mục vùng lương', tags: ['Nhân sự'],
  permission: P.nvXem, effect: 'read', idempotency: 'none',
  errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({}),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/vung-luong' }, mcp: false, ai: 'deny' },
  handler: async (ctx) => dsVung(ctx),
});
