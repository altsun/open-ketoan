/** PHASE-044 G03 / G07 — hàm thuần: chặn chi chuyển khoản sau khi đổi số tài khoản, trần tạm ứng theo công đã làm (phiếu NT-NS-001). */
// [2026-12-16 09:32 AM khanhtd] PHASE-044 — G03 / G07: test hàm thuần (đóng góp)
import { describe, expect, it } from 'vitest';
import { advanceCap, bankHoldBlocks, bankHoldUntil } from '../api/domain/tam-ung.js';

describe('bankHoldBlocks — đổi số tài khoản ngày 10, chặn 3 ngày', () => {
  it.each([
    ['2026-11-10', true], ['2026-11-11', true], ['2026-11-13', true], ['2026-11-14', false], ['2026-11-09', true],
  ])('chi ngày %s → chặn %s', (payDate, blocked) => {
    expect(bankHoldBlocks('2026-11-10', payDate, 3)).toBe(blocked);
  });
  it('số nhập lúc tạo hồ sơ (không có ngày đổi) hoặc cài đặt 0 ngày → không chặn', () => {
    expect(bankHoldBlocks(null, '2026-11-10', 3)).toBe(false);
    expect(bankHoldBlocks('2026-11-10', '2026-11-10', 0)).toBe(false);
  });
  it('qua cuối tháng, ngày chi được đầu tiên', () => {
    expect(bankHoldBlocks('2026-11-29', '2026-12-02', 3)).toBe(true);
    expect(bankHoldBlocks('2026-11-29', '2026-12-03', 3)).toBe(false);
    expect(bankHoldUntil('2026-11-10', 3)).toBe('2026-11-14');
  });
});

describe('advanceCap — công đã làm × (lương HĐ + phụ cấp tính BH) / công chuẩn', () => {
  it('26.000.000, 26 công chuẩn, 10 công → 10.000.000', () => {
    expect(advanceCap({ baseSalary: 26_000_000, insAllowance: 0, standardDays: 26, workedDays: 10 })).toBe(10_000_000);
  });
  it('có phụ cấp, nửa công, làm tròn đồng', () => {
    expect(advanceCap({ baseSalary: 10_000_000, insAllowance: 1_000_000, standardDays: 26, workedDays: 7.5 })).toBe(3_173_077);
  });
  it('chưa có công hoặc công chuẩn 0 → 0', () => {
    expect(advanceCap({ baseSalary: 10_000_000, insAllowance: 0, standardDays: 26, workedDays: 0 })).toBe(0);
    expect(advanceCap({ baseSalary: 10_000_000, insAllowance: 0, standardDays: 0, workedDays: 5 })).toBe(0);
  });
});
