// [2026-12-16 09:45 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P2 (chốt 16/12 "khớp theo mã khách"): điểm cho phiếu bán BH10 / phiếu trả BH11 (đóng góp)
/**
 * Nghe `phieu-ban.doc.recorded` / `phieu-ban.doc.cancelled` của module phiếu bán. Khách = mã đối tượng của phiếu (cùng danh mục khách máy bán dùng);
 * khách lẻ không tích. Mỗi lần duyệt là một phiên bản sổ (`v<version>`) — chứng từ điểm theo `phieu-ban:<docId>:v<version>`:
 * - Duyệt phiếu bán: voucher đổi điểm khách dùng → đã dùng; đổi điểm (quà / voucher) → dòng đổi + phát voucher; tích theo chính sách chi nhánh
 *   (bỏ quà, dòng phí ship) — như đơn máy bán (order-recorded).
 * - Bỏ duyệt phiếu bán: đảo phần tích còn lại (dòng hoàn), trả lại điểm đã đổi (dòng điều chỉnh), voucher phát ra chưa dùng → khoá (đánh dấu đã
 *   dùng, ghi chú huỷ), voucher khách đã dùng → dùng lại được. Duyệt lại = phiên bản mới tích / đổi lại.
 * - Duyệt phiếu trả (mang phiếu gốc): hoàn điểm theo tỉ lệ tiền trả như phiếu trả máy bán (return-recorded). Bỏ duyệt phiếu trả → trả lại điểm đã hoàn.
 * Mỗi việc một lần (khoá ref + loại dòng của sổ điểm).
 */
import { randomUUID } from 'node:crypto';
import { defineSubscriber, sql } from '@bizcity/module-sdk';
import { planRedeem, type QuotedReward } from '../domain/redeem.js';
import { planEarn, planReverse, type OrderSnap } from '../domain/settle.js';
import { entriesOf, entryByRef, insertEntry, insertVoucher, latestProgram, lockCustomer, markVoucherUsed, refundedBefore, type Entry, type Tx } from '../store.js';

type Line = { sku: string; qty: number; isGift?: boolean; amountBeforeTax?: number; taxAmount?: number };
type Doc = { docNo: string; docDate: string; partner?: { code: string } | null; lines?: Line[]; totals?: { total: number } };
/** Phần điểm module phiếu bán gửi kèm sự kiện (đã hỏi loyalty.redeem.quote lúc duyệt). */
type Loyalty = { customer?: string; rewards?: QuotedReward[]; voucher?: string; feeSku?: string };
type Recorded = { docId: string; version: number; kind: 'sale' | 'sale_return'; branchCode: string; doc: Doc; loyalty?: Loyalty; originalDocId?: string };
type Cancelled = { docId: string; version: number; kind: 'sale' | 'sale_return'; branchCode: string; originalDocId?: string };

export const refOf = (docId: string, version: number) => `phieu-ban:${docId}:v${version}`;
/** Giờ ghi sổ điểm của phiếu: ngày chứng từ (giờ Việt Nam 12:00) — chương trình theo ngày khớp ngày phiếu. */
const atOf = (docDate: string) => new Date(`${docDate}T05:00:00.000Z`).toISOString();

/** Bản chụp đơn cho bộ tính điểm từ phiếu bán (tiền dòng gồm thuế). */
export function snapOf(refId: string, d: Doc, customer: string, feeSku?: string): OrderSnap {
  return {
    id: refId, code: d.docNo, status: 'completed', total: Number(d.totals?.total ?? 0), createdAt: atOf(d.docDate), customer: { id: customer },
    lines: (d.lines ?? []).map((l) => ({ sku: l.sku, unitQty: Number(l.qty), unitRatio: 1, isGift: Boolean(l.isGift), amount: Number(l.amountBeforeTax ?? 0), taxAmount: Number(l.taxAmount ?? 0) })),
    ...(feeSku ? { delivery: { feeSku } } : {}),
  };
}

/** Dòng tích mới nhất của một phiếu bán (mọi phiên bản), chưa bị bỏ duyệt. */
async function earnOfDoc(tx: Tx, docId: string): Promise<{ entry: Entry; partnerCode: string; refId: string } | null> {
  const rows = (await sql<{ ref_id: string }>`
    SELECT e.ref_id FROM mod_loyalty.entries e
     WHERE e.ref_type = 'order' AND e.kind = 'earn' AND e.ref_id LIKE ${`phieu-ban:${docId}:v%`}
       AND NOT EXISTS (SELECT 1 FROM mod_loyalty.entries h WHERE h.ref_type = 'return' AND h.ref_id = 'huy:' || e.ref_id)
     ORDER BY e.created_at DESC LIMIT 1`.execute(tx)).rows;
  if (!rows[0]) return null;
  const hit = await entryByRef(tx, 'order', rows[0].ref_id, 'earn');
  return hit ? { ...hit, refId: rows[0].ref_id } : null;
}

async function onRecorded(ctx: { tenantId: string }, tx: Tx, d: Recorded) {
  const refId = refOf(d.docId, d.version);
  const at = atOf(d.doc.docDate);
  if (d.kind === 'sale') {
    const customer = d.loyalty?.customer || d.doc.partner?.code;
    if (d.loyalty?.voucher) await markVoucherUsed(tx, d.loyalty.voucher, { id: refId, code: d.doc.docNo, at });
    if (!customer) return;
    await lockCustomer(tx, customer);
    const rewards = d.loyalty?.rewards ?? [];
    if (rewards.length && !(await entryByRef(tx, 'order', refId, 'redeem'))) {
      const need = rewards.reduce((t, r) => t + r.points, 0);
      const plan = planRedeem(await entriesOf(tx, customer), need, at);
      if (plan) {
        await insertEntry(tx, ctx.tenantId, {
          id: randomUUID(), partnerCode: customer, kind: 'redeem', points: -plan.points, at, allocations: plan.allocations,
          ref: { type: 'order', id: refId, code: d.doc.docNo }, branchCode: d.branchCode,
          meta: { source: 'phieu-ban', rewards: rewards.map((r) => ({ index: r.index, kind: r.kind, points: r.points, ...(r.sku ? { sku: r.sku, quantity: r.quantity } : {}), ...(r.voucher ? { voucher: r.voucher.code } : {}) })) },
          ...(plan.note ? { note: plan.note } : {}),
        });
      }
      for (const r of rewards) {
        if (r.kind !== 'voucher' || !r.voucher) continue;
        await insertVoucher(tx, ctx.tenantId, {
          code: r.voucher.code, partnerCode: customer, name: r.voucher.name, discountType: r.voucher.discountType, discountValue: r.voucher.discountValue,
          maxDiscount: r.voucher.maxDiscount, minOrderAmount: r.voucher.minOrderAmount, expiresAt: r.voucher.expiresAt, rewardIndex: r.index,
          orderId: refId, orderCode: d.doc.docNo,
        });
      }
    }
    if (await entryByRef(tx, 'order', refId, 'earn')) return;
    const program = await latestProgram(tx, d.branchCode);
    if (!program) return;
    const plan = planEarn(program.program, program.storeId, await entriesOf(tx, customer), snapOf(refId, d.doc, customer, d.loyalty?.feeSku));
    if (!plan) return;
    await insertEntry(tx, ctx.tenantId, {
      id: randomUUID(), partnerCode: customer, kind: 'earn', points: plan.points, at, expiresAt: plan.expiresAt,
      ref: { type: 'order', id: refId, code: d.doc.docNo }, branchCode: d.branchCode, programVersion: program.version, meta: { ...plan.meta, source: 'phieu-ban' },
    });
    return;
  }
  // Phiếu trả: hoàn điểm theo tỉ lệ tiền trả trên lần tích của phiếu gốc.
  if (!d.originalDocId) return;
  const earned = await earnOfDoc(tx, d.originalDocId);
  if (!earned) return;
  await lockCustomer(tx, earned.partnerCode);
  if (await entryByRef(tx, 'return', refId, 'reverse')) return;
  const refund = Number(d.doc.totals?.total ?? 0);
  const plan = planReverse(await entriesOf(tx, earned.partnerCode), earned.entry, refund, await refundedBefore(tx, earned.refId), at);
  if (!plan) return;
  await insertEntry(tx, ctx.tenantId, {
    id: randomUUID(), partnerCode: earned.partnerCode, kind: 'reverse', points: -plan.points, at,
    ...(plan.allocations.length ? { allocations: plan.allocations } : {}),
    ref: { type: 'return', id: refId, code: d.doc.docNo }, branchCode: d.branchCode,
    meta: { ...plan.meta, orderId: earned.refId, orderCode: earned.entry.ref?.code ?? '', source: 'phieu-ban' }, ...(plan.note ? { note: plan.note } : {}),
  });
}

async function onCancelled(ctx: { tenantId: string }, tx: Tx, d: Cancelled) {
  const refId = refOf(d.docId, d.version);
  const at = new Date().toISOString();
  const huy = `huy:${refId}`;
  if (d.kind === 'sale') {
    // Voucher khách dùng trên phiếu → dùng lại được; voucher phát ra từ lần đổi điểm chưa dùng → khoá.
    await sql`UPDATE mod_loyalty.vouchers SET status = 'active', used_order_id = NULL, used_order_code = NULL, used_at = NULL,
                note = concat_ws(' · ', note, ${`Mở lại do bỏ duyệt phiếu ${refId}`}::text) WHERE used_order_id = ${refId}::text`.execute(tx);
    await sql`UPDATE mod_loyalty.vouchers SET status = 'used', used_order_id = ${huy}::text, used_at = now(),
                note = concat_ws(' · ', note, 'Huỷ do bỏ duyệt phiếu bán'::text) WHERE issued_order_id = ${refId}::text AND status = 'active'`.execute(tx);
    const earn = await entryByRef(tx, 'order', refId, 'earn');
    const redeem = await entryByRef(tx, 'order', refId, 'redeem');
    const customer = earn?.partnerCode ?? redeem?.partnerCode;
    if (!customer) return;
    await lockCustomer(tx, customer);
    if (earn && !(await entryByRef(tx, 'return', huy, 'reverse'))) {
      const total = Number((earn.entry as { meta?: { earnBase?: number; orderTotal?: number } }).meta?.earnBase ?? (earn.entry as { meta?: { orderTotal?: number } }).meta?.orderTotal ?? 0);
      const before = await refundedBefore(tx, refId);
      const plan = planReverse(await entriesOf(tx, customer), earn.entry, Math.max(0, total - before), before, at);
      if (plan && plan.points > 0) {
        await insertEntry(tx, ctx.tenantId, {
          id: randomUUID(), partnerCode: customer, kind: 'reverse', points: -plan.points, at, ...(plan.allocations.length ? { allocations: plan.allocations } : {}),
          ref: { type: 'return', id: huy, code: earn.entry.ref?.code ?? '' }, meta: { ...plan.meta, orderId: refId, source: 'phieu-ban', cancel: true },
          note: plan.note ? `Bỏ duyệt phiếu bán — đảo điểm đã tích; ${plan.note}` : 'Bỏ duyệt phiếu bán — đảo điểm đã tích',
        });
      }
    }
    if (redeem && !(await entryByRef(tx, 'manual', huy, 'adjust'))) {
      await insertEntry(tx, ctx.tenantId, {
        id: randomUUID(), partnerCode: customer, kind: 'adjust', points: Math.abs(redeem.entry.points), at, expiresAt: null,
        ref: { type: 'manual', id: huy, code: redeem.entry.ref?.code ?? '' }, meta: { source: 'phieu-ban', cancel: true, redeemEntry: redeem.entry.id },
        note: 'Bỏ duyệt phiếu bán — trả lại điểm đã đổi',
      });
    }
    return;
  }
  // Bỏ duyệt phiếu trả → trả lại điểm đã hoàn.
  const rev = await entryByRef(tx, 'return', refId, 'reverse');
  if (!rev || (await entryByRef(tx, 'manual', huy, 'adjust'))) return;
  await lockCustomer(tx, rev.partnerCode);
  await insertEntry(tx, ctx.tenantId, {
    id: randomUUID(), partnerCode: rev.partnerCode, kind: 'adjust', points: Math.abs(rev.entry.points), at, expiresAt: null,
    ref: { type: 'manual', id: huy, code: rev.entry.ref?.code ?? '' }, meta: { source: 'phieu-ban', cancel: true, reverseEntry: rev.entry.id },
    note: 'Bỏ duyệt phiếu trả — trả lại điểm đã hoàn',
  });
}

export default defineSubscriber({
  id: 'loyalty.phieu-ban-doc', module: 'loyalty', on: ['phieu-ban.doc.recorded', 'phieu-ban.doc.cancelled'],
  handle: async (ctx, evt) => {
    await ctx.module(async (raw) => {
      const tx = raw as unknown as Tx;
      if (evt.type === 'phieu-ban.doc.recorded') await onRecorded(ctx, tx, evt.data as Recorded);
      else await onCancelled(ctx, tx, evt.data as Cancelled);
    });
  },
});
