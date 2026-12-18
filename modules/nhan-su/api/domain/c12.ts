/**
 * Đối chiếu thông báo C12-TS của cơ quan BHXH với số trích trên bảng lương (PHASE-044 G11, NT-NS-005) — logic thuần, không đọc CSDL.
 *
 * - Mỗi quỹ BHXH / BHYT / BHTN: chênh = số C12 − số trích trên bảng lương (tổng phải nộp của đơn vị × kỳ ở NSU17). Khớp = bằng nhau tới đồng.
 * - Trạng thái: `none` (chưa nhập C12 — không chặn), `matched`, `accepted` (lệch, đã có lý do chấp nhận — không chặn), `mismatch` (chặn nộp BH).
 */
// [2026-12-17 02:40 PM khanhtd] PHASE-044 — G11 / NT-NS-005: so C12-TS với số trích theo quỹ, trạng thái chặn nộp (đóng góp)
import { FUNDS, type FundKind } from './bao-hiem.js';

export type C12Amounts = Record<FundKind, number>;
export type C12Status = 'none' | 'matched' | 'accepted' | 'mismatch';
export type C12Fund = { kind: FundKind; notice: number | null; payroll: number; diff: number | null };

const cents = (n: number) => Math.round(n * 100);

/** So từng quỹ. `notice` null = chưa nhập C12. */
export function compareC12(notice: C12Amounts | null, payroll: C12Amounts, accepted: boolean): { funds: C12Fund[]; status: C12Status } {
  const funds = FUNDS.map((k) => {
    const n = notice ? notice[k] : null;
    return { kind: k, notice: n, payroll: payroll[k], diff: n === null ? null : (cents(n) - cents(payroll[k])) / 100 };
  });
  if (!notice) return { funds, status: 'none' };
  const off = funds.some((f) => f.diff !== 0);
  return { funds, status: !off ? 'matched' : accepted ? 'accepted' : 'mismatch' };
}

/** Kiểm số nhập: không âm, tối đa 2 số lẻ. Trả danh sách ô sai. */
export function checkC12Amounts(a: Partial<Record<FundKind | 'closingDue', number | null | undefined>>): { field: string; title: string }[] {
  const out: { field: string; title: string }[] = [];
  for (const k of [...FUNDS, 'closingDue'] as const) {
    const v = a[k];
    if (v === null || v === undefined) { if (k !== 'closingDue') out.push({ field: k, title: `Nhập số ${k.toUpperCase()} phải đóng trên C12-TS` }); continue; }
    if (!Number.isFinite(v) || v < 0 || Math.abs(cents(v) - v * 100) > 1e-6) {
      out.push({ field: k, title: k === 'closingDue' ? 'Số còn phải nộp cuối kỳ không âm, tối đa 2 số lẻ' : `Số ${k.toUpperCase()} không âm, tối đa 2 số lẻ` });
    }
  }
  return out;
}
