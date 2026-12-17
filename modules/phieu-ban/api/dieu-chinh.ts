/**
 * DIEUCHINH — phiếu bán BH10 / phiếu trả BH11 đã ghi sổ không bỏ duyệt:
 *   - Lập điều chỉnh: phiếu mới (số tiếp theo của cửa hàng), thân mang `adjustOf` {id, docNo, rootId, rootDocNo, reason}; phiếu trước giữ
 *     `adjustedBy` {id, docNo, posted:false} (Đang điều chỉnh). Duyệt phiếu điều chỉnh → đảo phiếu trước (huỷ chứng từ trong sổ), phiếu trước
 *     'cancelled' + adjustedBy.posted = true (Đã được điều chỉnh); tồn / doanh thu chỉ còn phiếu cuối.
 *   - Huỷ: nháp → 'cancelled'; đã ghi sổ → đảo chứng từ trong sổ rồi 'cancelled' (thân mang `huy`).
 * Không tạo bảng: chuỗi đọc theo body.adjustOf.rootId.
 */
// [2026-12-16 11:30 PM Nguyễn Văn Thủy] DIEUCHINH — điều chỉnh / huỷ phiếu bán thay bỏ duyệt (đóng góp)
import { Errors, sql } from '@bizcity/module-sdk';
import type { Body, Kind } from './domain/doc.js';
import { approvedReturnsOf, getDoc, type DocRow, type Tx } from './store.js';
import { daXuatHoaDon } from './domain/xuat-vat.js';
import { chanHoaDon } from './hoa-don.js';

export type DieuChinhBan = { id: string; docNo: string; rootId: string; rootDocNo: string; reason: string; hoaDon?: string };
export type PhieuSauBan = { id: string; docNo: string; posted: boolean; at?: string; by?: string };
export type HuyBan = { reason: string; at: string; by: string; byName?: string };
export type BodyDc = Body & { adjustOf?: DieuChinhBan; adjustedBy?: PhieuSauBan; huy?: HuyBan };

export const dcCua = (b: Body): DieuChinhBan | undefined => (b as BodyDc).adjustOf;
export const sauCua = (b: Body): PhieuSauBan | undefined => (b as BodyDc).adjustedBy;

/** Phiếu điều chỉnh còn hiệu lực (nháp hoặc đã duyệt) của một phiếu. */
export async function phieuSauCua(tx: Tx, id: string): Promise<{ doc_id: string; doc_no: string; status: string } | undefined> {
  return (await sql<{ doc_id: string; doc_no: string; status: string }>`
    SELECT doc_id::text, doc_no, status FROM mod_phieu_ban.docs WHERE body->'adjustOf'->>'id' = ${id} AND status <> 'cancelled'
     ORDER BY created_at DESC LIMIT 1`.execute(tx)).rows[0];
}

/** Lập phiếu điều chỉnh: phiếu trước đã duyệt, cùng loại, chưa có điều chỉnh; phiếu bán còn phiếu trả đã duyệt thì chặn. */
export async function chuanBiDieuChinh(tx: Tx, kind: Kind, yc: { id: string; reason?: string }): Promise<DieuChinhBan> {
  const goc = await getDoc(tx, yc.id, true);
  if (goc.kind !== kind) throw Errors.validation('Phiếu điều chỉnh phải cùng loại với phiếu được điều chỉnh');
  if (goc.status !== 'approved') throw Errors.conflict(`Phiếu ${goc.doc_no} chưa ghi sổ hoặc đã huỷ — phiếu nháp sửa trực tiếp`);
  const sau = await phieuSauCua(tx, goc.doc_id);
  if (sau) throw Errors.conflict(`Phiếu ${goc.doc_no} đã có phiếu điều chỉnh ${sau.doc_no} — mở phiếu đó`);
  await chanPhieuTra(tx, goc, 'lập điều chỉnh');
  // [2026-12-17 10:30 AM Võ Hoàng] NGHIEM-THU — NT-BH-130 P3: hoá đơn đang / đã phát hành → không lập điều chỉnh (đóng góp)
  chanHoaDon(goc, 'lập điều chỉnh');
  const t = dcCua(goc.body);
  return { id: goc.doc_id, docNo: goc.doc_no, rootId: t?.rootId ?? goc.doc_id, rootDocNo: t?.rootDocNo ?? goc.doc_no, reason: yc.reason?.trim() || `Điều chỉnh phiếu ${goc.doc_no}`,
    // [2026-12-17 Nguyễn Văn Thủy] DIEUCHINH — phiếu điều chỉnh giữ số hoá đơn đã xuất của phiếu trước: khoá Xuất VAT như phiếu trước, so dòng với phiếu trước (đóng góp)
    ...(daXuatHoaDon(goc) && goc.body.invoice?.no ? { hoaDon: goc.body.invoice.no } : {}) };
}

/** Phiếu bán đã có phiếu trả đã duyệt → không đảo được (đảo phiếu trả trước). */
export async function chanPhieuTra(tx: Tx, r: DocRow, viec: string) {
  if (r.kind !== 'sale') return;
  const rets = await approvedReturnsOf(tx, r.doc_id);
  if (rets.length) throw Errors.conflict(`Phiếu bán ${r.doc_no} đã có phiếu trả đã duyệt (${rets.map((x) => x.doc_no).join(', ')}) — huỷ hoặc điều chỉnh phiếu trả trước rồi mới ${viec}`);
}

/** Ghi / gỡ khoá của thân phiếu (không đổi tiền, không đổi trạng thái). */
export async function datThan(tx: Tx, id: string, patch: Record<string, unknown>, bo: string[] = []) {
  await sql`UPDATE mod_phieu_ban.docs SET body = (body - ${bo}::text[]) || ${JSON.stringify(patch)}::jsonb, updated_at = now() WHERE doc_id = ${id}::uuid`.execute(tx);
}

export type TrangThaiDcBan = 'draft' | 'approved' | 'adjusting' | 'adjusted' | 'cancelled';
/** Chuỗi điều chỉnh: phiếu gốc + mọi phiếu điều chỉnh cùng gốc. */
export async function lichSuDieuChinhBan(tx: Tx, id: string) {
  const d = await getDoc(tx, id);
  const rootId = dcCua(d.body)?.rootId ?? d.doc_id;
  const rows = (await sql<{ doc_id: string; doc_no: string; doc_date: string; status: string; total: string; created_by: string; created_at: Date; approved_by: string | null; approved_at: Date | null; body: BodyDc }>`
    SELECT doc_id::text, doc_no, doc_date::text, status, total::text, created_by, created_at, approved_by, approved_at, body
      FROM mod_phieu_ban.docs WHERE doc_id = ${rootId}::uuid OR body->'adjustOf'->>'rootId' = ${rootId}
     ORDER BY created_at`.execute(tx)).rows;
  return {
    rootId,
    rows: rows.map((r) => {
      const sau = r.body.adjustedBy;
      const trangThai: TrangThaiDcBan = r.status === 'draft' ? 'draft'
        : r.status === 'approved' ? (sau ? 'adjusting' : 'approved')
        : sau?.posted ? 'adjusted' : 'cancelled';
      return {
        id: r.doc_id, docNo: r.doc_no, docDate: r.doc_date, trangThai, total: Number(r.total), goc: r.doc_id === rootId,
        truoc: r.body.adjustOf ? { id: r.body.adjustOf.id, docNo: r.body.adjustOf.docNo } : null, reason: r.body.adjustOf?.reason ?? '',
        sau: sau ?? null, huy: r.body.huy ?? null, createdBy: r.created_by, createdAt: r.created_at.toISOString(),
        approvedBy: r.approved_by, approvedAt: r.approved_at?.toISOString() ?? null,
      };
    }),
  };
}
