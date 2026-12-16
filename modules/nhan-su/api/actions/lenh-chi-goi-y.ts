/** GET /api/v1/m/nhan-su/bang-luong/:id/lenh-chi-goi-y — bảng kê gợi ý cho lệnh chi: số còn phải chi từng người, số tài khoản, kiểm chuyển khoản ở ngày chi. */
// [2026-12-16 01:56 PM khanhtd] PHASE-044 — G02 (S044-15): lệnh chi lương (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { goiYLenhChi } from '../lenh-chi.js';
import { branchOfRun } from '../bang-luong.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.lenh-chi.goi-y', title: 'Gợi ý bảng kê lệnh chi', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), payDate: z.string().trim().optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/bang-luong/:id/lenh-chi-goi-y' }, mcp: false, ai: 'deny' },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfRun(tx, i.id)),
  handler: async (ctx, i) => goiYLenhChi(ctx, i),
});
