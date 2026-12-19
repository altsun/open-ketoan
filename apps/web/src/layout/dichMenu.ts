// [2026-12-20 12:41 AM Võ Hoàng] PHASE-047 — I18N đợt 3: dịch tên mục menu / tên màn ở một chỗ; tiếng Việt giữ nguyên menu (đóng góp)
/**
 * Dịch tên mục menu theo ngôn ngữ đang chọn. Thứ tự tra: `labelKey` của mục (module, VFER-019) → `<module>:menu.group` cho nhóm
 * `mod-<module>` → `man:<khoá>.<mã màn>` (hai mục trùng key) → `man:<khoá>` → giữ tên cũ. Ở `vi` trả nguyên menu: tên tiếng Việt
 * không bao giờ đổi vì danh mục. Thiết kế: docs/phases/PHASE-047-VIEW-FRAMEWORK/100-I18N.md mục "I18N đợt 3".
 */
import type { MenuItem } from '@ketoan/contracts';

/**
 * Mục menu có thể mang `labelKey` (menu module, `@bizcity/module-sdk/web`); kiểu chung của hợp đồng chưa có trường này.
 * `labelGoc`: tên tiếng Việt trước khi dịch, chỉ có trên mục đã đổi tên — ô tìm chức năng so cả tên này.
 */
// [2026-12-20 01:15 AM Võ Hoàng] PHASE-047 — I18N đợt 3b: mục đã dịch giữ tên gốc (labelGoc) cho ô tìm chức năng (đóng góp)
export type MucMenu = MenuItem & { labelKey?: string; labelGoc?: string };
type HamDich = (id: string) => string;

/** Khoá vùng `man` của một mục menu: `kho-ton` → `man:kho_ton`, `sec:dinh-khoan` → `man:sec.dinh_khoan`. */
export const khoaMan = (key: string) => `man:${key.replace(/-/g, '_').replace(/:/g, '.')}`;

function cacKhoa(m: MucMenu): string[] {
  const ds: string[] = [];
  if (m.labelKey) ds.push(m.labelKey);
  if (m.key.startsWith('mod-')) ds.push(`${m.key.slice(4)}:menu.group`);
  if (m.code) ds.push(`${khoaMan(m.key)}.${m.code.toLowerCase()}`);
  ds.push(khoaMan(m.key));
  return ds;
}

/** Tên đã dịch của một mục; `undefined` khi danh mục không có khoá nào của mục (bộ dịch trả lại chính khoá). */
export function tenMucDich(m: MucMenu, t: HamDich): string | undefined {
  for (const id of cacKhoa(m)) {
    const s = t(id);
    if (s !== id) return s;
  }
  return undefined;
}

/** Menu đã dịch (bản sao, menu gốc không đổi). `locale = 'vi'` → trả nguyên `menu`. */
export function dichMenu<T extends MucMenu>(menu: T[], t: HamDich, locale: string): T[] {
  if (locale === 'vi') return menu;
  return menu.map((m) => {
    const label = tenMucDich(m, t) ?? m.label;
    return { ...m, label, ...(label !== m.label && { labelGoc: m.labelGoc ?? m.label }), ...(m.children && { children: dichMenu(m.children as MucMenu[], t, locale) }) };
  });
}
