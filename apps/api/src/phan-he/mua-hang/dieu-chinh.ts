// @bizcity-layer D modules/mua-hang
/**
 * [2026-12-16 10:00 PM Nguyễn Văn Thủy] DIEUCHINH — chứng từ đã ghi sổ không bỏ ghi sổ (đóng góp)
 *
 * Theo quy định: chứng từ đã ghi sổ chỉ còn hai đường —
 *   • Lập điều chỉnh: phiếu MỚI (số tiếp theo của dải) tham chiếu phiếu trước + phiếu gốc của chuỗi. Phiếu điều chỉnh còn nháp thì phiếu
 *     cũ vẫn ghi sổ (Đang điều chỉnh); ghi sổ phiếu điều chỉnh thì phiếu cũ bị đảo bút toán (số âm) và chuyển Đã được điều chỉnh.
 *   • Huỷ: đảo bút toán của chính phiếu, trạng thái Đã huỷ, khoá.
 * Không xoá chứng từ. Lịch sử điều chỉnh = mọi phiếu cùng phiếu gốc (data.adjustOf.rootId).
 */
import { sql } from 'kysely';
import { toNumber, type Db } from '../../db/client.js';
import type { AuthContext } from '../../core/auth.js';
import { Errors } from '../../core/errors.js';
import { documentService } from '../../kernel/public.js';
import { ROLE_NHAP_TRUOC, traTamTinhPhieuNhap } from './nhap-truoc.js';
import { dependentsOf, type StoredDoc } from './store.js';

/** Trạng thái hiển thị theo chuỗi điều chỉnh (cột status chỉ có draft / pending_approval / approved / cancelled). */
export type TrangThaiDc = 'draft' | 'pending_approval' | 'approved' | 'adjusting' | 'adjusted' | 'cancelled';
export function trangThaiDc(d: Pick<StoredDoc, 'status' | 'adjustedBy'>): TrangThaiDc {
  if (d.status === 'cancelled') return d.adjustedBy?.posted ? 'adjusted' : 'cancelled';
  if (d.status === 'approved' && d.adjustedBy && !d.adjustedBy.posted) return 'adjusting';
  return d.status as TrangThaiDc;
}

/**
 * Đảo mọi chứng từ kế toán phiếu đã sinh (bút toán âm, gỡ tồn, gỡ đối trừ) — dùng cho Huỷ phiếu đã ghi sổ và phiếu bị điều chỉnh.
 * Chặn khi còn chứng từ khác đã ghi sổ dựa trên phiếu (trừ phiếu trả tiền — khoản đã trả thành ứng trước, đối trừ lại khi ghi sổ phiếu mới).
 * Trả về số các chứng từ kế toán đã đảo.
 */
export async function daoChungTuKeToan(trx: Db, auth: AuthContext, d: StoredDoc, reason: string): Promise<string[]> {
  const dependents = (await dependentsOf(trx, auth.tenantId, d.id)).filter((x) => x.kind !== 'payment');
  if (d.kind === 'order') {
    const nhap = await trx.selectFrom('purchase_documents').select(['id', 'doc_no']).where('tenant_id', '=', auth.tenantId).where('kind', '=', 'receipt')
      .where('status', 'in', ['draft', 'pending_approval']).where(sql<boolean>`${d.id}::bigint = ANY(ref_ids)`).execute();
    for (const r of nhap) if (!dependents.some((x) => x.id === String(r.id))) dependents.push({ id: String(r.id), docNo: r.doc_no ?? '', kind: 'receipt' } as StoredDoc);
  }
  if (dependents.length) throw Errors.conflict(d.kind === 'order'
    ? `Đơn ${d.docNo} đã có phiếu nhập theo đơn (${dependents.map((x) => x.docNo || '(nháp)').join(', ')}) — huỷ các phiếu nhập đó trước; NCC giao thiếu thì đóng phần còn lại của đơn`
    : `Phiếu ${dependents.map((x) => x.docNo).join(', ')} đang dựa trên phiếu ${d.docNo} — điều chỉnh / huỷ các phiếu đó trước`);
  // Phiếu Chờ ghi tăng đã có thẻ tài sản lập từ dòng: huỷ ghi tăng (xoá thẻ) trước, không để thẻ trỏ chứng từ đã đảo.
  if (d.cachGhiTang === 'cho' && d.links.length) {
    const the = (await sql<{ code: string }>`SELECT DISTINCT a.code FROM asset_events x JOIN assets a ON a.id = x.asset_id
       WHERE x.tenant_id = ${auth.tenantId}::bigint AND x.kind = 'increase' AND x.payload ? 'postingDocKey'
         AND x.payload->>'eventId' IN (${sql.join(d.links.map((l) => String(l.eventId)))}) ORDER BY 1`.execute(trx)).rows;
    if (the.length) throw Errors.conflict(`Đã có thẻ ${the.map((t) => t.code).join(', ')} ghi tăng từ phiếu ${d.docNo} — xoá các thẻ đó ở phân hệ Tài sản (huỷ ghi tăng) trước`);
  }
  // Phiếu nhập kho có sẵn (nhập trước, mua sau) KHÔNG huỷ: hàng vẫn trong kho, trả về giá tạm tính.
  for (const l of [...d.links].reverse()) { if (l.role === ROLE_NHAP_TRUOC) await traTamTinhPhieuNhap(trx, auth, l.docKey); else await documentService.cancelIn(trx, auth, l.docKey, `${reason} ${d.docNo}`); }
  return d.links.map((l) => l.docNo);
}

export interface DongLichSuDc {
  id: string; docNo: string; docDate: string; kind: string; status: string; trangThai: TrangThaiDc; total: number;
  createdByName: string; createdAt: string; approvedBy: string | null; approvedAt: string | null;
  truoc?: { id: string; docNo: string }; reason?: string; huy?: { by: string; at: string; reason: string };
  /** Hoá đơn trên phiếu (số, ký hiệu, ngày, tiền, ghi chú thay thế / điều chỉnh) và số tệp đính kèm — xem luồng hoá đơn qua các lần điều chỉnh. */
  hoaDon: { no: string; serial?: string; date?: string; total?: number; note?: string }[]; soTep: number;
}

/** Lịch sử điều chỉnh: phiếu gốc + mọi phiếu điều chỉnh của chuỗi, theo thứ tự lập. */
export async function lichSuDieuChinh(trx: Db, tenantId: string, d: Pick<StoredDoc, 'id' | 'adjustOf'>): Promise<{ rootId: string; rows: DongLichSuDc[] }> {
  const rootId = d.adjustOf?.rootId || d.id;
  const rows = await sql<{ id: string; doc_no: string; doc_date: string; kind: string; status: string; total: string; created_by_name: string; created_at: Date; approved_by: string | null; approved_at: Date | null; data: Record<string, any>; so_tep: number }>`
    SELECT id::text, doc_no, doc_date::text, kind, status, total::text, created_by_name, created_at, approved_by, approved_at,
           jsonb_build_object('adjustOf', data->'adjustOf', 'adjustedBy', data->'adjustedBy', 'huy', data->'huy', 'invoices', data->'invoices',
             'invoice', CASE WHEN invoice_no IS NULL THEN NULL ELSE jsonb_build_object('no', invoice_no, 'serial', invoice_serial, 'date', invoice_date::text, 'total', data->'invoiceTotal') END) AS data,
           (SELECT COUNT(*) FROM document_attachments a WHERE a.tenant_id = purchase_documents.tenant_id AND a.doc_ref = 'mua-hang.document:' || purchase_documents.id AND a.archived_at IS NULL)::int AS so_tep
      FROM purchase_documents
     WHERE tenant_id = ${tenantId}::bigint AND (id = ${rootId}::bigint OR data->'adjustOf'->>'rootId' = ${rootId})
     ORDER BY created_at, id`.execute(trx);
  return {
    rootId,
    rows: rows.rows.map((r) => ({
      id: r.id, docNo: r.doc_no, docDate: String(r.doc_date).slice(0, 10), kind: r.kind, status: r.status,
      trangThai: trangThaiDc({ status: r.status as StoredDoc['status'], adjustedBy: r.data.adjustedBy ?? undefined }), total: toNumber(r.total),
      createdByName: r.created_by_name, createdAt: new Date(r.created_at).toISOString(), approvedBy: r.approved_by, approvedAt: r.approved_at ? new Date(r.approved_at).toISOString() : null,
      ...(r.data.adjustOf ? { truoc: { id: String(r.data.adjustOf.id), docNo: String(r.data.adjustOf.docNo) }, reason: r.data.adjustOf.reason } : {}),
      ...(r.data.huy ? { huy: r.data.huy } : {}),
      hoaDon: (Array.isArray(r.data.invoices) && r.data.invoices.length ? r.data.invoices : r.data.invoice ? [r.data.invoice] : [])
        .map((h: Record<string, unknown>) => ({ no: String(h.no ?? ''), ...(h.serial ? { serial: String(h.serial) } : {}), ...(h.date ? { date: String(h.date).slice(0, 10) } : {}), ...(h.total != null ? { total: Number(h.total) } : {}), ...(h.note ? { note: String(h.note) } : {}) })),
      soTep: Number(r.so_tep ?? 0),
    })),
  };
}
