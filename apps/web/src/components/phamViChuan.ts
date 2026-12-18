// [2026-12-17 09:40 PM Võ Hoàng] PHASE-047 — S047-47: giá trị lọc chi nhánh / kho của app ⇄ ScopeValue của lõi (scope-selector 0.9.4, G5): `-` ≠ rỗng, không bao giờ nới phạm vi, mã ngoài cây bị loại (đóng góp)
/**
 * Cầu giữa giá trị lọc chi nhánh kiểu cũ của app và `ScopeValue` của `@bizcity/web-shell/scope-selector`.
 *
 * Giá trị kiểu cũ (bảng tham số, `LocChuan.cn`):
 *  - `''`  = mọi chi nhánh được phép;
 *  - `'-'` = không chi nhánh nào (người dùng đã bỏ chọn hết);
 *  - `'A,B'` = đúng các chi nhánh đó; kho đi riêng (`'K1,K2'`, rỗng = mọi kho của các chi nhánh đã chọn).
 *
 * Bất biến (vector phạm vi của S047-47):
 *  1. `'-'` ⇄ `{ none: true }`; rỗng ⇄ tất cả — hai nghĩa không bao giờ lẫn.
 *  2. Mã không có trong cây đang được phép (chi nhánh của đơn vị khác, ngoài nhánh làm việc) bị loại;
 *     loại hết thì thành "không chọn", **không** thành "tất cả" — phạm vi không bao giờ tự nới.
 *  3. Cùng một phạm vi đi một vòng (cũ → lõi → cũ) ra đúng giá trị cũ.
 *
 * Cây giữ cấp đơn vị cơ cấu (Miền, Tỉnh…) như thẻ Cây cũ: đơn vị là nút `branch` mang định danh `u:<mã>`
 * (để lõi tự tích / bỏ cả nhánh con); khi Áp dụng các nút `u:` bị bỏ, chỉ mã chi nhánh thật đi ra.
 * Không có logic nghiệp vụ, không gọi máy chủ: dữ liệu vào là cây đã cắt theo chi nhánh làm việc.
 */
import type { ScopeNode, ScopeValue } from '@bizcity/web-shell/scope-selector';
import type { OrgTree } from '@/lib/orgUnits';

/** Giá trị "không chi nhánh nào" (trùng BRANCH_NONE của bảng tham số). */
export const CN_NONE = '-';
/** Tiền tố định danh của nút đơn vị cơ cấu trong cây phạm vi. */
export const DON_VI = 'u:';

const laDonVi = (id: string) => id.startsWith(DON_VI);

/** Cây phạm vi và kho đã dựng từ cây cơ cấu. */
export interface CayPhamVi {
  /** Nút cây: đơn vị (`u:<mã>`) và chi nhánh (định danh = mã chi nhánh). */
  nut: ScopeNode[];
  /** Kho của mọi chi nhánh trong cây (định danh = mã kho, cha = mã chi nhánh). */
  kho: ScopeNode[];
  /** Mã chi nhánh theo thứ tự của cây. */
  chiNhanh: string[];
}

/**
 * Dựng cây phạm vi từ cây cơ cấu (đã cắt theo chi nhánh làm việc). Đơn vị không có chi nhánh nào bên dưới bị bỏ,
 * để không có ô tích rỗng. Chi nhánh chưa gắn đơn vị đứng ở gốc.
 */
export function dungCayPhamVi(tree: OrgTree | undefined): CayPhamVi {
  if (!tree) return { nut: [], kho: [], chiNhanh: [] };
  const units = new Map(tree.nodes.map((n) => [n.code, n]));
  const coChiNhanh = new Set<string>();
  for (const b of tree.branches) {
    const da = new Set<string>();
    for (let u = b.orgCode; u && units.has(u) && !da.has(u); u = units.get(u)?.parentCode ?? null) { da.add(u); coChiNhanh.add(u); }
  }
  const chaDv = (code: string | null) => (code && coChiNhanh.has(code) ? DON_VI + code : null);
  const nut: ScopeNode[] = [
    ...tree.nodes.filter((n) => coChiNhanh.has(n.code))
      .map((n) => ({ id: DON_VI + n.code, code: n.shortCode || n.code, name: n.name, parentId: chaDv(n.parentCode), kind: 'branch' as const, active: n.isActive })),
    ...tree.branches.map((b) => ({ id: b.code, code: b.code, name: b.name, parentId: chaDv(b.orgCode), kind: 'branch' as const, active: b.isActive })),
  ];
  const kho = tree.branches.flatMap((b) => (b.warehouses ?? []).map((w) => ({ id: w.code, code: w.code, name: w.name, parentId: b.code, kind: 'warehouse' as const, active: w.isActive })));
  return { nut, kho, chiNhanh: tree.branches.map((b) => b.code) };
}

/** Nút đơn vị được tích khi mọi chi nhánh bên dưới đều được chọn (cùng luật cha ⇔ con của lõi). */
function themDonVi(cay: CayPhamVi, chon: ReadonlySet<string>): string[] {
  const con = new Map<string, string[]>();
  for (const n of cay.nut) if (n.parentId) (con.get(n.parentId) ?? con.set(n.parentId, []).get(n.parentId)!).push(n.id);
  const nho = new Map<string, boolean>();
  const du = (id: string, da: Set<string>): boolean => {
    if (!laDonVi(id)) return chon.has(id);
    if (nho.has(id)) return nho.get(id)!;
    if (da.has(id)) return false;
    da.add(id);
    const kids = con.get(id) ?? [];
    const kq = kids.length > 0 && kids.every((k) => du(k, da));
    nho.set(id, kq);
    return kq;
  };
  return cay.nut.filter((n) => laDonVi(n.id) && du(n.id, new Set())).map((n) => n.id);
}

/**
 * Giá trị kiểu cũ → `ScopeValue` để mở hộp chọn. Rỗng (tất cả) tích sẵn mọi nút, vì bản nháp của lõi đọc đúng
 * danh sách định danh. Mã lạ bị loại; loại hết ⇒ `{ none: true }`.
 */
export function phamViTuChuoi(cn: string, khoMa: string, cay: CayPhamVi): ScopeValue {
  const none: ScopeValue = { branchIds: [], warehouseIds: [], includeInactive: false, none: true };
  if (cn === CN_NONE) return none;
  const coCn = new Set(cay.chiNhanh);
  const ma = cn.split(',').map((s) => s.trim()).filter(Boolean);
  const ok = cn.trim() === '' ? cay.chiNhanh : ma.filter((c) => coCn.has(c));
  if (!ok.length) return none;
  const chon = new Set(ok);
  const khoCua = new Map(cay.kho.map((k) => [k.id, k.parentId ?? '']));
  const kho = khoMa.split(',').map((s) => s.trim()).filter((k) => k && chon.has(khoCua.get(k) ?? ''));
  return { branchIds: [...themDonVi(cay, chon), ...cay.chiNhanh.filter((c) => chon.has(c))], warehouseIds: kho, includeInactive: false };
}

/**
 * `ScopeValue` lõi trả khi Áp dụng → giá trị kiểu cũ. `allowed` là mã chi nhánh trong nhánh làm việc (null = không cắt):
 * chọn đủ mọi chi nhánh ⇒ rỗng khi không cắt, ngược lại liệt kê đúng các mã trong nhánh (cùng `tatCaCn`).
 * Tích kho mà không tích chi nhánh ⇒ chi nhánh của kho được chọn theo (như thẻ Kho cũ).
 */
export function chuoiTuPhamVi(v: ScopeValue, cay: CayPhamVi, allowed: readonly string[] | null): { cn: string; kho: string } {
  if (v.none) return { cn: CN_NONE, kho: '' };
  const coCn = new Set(cay.chiNhanh);
  const khoCua = new Map(cay.kho.map((k) => [k.id, k.parentId ?? '']));
  const kho = v.warehouseIds.filter((k) => coCn.has(khoCua.get(k) ?? ''));
  const chon = new Set([...v.branchIds.filter((id) => !laDonVi(id) && coCn.has(id)), ...kho.map((k) => khoCua.get(k)!)]);
  if (!chon.size) return { cn: CN_NONE, kho: '' };
  const cn = chon.size >= cay.chiNhanh.length ? (allowed ? cay.chiNhanh.join(',') : '') : cay.chiNhanh.filter((c) => chon.has(c)).join(',');
  return { cn, kho: kho.join(',') };
}

/** `ScopeValue` của ô chọn phạm vi chỉ có chi nhánh (`ChonPhamVi`): `-` ⇄ không chọn, rỗng ⇄ tất cả. */
export const phamViTuMa = (ma: string): ScopeValue => (ma.trim() === CN_NONE
  ? { branchIds: [], warehouseIds: [], includeInactive: false, none: true }
  : { branchIds: ma.split(',').map((s) => s.trim()).filter(Boolean), warehouseIds: [], includeInactive: false });
export const maTuPhamVi = (v: ScopeValue): string => (v.none ? CN_NONE : v.branchIds.join(','));
