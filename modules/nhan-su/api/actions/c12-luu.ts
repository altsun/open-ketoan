/** PUT /api/v1/m/nhan-su/c12 — nhập / sửa số trên thông báo C12-TS của đơn vị BHXH × kỳ (sửa thì bỏ lý do chấp nhận lệch cũ). */
// [2026-12-17 02:41 PM khanhtd] PHASE-044 — G11 / NT-NS-005: nhập số C12-TS (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { luuC12 } from '../c12.js';
import { P } from '../service.js';

const money = z.number().finite().min(0).max(1e15);

export default defineAction({
  id: 'nhan-su.c12.luu', title: 'Nhập số C12-TS', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    unitId: z.string().regex(/^\d{1,18}$/), period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    bhxh: money, bhyt: money, bhtn: money, closingDue: money.nullable().optional(), note: z.string().trim().max(500).optional(),
    rowVersion: z.number().int().positive().optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'PUT', path: '/c12' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-unit', objectId: (i) => i.unitId },
  handler: async (ctx, i) => luuC12(ctx, i),
});
