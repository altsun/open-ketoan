// @bizcity-layer P permissions
// [2026-12-20 12:57 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-32: lệnh theo mã tệp đính kèm tính chi nhánh của chứng từ mà tệp gắn vào
/**
 * Tệp đính kèm không có cột chi nhánh: chi nhánh là của chứng từ ở `doc_ref`.
 *   ledger.event:<docKey>   → chi nhánh của chứng từ trong sổ
 *   kho.stock_count:<id>    → chi nhánh của biên bản kiểm kê
 *   còn lại                 → sổ chứng từ chung (business_documents)
 * Không tìm thấy chi nhánh (tệp của hồ sơ dùng chung, vd nhà cung cấp) → rỗng, giữ cách cũ.
 */
import { sql } from 'kysely';
import { db } from '../../db/client.js';
import { dangKyChiNhanhBanGhi, motMa, soId } from './quyen-chi-nhanh.js';

// [2026-12-20 01:33 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-33: tra theo docRef dùng chung cho lệnh theo mã tệp, lệnh gắn tệp và lệnh xem danh sách
/** Chi nhánh của chứng từ `docRef`; `caNhan` = thêm chi nhánh nhận của phiếu chuyển kho (bên nhận chỉ xem và tải). */
const theoChungTu = async (t: string, docRef: unknown, caNhan: boolean): Promise<string[]> => {
  if (typeof docRef !== 'string' || !docRef) return [];
  return motMa((await sql<{ c: string | null }>`
    WITH tep AS (SELECT ${docRef}::text AS doc_ref)
    SELECT b.code AS c FROM tep JOIN accounting_events e ON e.tenant_id = ${t} AND e.doc_key = substr(tep.doc_ref, 14) JOIN branches b ON b.id = e.branch_id WHERE tep.doc_ref LIKE 'ledger.event:%'
    UNION SELECT s.branch_code FROM tep JOIN stock_counts s ON s.tenant_id = ${t} AND s.id::text = substr(tep.doc_ref, 17) AND tep.doc_ref LIKE 'kho.stock\\_count:%'
    UNION SELECT d.branch_code FROM tep JOIN business_documents d ON d.tenant_id = ${t} AND d.doc_ref = tep.doc_ref AND d.branch_code <> ''
    UNION SELECT k.to_branch_code FROM tep JOIN stock_transfer_docs k ON ${caNhan} AND k.tenant_id = ${t} AND k.out_doc_key = substr(tep.doc_ref, 14) AND tep.doc_ref LIKE 'ledger.event:%'`.execute(db)).rows);
};
const theoTep = (caNhan: boolean) => async (t: string, p: Readonly<Record<string, string>>) => {
  const id = soId(p.id);
  if (!id) return [];
  const r = (await sql<{ doc_ref: string }>`SELECT doc_ref FROM document_attachments WHERE tenant_id = ${t} AND id = ${id}`.execute(db)).rows[0];
  return theoChungTu(t, r?.doc_ref, caNhan);
};
const theoYeuCau = (caNhan: boolean) => (t: string, _p: unknown, than?: unknown) => theoChungTu(t, (than as { docRef?: unknown } | null | undefined)?.docRef, caNhan);

dangKyChiNhanhBanGhi({ url: /^\/api\/v1\/(document-attachments|purchase\/attachments)\/:id(\/.*)?$/, tra: theoTep(false), docMotPhia: theoTep(true) });
dangKyChiNhanhBanGhi({ url: /^\/api\/v1\/document-attachments$/, tra: theoYeuCau(false), docMotPhia: theoYeuCau(true) });
