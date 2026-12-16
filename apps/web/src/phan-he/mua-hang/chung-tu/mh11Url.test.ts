// [2026-12-16 10:17 AM Võ Hoàng] PHASE-047 MH-17 — test bộ lọc MH11 trên URL (đóng góp)
import { describe, expect, it } from 'vitest';
import { boLocTuUrl, chuoiBoLoc, coBoLocTrenUrl, ganBoLoc, type BoLocMH11 } from './mh11Url';

const rong: BoLocMH11 = { search: '', from: '', to: '', branchCodes: '', whCodes: '', status: '', partner: '' };
const day: BoLocMH11 = { search: 'PN-01', from: '2026-12-01', to: '2026-12-16', branchCodes: 'CN01,CN02', whCodes: 'K1', status: 'draft', partner: 'NCC-A' };

describe('MH-17 — bộ lọc MH11 trên URL', () => {
  it('ghi rồi đọc lại đủ bảy trường', () => {
    expect(boLocTuUrl(ganBoLoc('', day))).toEqual(day);
  });
  it('chuỗi chuẩn không phụ thuộc thứ tự nhập, bỏ trường trống', () => {
    expect(chuoiBoLoc({ ...rong, status: 'draft', from: '2026-12-01' })).toBe('f.doc_date.gte=2026-12-01&f.status.eq=draft');
    expect(chuoiBoLoc(rong)).toBe('');
  });
  it('giữ tham số khác của màn, thay khoá danh sách cũ, bỏ tham số cũ cùng nghĩa', () => {
    const s = ganBoLoc('?loai=order&q=cu&f.status.eq=approved&trang-thai=approved&ncc=X', { ...rong, status: 'draft' });
    const p = new URLSearchParams(s.slice(1));
    expect(p.get('loai')).toBe('order');
    expect(p.get('q')).toBeNull();
    expect(p.get('f.status.eq')).toBe('draft');
    expect(p.get('trang-thai')).toBeNull();
    expect(p.get('ncc')).toBeNull();
  });
  it('liên kết cũ (?trang-thai, ?ncc) vẫn mở đúng bộ lọc khi chưa có khoá lõi; khoá lõi thắng khi có cả hai', () => {
    expect(boLocTuUrl('?trang-thai=pending_approval&ncc=NCC-B')).toEqual({ status: 'pending_approval', partner: 'NCC-B' });
    expect(boLocTuUrl('?trang-thai=approved&f.status.eq=draft').status).toBe('draft');
  });
  it('trường / phép lạ bị bỏ, không vỡ màn', () => {
    expect(boLocTuUrl('?f.status.gt=x&f.lam_bay.eq=1&f.doc_date.lte=2026-12-31')).toEqual({ to: '2026-12-31' });
  });
  it('có khoá lõi thì kỳ trống là không giới hạn kỳ; không có thì màn dùng kỳ mặc định', () => {
    expect(coBoLocTrenUrl('?f.status.eq=draft')).toBe(true);
    expect(coBoLocTrenUrl('?q=abc')).toBe(true);
    expect(coBoLocTrenUrl('?loai=order&trang-thai=draft')).toBe(false);
    expect(coBoLocTrenUrl('')).toBe(false);
  });
});
