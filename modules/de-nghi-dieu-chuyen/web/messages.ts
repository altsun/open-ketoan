// [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: chữ của module de-nghi-dieu-chuyen (VFER-019), app gom vào bộ chữ, vùng = khoá module (đóng góp)
/**
 * Chữ của module `de-nghi-dieu-chuyen`, khoá dùng ở `labelKey` của menu (`de-nghi-dieu-chuyen:menu.<…>`) và `useT()` của `@ketoan/ui-kit`.
 * `menu.group`: tên nhóm menu của module. `vi` phải đúng tên đang hiện (apps/web/src/i18n/man.test.ts so). Bản `en` là nháp, CHƯA soát.
 * Chỉ dữ liệu: module không import bộ dịch (SC-MOD-1). App gom ở apps/web/src/i18n/chu.ts.
 */
export const messages = {
  vi: {
    'menu.group': 'Đề nghị điều chuyển',
    'menu.phieu': 'Đề nghị điều chuyển',
  },
  en: {
    'menu.group': 'Transfer requests',
    'menu.phieu': 'Transfer requests',
  },
} as const;
