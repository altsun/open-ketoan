// [2026-12-14 09:51 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-18: danh mục chữ của app; bộ dịch là của lõi (@bizcity/web-shell/i18n), ở đây chỉ có dữ liệu
import { SHELL_CATALOGS, type ShellCatalogState, type ShellLocale } from '@bizcity/web-shell/i18n';
import { CHU_KETOAN } from './ketoan';

export { CHU_KETOAN };

/** Bộ chữ đưa vào `I18nProvider`: chữ khung của lõi + vùng của app. */
export function boChu(locale: ShellLocale): ShellCatalogState {
  return {
    locale,
    catalogs: {
      ...SHELL_CATALOGS,
      vi: { ...SHELL_CATALOGS.vi, ketoan: CHU_KETOAN.vi },
      en: { ...SHELL_CATALOGS.en, ketoan: CHU_KETOAN.en },
    },
  };
}

// [2026-12-19 11:30 PM Võ Hoàng] PHASE-047 — I18N đợt 1: có nút đổi ngôn ngữ; App dựng bộ chữ theo ngôn ngữ đã chọn trên máy (i18n/ngonNgu.tsx) (đóng góp)
/** Bộ chữ tiếng Việt (mặc định, dùng cho test). App dựng theo ngôn ngữ đã chọn: `boChu(ngonNguDaChon())`; không đọc ngôn ngữ trình duyệt. */
export const BO_CHU_APP = boChu('vi');
