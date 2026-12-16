/** GET /api/v1/m/phieu-ban/docs/:id/lich-su-dieu-chinh — chuỗi phiếu gốc → các phiếu điều chỉnh (trạng thái, phiếu trước / sau, lý do). */
// [2026-12-16 11:30 PM Nguyễn Văn Thủy] DIEUCHINH — lịch sử điều chỉnh phiếu bán (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { lichSuDieuChinhBan } from '../dieu-chinh.js';

export default defineAction({
  id: 'phieu-ban.doc.adjust-history', title: 'Lịch sử điều chỉnh phiếu bán / trả nhập tay', tags: ['Phiếu bán nhập tay'],
  permission: 'phieu-ban:read', effect: 'read', idempotency: 'none', errors: ['NOT_FOUND'],
  input: z.object({ id: z.string().trim().min(1).max(64) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/docs/:id/lich-su-dieu-chinh' }, mcp: false, ai: 'read' },
  handler: async (ctx, { id }) => ctx.data.module(async (tx) => lichSuDieuChinhBan(tx, id)),
});
