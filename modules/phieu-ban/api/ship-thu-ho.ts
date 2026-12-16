/**
 * Tiền ship thu hộ trên phiếu bán BH10 (NT-BH-130 P1, chốt 16/12) — cùng cách máy bán (module pos ship-collect.ts, NT-BH-111): khách trả ship
 * cùng phiếu, tiền giữ hộ bên vận chuyển — không doanh thu, không hoá đơn, không vào tổng phiếu. Duyệt phiếu nộp:
 *   1. phiếu thu tiền khách (`customer_payment`, vào, lý do mặc định): Nợ 111 / 112 theo hình thức / Có 131;
 *   2. phiếu kế toán (`manual_journal`) lý do POS-SHIP-THU-HO (cặp tài khoản khai ở ACC41): Nợ 1311 / Có 33888.
 * Cộng lại Nợ 111 / 112 / Có 33888. Nộp trong SAVEPOINT — sổ từ chối thì không chặn duyệt phiếu, trạng thái ghi vào phiếu (kế toán xem, nộp lại
 * bằng bỏ duyệt / duyệt lại). Bỏ duyệt phiếu → huỷ các phiếu này. Khoá chứng từ theo phiên bản sổ của phiếu (duyệt lại = khoá mới).
 */
// [2026-12-16 08:15 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P1: ship thu hộ trên phiếu bán (đóng góp)
import { AppError, sql, type ActionContext } from '@bizcity/module-sdk';
import { LEDGER } from '@ketoan/ledger-port';

/** Lý do phiếu kế toán chuyển tiền ship sang 33888 — trùng lý do của máy bán (module pos khai). */
export const SHIP_THU_HO_REASON = 'POS-SHIP-THU-HO';
const RETAIL_PARTNER = { code: 'KHACH-LE', name: 'Khách lẻ' };

export type ShipThuHoDoc = { docKey: string; docNo: string; kind: 'receipt' | 'journal'; amount: number; status: string; error?: string };
/** Ship thu hộ lưu trên thân phiếu: số tiền + hình thức thu; `docs` = phiếu đã nộp lúc duyệt. */
export type ShipThuHo = { amount: number; methodCode: string; docs?: ShipThuHoDoc[] };

type Meta = { docId: string; branchCode: string; docNo: string; docDate: string; version: number; partner?: { code: string; name: string } | null };

export function shipReceipt(m: Meta, s: ShipThuHo) {
  return {
    docType: 'customer_payment' as const,
    docKey: `phieu-ban:${m.docId}:ship:v${m.version}`,
    version: 1,
    branchCode: m.branchCode,
    docNo: `${m.docNo}-SH`,
    docDate: m.docDate,
    description: `Tiền ship thu hộ phiếu ${m.docNo}`,
    sourceRef: { type: 'phieu-ban.ship-thu-ho', id: m.docId, label: m.docNo },
    ...(m.partner ? { partner: { code: m.partner.code, name: m.partner.name } } : {}),
    methodCode: s.methodCode,
    direction: 'in' as const,
    lines: [{ lineKey: '1', amount: s.amount }],
    totals: { total: s.amount },
  };
}

export function shipJournal(m: Meta, amount: number) {
  const description = `Tiền ship thu hộ phiếu ${m.docNo} — giữ hộ bên vận chuyển`;
  const partner = m.partner ? { code: m.partner.code, name: m.partner.name } : RETAIL_PARTNER;
  return {
    docType: 'manual_journal' as const,
    docKey: `phieu-ban:${m.docId}:ship-kc:v${m.version}`,
    version: 1,
    branchCode: m.branchCode,
    docNo: `${m.docNo}-SHK`,
    docDate: m.docDate,
    description,
    partner,
    lines: [{ lineKey: '1', reasonCode: SHIP_THU_HO_REASON, amount, partnerCode: partner.code, description }],
    totals: { total: amount },
  };
}

async function submitOne(ctx: ActionContext, doc: { docKey: string; docNo: string }, head: Omit<ShipThuHoDoc, 'status' | 'error'>): Promise<ShipThuHoDoc> {
  await ctx.data.module((tx) => sql`SAVEPOINT phieu_ban_ship`.execute(tx));
  try {
    const r = await ctx.port(LEDGER).submit(doc as never);
    await ctx.data.module((tx) => sql`RELEASE SAVEPOINT phieu_ban_ship`.execute(tx));
    return { ...head, status: r.status, ...('error' in r && r.error ? { error: r.error.message } : {}) };
  } catch (err) {
    if (!(err instanceof AppError) || (err.code !== 'POSTING_FAILED' && err.code !== 'VALIDATION_ERROR')) throw err;
    await ctx.data.module((tx) => sql`ROLLBACK TO SAVEPOINT phieu_ban_ship`.execute(tx));
    const why = Array.isArray(err.details) ? `${err.message}: ${(err.details as unknown[]).join('; ')}` : err.message;
    return { ...head, status: 'not_created', error: why.slice(0, 500) };
  }
}

/** Nộp phiếu thu tiền ship + phiếu kế toán chuyển sang 33888. Không có tiền ship → không nộp. */
export async function nopShipThuHo(ctx: ActionContext, m: Meta, s: ShipThuHo | undefined): Promise<ShipThuHo | undefined> {
  if (!s || !(s.amount > 0)) return undefined;
  const rc = shipReceipt(m, s);
  const j = shipJournal(m, s.amount);
  const docs = [
    await submitOne(ctx, rc, { docKey: rc.docKey, docNo: rc.docNo, kind: 'receipt', amount: s.amount }),
    await submitOne(ctx, j, { docKey: j.docKey, docNo: j.docNo, kind: 'journal', amount: s.amount }),
  ];
  return { amount: s.amount, methodCode: s.methodCode, docs };
}

const LIVE = new Set(['posted', 'pending', 'unchanged', 'error']);
/** Bỏ duyệt phiếu → huỷ các phiếu tiền ship đã vào sổ / trạm chứng từ. */
export async function huyShipThuHo(ctx: ActionContext, s: ShipThuHo | undefined | null, reason: string): Promise<void> {
  for (const d of s?.docs ?? []) if (LIVE.has(d.status)) await ctx.port(LEDGER).cancel(d.docKey, reason);
}
