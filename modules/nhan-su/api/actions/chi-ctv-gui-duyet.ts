/** POST /api/v1/m/nhan-su/chi-ctv/:id/gui-duyet — khoá bảng chi nháp, chờ duyệt. */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: gửi duyệt bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfCtv, chiTietChiCtv } from '../chi-ctv.js';
import { guiDuyet } from '../duyet-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.gui-duyet', title: 'Gửi duyệt bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/chi-ctv/:id/gui-duyet' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-run', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfCtv(tx, i.id)),
  handler: async (ctx, i) => guiDuyet(ctx, { ...i, kind: 'contractor' }).then(() => chiTietChiCtv(ctx, i.id)),
});
