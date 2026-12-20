/** POST /api/v1/m/nhan-su/chi-ctv/:id/tra-lai — trả bảng chi chờ duyệt / đã duyệt về nháp kèm lý do. */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: trả lại bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfCtv, chiTietChiCtv } from '../chi-ctv.js';
import { traLai } from '../duyet-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.tra-lai', title: 'Trả lại bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/chi-ctv/:id/tra-lai' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-run', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfCtv(tx, i.id)),
  handler: async (ctx, i) => traLai(ctx, { ...i, kind: 'contractor' }).then(() => chiTietChiCtv(ctx, i.id)),
});
