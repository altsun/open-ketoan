// [2026-12-17 09:20 PM Nguyễn Văn Thủy] DM16-GON — trải cây cơ cấu thành dòng thụt cấp (đóng góp)
import { describe, expect, it } from 'vitest';
import { traiCay } from './BangGon';

const u = (code: string, parentCode: string | null, level: number, them = {}) => ({ code, name: `Tên ${code}`, parentCode, level, levelLabel: '', taxCode: '', taxUsed: '01', taxFrom: null, isActive: true, ...them });
const cty = u('CTY', null, 1), mien = u('MIEN', 'CTY', 2, { taxFrom: 'CTY' }), shop = u('SHOP', 'MIEN', 3), cu = u('CU', 'CTY', 2, { isActive: false });
const ds = [cty, mien, shop, cu];
const byCode = new Map(ds.map((x) => [x.code, x]));
const cc = { units: ds, byCode, roots: [cty], kids: new Map([['CTY', [mien, cu]], ['MIEN', [shop]]]), khoCua: new Map([['SHOP', [{ code: 'K1', name: 'Kho sữa', isActive: true }]]]), bpCua: new Map(), bpSau: () => 0, xepCay: (x: unknown) => x,
  pathOf: (x: { parentCode: string | null }) => { const o = [x]; for (let p = x.parentCode; p; p = byCode.get(p)!.parentCode) o.unshift(byCode.get(p)!); return o; } } as unknown as Parameters<typeof traiCay>[0];
const loc = { q: '', kho: true, boPhan: false, hienNgung: false };
const ma = (mo: string[], o = {}) => traiCay(cc, new Set(mo), { ...loc, ...o }).map((d) => `${d.sau}${d.code}`);

describe('traiCay', () => {
  it('chỉ trải nhánh đang mở, thụt theo cấp, phân kho nằm dưới đơn vị', () => {
    expect(ma(['CTY'])).toEqual(['0CTY', '1MIEN']);
    expect(ma(['CTY', 'MIEN', 'SHOP'])).toEqual(['0CTY', '1MIEN', '2SHOP', '3K1']);
    expect(ma(['CTY', 'MIEN', 'SHOP'], { kho: false })).toEqual(['0CTY', '1MIEN', '2SHOP']);
  });
  it('tìm phân kho thì giữ các cấp trên dù nhánh đang đóng', () => { expect(ma([], { q: 'kho sua' })).toEqual(['0CTY', '1MIEN', '2SHOP', '3K1']); });
  it('đơn vị ngừng chỉ hiện khi tích; MST theo cấp trên có ghi tên', () => {
    expect(ma(['CTY'], { hienNgung: true })).toContain('1CU');
    expect(traiCay(cc, new Set(['CTY']), loc)[1]!.mstTu).toBe('Tên CTY');
  });
});
