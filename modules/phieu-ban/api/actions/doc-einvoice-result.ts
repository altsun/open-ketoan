/** POST /api/v1/m/phieu-ban/docs/:id/einvoice-result — website báo kết quả phát hành hoá đơn của phiếu bán (quyền phieu-ban:einvoice-result — khoá cài đặt website, phạm vi documents:write). */
// [2026-12-17 10:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P3: website báo kết quả phát hành (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { ghiKetQuaPhatHanh } from '../hoa-don.js';

export default defineAction({
  id: 'phieu-ban.doc.einvoice-result', title: 'Website báo kết quả phát hành hoá đơn phiếu bán', tags: ['Phiếu bán nhập tay'],
  permission: 'phieu-ban:einvoice-result', effect: 'write', sideEffects: ['documents'], idempotency: 'natural',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'NOT_FOUND'],
  input: z.object({
    id: z.string().trim().min(1).max(64), version: z.number().int().positive(), ok: z.boolean(),
    invoiceNo: z.string().trim().max(64).optional(), serial: z.string().trim().max(32).optional(), lookupCode: z.string().trim().max(128).optional(),
    message: z.string().trim().max(1000).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/docs/:id/einvoice-result' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'phieu-ban.doc', objectId: (input) => input.id },
  handler: async (ctx, i) => ghiKetQuaPhatHanh(ctx, i),
});
