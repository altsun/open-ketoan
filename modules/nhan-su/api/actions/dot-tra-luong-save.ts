/** POST /api/v1/m/nhan-su/dot-tra-luong — lưu cả danh sách đợt trả lương (tối đa 4; rỗng = không nhắc trả lương). Chỉ để nhắc hạn, không tự chi. */
// [2026-12-17 11:40 AM khanhtd] PHASE-044 — G14 / NT-NS-002: danh mục vùng lương, đợt trả lương, việc cần làm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { luuDotTra } from '../viec-can-lam.js';

const round = z.object({
  seq: z.coerce.number().int().min(1).max(4), label: z.string().trim().min(1, 'Nhập tên đợt').max(100),
  payDay: z.coerce.number().int(), monthOffset: z.union([z.literal(0), z.literal(1)]), kind: z.enum(['advance', 'salary']),
});

export default defineAction({
  id: 'nhan-su.dot-tra-luong.save', title: 'Lưu đợt trả lương', tags: ['Nhân sự'],
  permission: P.cdSua, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ rounds: z.array(round).max(4) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/dot-tra-luong' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pay-rounds', objectId: () => 'pay-rounds' },
  handler: async (ctx, i) => luuDotTra(ctx, i),
});
