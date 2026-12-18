/** POST /api/v1/m/nhan-su/don-vi-bhxh — thêm / sửa đơn vị BHXH (mã không đổi sau khi lập; một chi nhánh tối đa một đơn vị). */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): đơn vị BHXH, nộp BH theo đơn vị × tháng, D02-LT (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { luuDonVi } from '../bao-hiem.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.don-vi-bhxh.save', title: 'Lưu đơn vị BHXH', tags: ['Nhân sự'],
  permission: P.dvBhSua, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    id: z.string().regex(/^\d{1,18}$/).optional(), rowVersion: z.coerce.number().int().positive().optional(),
    code: z.string().trim().regex(/^[A-Za-z0-9._-]{1,32}$/, 'Mã đơn vị chỉ gồm chữ, số, . _ -, tối đa 32 ký tự'),
    name: z.string().trim().min(1, 'Nhập tên đơn vị').max(200), province: z.string().trim().min(1, 'Nhập tỉnh / thành').max(100),
    partnerCode: z.string().trim().min(1, 'Chọn cơ quan BHXH nhận tiền').max(64), isActive: z.boolean().optional(), note: z.string().trim().max(500).optional(),
    taxAuthority: z.string().trim().max(200).optional(),
    branchCodes: z.array(z.string().trim().min(1).max(64)).max(500),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/don-vi-bhxh' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.insurance-unit', objectId: (i) => i.id ?? i.code },
  handler: async (ctx, i) => luuDonVi(ctx, i),
});
