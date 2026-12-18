/**
 * PHASE-044 G18 — tờ khai quyết toán thuế TNCN năm 05/QTT-TNCN (mẫu TT 89/2026), tờ khai chính. Hàm thuần: không chạm CSDL, không viết số tài khoản.
 * Ánh xạ chỉ tiêu theo NT-NS-012 mục 3 (đề xuất, **chờ kế toán xác nhận**; quyết định 18/12/2026 "làm tờ khai chính, phụ lục chờ").
 *
 * - Mục I lấy từ dòng thuế của mọi bảng đã ghi sổ có kỳ chi trong năm, tính bằng chính `declare05KK` của tờ khai quý ([15]–[19] như quý;
 *   [22]–[24] = [20]–[22] quý; [30]–[32] = [29]–[31] quý; [33]–[35] = [42]–[44] quý). [21] = người cư trú có giảm trừ bản thân ở ít nhất một kỳ.
 * - Mục II từ dòng đủ điều kiện của bảng quyết toán năm đã ghi sổ: [37] số người, [38] đã khấu trừ, [40] thuế phải nộp.
 * - [20], [25]–[29], [36], [39], [42], [43] chưa có dữ liệu nguồn ⇒ 0. [41] (miễn số còn phải nộp ≤ 50.000 đ) chỉ báo, không tự trừ (Q-QTT-2).
 * - [44] / [45] = ([40] − [38] − [41] − [42] − [43]) dương / âm.
 */
// [2026-12-18 09:00 PM khanhtd] PHASE-044 — G18 / NT-NS-012: chỉ tiêu 05/QTT-TNCN, kiểm trước khi nộp, hạn nộp năm (đóng góp)
import { roundMoney } from '@bizcity/module-sdk';
import { declare05KK, quarterOf, type DeclRow } from './to-khai.js';

type Finding = { field?: string; code: string; title: string; level: 'block' | 'warn' };
const vnd = (n: number) => new Intl.NumberFormat('vi-VN').format(n);

export const QTT_KEYS = [
  'c15', 'c16', 'c17', 'c18', 'c19', 'c20', 'c21', 'c22', 'c23', 'c24', 'c25', 'c26', 'c27', 'c28', 'c29', 'c30', 'c31', 'c32',
  'c33', 'c34', 'c35', 'c36', 'c37', 'c38', 'c39', 'c40', 'c41', 'c42', 'c43', 'c44', 'c45',
] as const;
export type QttKey = (typeof QTT_KEYS)[number];
export type QttFigures = Record<QttKey, number>;

/** Dòng đủ điều kiện của bảng quyết toán năm đã ghi sổ (mục II). */
export type SettledLine = { employeeId: string; withheld: number; annualTax: number; diff: number };

/** Ngưỡng [41] chỉ để báo (Q-QTT-2 chưa chốt ngưỡng, cách hạch toán) — không dùng tính số tờ khai. */
export const SMALL_DUE_INFO = 50_000;

export function declare05QTT(rows: DeclRow[], settled: SettledLine[]): QttFigures {
  const k = declare05KK(rows);
  const c21 = new Set(rows.filter((r) => r.taxMethod !== 'non_resident' && r.deductions.self > 0).map((r) => r.employeeId)).size;
  const c37 = new Set(settled.map((l) => l.employeeId)).size;
  const c38 = roundMoney(settled.reduce((s, l) => s + l.withheld, 0));
  const c40 = roundMoney(settled.reduce((s, l) => s + l.annualTax, 0));
  const c41 = 0;
  const c42 = 0;
  const c43 = 0;
  const net = roundMoney(c40 - c38 - c41 - c42 - c43);
  return {
    c15: k.c15, c16: k.c16, c17: k.c17, c18: k.c18, c19: k.c19, c20: 0, c21,
    c22: k.c20, c23: k.c21, c24: k.c22, c25: 0, c26: 0, c27: 0, c28: 0, c29: 0,
    c30: k.c29, c31: k.c30, c32: k.c31, c33: k.c42, c34: k.c43, c35: k.c44, c36: 0,
    c37, c38, c39: 0, c40, c41, c42, c43, c44: Math.max(0, net), c45: Math.max(0, -net),
  };
}

/** Dòng quyết toán còn phải nộp từ 1 đ tới ngưỡng [41] — chỉ báo để kế toán xem xét (không tự miễn). */
export function smallDue(settled: SettledLine[]): { people: number; amount: number } {
  const s = settled.filter((l) => l.diff > 0 && l.diff <= SMALL_DUE_INFO);
  return { people: s.length, amount: roundMoney(s.reduce((a, l) => a + l.diff, 0)) };
}

/**
 * Kiểm trước khi nộp (NT-NS-012 mục 4). `quarters`: mỗi quý của năm — [42] đã khai ở lần nộp gần nhất (null = chưa nộp) và [42] tính lại nay.
 * `authorized` = số người uỷ quyền quyết toán của năm.
 */
export function check05QTT(f: QttFigures, quarters: { period: string; declared: number | null; now: number }[], authorized: number): Finding[] {
  const out: Finding[] = [];
  const block = (code: string, title: string) => out.push({ code, title, level: 'block' });
  const warn = (code: string, title: string) => out.push({ code, title, level: 'warn' });
  if (f.c16 > f.c15) block('NS_QTT_C16', `[16] (${f.c16}) lớn hơn [15] (${f.c15})`);
  if (f.c30 > f.c22) block('NS_QTT_C30', '[30] lớn hơn [22]');
  for (const q of quarters) {
    if (q.now === 0 && q.declared === null) continue;
    if (q.declared === null) warn('NS_QTT_QUARTER_MISSING', `Quý ${q.period} có thuế đã khấu trừ ${vnd(q.now)} đ nhưng chưa ghi nhận nộp 05/KK`);
    else if (roundMoney(q.declared) !== roundMoney(q.now)) warn('NS_QTT_QUARTER_DIFF', `Quý ${q.period}: [42] đã khai ${vnd(q.declared)} đ, số nay ${vnd(q.now)} đ — khai bổ sung quý trước khi quyết toán`);
  }
  if (authorized > 0 && f.c37 === 0) warn('NS_QTT_NO_SETTLEMENT', `Có ${authorized} người uỷ quyền quyết toán nhưng năm chưa có bảng quyết toán đã ghi sổ — mục II bằng 0`);
  return out;
}

/** Hạn nộp 05/QTT: ngày cuối tháng thứ 3 sau năm (năm 2026 → 31/03/2027). */
export const yearDeadline = (year: number) => `${year + 1}-03-31`;

/** Các quý của năm. */
export const quartersOf = (year: number) => [1, 4, 7, 10].map((m) => quarterOf(`${year}-${String(m).padStart(2, '0')}`));
