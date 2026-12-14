// [2026-12-14 09:51 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-18: danh mục chữ của app; bộ dịch là của lõi (@bizcity/web-shell/i18n), ở đây chỉ có dữ liệu
/**
 * Vùng `ketoan`: từ kế toán dùng chung, khoá đặt theo nghĩa (PHASE-047/120 §3). Bản `en` là đề xuất, người làm kế toán CHƯA soát.
 * Có ở vùng `shell` của lõi (Lưu, Huỷ, Đóng…) thì dùng `shell`, không chép sang đây.
 */
import { SHELL_CATALOGS, type ShellCatalogState, type ShellLocale } from '@bizcity/web-shell/i18n';

export const CHU_KETOAN = {
  vi: {
    'action.post': 'Ghi sổ',
    'action.save': 'Ghi',
    'answer.yes': 'Có',
    'debt.outstanding': 'Nợ',
    'ledger.credit': 'Có',
    'ledger.debit': 'Nợ',
  },
  en: {
    'action.post': 'Post',
    'action.save': 'Save',
    'answer.yes': 'Yes',
    'debt.outstanding': 'Outstanding',
    'ledger.credit': 'Credit',
    'ledger.debit': 'Debit',
  },
} as const;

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

/** Ngôn ngữ đang khoá tiếng Việt: chưa có nút đổi, không đọc ngôn ngữ trình duyệt (S047-18). */
export const BO_CHU_APP = boChu('vi');
