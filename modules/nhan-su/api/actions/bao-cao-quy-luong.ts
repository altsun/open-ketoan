/** GET /api/v1/m/nhan-su/bao-cao/quy-luong — quỹ lương của tháng theo chi nhánh của bảng × bộ phận × nhóm chi phí: lương cố định, biến động, tổng thu nhập, phần doanh nghiệp đóng, tổng chi phí (bảng đã ghi sổ / đã chi). Không gửi kỳ = tháng hiện tại. */
// [2026-12-18 10:40 PM khanhtd] PHASE-044 — G15 / NT-NS-016: quỹ lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { quyLuong } from '../bao-cao.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.bao-cao.quy-luong', title: 'Quỹ lương', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bao-cao/quy-luong' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => quyLuong(ctx, i),
});
