/**
 * Kiểm chi tạm ứng / chi lương — hàm thuần (PHASE-044 G03, G07; tài liệu nghiệp vụ lương §5.1 bước 1–2; phiếu NT-NS-001).
 */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G03 / G07 (S044-16, S044-20): trần tạm ứng theo công đã làm, chặn chi chuyển khoản sau khi đổi số tài khoản (đóng góp)
import { roundMoney } from '@bizcity/module-sdk';

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Chi chuyển khoản vào số tài khoản vừa đổi: chặn khi ngày đổi nằm trong `holdDays` ngày trước ngày chi (kể cả cùng ngày, hoặc ngày chi lùi trước ngày đổi).
 * Ví dụ holdDays = 3, đổi ngày 10: chi ngày 10–13 bị chặn, từ ngày 14 chi được. `changedOn` trống (số nhập lúc tạo hồ sơ) hoặc holdDays = 0 → không chặn.
 */
export function bankHoldBlocks(changedOn: string | null, payDate: string, holdDays: number): boolean {
  if (!changedOn || !(holdDays > 0)) return false;
  return changedOn >= addDays(payDate, -holdDays);
}

/** Ngày đầu tiên chi chuyển khoản được sau khi đổi số tài khoản. */
export const bankHoldUntil = (changedOn: string, holdDays: number) => addDays(changedOn, holdDays + 1);

/**
 * Trần tạm ứng của một người trong kỳ = công hưởng lương tới ngày chi × đơn giá ngày; đơn giá ngày = (lương HĐ + phụ cấp tính BHXH) / công chuẩn.
 * Làm tròn đồng. Công chuẩn ≤ 0 → 0 (không tạm ứng được).
 */
export function advanceCap(i: { baseSalary: number; insAllowance: number; standardDays: number; workedDays: number }): number {
  if (!(i.standardDays > 0) || !(i.workedDays > 0)) return 0;
  return roundMoney(((i.baseSalary + i.insAllowance) * i.workedDays) / i.standardDays);
}
