/** POST /api/v1/m/nhan-su/nop-bh — một phiếu nộp gộp BHXH + BHYT + BHTN của đơn vị BHXH × kỳ (mỗi chi nhánh một chứng từ trong sổ). */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): đơn vị BHXH, nộp BH theo đơn vị × tháng, D02-LT (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nopBhDonVi } from '../bao-hiem.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nop-bh.nop', title: 'Nộp BH theo đơn vị', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'PERIOD_LOCKED'],
  input: z.object({ unitId: z.string().regex(/^\d{1,18}$/), period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), payDate: z.string().trim(), method: z.enum(['bank', 'cash']).optional(), note: z.string().trim().max(500).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/nop-bh' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-unit', objectId: (i) => i.unitId },
  handler: async (ctx, i) => nopBhDonVi(ctx, i),
});
