/**
 * Logic thuần của nộp BH theo đơn vị BHXH và D02-LT (PHASE-044 G04 / G05) — không đọc CSDL, test được không cần máy chủ.
 *
 * - Hạn nộp = ngày cuối tháng của kỳ lương; còn ≤ 5 ngày → "sap-han", quá hạn mà chưa nộp đủ → "qua-han" (chốt 16/12/2026).
 * - Chứng từ nộp gộp: manual_journal của MỘT chi nhánh, mỗi quỹ một dòng (lý do loại journal Nợ 338x / Có tiền do kế toán khai), đối tượng
 *   = cơ quan BHXH của đơn vị. Lõi chưa có chi nhánh theo dòng bút toán (obs-0006) nên một phiếu nộp gộp = nhiều chứng từ, mỗi chi nhánh một.
 * - D02-LT: tăng / giảm / điều chỉnh mức đóng theo luật chốt 16/12/2026 (NT-NS-001 bước 7).
 */
// [2026-12-16 03:19 PM khanhtd] PHASE-044 — G04 / G05 (S044-17, S044-18): hạn nộp BH, chứng từ nộp gộp theo chi nhánh, phân loại D02-LT (đóng góp)
import { roundMoney } from '@bizcity/module-sdk';

export type FundKind = 'bhxh' | 'bhyt' | 'bhtn';
export const FUNDS: readonly FundKind[] = ['bhxh', 'bhyt', 'bhtn'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Ngày cuối tháng của kỳ YYYY-MM. */
export function lastDayOf(period: string): string {
  const [y, m] = period.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${period}-${pad(d)}`;
}

export function firstDayOf(period: string): string {
  return `${period}-01`;
}

/** Kỳ liền trước / liền sau của YYYY-MM. */
export function shiftPeriod(period: string, by: number): string {
  const [y, m] = period.split('-').map(Number) as [number, number];
  const t = y * 12 + (m - 1) + by;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
}

const dayNo = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86_400_000;

export type DeadlineState = 'da-nop' | 'con-han' | 'sap-han' | 'qua-han';

/** Số ngày từ `from` tới `to` (YYYY-MM-DD; âm khi `to` trước `from`). */
export const daysBetween = (from: string, to: string) => dayNo(to) - dayNo(from);

/**
 * Trạng thái hạn nộp của đơn vị × kỳ ở ngày `today`: còn số phải nộp mới xét hạn. `within` = số ngày nhắc trước hạn
 * (cài đặt bizcity.nhan_su.remind_days, NT-NS-002; mặc định 5).
 */
// [2026-12-17 10:55 AM khanhtd] PHASE-044 — G14 / NT-NS-002: số ngày nhắc lấy từ cài đặt thay cho 5 viết cứng (đóng góp)
export function deadlineState(period: string, today: string, due: number, within = 5): { deadline: string; daysLeft: number; state: DeadlineState } {
  const deadline = lastDayOf(period);
  const daysLeft = dayNo(deadline) - dayNo(today);
  if (!(roundMoney(due) > 0)) return { deadline, daysLeft, state: 'da-nop' };
  return { deadline, daysLeft, state: daysLeft < 0 ? 'qua-han' : daysLeft <= within ? 'sap-han' : 'con-han' };
}

export type RemitDocIn = {
  docKey: string; docNo: string; branchCode: string; payDate: string; partnerCode: string; description: string;
  lines: { kind: FundKind; reasonCode: string; amount: number; label: string }[];
};

/** Chứng từ nộp BH của một chi nhánh trong phiếu gộp: mỗi quỹ có số > 0 một dòng, cùng đối tượng cơ quan BHXH của đơn vị. */
export function buildRemitDoc(p: RemitDocIn) {
  const lines = p.lines.filter((l) => roundMoney(l.amount) > 0).map((l) => ({
    lineKey: l.kind, reasonCode: l.reasonCode, amount: roundMoney(l.amount), description: `${l.label} — ${p.description}`, partnerCode: p.partnerCode,
  }));
  const total = roundMoney(lines.reduce((a, l) => a + l.amount, 0));
  return {
    docType: 'manual_journal' as const, docKey: p.docKey, version: 1, branchCode: p.branchCode, docNo: p.docNo, docDate: p.payDate,
    description: p.description, sourceSystem: 'nhan-su', lines, totals: { total },
  };
}

// ── D02-LT ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type Coverage = { start: string; end: string | null; base: number; allowance: number; contractNo: string };
export type D02Kind = 'tang' | 'giam' | 'dieu-chinh';
export type D02Row = { kind: D02Kind; reason: string; from: string; oldWage: number | null; newWage: number | null; contractNo: string };

/** Hợp đồng có đóng BH phủ ngày `day` (bắt đầu muộn nhất). */
function coverOn(list: readonly Coverage[], day: string): Coverage | null {
  let pick: Coverage | null = null;
  for (const c of list) if (c.start <= day && (c.end === null || c.end >= day) && (!pick || c.start > pick.start)) pick = c;
  return pick;
}
const touches = (list: readonly Coverage[], from: string, to: string) => list.some((c) => c.start <= to && (c.end === null || c.end >= from));
const wageOf = (c: Coverage) => roundMoney(c.base + c.allowance);
const nextDay = (d: string) => new Date((dayNo(d) + 1) * 86_400_000).toISOString().slice(0, 10);

/**
 * Biến động D02-LT của một người trong kỳ (luật chốt 16/12/2026):
 * - tăng: có hợp đồng đóng BH bắt đầu trong tháng mà tháng trước chưa đóng;
 * - giảm: nghỉ việc (ngày làm cuối trong tháng), hết hợp đồng đóng BH trong tháng không nối tiếp, hoặc RO / Ô / TS ≥ 14 ngày trong tháng;
 * - điều chỉnh: đang đóng cả hai tháng, mức đóng (lương HĐ + phụ cấp tính BH) cuối tháng khác cuối tháng trước.
 */
export function d02Changes(period: string, list: readonly Coverage[], lastDay: string | null, leaveDays: number): D02Row[] {
  const from = firstDayOf(period);
  const to = lastDayOf(period);
  const pTo = lastDayOf(shiftPeriod(period, -1));
  if (!touches(list, from, to)) return [];
  const before = touches(list, firstDayOf(shiftPeriod(period, -1)), pTo);
  const out: D02Row[] = [];
  const up = before ? null : increase(list, from, to);
  if (up) out.push(up);
  const down = decrease(list, from, to, lastDay, leaveDays);
  if (down) out.push(down);
  const adj = before && !out.length ? adjust(list, from, to, pTo) : null;
  if (adj) out.push(adj);
  return out;
}

/** Tăng: hợp đồng đóng BH bắt đầu sớm nhất trong tháng (gọi khi tháng trước chưa đóng). */
function increase(list: readonly Coverage[], from: string, to: string): D02Row | null {
  const first = list.filter((c) => c.start >= from && c.start <= to).sort((a, b) => a.start.localeCompare(b.start))[0];
  return first ? { kind: 'tang', reason: 'Hợp đồng có đóng BH bắt đầu trong tháng', from: first.start, oldWage: null, newWage: wageOf(first), contractNo: first.contractNo } : null;
}

/** Giảm: nghỉ việc trong tháng; không thì hết hợp đồng không nối tiếp; không thì RO / Ô / TS ≥ 14 ngày. */
function decrease(list: readonly Coverage[], from: string, to: string, lastDay: string | null, leaveDays: number): D02Row | null {
  const row = (reason: string, at: string, c: Coverage | null): D02Row => ({ kind: 'giam', reason, from: at, oldWage: c ? wageOf(c) : null, newWage: null, contractNo: c?.contractNo ?? '' });
  if (lastDay && lastDay >= from && lastDay <= to) return row('Nghỉ việc', nextDay(lastDay), coverOn(list, lastDay));
  const ended = list.find((c) => c.end !== null && c.end >= from && c.end <= to && !coverOn(list, nextDay(c.end)));
  if (ended) return row('Hết hợp đồng không nối tiếp', nextDay(ended.end!), ended);
  if (leaveDays >= 14) return row(`Nghỉ không lương / ốm / thai sản ${leaveDays} ngày trong tháng`, from, coverOn(list, to) ?? coverOn(list, from));
  return null;
}

/** Điều chỉnh: mức đóng cuối tháng khác cuối tháng trước. */
function adjust(list: readonly Coverage[], from: string, to: string, pTo: string): D02Row | null {
  const now = coverOn(list, to);
  const was = coverOn(list, pTo);
  if (!now || !was || wageOf(now) === wageOf(was)) return null;
  return { kind: 'dieu-chinh', reason: 'Đổi mức đóng (lương hợp đồng + phụ cấp tính BH)', from: now.start > pTo ? now.start : from, oldWage: wageOf(was), newWage: wageOf(now), contractNo: now.contractNo };
}
