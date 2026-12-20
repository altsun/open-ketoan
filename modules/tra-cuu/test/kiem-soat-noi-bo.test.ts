/** Logic thuần của TC02 Trung tâm kiểm soát nội bộ: số ngày chờ, thứ tự dòng, trạng thái lạ. */
import { describe, expect, it } from 'vitest';
import { soNgayCho, trangThaiCap, xepCap, xepCho, type CapDonVi, type DongCho } from '../web/lib/kiem-soat-noi-bo';

const cap = (unitCode: string, status: string, mismatchAmount = 0) => ({ unitCode, counterUnitCode: 'Z', status, mismatchAmount }) as CapDonVi;
const cho = (docNo: string, outDate: string | null) => ({ docNo, outDate, sku: 'A' }) as DongCho;

describe('TC02', () => {
  it('số ngày chờ: qua tháng, cùng ngày = 0, chưa có ngày xuất = null', () => {
    expect(soNgayCho('2026-10-30', '2026-11-02')).toBe(3);
    expect(soNgayCho('2026-11-02', '2026-11-02')).toBe(0);
    expect(soNgayCho(null, '2026-11-02')).toBeNull();
  });
  it('hàng chờ lâu nhất đứng đầu', () => {
    expect(xepCho([cho('B', '2026-11-02'), cho('A', '2026-10-01')]).map((r) => r.docNo)).toEqual(['A', 'B']);
  });
  it('cặp lệch và một phía đứng trước cặp khớp, lệch lớn trước', () => {
    expect(xepCap([cap('a', 'da_tat_toan'), cap('b', 'khop_con_mo'), cap('c', 'lech_that', 5), cap('d', 'mot_phia', 9)]).map((r) => r.unitCode)).toEqual(['d', 'c', 'b', 'a']);
  });
  // [2026-12-20 09:10 PM Nguyễn Văn Thủy] BL-02 — D7, D8: chữ trạng thái không gọi "khớp" khi còn chứng từ lệch
  it('UAT50 chữ trạng thái: khớp còn mở, lệch thật', () => {
    expect(trangThaiCap('khop_con_mo').text).toBe('Khớp, còn mở');
    expect(trangThaiCap('lech_that')).toEqual({ text: 'Lệch thật', badge: 'badge-bad' });
  });
  it('trạng thái chưa biết hiện nguyên mã, không coi là khớp', () => {
    expect(trangThaiCap('moi_la')).toEqual({ text: 'moi_la', badge: 'badge-warn' });
  });
});
