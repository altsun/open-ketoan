// [2026-12-20 01:15 AM Võ Hoàng] PHASE-047 — I18N đợt 3b: ô tìm chức năng — tìm theo mã, tên đang hiện, và tên tiếng Việt gốc khi menu đã dịch (đóng góp)
import { describe, expect, it } from 'vitest';
import { makeT } from '@bizcity/web-shell/i18n';
import type { MenuItem } from '@ketoan/contracts';
import { boChu } from '@/i18n/chu';
import { dichMenu } from './dichMenu';
import { timChucNang } from './MenuSearch';

const MENU: MenuItem[] = [
  { key: 'kho', label: 'Kho', children: [
    { key: 'kho-chuyen-kho', label: 'Chuyển kho', path: '/kho/chuyen-kho', code: 'KHO01' },
    { key: 'kho-the-kho', label: 'Thẻ kho', path: '/kho/the-kho', code: 'KHO16' },
  ] },
];
const tEn = makeT('en', boChu('en').catalogs);
const duong = (ds: { path: string }[]) => ds.map((x) => x.path);

describe('timChucNang', () => {
  it('tiếng Việt: tìm theo tên không dấu, theo mã, theo phần số của mã', () => {
    expect(duong(timChucNang(MENU, 'chuyen kho'))).toEqual(['/kho/chuyen-kho']);
    expect(duong(timChucNang(MENU, 'kho16'))).toEqual(['/kho/the-kho']);
    expect(duong(timChucNang(MENU, '01'))).toEqual(['/kho/chuyen-kho']);
    expect(timChucNang(MENU, '  ')).toEqual([]);
  });

  it('menu đã dịch: tìm được bằng tên tiếng Anh và bằng tên tiếng Việt gốc; kết quả hiện tên tiếng Anh', () => {
    const en = dichMenu(MENU, tEn, 'en');
    expect(timChucNang(en, 'stock transfer').map((x) => x.label)).toEqual(['Stock transfer']);
    expect(timChucNang(en, 'chuyển kho').map((x) => x.label)).toEqual(['Stock transfer']);
    expect(timChucNang(en, 'the kho').map((x) => x.label)).toEqual(['Stock card']);
  });

  it('chỉ mục đã đổi tên mới mang tên gốc', () => {
    const en = dichMenu([{ key: 'app-x', label: 'Ứng dụng X', children: [{ key: 'app-x-1', label: 'Ứng dụng X', path: '/ung-dung/x' }] }], tEn, 'en');
    expect(en[0]?.children?.[0]).not.toHaveProperty('labelGoc');
  });
});
