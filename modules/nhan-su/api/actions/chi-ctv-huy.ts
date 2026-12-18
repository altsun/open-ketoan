/** POST /api/v1/m/nhan-su/chi-ctv/:id/huy — huỷ bảng chi nháp (lý do bắt buộc). */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: huỷ bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfCtv } from '../chi-ctv.js';
import { huyBangLuong } from '../bang-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.huy', title: 'Huỷ bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blHuy, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/chi-ctv/:id/huy' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-run', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfCtv(tx, i.id)),
  handler: async (ctx, i) => huyBangLuong(ctx, { ...i, kind: 'contractor' }),
});
