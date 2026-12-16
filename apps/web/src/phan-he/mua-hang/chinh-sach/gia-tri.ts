// [2026-12-15 Nguyễn Văn Thủy] CSTM — giá trị của một chính sách (mockup chính sách thương mại NCC, đặc tả V1.1 mục 6): (đóng góp)
//   Giá trị dự kiến  = rule.estimate (người lập ước tính) — chính sách thương mại số tiền cố định thì lấy mức đó; chưa có thì null (không coi là 0).
//   Đã hạch toán     = chứng từ ĐÃ GHI SỔ của chính sách: phiếu thưởng / hỗ trợ (rebate.policyCode) + số chính sách đã trừ trên phiếu nhập (vết áp chính sách).
//   Còn lại          = dự kiến − đã hạch toán (chỉ khi có dự kiến).
import type { Policy } from '@bizcity/mua-hang-domain';
import type { StoredDoc } from '../du-lieu';

const vn = (n: number, d = 0) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
type R = Record<string, any>;

/** Ô "Giá trị / Tỷ lệ hỗ trợ" của danh sách: một con số ngắn. */
export function mucHoTro(p: Pick<Policy, 'kind' | 'rule'>): string {
  const r = p.rule as R;
  switch (p.kind) {
    case 'trade_discount': return r.pct ? `${vn(Number(r.pct), 2)} %` : r.amount ? `${vn(Number(r.amount))} ₫` : '—';
    case 'payment_discount': return r.pct ? `${vn(Number(r.pct), 2)} %` : '—';
    case 'item_discount': return `${vn((r.items ?? []).length)} mã`;
    case 'qty_tier': case 'period_rebate': { const t = (r.tiers ?? []) as R[]; return t.length ? `${vn(Number(t[0]!.pct ?? 0), 2)} %${t.length > 1 ? ` (${t.length} bậc)` : ''}` : '—'; }
    case 'target_rebate': { const t = (r.tiers ?? []) as R[]; return t.length ? `${vn(Number(t[0]!.pct ?? 0), 2)} %` : '—'; }
    case 'stage_rebate': { const s = (r.stages ?? []) as R[]; return s.length ? `${s.length} giai đoạn` : '—'; }
    case 'promo_gift': return `${vn((r.items ?? []).length || 1)} dòng tặng`;
    case 'credit_limit': return r.limit ? `${vn(Number(r.limit))} ₫` : '—';
    case 'payment_term': return r.days ? `${vn(Number(r.days))} ngày` : '—';
    case 'supply_target': return `${vn(Object.values((r.branches ?? {}) as Record<string, number>).reduce((s, v) => s + Number(v || 0), 0))} ₫`;
    case 'gift_budget': return r.amount ? `${vn(Number(r.amount))} ₫` : '—';
    case 'lot_tracking': return 'Bắt buộc lô';
    case 'trade_support': return r.pct ? `${vn(Number(r.pct), 2)} %` : r.amount ? `${vn(Number(r.amount))} ₫` : (r.rates ?? []).length ? `${vn(Number(r.rates[0].rate))} ₫/${r.rates[0].unit || 'ĐVT'}` : r.threshold ? `${vn(Number(r.threshold))} ${r.unit || 'thùng'}` : (r.items ?? []).length ? `${r.items.length} quyền lợi` : '—';
  }
  return '—';
}

export interface GiaTri { duKien: number | null; daHachToan: number; conLai: number | null; chungTu: { id: string; docNo: string; docDate: string; kind: string; amount: number; posted: boolean }[] }

/** Giá trị của từng chính sách từ chứng từ (mã chính sách → giá trị). */
export function giaTriTheoChinhSach(policies: Policy[], docs: StoredDoc[]): Map<string, GiaTri> {
  const out = new Map<string, GiaTri>();
  for (const p of policies) {
    const r = p.rule as R;
    const duKien = Number.isFinite(Number(r.estimate?.value)) && r.estimate?.value !== undefined && r.estimate?.value !== null ? Number(r.estimate.value)
      : p.kind === 'trade_support' && r.amount && !(r.rates ?? []).length ? Number(r.amount) : null;
    out.set(p.code, { duKien, daHachToan: 0, conLai: duKien, chungTu: [] });
  }
  for (const d of docs) {
    if (d.status === 'cancelled') continue;
    const posted = d.status === 'approved';
    const add = (code: string, amount: number) => {
      const g = out.get(code); if (!g || !amount) return;
      g.chungTu.push({ id: d.id, docNo: d.docNo, docDate: d.docDate, kind: d.kind, amount, posted });
      if (posted) g.daHachToan += amount;
    };
    if (d.kind === 'rebate' && d.rebate?.policyCode) add(d.rebate.policyCode, Math.round(d.totals?.beforeTax || d.amount || 0));
    else for (const t of d.policyTrace ?? []) if (t.amount) add(t.policy, Math.round(t.amount));
  }
  for (const g of out.values()) g.conLai = g.duKien === null ? null : g.duKien - g.daHachToan;
  return out;
}
