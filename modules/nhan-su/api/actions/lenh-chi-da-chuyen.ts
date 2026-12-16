/** POST /api/v1/m/nhan-su/lenh-chi/:id/da-chuyen — lệnh đã duyệt hai cấp: ngân hàng đã chuyển → ghi sổ từng dòng (phiếu chi lương), bảng chi đủ thì "đã chi lương". */
// [2026-12-16 01:56 PM khanhtd] PHASE-044 — G02 (S044-15): lệnh chi lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { daChuyenLenhChi } from '../lenh-chi.js';
import { branchOfOrder } from '../store-lenh-chi.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.lenh-chi.da-chuyen', title: 'Ghi đã chuyển lệnh chi lương', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'PERIOD_LOCKED'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/lenh-chi/:id/da-chuyen' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-order', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfOrder(tx, i.id)),
  handler: async (ctx, i) => daChuyenLenhChi(ctx, i),
});
