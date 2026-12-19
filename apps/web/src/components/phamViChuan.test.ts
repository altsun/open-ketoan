// [2026-12-17 09:40 PM Võ Hoàng] PHASE-047 — S047-47: vector phạm vi — `-` ≠ rỗng, không nới phạm vi, mã đơn vị khác bị loại, đi một vòng giữ nguyên (đóng góp)
import { describe, expect, it } from 'vitest';
import { buildScopeTree, toggleNode } from '@bizcity/web-shell/scope-selector';
import type { OrgTree } from '@/lib/orgUnits';
import { CN_NONE, chuoiTuPhamVi, dungCayPhamVi, maTuPhamVi, phamViTuChuoi, phamViTuMa } from './phamViChuan';

const dv = (code: string, parentCode: string | null) => ({ code, shortCode: '', name: `Đơn vị ${code}`, alias: '', note: '', kind: 'unit' as const, parentCode, level: 0, path: code, sortOrder: 0, isActive: true,
  purchaseBranchCode: null, purchaseUnitCode: null, directBranches: 0, totalBranches: 0, activeBranches: 0 });
const cn = (code: string, orgCode: string | null, kho: string[] = []) => ({ code, name: `Chi nhánh ${code}`, isActive: true, orgCode, level: '', parentCode: null, purchaseUnitCode: null,
  warehouses: kho.map((k) => ({ code: k, name: `Kho ${k}`, isDefault: false, isActive: true })) });

// Công ty → Miền Bắc (CN1, CN2) · Miền Nam (CN3); CN4 chưa gắn đơn vị; đơn vị TRONG không có chi nhánh.
const TREE: OrgTree = {
  nodes: [dv('CTY', null), dv('BAC', 'CTY'), dv('NAM', 'CTY'), dv('TRONG', 'CTY')],
  branches: [cn('CN1', 'BAC', ['K1A', 'K1B']), cn('CN2', 'BAC', ['K2']), cn('CN3', 'NAM'), cn('CN4', null)],
  unassigned: 0,
};
const cay = dungCayPhamVi(TREE);
const vong = (v: string, kho = '', allowed: string[] | null = null) => chuoiTuPhamVi(phamViTuChuoi(v, kho, cay), cay, allowed);

describe('S047-47 — cây phạm vi từ cơ cấu', () => {
  it('giữ cấp đơn vị có chi nhánh, bỏ đơn vị rỗng; chi nhánh chưa gắn đơn vị ở gốc', () => {
    expect(cay.nut.map((n) => n.id).sort()).toEqual(['CN1', 'CN2', 'CN3', 'CN4', 'u:BAC', 'u:CTY', 'u:NAM'].sort());
    expect(cay.nut.find((n) => n.id === 'CN4')?.parentId).toBeNull();
    expect(cay.nut.find((n) => n.id === 'CN1')?.parentId).toBe('u:BAC');
    expect(cay.kho.map((k) => `${k.parentId}/${k.id}`)).toEqual(['CN1/K1A', 'CN1/K1B', 'CN2/K2']);
  });
  it('tích một Miền trên cây lõi = chọn mọi chi nhánh bên dưới, đi ra chỉ mã chi nhánh', () => {
    const t = buildScopeTree(cay.nut);
    const chon = toggleNode(t, new Set(), 'u:BAC', false);
    expect(chuoiTuPhamVi({ branchIds: [...chon], warehouseIds: [], includeInactive: false }, cay, null)).toEqual({ cn: 'CN1,CN2', kho: '' });
  });
});

describe('S047-47 — vector phạm vi', () => {
  it('"-" ⇄ không chọn, không bao giờ thành tất cả', () => {
    expect(phamViTuChuoi(CN_NONE, '', cay)).toMatchObject({ none: true, branchIds: [] });
    expect(vong(CN_NONE)).toEqual({ cn: CN_NONE, kho: '' });
  });
  it('rỗng ⇄ tất cả: mở hộp thì tích sẵn mọi nút, Áp dụng nguyên trạng ra lại rỗng', () => {
    const v = phamViTuChuoi('', '', cay);
    expect(v.none).toBeUndefined();
    expect(v.branchIds).toEqual(expect.arrayContaining(['CN1', 'CN2', 'CN3', 'CN4', 'u:BAC', 'u:NAM', 'u:CTY']));
    expect(vong('')).toEqual({ cn: '', kho: '' });
  });
  it('phạm vi giữ nguyên khi đi một vòng (chỉ Áp dụng mới đổi)', () => {
    for (const x of ['CN1', 'CN2,CN3', 'CN1,CN2', 'CN4']) expect(vong(x).cn).toBe(x);
    expect(vong('CN1', 'K1B')).toEqual({ cn: 'CN1', kho: 'K1B' });
    // thứ tự gõ khác thứ tự cây: ra theo thứ tự cây, cùng tập
    expect(vong('CN3,CN1').cn).toBe('CN1,CN3');
  });
  it('mã của đơn vị khác / ngoài nhánh làm việc bị loại, loại hết thì thành không chọn — không nới', () => {
    expect(vong('CN1,LA9').cn).toBe('CN1');
    expect(phamViTuChuoi('LA9', '', cay)).toMatchObject({ none: true });
    expect(vong('LA9,LB2')).toEqual({ cn: CN_NONE, kho: '' });
    // kho của chi nhánh không được chọn bị bỏ khi mở hộp
    expect(phamViTuChuoi('CN3', 'K1A', cay).warehouseIds).toEqual([]);
  });
  it('Áp dụng không tích gì (lõi trả none) ⇒ "-"; giá trị lạ từ lõi cũng không nới', () => {
    expect(chuoiTuPhamVi({ branchIds: [], warehouseIds: [], includeInactive: false, none: true }, cay, null)).toEqual({ cn: CN_NONE, kho: '' });
    expect(chuoiTuPhamVi({ branchIds: ['u:BAC', 'LA9'], warehouseIds: ['KX'], includeInactive: false }, cay, null)).toEqual({ cn: CN_NONE, kho: '' });
  });
  it('chọn đủ chi nhánh khi cắt theo nhánh làm việc ⇒ liệt kê đúng mã trong nhánh, không thành rỗng', () => {
    expect(vong('', '', ['CN1', 'CN2', 'CN3', 'CN4']).cn).toBe('CN1,CN2,CN3,CN4');
  });
  it('tích kho mà không tích chi nhánh ⇒ chi nhánh của kho được chọn theo', () => {
    expect(chuoiTuPhamVi({ branchIds: [], warehouseIds: ['K2'], includeInactive: false }, cay, null)).toEqual({ cn: 'CN2', kho: 'K2' });
  });
});

describe('S047-47 — ChonPhamVi (chỉ chi nhánh)', () => {
  it('"-" không còn bị đọc thành mã chi nhánh "-"', () => {
    expect(phamViTuMa('-')).toMatchObject({ none: true, branchIds: [] });
    expect(maTuPhamVi(phamViTuMa('-'))).toBe('-');
    expect(phamViTuMa('A, B,')).toMatchObject({ branchIds: ['A', 'B'] });
    expect(maTuPhamVi(phamViTuMa('A,B'))).toBe('A,B');
  });
});
