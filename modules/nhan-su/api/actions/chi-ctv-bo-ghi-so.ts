/** POST /api/v1/m/nhan-su/chi-ctv/:id/bo-ghi-so — đảo chứng từ của bảng chi, đưa về nháp (chưa có phiếu chi / nộp). */
// [2026-12-18 12:09 PM khanhtd] PHASE-044 — G21 / NT-NS-011: bỏ ghi sổ bảng chi cộng tác viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfCtv, chiTietChiCtv } from '../chi-ctv.js';
import { boGhiSo } from '../duyet-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.chi-ctv.bo-ghi-so', title: 'Bỏ ghi sổ bảng chi cộng tác viên', tags: ['Nhân sự'],
  permission: P.blBoDuyet, effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'PERIOD_LOCKED'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/chi-ctv/:id/bo-ghi-so' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.payroll-run', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfCtv(tx, i.id)),
  handler: async (ctx, i) => boGhiSo(ctx, { ...i, kind: 'contractor' }).then(() => chiTietChiCtv(ctx, i.id)),
});
