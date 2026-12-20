// [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: chữ của module thiet-lap (VFER-019), app gom vào bộ chữ, vùng = khoá module (đóng góp)
/**
 * Chữ của module `thiet-lap`, khoá dùng ở `labelKey` của menu (`thiet-lap:menu.<…>`) và `useT()` của `@ketoan/ui-kit`.
 * `menu.group`: tên nhóm menu của module. `vi` phải đúng tên đang hiện (apps/web/src/i18n/man.test.ts so). Bản `en` là nháp, CHƯA soát.
 * Chỉ dữ liệu: module không import bộ dịch (SC-MOD-1). App gom ở apps/web/src/i18n/chu.ts.
 */
export const messages = {
  vi: {
    'menu.group': 'Thiết lập nhanh',
    'menu.nhanh': 'Thiết lập nhanh',
  },
  en: {
    'menu.group': 'Quick setup',
    'menu.nhanh': 'Quick setup',
  },
} as const;
