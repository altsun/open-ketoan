/** POST /api/v1/m/phieu-ban/docs/:id/cancel — huỷ phiếu: nháp → Đã huỷ (nháp giao từ đơn: xoá, trả số đã giao cho đơn); đã ghi sổ → đảo chứng từ trong sổ rồi Đã huỷ. */
// [2026-12-16 11:30 PM Nguyễn Văn Thủy] DIEUCHINH — Huỷ thay bỏ duyệt / xoá (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { huyPhieu } from '../service.js';
import { deleteSaleDraft } from '../order-service.js';
import { getDoc } from '../store.js';

export default defineAction({
  id: 'phieu-ban.doc.cancel', title: 'Huỷ phiếu bán / trả nhập tay (đã ghi sổ: đảo bút toán, giữ phiếu trạng thái Đã huỷ)', tags: ['Phiếu bán nhập tay'],
  permission: 'phieu-ban:write', effect: 'write', sideEffects: ['documents', 'ledger'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND', 'PERIOD_LOCKED'],
  input: z.object({ id: z.string().trim().min(1).max(64), reason: z.string().trim().max(500).default('') }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/docs/:id/cancel' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'phieu-ban.doc', objectId: (input) => input.id },
  handler: async (ctx, { id, reason }) => {
    const d = await ctx.data.module(async (tx) => getDoc(tx, id));
    // Nháp giao từ đơn đặt hàng chưa từng vào sổ: xoá như trước để đơn nhận lại số đã giao.
    if (d.status === 'draft' && d.body.order && !(d.body as { adjustOf?: unknown }).adjustOf) return { ...(await deleteSaleDraft(ctx, id)), status: 'cancelled' };
    return huyPhieu(ctx, id, reason);
  },
});
