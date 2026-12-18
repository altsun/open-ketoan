/** GET /api/v1/m/nhan-su/bao-cao/chi-phi-nhan-su — chi phí nhân sự (bảng lương, thưởng, nghỉ việc đã ghi sổ) so với doanh thu thuần đọc từ sổ, theo chi nhánh của tháng. Không gửi kỳ = tháng hiện tại. */
// [2026-12-18 09:58 AM khanhtd] PHASE-044 — G24 / NT-NS-010: báo cáo tỉ lệ chi phí nhân sự / doanh thu (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { chiPhiNhanSu } from '../bao-cao.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.bao-cao.chi-phi-nhan-su', title: 'Chi phí nhân sự / doanh thu', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['FORBIDDEN', 'VALIDATION_ERROR', 'NOT_FOUND'],
  input: z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bao-cao/chi-phi-nhan-su' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => chiPhiNhanSu(ctx, i),
});
