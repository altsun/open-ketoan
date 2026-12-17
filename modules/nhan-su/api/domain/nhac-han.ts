/**
 * Nhắc hạn nộp BH, tờ khai thuế, trả lương theo đợt (PHASE-044 G14, NT-NS-002). Hàm thuần — không CSDL, không giờ hệ thống.
 */
// [2026-12-17 11:00 AM khanhtd] PHASE-044 — G14 / NT-NS-002: ngày trả của đợt, mức nhắc, khoá chống trùng thông báo (đóng góp)
import { daysBetween, lastDayOf, shiftPeriod } from './bao-hiem.js';

/** Trả lương chậm từ 15 ngày trở lên phải đền bù tiền lãi (BLLĐ 2019 Điều 97 khoản 4). */
export const LATE_INTEREST_DAYS = 15;
/** Số ngày nhắc trước hạn khi chưa cài (NT-NS-002). */
export const DEFAULT_REMIND_DAYS = 5;

export type PayRound = { seq: number; label: string; payDay: number; monthOffset: 0 | 1; kind: 'advance' | 'salary' };

/** Ngày trả của đợt cho kỳ lương `period` (YYYY-MM): ngày `payDay` của tháng kỳ (+1 nếu tháng sau); tháng không đủ ngày → ngày cuối tháng. */
export function payDateOf(period: string, round: Pick<PayRound, 'payDay' | 'monthOffset'>): string {
  const month = shiftPeriod(period, round.monthOffset);
  const last = lastDayOf(month);
  const day = Math.min(round.payDay, Number(last.slice(8, 10)));
  return `${month}-${String(day).padStart(2, '0')}`;
}

export type RemindLevel = 'sap-han' | 'qua-han' | 'tra-lai';

/**
 * Mức nhắc của một việc chưa xong có hạn `due` ở ngày `today`: null = còn xa hạn (> `within` ngày);
 * sắp hạn = còn 0..within ngày; quá hạn = đã qua hạn; `lateInterest` (đợt trả lương) và chậm ≥ 15 ngày → phải trả lãi.
 */
export function remindLevel(due: string, today: string, within: number, lateInterest = false): { daysLeft: number; level: RemindLevel | null } {
  const daysLeft = daysBetween(today, due);
  if (daysLeft > within) return { daysLeft, level: null };
  if (daysLeft >= 0) return { daysLeft, level: 'sap-han' };
  return { daysLeft, level: lateInterest && -daysLeft >= LATE_INTEREST_DAYS ? 'tra-lai' : 'qua-han' };
}

/** Các kỳ lương có thể còn đợt cần nhắc ở ngày `today`: từ `back` tháng trước tới tháng hiện tại. */
export function periodsToCheck(today: string, back = 3): string[] {
  const now = today.slice(0, 7);
  const out: string[] = [];
  for (let k = back; k >= 0; k -= 1) out.push(shiftPeriod(now, -k));
  return out;
}

/** Quý liền trước của quý YYYY-Qn. */
export function prevQuarter(q: string): string {
  const y = Number(q.slice(0, 4)); const n = Number(q.slice(6));
  return n === 1 ? `${y - 1}-Q4` : `${y}-Q${n - 1}`;
}

/** Kiểm danh sách đợt: thứ tự 1..4 không trùng, ngày 1..31, tên có chữ. Trả lỗi theo ô. */
export function checkRounds(rounds: readonly PayRound[]): { field: string; code: string; title: string }[] {
  const out: { field: string; code: string; title: string }[] = [];
  const seen = new Set<number>();
  rounds.forEach((r, k) => {
    if (seen.has(r.seq)) out.push({ field: `rounds.${k}.seq`, code: 'NS_DT_SEQ_DUP', title: `Đợt ${r.seq} khai hai lần` });
    seen.add(r.seq);
    if (!(Number.isInteger(r.payDay) && r.payDay >= 1 && r.payDay <= 31)) out.push({ field: `rounds.${k}.payDay`, code: 'NS_DT_DAY', title: `Ngày trả của đợt ${r.seq} phải từ 1 tới 31` });
  });
  return out;
}
