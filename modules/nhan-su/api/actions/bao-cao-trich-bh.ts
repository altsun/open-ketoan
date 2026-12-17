/** GET /api/v1/m/nhan-su/bao-cao/trich-bh — bảng trích bảo hiểm của tháng: lương đóng, phần người lao động, phần doanh nghiệp, đoàn phí theo nhân viên (bảng lương đã ghi sổ). Không gửi kỳ = tháng hiện tại. */
// [2026-12-17 09:30 AM khanhtd] PHASE-044 — G15: bảng trích bảo hiểm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { bangTrichBh } from '../bao-cao.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.bao-cao.trich-bh', title: 'Bảng trích bảo hiểm', tags: ['Nhân sự'],
  permission: P.blXem, effect: 'read', idempotency: 'none', errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bao-cao/trich-bh' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => bangTrichBh(ctx, i),
});
