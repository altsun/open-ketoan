/** POST /api/v1/m/phieu-ban/docs/:id/einvoice — bấm Phát hành hoá đơn điện tử của phiếu bán đã ghi sổ (kèm người mua sửa lúc phát hành) (sự kiện phieu-ban.einvoice.requested sang website). */
// [2026-12-17 10:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P3: nút Phát hành hoá đơn ở BH10 (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { nguoiMuaInput } from '../domain/nguoi-mua.js';
import { yeuCauPhatHanh } from '../hoa-don.js';

export default defineAction({
  id: 'phieu-ban.doc.einvoice-issue', title: 'Phát hành hoá đơn điện tử phiếu bán (gửi website)', tags: ['Phiếu bán nhập tay'],
  permission: 'phieu-ban:write', effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND'],
  // buyer: người mua sửa lúc bấm Phát hành (vắng = giữ người mua đã lưu trên phiếu).
  input: z.object({ id: z.string().trim().min(1).max(64), buyer: nguoiMuaInput }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/docs/:id/einvoice' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'phieu-ban.doc', objectId: (input) => input.id },
  handler: async (ctx, { id, buyer }) => yeuCauPhatHanh(ctx, id, buyer),
});
