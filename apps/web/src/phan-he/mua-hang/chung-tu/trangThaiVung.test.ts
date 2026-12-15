// [2026-12-16 12:28 AM Võ Hoàng] PHASE-047 MH-16 — test trạng thái vùng danh sách MH11 (đóng góp)
import { describe, expect, it } from 'vitest';
import { trangThaiVung } from './trangThaiVung';

describe('MH-16 — trạng thái vùng danh sách chứng từ mua', () => {
  it('đang tải lần đầu ⇒ vòng tải', () => {
    expect(trangThaiVung({ isLoading: true, coDuLieu: false, loi: null })).toBe('tai');
  });
  it('tải hỏng khi chưa có dữ liệu ⇒ chỉ hộp lỗi, không còn vòng tải quay mãi', () => {
    expect(trangThaiVung({ isLoading: false, coDuLieu: false, loi: new Error('mất mạng') })).toBe('loi');
  });
  it('tải lại hỏng khi đã có dữ liệu cũ ⇒ vẫn vẽ bảng (hộp lỗi ở trên)', () => {
    expect(trangThaiVung({ isLoading: false, coDuLieu: true, loi: new Error('mất mạng') })).toBe('san');
  });
  it('đã có dữ liệu, không lỗi ⇒ vẽ bảng', () => {
    expect(trangThaiVung({ isLoading: false, coDuLieu: true, loi: null })).toBe('san');
  });
  it('chưa lỗi, chưa có dữ liệu, không còn tải ⇒ vẫn là đang tải (giữ như cũ)', () => {
    expect(trangThaiVung({ isLoading: false, coDuLieu: false, loi: null })).toBe('tai');
  });
});
