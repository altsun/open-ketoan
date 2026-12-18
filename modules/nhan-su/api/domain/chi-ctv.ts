/**
 * Bảng chi thu nhập cho cộng tác viên, thuê ngoài không có HĐLĐ (PHASE-044 G21, NT-NS-011; tài liệu nghiệp vụ lương §6.3, §6.5 dòng 2): hàm thuần.
 *
 * - Mỗi bảng là một lần chi cho mỗi người. Thuế: cư trú → vãng lai (từ ngưỡng thì khấu trừ tỷ lệ trên toàn bộ số chi, có cam kết năm thì 0);
 *   không cư trú → thuế suất không cư trú, không giảm trừ. Ngưỡng, tỷ lệ lấy từ thư viện tham số như bảng lương (domain/luong.ts).
 * - Ghi sổ: mỗi người một phiếu kế toán như đợt thưởng (Kernel chỉ nhận một chứng từ payroll mỗi chi nhánh × kỳ — Q044-2): lý do chi phí
 *   cộng tác viên (Nợ chi phí / Có 334), lý do thuế (Nợ 334 / Có 3335, đối tượng cơ quan thuế). Dùng lại bộ dựng phiếu của đợt thưởng.
 */
// [2026-12-18 12:06 PM khanhtd] PHASE-044 — G21 / NT-NS-011: hàm thuần bảng chi cộng tác viên (đóng góp)
import type { TaxMethod } from './luong.js';
import { buildBonusDocs, type Finding } from './thuong.js';

export const CTV_LABEL = 'Chi cộng tác viên, thuê ngoài';
export const ctvDocNo = (period: string, branchCode: string, runId: string) => `CTV-${period}-${branchCode}-${runId}`.slice(0, 64);
export const ctvLineDocKey = (runId: string, employeeId: string) => `nhan-su:ctv:${runId}:${employeeId}`;
export const ctvRunDocKey = (runId: string) => `nhan-su:ctv:${runId}`;

/** Cách khấu trừ của cộng tác viên: không có HĐLĐ nên không bao giờ lũy tiến. */
export const ctvTaxMethod = (taxResident: boolean): TaxMethod => (taxResident ? 'casual' : 'non_resident');

export function checkCtvHead(h: { period: string; title: string; basis: string }): Finding[] {
  const f: Finding[] = [];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(h.period)) f.push({ field: 'period', code: 'NS_BL_PERIOD', title: 'Kỳ chi không đúng dạng YYYY-MM', level: 'block' });
  if (!h.title.trim()) f.push({ field: 'title', code: 'NS_CTV_TITLE', title: 'Nhập tên bảng chi', level: 'block' });
  if (!h.basis.trim()) f.push({ field: 'basis', code: 'NS_CTV_BASIS', title: 'Nhập căn cứ chi: số hợp đồng dịch vụ, biên bản nghiệm thu / bảng kê thanh toán', level: 'block' });
  return f;
}

export function checkCtvLines(lines: { amount: number }[]): Finding[] {
  const f: Finding[] = [];
  lines.forEach((l, k) => {
    if (!(Number.isFinite(l.amount) && l.amount >= 0)) f.push({ field: `lines[${k}].amount`, code: 'NS_CTV_AMOUNT', title: 'Số chi phải là số không âm', level: 'block' });
  });
  return f;
}

export type CtvPostingSettings = { reasonContractor: string | null; reasonPit: string | null; remitTax: string | null };
export type CtvSource = {
  runId: string; period: string; branchCode: string; docDate: string; version: number; title: string;
  lines: { employeeId: string; employeeCode: string; employeeName: string; gross: number; pit: number }[];
};

/** Thiếu lý do / cơ quan thuế → chặn trước khi gửi sổ (không đoán tài khoản). */
export function checkCtvPosting(src: CtvSource, s: CtvPostingSettings): Finding[] {
  const f: Finding[] = [];
  if (!src.lines.length) f.push({ code: 'NS_SO_EMPTY', title: 'Bảng chi không có dòng nào', level: 'block' });
  if (!s.reasonContractor) {
    f.push({ field: 'settings.reasonContractor', code: 'NS_CTV_REASON_MISSING', title: 'Chưa khai lý do chi phí cộng tác viên, thuê ngoài (cài đặt bizcity.nhan_su.reason_contractor, lý do loại journal Nợ chi phí / Có 33411)', level: 'block' });
  }
  if (src.lines.some((l) => l.pit > 0)) {
    if (!s.reasonPit) {
      f.push({ field: 'settings.reasonContractorPit', code: 'NS_CTV_REASON_MISSING', title: 'Bảng chi có thuế TNCN mà chưa khai lý do thuế (bizcity.nhan_su.reason_contractor_pit, hoặc lý do thuế trên thưởng — Nợ 33411 / Có 3335)', level: 'block' });
    }
    if (!s.remitTax) f.push({ field: 'settings.remitTax', code: 'NS_CHI_REMIT_MISSING', title: 'Chưa khai mã cơ quan thuế (cài đặt bizcity.nhan_su.remit_tax) — dòng Có 3335 cần đối tượng', level: 'block' });
  }
  return f;
}

/** Mỗi người một phiếu kế toán (dòng chi phí, dòng thuế), khoá chứng từ / số chứng từ riêng của bảng chi cộng tác viên. */
export function buildCtvDocs(src: CtvSource, s: CtvPostingSettings) {
  const docs = buildBonusDocs({ ...src, kindLabel: CTV_LABEL }, { reasonBonus: s.reasonContractor, reasonBonusPit: s.reasonPit, remitTax: s.remitTax });
  return docs.map((d, k) => ({ ...d, docKey: ctvLineDocKey(src.runId, src.lines[k]!.employeeId), docNo: `${ctvDocNo(src.period, src.branchCode, src.runId)}-${k + 1}`.slice(0, 64) }));
}
