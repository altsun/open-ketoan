/**
 * POST /api/v1/m/nhan-su/nhap/nhan-vien — nhập hồ sơ nhân viên từ Excel. Mã đã có → cập nhật các ô có giá trị (giữ người phụ thuộc);
 * chưa có → thêm mới (mã phải có ở DM04 — màn thêm trước khi ghi). dryRun = kiểm từng dòng bằng hàm lưu thật rồi cuộn lại.
 * Mỗi dòng một savepoint: dòng sai không làm hỏng dòng khác. Idempotency-Key bắt buộc.
 */
// [2026-12-16 10:27 PM khanhtd] PHASE-044 — nhập Excel: action nhập hồ sơ nhân viên (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nhapNhanVien, nhapRows } from '../nhap-excel.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nhap.nhan-vien', title: 'Nhập hồ sơ nhân viên từ Excel', tags: ['Nhân sự'],
  permission: P.nvLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ dryRun: z.boolean().default(true), mode: z.enum(['create', 'update', 'both']).default('both'), rows: nhapRows(2000) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/nhap/nhan-vien' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.employee', objectId: (i) => `nhap:${i.rows.length}` },
  handler: async (ctx, i) => nhapNhanVien(ctx, i),
});
