/**
 * NHÂN BẢN CHỨNG TỪ MUA — phiếu mới (nháp) chép từ một phiếu có sẵn: NCC, chi nhánh, phân kho, mục đích, hợp đồng, cách chiết khấu,
 * dòng hàng (SL, giá, CK, thuế, TK trên dòng). Không chép: số phiếu, hoá đơn, chứng từ gốc (đơn đặt / phiếu nhập được tham chiếu),
 * số lô / hạn dùng, lịch sử ghi sổ. Ngày hạch toán = hôm nay.
 */
// [2026-12-13 Nguyễn Văn Thủy] UXMH — tiện ích Nhân bản (danh sách MH11, menu Tiện ích của phiếu) (đóng góp)
import type { PDoc } from '@bizcity/mua-hang-domain';
import { today } from './index';

export function nhanBanPhieu(d: PDoc): PDoc {
  const t = Date.now();
  const bo = new Set(['id', 'docNo', 'status', 'invoice', 'invoices', 'refIds', 'links', 'checks', 'policyTrace', 'adjust', 'adjustments', 'boGhiSo', 'daXoa',
    'override', 'outsideOrder', 'receivedDate', 'invoiceFix', 'allocation', 'rebate', 'approvedAt', 'approvedBy', 'approvedByLabel', 'createdAt', 'createdBy',
    'createdByName', 'createdByLabel', 'updatedAt', 'totals', 'ledger', 'stockReceiptKey', 'invoiceQty', 'revision']);
  const goc = Object.fromEntries(Object.entries(d as unknown as Record<string, unknown>).filter(([k]) => !bo.has(k))) as unknown as PDoc;
  return {
    ...goc,
    id: `new-${t}`, docNo: '', status: 'draft', docDate: today(),
    lines: d.lines.map((l, i) => {
      const { lotNo: _lo, expDate: _hd, refLineKey: _r, ...giu } = l as typeof l & { lotNo?: string; expDate?: string; refLineKey?: string };
      void _lo; void _hd; void _r;
      return { ...giu, lineKey: `nb${t}-${i}` };
    }),
  };
}

/**
 * [2026-12-16 10:00 PM Nguyễn Văn Thủy] DIEUCHINH — PHIẾU ĐIỀU CHỈNH (đóng góp): chép NGUYÊN phiếu đã ghi sổ (dòng, hoá đơn, chứng từ gốc, lô / hạn dùng,
 * ngày hạch toán) thành phiếu mới chưa ghi — số trống (Ghi thì cấp số tiếp theo của dải), mang adjustOf trỏ phiếu được điều chỉnh + phiếu gốc.
 * Chưa bấm Ghi / Ghi sổ thì chưa có gì: phiếu cũ giữ nguyên.
 */
export function phieuDieuChinh(goc: PDoc & { adjustOf?: { rootId?: string; rootDocNo?: string } }): PDoc & { adjustOf: { id: string; docNo: string; rootId: string; rootDocNo: string; reason: string } } {
  const t = Date.now();
  const bo = new Set(['id', 'docNo', 'status', 'links', 'checks', 'policyTrace', 'adjust', 'adjustments', 'boGhiSo', 'daXoa', 'override', 'adjustOf', 'adjustedBy', 'huy',
    'approvedAt', 'approvedBy', 'approvedByLabel', 'approvedActor', 'createdAt', 'createdBy', 'createdByName', 'createdByLabel', 'updatedAt', 'totals', 'ledger', 'debt', 'revision', 'isDemo']);
  const ban = Object.fromEntries(Object.entries(goc as unknown as Record<string, unknown>).filter(([k]) => !bo.has(k))) as unknown as PDoc;
  return {
    ...ban, id: `new-${t}`, docNo: '', status: 'draft',
    adjustOf: { id: goc.id, docNo: goc.docNo, rootId: goc.adjustOf?.rootId || goc.id, rootDocNo: goc.adjustOf?.rootDocNo || goc.docNo, reason: '' },
  };
}
