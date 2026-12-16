/** GET /api/v1/m/nhan-su/so-tai-khoan — yêu cầu đổi số tài khoản nhận lương (lọc trạng thái, nhân viên, chi nhánh); lịch sử đổi. */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G03 (S044-16): yêu cầu đổi số tài khoản (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { dsDoiStk } from '../so-tai-khoan.js';

export default defineAction({
  id: 'nhan-su.so-tai-khoan.list', title: 'Yêu cầu đổi số tài khoản', tags: ['Nhân sự'],
  permission: P.nvXem, effect: 'read', idempotency: 'none', errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ status: z.enum(['submitted', 'approved', 'rejected', 'cancelled']).optional(), employeeId: z.string().regex(/^\d{1,18}$/).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/so-tai-khoan' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsDoiStk(ctx, i),
});
