/**
 * POST /api/v1/m/phieu-ban/docs/loyalty-quote — màn BH10 hỏi trước điểm của khách cho phiếu đang lập: hạng, điểm dùng được, phần thưởng chọn được,
 * điểm cần cho phần đã chọn, voucher đổi điểm giảm bao nhiêu, điểm dự kiến tích. Không ghi gì (Ghi / Duyệt hỏi lại như cũ).
 */
// [2026-12-17 11:00 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P4: màn BH10 chọn đổi điểm (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { hoiDiem } from '../diem.js';

export default defineAction({
  id: 'phieu-ban.doc.loyalty-quote', title: 'Hỏi trước điểm thành viên cho phiếu bán đang lập', tags: ['Phiếu bán nhập tay'],
  permission: 'phieu-ban:read', effect: 'read', idempotency: 'none',
  input: z.object({
    id: z.string().trim().max(64).optional(), branchCode: z.string().trim().min(1).max(32), partnerCode: z.string().trim().max(64).optional(),
    total: z.number().finite().min(0), items: z.array(z.object({ sku: z.string().trim().min(1).max(64), qty: z.number().finite() })).max(500).default([]),
    redeem: z.array(z.string().trim().min(1).max(120)).max(50).default([]), voucher: z.string().trim().max(64).optional(),
  }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/docs/loyalty-quote' }, mcp: false, ai: 'read' },
  handler: async (ctx, i) => {
    if (i.redeem.length && !i.partnerCode) return { enabled: false, rewards: [], choices: [], points: 0, earned: 0, problems: ['Đổi điểm phải chọn khách thành viên'] };
    const q = await hoiDiem(ctx, {
      customer: i.partnerCode || undefined, branch: i.branchCode, refId: `phieu-ban:${i.id || 'nhap'}`, total: i.total, items: i.items, redeem: i.redeem,
      voucher: i.voucher || undefined, must: false,
    });
    return (q ?? { enabled: false, rewards: [], choices: [], points: 0, earned: 0, problems: [] }) as Record<string, unknown>;
  },
});
