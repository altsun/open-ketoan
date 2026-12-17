/**
 * Điểm thành viên trên phiếu bán BH10 (NT-BH-130 P2, chốt 16/12 "khớp theo mã khách") — như máy bán (module pos quoteLoyalty, NT-BH-020 / 060):
 * - Hỏi `loyalty.redeem.quote` (khách = mã đối tượng của phiếu): phần thưởng đổi được, điểm cần, voucher sẽ phát, tiền giảm của voucher đổi điểm
 *   khách dùng, điểm dự kiến tích. Lúc Ghi: báo trước, thêm / bỏ dòng quà đổi điểm (`loyaltyReward`). Lúc Duyệt: hỏi lại, chặn nếu không đổi được.
 * - Voucher đổi điểm khách dùng = chiết khấu trên dòng (chia theo tiền gồm thuế), rồi một phiếu kế toán phân loại lại phần chưa thuế:
 *   Nợ 5211 / Có 511 (lý do POS-VOUCHER-DIEM, như máy bán) — doanh thu đủ giá, phần voucher ở chiết khấu thương mại. Phiếu trả gỡ phần tương ứng
 *   (POS-VOUCHER-DIEM-TRA).
 * - Trừ điểm / phát voucher / tích điểm do module loyalty làm khi nhận phieu-ban.doc.recorded (mang `loyalty` kèm sự kiện).
 */
// [2026-12-16 10:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P2: điểm thành viên trên phiếu bán (đóng góp)
import { AppError, Errors, allocate, roundMoney, sql, type ActionContext } from '@bizcity/module-sdk';
import { LEDGER } from '@ketoan/ledger-port';
import type { Body, Line } from './domain/doc.js';

export const VOUCHER_DIEM_REASON = 'POS-VOUCHER-DIEM';
export const VOUCHER_DIEM_TRA_REASON = 'POS-VOUCHER-DIEM-TRA';

export type PhanThuong = {
  index: string; kind: 'gift' | 'voucher'; points: number; name: string; sku?: string; quantity?: number;
  voucher?: { code: string; name: string; discountType: 'fixed' | 'percent'; discountValue: number; maxDiscount: number; minOrderAmount: number; expiresAt: string | null };
};
export type BaoGiaDiem = {
  enabled: boolean; tierName?: string; balance?: number; available?: number; rewards: PhanThuong[]; points: number; earned: number;
  /** NT-BH-130 P4: phần thưởng khách chọn được (màn BH10). */
  choices?: { index: string; kind: 'gift' | 'voucher'; name: string; points: number; sku?: string; quantity: number; canRedeem: boolean }[];
  voucher?: { code: string; name: string; amount: number }; problems: string[];
};
/** Điểm trên thân phiếu: khách chọn (đổi / voucher), báo trước lúc Ghi, phần đã áp lúc Duyệt. */
export type DiemPhieu = {
  redeem?: string[]; voucher?: string;
  quote?: { earned: number; redeemed: number; tierName: string; balance: number; balanceAfter: number; voucherAmount: number };
  applied?: { rewards: PhanThuong[]; voucher?: { code: string; amount: number; net: number }; journal?: PhieuNop };
};
export type PhieuNop = { docKey: string; docNo: string; amount: number; status: string; error?: string };

/** Hỏi module loyalty. `must` = khách chọn đổi điểm / voucher → lỗi thì chặn; không chọn → lỗi thì bỏ qua (không có điểm). */
export async function hoiDiem(ctx: ActionContext, q: { customer?: string | undefined; branch: string; refId: string; total: number; items: { sku: string; qty: number }[]; redeem: string[]; voucher?: string | undefined; must: boolean }): Promise<BaoGiaDiem | null> {
  if (!q.customer && !q.voucher) return null;
  if (q.redeem.length && !q.customer) throw Errors.validation('Đổi điểm phải chọn khách thành viên', { field: 'loyalty' });
  let r: BaoGiaDiem;
  try {
    r = await ctx.actions.call<BaoGiaDiem>('loyalty.redeem.quote', {
      ...(q.customer ? { customer: q.customer } : {}), branch: q.branch, orderId: q.refId, orderTotal: Math.max(0, q.total), items: q.items, redeem: q.redeem,
      ...(q.voucher ? { voucher: q.voucher } : {}),
    });
  } catch (e) {
    if (!q.must) return null;
    throw Errors.validation(`Chưa đổi điểm / dùng voucher đổi điểm được: ${(e as Error).message}`, { field: 'loyalty' });
  }
  if (r.problems?.length && q.must) throw Errors.validation(r.problems.join('; '), { field: 'loyalty', items: r.problems });
  return r;
}

type DongNhap = { lineKey: string; sku: string; qty: number; isGift?: boolean | undefined; loyaltyReward?: string | undefined; [k: string]: unknown };
/** Dòng quà đổi điểm khớp phần thưởng: thiếu → thêm (mã, SL của phần thưởng), thừa (phần thưởng đã bỏ) → xoá. Dòng khác giữ nguyên. */
export function dongQuaDiem<L extends DongNhap>(lines: readonly L[], rewards: readonly PhanThuong[]): L[] {
  const gifts = rewards.filter((r) => r.kind === 'gift' && r.sku);
  const keep = lines.filter((l) => !l.loyaltyReward || gifts.some((g) => g.index === l.loyaltyReward));
  const add = gifts.filter((g) => !keep.some((l) => l.loyaltyReward === g.index))
    .map((g) => ({ lineKey: `lp-${g.index}`.slice(0, 64), sku: g.sku!, qty: g.quantity ?? 1, isGift: true, loyaltyReward: g.index, note: `Quà đổi điểm: ${g.name}` }) as unknown as L);
  return [...keep, ...add];
}
/** Phần thưởng quà thiếu dòng quà tương ứng trên phiếu (lúc Duyệt). */
export function quaDiemThieu(lines: readonly Pick<Line, 'sku' | 'qty' | 'isGift' | 'loyaltyReward'>[], rewards: readonly PhanThuong[]): string[] {
  return rewards.filter((r) => r.kind === 'gift' && r.sku)
    .filter((r) => !lines.some((l) => l.isGift && l.loyaltyReward === r.index && l.sku === r.sku && l.qty >= (r.quantity ?? 1) - 1e-9))
    .map((r) => `${r.name} (${r.sku} × ${r.quantity ?? 1})`);
}

type DLine = Line & { diemNet?: number; beforeDiem?: { discount: number; amountBeforeTax: number; taxAmount: number } };
/**
 * Áp voucher đổi điểm: `amount` (gồm thuế) chia theo tiền gồm thuế các dòng bán (không quà), đổi ra chiết khấu chưa thuế từng dòng (dòng không
 * thuế — giaGomThue — chia trên cả tiền). Ghi `diemNet` (phần chưa thuế của voucher trên dòng) cho phiếu kế toán 5211 và phiếu trả.
 */
export function apVoucherDiem(b: Body, amount: number, rates: ReadonlyMap<string, number>): { body: Body; net: number; used: number } {
  const lines: DLine[] = b.lines.map((l) => ({ ...l }));
  const gross = (l: DLine) => (l.isGift ? 0 : l.amountBeforeTax + l.taxAmount);
  const idx = lines.map((_, i) => i).filter((i) => gross(lines[i]!) > 0);
  const room = idx.reduce((t, i) => t + gross(lines[i]!), 0);
  const used = roundMoney(Math.min(amount, room));
  if (used <= 0) return { body: b, net: 0, used: 0 };
  const parts = allocate(used, idx.map((i) => gross(lines[i]!)));
  let net = 0;
  idx.forEach((i, k) => {
    const l = lines[i]!;
    const r = l.giaGomThue ? 0 : rates.get(l.taxCode) ?? 0;
    const gom = gross(l) - parts[k]!;
    const bt = roundMoney(gom / (1 + r / 100));
    const extra = roundMoney(l.amountBeforeTax - bt);
    net += extra;
    lines[i] = { ...l, beforeDiem: { discount: l.discount, amountBeforeTax: l.amountBeforeTax, taxAmount: l.taxAmount }, discount: roundMoney(l.discount + extra), diemNet: extra, amountBeforeTax: bt, taxAmount: gom - bt };
  });
  const beforeTax = lines.reduce((s, l) => s + l.amountBeforeTax, 0);
  const tax = lines.reduce((s, l) => s + l.taxAmount, 0);
  return { body: { ...b, lines, totals: { beforeTax, tax, total: beforeTax + tax } }, net: roundMoney(net), used };
}

/** Gỡ voucher đổi điểm đã áp (bỏ duyệt) — dòng về như trước khi áp, bỏ phần `applied`. */
export function goVoucherDiem(b: Body): Body {
  const lines = (b.lines as DLine[]).map(({ beforeDiem, diemNet: _n, ...l }) => (beforeDiem ? { ...l, ...beforeDiem } : l));
  const beforeTax = lines.reduce((s, l) => s + l.amountBeforeTax, 0);
  const tax = lines.reduce((s, l) => s + l.taxAmount, 0);
  const { applied: _a, ...loyalty } = (b.loyalty ?? {}) as DiemPhieu;
  return { ...b, lines, totals: { beforeTax, tax, total: beforeTax + tax }, ...(b.loyalty ? { loyalty } : {}) };
}

/** Phần chưa thuế của voucher đổi điểm theo các dòng trả (tỉ lệ SL trả / SL dòng gốc). */
export function diemNetTra(original: readonly (Pick<Line, 'lineKey' | 'qty'> & { diemNet?: number })[], returned: readonly { originalLineKey?: string | undefined; qty: number }[]): number {
  let sum = 0;
  for (const r of returned) {
    const o = original.find((l) => l.lineKey === r.originalLineKey);
    if (o?.diemNet && o.qty > 0) sum += (o.diemNet * Math.min(r.qty, o.qty)) / o.qty;
  }
  return roundMoney(sum);
}

type Meta = { docId: string; branchCode: string; docNo: string; docDate: string; version: number; partnerCode?: string | null };
/** Phiếu kế toán Nợ 5211 / Có 511 (bán) hoặc đảo (trả) — cặp tài khoản nằm trên lý do (ACC41). */
export function phieuVoucherDiem(m: Meta, net: number, tra: boolean, code: string) {
  const amount = roundMoney(net);
  const description = tra
    ? `Đảo chiết khấu voucher đổi điểm khi trả hàng ${m.docNo} (${amount.toLocaleString('vi-VN')}đ chưa thuế)`
    : `Chiết khấu thương mại voucher đổi điểm ${code} phiếu ${m.docNo} (${amount.toLocaleString('vi-VN')}đ chưa thuế)`;
  return {
    docType: 'manual_journal' as const,
    docKey: `phieu-ban:${m.docId}:${tra ? 'voucher-diem-tra' : 'voucher-diem'}:v${m.version}`,
    version: 1, branchCode: m.branchCode, docNo: `${m.docNo}-VD`.slice(0, 64), docDate: m.docDate, description,
    lines: [{ lineKey: '1', reasonCode: tra ? VOUCHER_DIEM_TRA_REASON : VOUCHER_DIEM_REASON, amount, ...(m.partnerCode ? { partnerCode: m.partnerCode } : {}), description }],
    totals: { total: amount },
  };
}

/** Nộp phiếu trong SAVEPOINT — sổ từ chối (lý do chưa khai…) không chặn duyệt phiếu bán, trạng thái lưu trên phiếu. */
export async function nopPhieuDiem(ctx: ActionContext, doc: ReturnType<typeof phieuVoucherDiem>): Promise<PhieuNop> {
  const head = { docKey: doc.docKey, docNo: doc.docNo, amount: doc.totals.total };
  await ctx.data.module((tx) => sql`SAVEPOINT phieu_ban_diem`.execute(tx));
  try {
    const r = await ctx.port(LEDGER).submit(doc as never);
    await ctx.data.module((tx) => sql`RELEASE SAVEPOINT phieu_ban_diem`.execute(tx));
    return { ...head, status: r.status, ...('error' in r && r.error ? { error: r.error.message } : {}) };
  } catch (err) {
    if (!(err instanceof AppError) || (err.code !== 'POSTING_FAILED' && err.code !== 'VALIDATION_ERROR')) throw err;
    await ctx.data.module((tx) => sql`ROLLBACK TO SAVEPOINT phieu_ban_diem`.execute(tx));
    const why = Array.isArray(err.details) ? `${err.message}: ${(err.details as unknown[]).join('; ')}` : err.message;
    return { ...head, status: 'not_created', error: why.slice(0, 500) };
  }
}

const LIVE = new Set(['posted', 'pending', 'unchanged', 'error']);
export async function huyPhieuDiem(ctx: ActionContext, p: PhieuNop | undefined | null, reason: string): Promise<void> {
  if (p && LIVE.has(p.status)) await ctx.port(LEDGER).cancel(p.docKey, reason);
}
