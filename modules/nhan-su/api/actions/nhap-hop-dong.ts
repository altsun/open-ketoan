/**
 * POST /api/v1/m/nhan-su/nhap/hop-dong — nhập hợp đồng lao động, chỉ lập mới ở trạng thái Nháp (duyệt từng hợp đồng như lập tay).
 * Mỗi dòng kiểm đủ luật của form (lương tối thiểu vùng, hạn thử việc, hạn xác định thời hạn, chồng thời gian). Idempotency-Key bắt buộc.
 */
// [2026-12-16 10:27 PM khanhtd] PHASE-044 — nhập Excel: action nhập hợp đồng lao động (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nhapHopDong, nhapRows } from '../nhap-excel.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.nhap.hop-dong', title: 'Nhập hợp đồng lao động từ Excel', tags: ['Nhân sự'],
  permission: P.hdLap, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ dryRun: z.boolean().default(true), rows: nhapRows(2000) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/nhap/hop-dong' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.contract', objectId: (i) => `nhap:${i.rows.length}` },
  handler: async (ctx, i) => nhapHopDong(ctx, i),
});
