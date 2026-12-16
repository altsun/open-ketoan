// [2026-12-16 09:15 PM khanhtd] PHASE-044 — đồng bộ DM04: hồ sơ là gốc, giữ ô khác của danh mục (đóng góp)
import { describe, expect, it } from 'vitest';
import { chuaCoHoSo, dm04Body, type Dm04Row } from '../web/dm04.js';

const row = (p: Partial<Dm04Row> = {}): Dm04Row => ({ code: 'NV01', name: 'Nguyễn Văn A', parentCode: null, note: '', isActive: true, extra: {}, ...p });

describe('dm04Body — thân PUT đưa DM04 theo hồ sơ', () => {
  it('đã khớp tên và trạng thái thì không ghi', () => {
    expect(dm04Body(row(), 'Nguyễn Văn A', true)).toBeNull();
  });
  it('đổi tên: giữ ghi chú, mã cấp cha, thông tin thêm của DM04', () => {
    const cur = row({ note: 'ca sáng', parentCode: 'KHO', extra: { pos: 'NV-7' } });
    expect(dm04Body(cur, 'Nguyễn Văn B', true)).toEqual({ name: 'Nguyễn Văn B', note: 'ca sáng', isActive: true, extra: { pos: 'NV-7' }, parentCode: 'KHO' });
  });
  it('ngừng dùng hồ sơ → DM04 ngừng dùng, tên giữ nguyên', () => {
    expect(dm04Body(row({ note: 'x' }), 'Nguyễn Văn A', false)).toEqual({ name: 'Nguyễn Văn A', note: 'x', isActive: false, extra: {} });
  });
  it('mã chưa có ở DM04 → thân tối thiểu, không có parentCode', () => {
    expect(dm04Body(undefined, 'Trần Thị C', true)).toEqual({ name: 'Trần Thị C', note: '', isActive: true, extra: {} });
  });
});

describe('chuaCoHoSo — nhân viên DM04 chưa có hồ sơ', () => {
  it('bỏ mã đã có hồ sơ (cả hồ sơ ngừng dùng) và mã DM04 ngừng dùng', () => {
    const dm = [row({ code: 'NV01' }), row({ code: 'NV02' }), row({ code: 'NV03', isActive: false }), row({ code: 'NV04' })];
    expect(chuaCoHoSo(dm, [{ code: 'NV01' }, { code: 'NV04' }]).map((d) => d.code)).toEqual(['NV02']);
  });
});
