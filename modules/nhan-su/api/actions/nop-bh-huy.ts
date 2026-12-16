/** POST /api/v1/m/nhan-su/nop-bh/:id/huy — huỷ phiếu nộp BH gộp (huỷ mọi chứng từ chi nhánh trong sổ), giữ bản ghi. */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): đơn vị BHXH, nộp BH theo đơn vị × tháng, D02-LT (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { huyNopBh } from '../bao-hiem.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nop-bh.huy', title: 'Huỷ phiếu nộp BH', tags: ['Nhân sự'],
  permission: P.chiHuy, effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'PERIOD_LOCKED'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/nop-bh/:id/huy' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-remit', objectId: (i) => i.id },
  handler: async (ctx, i) => huyNopBh(ctx, i),
});
