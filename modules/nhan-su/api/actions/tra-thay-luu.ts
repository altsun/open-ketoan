/** POST /api/v1/m/nhan-su/tra-thay — thêm / sửa (có id) một dòng trợ cấp BHXH trả thay lương; bảng lương tháng của kỳ trả đã ghi sổ thì chặn. */
// [2026-12-17 03:06 PM khanhtd] PHASE-044 — G12 / NT-NS-006: lưu trợ cấp BHXH trả thay (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { P } from '../service.js';
import { luuTraThay } from '../tra-thay.js';

const id = z.string().regex(/^\d{1,18}$/);

export default defineAction({
  id: 'nhan-su.tra-thay.luu', title: 'Lưu trợ cấp BHXH trả thay lương', tags: ['Nhân sự'],
  permission: P.chiLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({
    id: id.optional(), employeeId: id, kind: z.enum(['sickness', 'maternity', 'recovery']),
    decisionNo: z.string().trim().min(1, 'Nhập số quyết định / danh sách BHXH duyệt').max(64),
    decisionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày quyết định dạng YYYY-MM-DD'),
    days: z.number().finite().min(0).max(999).nullable().optional(),
    amount: z.number().finite().positive('Số tiền phải lớn hơn 0').max(1e12),
    payPeriod: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ trả dạng YYYY-MM'),
    note: z.string().trim().max(500).optional(), rowVersion: z.number().int().positive().optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/tra-thay' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.employee', objectId: (i) => i.employeeId },
  handler: async (ctx, i) => luuTraThay(ctx, i),
});
