/** POST /api/v1/m/nhan-su/thue-tncn/chung-tu — lập chứng từ khấu trừ thuế TNCN cho một người × năm × khoảng tháng (cấp số ngay); có replacesId = lập thay thế. */
// [2026-12-18 08:45 AM khanhtd] PHASE-044 — G16 / NT-NS-008: chứng từ khấu trừ thuế TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { lapChungTu } from '../chung-tu-kt.js';
import { P } from '../service.js';

const id = z.string().regex(/^\d{1,18}$/);
const month = z.number().int().min(1, 'Tháng từ 1 đến 12').max(12, 'Tháng từ 1 đến 12');

export default defineAction({
  id: 'nhan-su.chung-tu-kt.lap', title: 'Lập chứng từ khấu trừ thuế TNCN', tags: ['Nhân sự'],
  permission: P.tncnLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ employeeId: id, year: z.number().int().min(2000).max(2100), fromMonth: month, toMonth: month, replacesId: id.optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/chung-tu' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.employee', objectId: (i) => i.employeeId },
  handler: async (ctx, i) => lapChungTu(ctx, i),
});
