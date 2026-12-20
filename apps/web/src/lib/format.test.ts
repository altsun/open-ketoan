// [2026-12-19 11:30 PM Võ Hoàng] PHASE-047 — I18N đợt 1: số theo ngôn ngữ đang chọn, tiếng Việt giữ nguyên, ngày không đổi (Q-I18N-2, Q-I18N-3) (đóng góp)
import { afterEach, describe, expect, it } from 'vitest';
import { datNgonNguSo, date, dateTime, localeSo, money, num, parseNum, price } from './format';

afterEach(() => datNgonNguSo('vi'));

describe('số theo ngôn ngữ', () => {
  it('mặc định tiếng Việt: chấm hàng nghìn, phẩy thập phân (như trước)', () => {
    expect(localeSo()).toBe('vi-VN');
    expect(money(1234567)).toBe('1.234.567');
    expect(money(1234567.456, { decimals: true })).toBe('1.234.567,46');
    expect(money(0, { blankZero: true })).toBe('');
    expect(price(506018.52)).toBe('506.018,52');
    expect(num(12.3456)).toBe('12,346');
    expect(parseNum('506.018,52')).toBe(506018.52);
    expect(parseNum('506.019')).toBe(506019);
    expect(parseNum('506018.52')).toBe(506018.52);
  });
  it('tiếng Anh: phẩy hàng nghìn, chấm thập phân; ô nhập đọc đúng kiểu đang hiện', () => {
    datNgonNguSo('en');
    expect(localeSo()).toBe('en-US');
    expect(money(1234567)).toBe('1,234,567');
    expect(money(1234567.456, { decimals: true })).toBe('1,234,567.46');
    expect(price(506018.52)).toBe('506,018.52');
    expect(num(12.3456)).toBe('12.346');
    expect(parseNum('506,018.52')).toBe(506018.52);
    expect(parseNum('506,019')).toBe(506019);
    expect(parseNum('506018.52')).toBe(506018.52);
    expect(parseNum(price(1234.5678))).toBe(1234.5678);
  });
  it('ngày giữ dd/mm/yyyy ở mọi ngôn ngữ', () => {
    datNgonNguSo('en');
    expect(date('2026-10-05')).toBe('05/10/2026');
    expect(dateTime('2026-12-03T18:00:00Z')).toBe('04/12/2026 01:00');
  });
  // [2026-12-19 11:59 PM Võ Hoàng] PHASE-047 — I18N đợt 2: num nhận số lẻ tối đa / tối thiểu, thay toLocaleString trên số (đóng góp)
  it('num: số lẻ tối đa / tối thiểu như toLocaleString cũ, theo ngôn ngữ', () => {
    expect(num(1234.5, 0)).toBe('1.235');
    expect(num(2, 3, 2)).toBe('2,00');
    expect(num(1.23456, 2, 2)).toBe('1,23');
    expect(num(null)).toBe('');
    datNgonNguSo('en');
    expect(num(1234.5, 2)).toBe('1,234.5');
    expect(num(2, 3, 2)).toBe('2.00');
    expect(num(2, 1, 4)).toBe('2.0');
  });
  it('ngôn ngữ lạ ⇒ tiếng Việt', () => {
    datNgonNguSo('xx');
    expect(money(1234567)).toBe('1.234.567');
  });
});
