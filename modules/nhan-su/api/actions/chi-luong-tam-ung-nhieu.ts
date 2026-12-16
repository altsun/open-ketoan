/** POST /api/v1/m/nhan-su/tam-ung-nhieu — bảng tạm ứng nhiều người của một chi nhánh, cùng kỳ, cùng ngày chi; một dòng sai thì không lập phiếu nào. */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G07 (S044-20): tạm ứng nhiều người (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { chiTamUngNhieu } from '../chi-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-luong.tam-ung-nhieu', title: 'Chi tạm ứng lương nhiều người', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'PERIOD_LOCKED'],
  input: z.object({
    branchCode: z.string().trim().min(1).max(32), period: z.string().trim(), payDate: z.string().trim(),
    method: z.enum(['bank', 'cash']).optional(), reasonCode: z.string().trim().min(1).max(32).optional(), note: z.string().trim().max(500).optional(),
    items: z.array(z.object({ employeeId: z.string().regex(/^\d{1,18}$/), amount: z.coerce.number().finite().positive().max(1e13) })).min(1).max(500),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/tam-ung-nhieu' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payment', objectId: (i) => `${i.branchCode}:${i.period}` },
  branchOf: async (_ctx, i) => i.branchCode,
  handler: async (ctx, i) => chiTamUngNhieu(ctx, i),
});
