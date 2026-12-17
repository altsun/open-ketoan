/**
 * Truy lĩnh / truy thu kỳ sau cho bảng lương đã khoá (PHASE-044 G17, NT-NS-003) — hàm thuần, không chạm CSDL.
 *
 * Bảng lương tháng đã ghi sổ / đã chi không sửa; sai sót phát hiện sau đi bảng kỳ sau bằng dòng nhập tay có kỳ gốc:
 *   - số dương = truy lĩnh, số âm = truy thu; thành khoản thu nhập chịu thuế của kỳ chi trả (thuế theo kỳ chi);
 *   - phần truy lĩnh thuộc lương đóng BH: truy đóng theo tỷ lệ và trần của bảng gốc, cộng vào BH của bảng kỳ này
 *     (ghi sổ, phải nộp cùng kỳ này), lên D02-LT kỳ này là dòng điều chỉnh từ kỳ gốc.
 */
// [2026-12-17 11:14 AM khanhtd] PHASE-044 — G17 (NT-NS-003): dòng truy lĩnh / truy thu có kỳ gốc, truy đóng BH theo bảng gốc (đóng góp)
import type { FixedItem, PayFinding, PayParams } from './luong.js';

/** Một dòng điều chỉnh người lập nhập ở bảng lương nháp. */
export type Adjustment = { originPeriod: string; amount: number; reason: string; insBase: boolean };

export const BACK_PAY = 'TRUY_LINH';
export const CLAWBACK = 'TRUY_THU';
export const isAdjustmentItem = (code: string) => code === BACK_PAY || code === CLAWBACK;

const mmYyyy = (period: string) => `${period.slice(5, 7)}/${period.slice(0, 4)}`;

/** Khoản thu nhập của các dòng điều chỉnh (chịu thuế, kỳ chi trả). Nhãn ghi kỳ gốc và lý do để in bảng / phiếu lương lần ngược được. */
export function adjustmentItems(list: readonly Adjustment[]): FixedItem[] {
  return list.filter((a) => a.amount !== 0).map((a) => ({
    code: a.amount > 0 ? BACK_PAY : CLAWBACK,
    label: `${a.amount > 0 ? 'Truy lĩnh' : 'Truy thu'} kỳ ${mmYyyy(a.originPeriod)}: ${a.reason.trim()}`.slice(0, 120),
    amount: a.amount, tax: 'taxable' as const,
  }));
}

/**
 * Kiểm dòng điều chỉnh của một người. `locked` = các kỳ người đó có dòng trong bảng lương tháng đã ghi sổ / đã chi.
 * `field` dạng `adjustments.{j}.<ô>` — nơi gọi gắn tiền tố `lines[k].`.
 */
export function checkAdjustments(period: string, list: readonly Adjustment[], locked: ReadonlySet<string>): PayFinding[] {
  const f: PayFinding[] = [];
  list.forEach((a, j) => {
    const at = (x: string) => `adjustments.${j}.${x}`;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(a.originPeriod) || a.originPeriod >= period) {
      f.push({ field: at('originPeriod'), code: 'NS_TL_ORIGIN_PERIOD', title: `Kỳ gốc ${a.originPeriod || '(trống)'} phải là tháng trước kỳ ${period}`, level: 'block' });
    } else if (!locked.has(a.originPeriod)) {
      f.push({ field: at('originPeriod'), code: 'NS_TL_ORIGIN_OPEN', level: 'block',
        title: `Kỳ ${a.originPeriod} không có bảng lương tháng đã ghi sổ / đã chi của người này — bảng gốc chưa khoá thì sửa ngay bảng gốc` });
    }
    if (!Number.isFinite(a.amount) || a.amount === 0) f.push({ field: at('amount'), code: 'NS_TL_AMOUNT', title: 'Số tiền truy lĩnh (dương) / truy thu (âm) phải khác 0', level: 'block' });
    if (!a.reason.trim()) f.push({ field: at('reason'), code: 'NS_TL_REASON', title: 'Nhập lý do truy lĩnh / truy thu', level: 'block' });
    if (a.insBase && a.amount < 0) {
      f.push({ field: at('insBase'), code: 'NS_TL_INS_NEGATIVE', level: 'block',
        title: 'Truy thu không giảm lương đóng BH hồi tố được (chưa hỗ trợ) — bỏ chọn "lương đóng BH", điều chỉnh BH với cơ quan BHXH riêng' });
    }
  });
  return f;
}

/** Phần bảng gốc cần để truy đóng: lương đóng BH đã dùng, có đóng không, tỷ lệ và trần của kỳ gốc. */
export type OriginIns = {
  period: string;
  bhxhSal: number; bhtnSal: number; contributes: boolean;
  ins: PayParams['ins']; capBhxh: number; capBhtn: number;
};

/** Truy đóng BH của một kỳ gốc. oldWage / newWage = lương đóng BHXH trước / sau (dòng điều chỉnh D02-LT). */
export type BackIns = {
  period: string; oldWage: number; newWage: number;
  employee: { bhxh: number; bhyt: number; bhtn: number };
  employer: { bhxh: number; bhyt: number; bhtn: number; kpcd: number };
};

const r = Math.round;
const pct = (amount: number, p: number) => r((amount * p) / 100);

/**
 * Truy đóng trên phần lương đóng BH tăng `delta` của kỳ gốc. Lương đóng kỳ gốc dưới trần nghĩa là bằng đúng lương HĐ + phụ cấp,
 * nên lương mới = min(lương cũ + delta, trần); đã chạm trần thì không truy đóng. Kỳ gốc không đóng BH → null (nơi gọi cảnh báo).
 */
export function backInsurance(o: OriginIns, delta: number): BackIns | null {
  if (!o.contributes || delta <= 0) return null;
  const bhxhNew = Math.min(o.bhxhSal + delta, Math.max(o.capBhxh, o.bhxhSal));
  const bhtnNew = Math.min(o.bhtnSal + delta, Math.max(o.capBhtn, o.bhtnSal));
  const dx = bhxhNew - o.bhxhSal;
  const dt = bhtnNew - o.bhtnSal;
  if (dx <= 0 && dt <= 0) return null;
  return {
    period: o.period, oldWage: o.bhxhSal, newWage: bhxhNew,
    employee: { bhxh: pct(dx, o.ins.bhxhEmp), bhyt: pct(dx, o.ins.bhytEmp), bhtn: pct(dt, o.ins.bhtnEmp) },
    employer: { bhxh: pct(dx, o.ins.bhxhCo), bhyt: pct(dx, o.ins.bhytCo), bhtn: pct(dt, o.ins.bhtnCo), kpcd: pct(dx, o.ins.kpcdCo) },
  };
}

/** Cộng phần lương đóng BH tăng theo kỳ gốc (nhiều dòng cùng kỳ gộp lại). */
export function insDeltaByPeriod(list: readonly Adjustment[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of list) if (a.insBase && a.amount > 0) m.set(a.originPeriod, (m.get(a.originPeriod) ?? 0) + a.amount);
  return m;
}
