/** GET /api/v1/m/nhan-su/tra-thay — trợ cấp ốm đau / thai sản BHXH trả thay lương theo kỳ trả (mặc định tháng này), trong phạm vi chi nhánh. */
// [2026-12-17 03:06 PM khanhtd] PHASE-044 — G12 / NT-NS-006: danh sách trợ cấp BHXH trả thay (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { dsTraThay } from '../tra-thay.js';

export default defineAction({
  id: 'nhan-su.tra-thay.list', title: 'Trợ cấp BHXH trả thay lương', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({
    period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), branchCode: z.string().trim().max(64).optional(),
    all: z.preprocess((v) => v === 'true' || v === true, z.boolean()).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/tra-thay' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsTraThay(ctx, i),
});
