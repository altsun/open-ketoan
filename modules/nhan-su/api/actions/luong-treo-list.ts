/** GET /api/v1/m/nhan-su/luong-treo — lương treo: lệnh chi bị ngân hàng trả về mà bảng lương chưa chi lại xong, từng người, số ngày treo. */
// [2026-12-17 01:59 PM khanhtd] PHASE-044 — G13 / NT-NS-004: danh sách lương treo (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { dsLuongTreo } from '../luong-treo.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.luong-treo.list', title: 'Lương treo (ngân hàng trả về)', tags: ['Nhân sự'],
  permission: P.chiXem, effect: 'read', idempotency: 'none',
  errors: ['FORBIDDEN', 'VALIDATION_ERROR'],
  input: z.object({ branchCodes: z.string().max(2000).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/luong-treo' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => dsLuongTreo(ctx, i),
});
