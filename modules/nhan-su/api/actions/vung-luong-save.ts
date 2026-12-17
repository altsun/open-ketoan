/** POST /api/v1/m/nhan-su/vung-luong — thêm / sửa mục vùng lương (mã không đổi sau khi lập; sửa vùng pháp lý → hồ sơ gắn mục đổi theo). */
// [2026-12-17 11:40 AM khanhtd] PHASE-044 — G14 / NT-NS-002: danh mục vùng lương, đợt trả lương, việc cần làm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { luuVung } from '../viec-can-lam.js';

export default defineAction({
  id: 'nhan-su.vung-luong.save', title: 'Lưu vùng lương', tags: ['Nhân sự'],
  permission: P.cdSua, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    id: z.string().regex(/^\d{1,18}$/).optional(), rowVersion: z.coerce.number().int().positive().optional(),
    code: z.string().trim().regex(/^[A-Za-z0-9._-]{1,32}$/, 'Mã vùng chỉ gồm chữ, số, . _ -, tối đa 32 ký tự'),
    name: z.string().trim().min(1, 'Nhập tên vùng').max(200), legalRegion: z.coerce.number().int(),
    isActive: z.boolean().optional(), note: z.string().trim().max(500).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/vung-luong' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.wage-zone', objectId: (i) => i.id ?? i.code },
  handler: async (ctx, i) => luuVung(ctx, i),
});
