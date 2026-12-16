/**
 * POST /api/v1/m/nhan-su/bang-cong/:id/nhap — nhập ngày công từ Excel vào bảng công đang mở (ghi đè ngày đã có; ngày ngoài bảng bị từ chối).
 * Cùng luật với sửa tay ngày công (nhan-su.bang-cong.ngay). Dòng bị chặn tách riêng, dòng đúng vẫn ghi. Idempotency-Key bắt buộc.
 */
// [2026-12-16 10:27 PM khanhtd] PHASE-044 — nhập Excel: action nhập ngày công (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { branchOfTimesheet } from '../cham-cong.js';
import { nhapNgayCong, nhapRows } from '../nhap-excel.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nhap.ngay-cong', title: 'Nhập ngày công từ Excel', tags: ['Nhân sự'],
  permission: P.ccLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN'],
  input: z.object({ id: z.string().regex(/^\d{1,18}$/), dryRun: z.boolean().default(true), rows: nhapRows(5000) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/bang-cong/:id/nhap' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.timesheet', objectId: (i) => i.id },
  branchOf: async (ctx, i) => ctx.data.module((tx) => branchOfTimesheet(tx, i.id)),
  handler: async (ctx, i) => nhapNgayCong(ctx, i),
});
