// [2026-12-17 12:00 PM Nguyễn Văn Thủy] CSTM — đọc chính sách từ scan: không có số thì để trống, không lấy số của mẫu điền nhanh (đóng góp)
import { describe, expect, it } from 'vitest';
import { tuScan } from './QuetCs';
import { ruleText } from './quyTac';

describe('tuScan', () => {
  it('trưng bày không ghi tiền → chưa khai mức, không phải 900.000 của mẫu', () => {
    const p = tuScan({ ten: 'Thanh toán tiền trưng bày bằng cấn trừ công nợ', loai_de_xuat: 'khac', so_tien: null }, {}, '', '')!;
    expect(p.rule.cs).toBe('CS09'); expect(p.rule.amount).toBeUndefined(); expect(p.rule.scoring).toBeUndefined();
    expect(ruleText(p)).toContain('chưa khai mức');
  });
  it('có ghi tiền → giữ đúng số đọc được', () => {
    const p = tuScan({ ten: 'Trưng bày Standee', loai_de_xuat: 'trade_support', so_tien: 250000, rule: { cs: 'CS09', scoring: true } }, {}, '', '')!;
    expect(p.rule).toMatchObject({ cs: 'CS09', amount: 250000, scoring: true, cadence: 'month' });
  });
  it('loại khác thiếu quy tắc → khung trống, không số mẫu', () => {
    expect(tuScan({ ten: 'Hạn mức', loai_de_xuat: 'credit_limit' }, {}, '', '')!.rule.limit).toBe(0);
    expect(tuScan({ ten: 'Thưởng tháng', loai_de_xuat: 'period_rebate' }, {}, '', '')!.rule.tiers).toEqual([]);
    expect(tuScan({ ten: 'CK', loai_de_xuat: 'trade_discount' }, {}, '', '')!.rule.pct).toBe(0);
  });
});
