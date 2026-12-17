/** GET /api/v1/m/nhan-su/bao-cao/nguoi-phu-thuoc — danh sách người phụ thuộc: đang giảm trừ, sắp hết hạn trong N tháng, đã hết, chưa tới tháng; chưa có MST, MST trùng. */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: danh sách người phụ thuộc (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsNguoiPhuThuoc } from '../bao-cao.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.bao-cao.nguoi-phu-thuoc', title: 'Danh sách người phụ thuộc', tags: ['Nhân sự'],
  permission: P.tncnXem, effect: 'read', idempotency: 'none', errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    within: z.coerce.number().int().min(0).max(24).optional(),
    branchCodes: z.string().max(2000).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bao-cao/nguoi-phu-thuoc' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsNguoiPhuThuoc(ctx, i),
});
