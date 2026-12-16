/**
 * POST /api/v1/m/nhan-su/nhap/nguoi-phu-thuoc — nhập người phụ thuộc (giảm trừ gia cảnh) cho nhân viên đã có hồ sơ.
 * Trùng CCCD / MST / họ tên (khi không có giấy tờ) với người đã khai → thay; không thì thêm. Lưu qua hàm lưu hồ sơ (cùng luật như form).
 * Idempotency-Key bắt buộc.
 */
// [2026-12-16 10:27 PM khanhtd] PHASE-044 — nhập Excel: action nhập người phụ thuộc (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nhapNguoiPhuThuoc, nhapRows } from '../nhap-excel.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nhap.nguoi-phu-thuoc', title: 'Nhập người phụ thuộc từ Excel', tags: ['Nhân sự'],
  permission: P.nvSua, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ dryRun: z.boolean().default(true), rows: nhapRows(2000) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/nhap/nguoi-phu-thuoc' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.employee', objectId: (i) => `nhap-npt:${i.rows.length}` },
  handler: async (ctx, i) => nhapNguoiPhuThuoc(ctx, i),
});
