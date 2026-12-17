// [2026-12-17 09:20 AM Võ Hoàng] NGHIEM-THU — NT-BH-131: kiểm lô trên dòng đề nghị — không chọn = tự lấy hạn gần trước; chọn = lô đang còn tồn (đóng góp)
import { describe, expect, it } from 'vitest';
import { kiemLo } from '../api/service.js';

const lots = [
  { sku: 'A', lotNo: 'L1', expDate: '2027-01-31', qty: 5 },
  { sku: 'A', lotNo: 'L2', expDate: '2027-06-30', qty: 10 },
];
const dong = (lotNo: string, qty = 1, expDate: string | null = null) => ({ sku: 'A', qty, lotNo, expDate });

describe('NT-BH-131 — kiểm lô đề nghị điều chuyển', () => {
  it('không chọn lô → để trống, bỏ hạn dùng gõ tay (sổ tự lấy hạn gần trước)', () => {
    expect(kiemLo([dong('', 1, '2030-01-01')], lots)).toEqual({ lines: [dong('', 1, null)], findings: [] });
  });
  it('chọn lô có trong tồn → hạn dùng theo lô (không theo ô gõ), khớp không phân biệt hoa thường', () => {
    expect(kiemLo([dong('l2', 3, '2099-01-01')], lots).lines[0]).toEqual({ sku: 'A', qty: 3, lotNo: 'L2', expDate: '2027-06-30' });
  });
  it('lô gõ linh tinh → chặn; các dòng cùng lô vượt tồn lô → chặn', () => {
    expect(kiemLo([dong('XYZ')], lots).findings[0]).toMatchObject({ code: 'DNDC_LOT_UNKNOWN' });
    const r = kiemLo([dong('L1', 3), dong('L1', 3)], lots);
    expect(r.findings).toEqual([expect.objectContaining({ code: 'DNDC_LOT_OVER', title: expect.stringContaining('chỉ còn 5') })]);
  });
});
