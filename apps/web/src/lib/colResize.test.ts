// [2026-12-19 09:28 AM Võ Hoàng] PHASE-047 — S047-45 đợt 3: bộ kéo cột chung bỏ qua cả lưới app lẫn lưới lõi (mặc định), không gắn hai bộ kéo lên một cột (đóng góp)
import { describe, expect, it } from 'vitest';
import { laBangLuoi } from './colResize';

const bang = (...lop: string[]) => ({ classList: { contains: (x: string) => lop.includes(x) } }) as unknown as Pick<HTMLTableElement, 'classList'>;

describe('colResize — nhận ra bảng lưới có bộ kéo riêng', () => {
  it('lưới app (dgrid-table) và lưới lõi (bz-grid-table): bỏ qua', () => {
    expect(laBangLuoi(bang('dgrid-table'))).toBe(true);
    expect(laBangLuoi(bang('bz-grid-table'))).toBe(true);
  });
  it('bảng thường (grid, bảng thô): bộ kéo chung vẫn gắn', () => {
    expect(laBangLuoi(bang('grid'))).toBe(false);
    expect(laBangLuoi(bang())).toBe(false);
  });
});
