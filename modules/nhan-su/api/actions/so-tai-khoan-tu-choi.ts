/** POST /api/v1/m/nhan-su/so-tai-khoan/:id/tu-choi — từ chối yêu cầu đổi số tài khoản kèm lý do; hồ sơ giữ số cũ. */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G03 (S044-16): yêu cầu đổi số tài khoản (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { branchOfBankChange, tuChoiDoiStk } from '../so-tai-khoan.js';

export default defineAction({
  id: 'nhan-su.so-tai-khoan.tu-choi', title: 'Từ chối đổi số tài khoản', tags: ['Nhân sự'],
  permission: P.stkDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), version: z.coerce.number().int(), reason: z.string().trim().min(1, 'Nhập lý do').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/so-tai-khoan/:id/tu-choi' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.bank-change', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfBankChange(tx, i.id)),
  handler: async (ctx, i) => tuChoiDoiStk(ctx, i),
});
