/**
 * Phát hành hoá đơn điện tử của phiếu bán BH10 (NT-BH-130 P3, chốt 16/12 "nút Phát hành ở BH10") — cùng khuôn hoá đơn chờ của máy bán (module pos
 * einvoice-holds.ts, NT-BH-110):
 * - Bấm Phát hành: phiếu đã ghi sổ, chưa huỷ, không phải phiếu Z, còn dòng Xuất VAT, người mua đủ luật (nguoiMuaProblem) → thân phiếu
 *   `einvoice.status = 'issuing'` (giữ phiên bản sổ lúc gửi) + sự kiện `phieu-ban.einvoice.requested`. Website (cầu nối open-ketoan-bridge) phát hành
 *   Viettel từ bản sao phiếu ở local_ledger (khoá pg:<docId>), rồi báo kết quả POST /docs/:id/einvoice-result.
 * - Kết quả đúng phiên bản: thành công → `einvoice.status = 'issued'` + số hoá đơn ghi vào `invoice` của phiếu (khoá ô Xuất VAT như phiếu đã có
 *   hoá đơn); lỗi → 'error', bấm Phát hành lại được. Báo lại kết quả đã nhận → trả trạng thái hiện tại.
 * - Phiếu đang phát hành / đã phát hành: chặn Huỷ và Lập điều chỉnh (hoá đơn đã gửi thuế — sửa bằng hoá đơn điều chỉnh / thay thế ở website).
 */
// [2026-12-17 10:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P3: nút Phát hành hoá đơn ở BH10 (đóng góp)
import { Errors, sql, type ActionContext } from '@bizcity/module-sdk';
import type { Body } from './domain/doc.js';
import { gonNguoiMua, nguoiMuaProblem, type NguoiMua } from './domain/nguoi-mua.js';
import { getDoc, toTradeDoc, type DocRow, type Tx } from './store.js';

/** Ghi khoá của thân phiếu (không đổi tiền / trạng thái / phiên bản sổ). */
async function datThan(tx: Tx, id: string, patch: Record<string, unknown>) {
  await sql`UPDATE mod_phieu_ban.docs SET body = body || ${JSON.stringify(patch)}::jsonb, updated_at = now() WHERE doc_id = ${id}::uuid`.execute(tx);
}

export type HoaDonBan = {
  status: 'issuing' | 'issued' | 'error';
  /** Phiên bản sổ của phiếu lúc gửi yêu cầu (website phải có bản sao tới bản này). */
  version: number;
  requestedAt: string; requestedBy: string; requestedByName?: string;
  invoiceNo?: string; lookupCode?: string; issuedAt?: string; error?: string;
};

export const hoaDonCua = (b: Body): HoaDonBan | undefined => (b as Body & { einvoice?: HoaDonBan }).einvoice;

/** Dòng có hoá đơn: ô Xuất VAT không bỏ tích. */
const dongXuatHd = (b: Body) => b.lines.filter((l) => l.sku && (l as { xuatVat?: boolean | null }).xuatVat !== false);

/** Vì sao phiếu chưa phát hành được (null = được). */
export function lyDoChuaPhatHanh(r: Pick<DocRow, 'kind' | 'status' | 'doc_no' | 'body'>): { message: string; field?: string } | null {
  if (r.kind !== 'sale') return { message: 'Chỉ phiếu bán mới phát hành hoá đơn' };
  if (r.status !== 'approved') return { message: `Phiếu ${r.doc_no} ${r.status === 'cancelled' ? 'đã huỷ' : 'chưa ghi sổ — bấm Duyệt (ghi sổ) trước'}` };
  if (/Z$/.test(r.doc_no)) return { message: `Phiếu ${r.doc_no} là phiếu không hoá đơn (đuôi Z)` };
  const hd = hoaDonCua(r.body);
  if (hd?.status === 'issued') return { message: `Phiếu ${r.doc_no} đã phát hành hoá đơn số ${hd.invoiceNo ?? ''}`.trim() };
  if (hd?.status === 'issuing') return { message: `Phiếu ${r.doc_no} đang phát hành — chờ website báo kết quả` };
  if (r.body.invoice?.no) return { message: `Phiếu ${r.doc_no} đã ghi hoá đơn số ${r.body.invoice.no} (lập ngoài) — không phát hành lại` };
  if (!dongXuatHd(r.body).length) return { message: `Phiếu ${r.doc_no} không có dòng Xuất VAT — không có gì để phát hành` };
  const bad = nguoiMuaProblem(r.body.buyer);
  if (bad) return { message: `Người mua: ${bad.message}`, field: `buyer.${bad.field}` };
  return null;
}

/** Chặn Huỷ / Lập điều chỉnh khi hoá đơn đang / đã phát hành. */
export function chanHoaDon(r: Pick<DocRow, 'doc_no' | 'body'>, viec: string) {
  const hd = hoaDonCua(r.body);
  if (hd?.status === 'issued') throw Errors.conflict(`Phiếu ${r.doc_no} đã phát hành hoá đơn số ${hd.invoiceNo ?? ''} — không ${viec}; sửa bằng hoá đơn điều chỉnh / thay thế ở website`);
  if (hd?.status === 'issuing') throw Errors.conflict(`Phiếu ${r.doc_no} đang phát hành hoá đơn — chờ website báo kết quả rồi mới ${viec}`);
}

/** Bấm Phát hành: đánh dấu đang phát hành + phát sự kiện cho website. */
export async function yeuCauPhatHanh(ctx: ActionContext, id: string, buyerMoi?: NguoiMua) {
  const r = await ctx.data.module(async (tx) => {
    const row0 = await getDoc(tx, id, true);
    // Người mua sửa lúc bấm Phát hành (phiếu đã ghi sổ không sửa được; người mua không vào sổ) — chỉ khi chưa đang / đã phát hành.
    const hd0 = hoaDonCua(row0.body);
    const doiNguoiMua = buyerMoi !== undefined && row0.kind === 'sale' && hd0?.status !== 'issued' && hd0?.status !== 'issuing';
    const buyer = doiNguoiMua ? gonNguoiMua(buyerMoi) : undefined;
    const row = doiNguoiMua ? { ...row0, body: { ...row0.body, buyer } as Body } : row0;
    const bad = lyDoChuaPhatHanh(row);
    if (bad) throw Errors.conflict(bad.message, bad.field ? { field: bad.field } : undefined);
    const hd: HoaDonBan = { status: 'issuing', version: row.ledger_version, requestedAt: new Date().toISOString(), requestedBy: ctx.actor.id, ...(ctx.actor.name ? { requestedByName: ctx.actor.name } : {}) };
    await datThan(tx, id, { einvoice: hd, ...(doiNguoiMua && buyer ? { buyer } : {}) });
    if (doiNguoiMua && !buyer) await sql`UPDATE mod_phieu_ban.docs SET body = body - 'buyer' WHERE doc_id = ${id}::uuid`.execute(tx);
    return { row, hd };
  });
  const { row, hd } = r;
  const buyer = gonNguoiMua(row.body.buyer);
  await ctx.events.emit('phieu-ban.einvoice.requested', {
    docId: id, docNo: row.doc_no, branchCode: row.branch_code, docDate: row.doc_date, version: hd.version, total: Number(row.total),
    ...(buyer ? { buyer } : {}),
    // Dòng bỏ tích Xuất VAT: website không đưa lên hoá đơn (phiếu chưa tách Z).
    excludedLineKeys: row.body.lines.filter((l) => l.sku && (l as { xuatVat?: boolean | null }).xuatVat === false).map((l) => l.lineKey),
    requestedBy: { id: ctx.actor.id, name: ctx.actor.name || ctx.actor.id },
  }, { subject: `phieu-ban.doc:${id}`, dedupeKey: `phieu-ban.einvoice.requested:${id}:v${hd.version}:${Date.now()}` });
  return ctx.data.module(async (tx) => toTradeDoc(await getDoc(tx, id)));
}

export type KetQuaPhatHanh = { id: string; version: number; ok: boolean; invoiceNo?: string | undefined; serial?: string | undefined; lookupCode?: string | undefined; message?: string | undefined };

/** Website báo kết quả. Chỉ nhận khi phiếu đang chờ đúng phiên bản; báo lại sau khi đã nhận thành công → trả trạng thái hiện tại. */
export async function ghiKetQuaPhatHanh(ctx: ActionContext, i: KetQuaPhatHanh) {
  return ctx.data.module(async (tx) => {
    const row = await getDoc(tx, i.id, true);
    const hd = hoaDonCua(row.body);
    if (hd?.status === 'issued') return { ...toTradeDoc(row), accepted: hd.invoiceNo === (i.invoiceNo ?? undefined) };
    if (!hd || hd.status !== 'issuing' || hd.version !== i.version) {
      throw Errors.conflict(`Phiếu ${row.doc_no} không chờ kết quả phát hành phiên bản ${i.version} (trạng thái ${hd?.status ?? 'chưa gửi'}, phiên bản yêu cầu ${hd?.version ?? '—'})`,
        { stale: true, status: hd?.status ?? null, requestVersion: hd?.version ?? null });
    }
    if (i.ok && !i.invoiceNo) throw Errors.validation('Thiếu số hoá đơn', { field: 'invoiceNo' });
    const now = new Date().toISOString();
    const next: HoaDonBan = i.ok
      ? { ...hd, status: 'issued', invoiceNo: i.invoiceNo!, ...(i.lookupCode ? { lookupCode: i.lookupCode } : {}), issuedAt: now }
      : { ...hd, status: 'error', error: (i.message || 'Website báo lỗi phát hành').slice(0, 1000) };
    if (!i.ok) delete next.invoiceNo;
    await datThan(tx, i.id, {
      einvoice: next,
      ...(i.ok ? { invoice: { no: i.invoiceNo!.slice(0, 32), ...(i.serial ? { serial: i.serial } : {}), date: now.slice(0, 10) } } : {}),
    });
    return { ...toTradeDoc(await getDoc(tx, i.id)), accepted: true };
  });
}
