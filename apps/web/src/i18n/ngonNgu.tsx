// [2026-12-19 11:30 PM Võ Hoàng] PHASE-047 — I18N đợt 1: đổi ngôn ngữ không tải lại trang (VFER-015) — nhớ trên máy, số theo ngôn ngữ (VFER-017) (đóng góp)
/**
 * Ngôn ngữ giao diện của app.
 * - Bộ dịch và `setLocale` là của lõi (`I18nProvider`, `useLocale` — @bizcity/web-shell/i18n); ở đây chỉ nhớ lựa chọn và nối số.
 * - Nhớ trên máy (localStorage): máy chủ open-ketoan chưa có `core.me.meta.*` để lưu tuỳ chọn cá nhân. Khi có, đổi sang truyền `call`
 *   cho `I18nProvider` (lõi tự lưu `bizcity.ui.locale`), màn không đổi.
 * - `GocNgonNgu` bọc phần màn: đặt locale số cho `lib/format` (money, price, num, parseNum) rồi vẽ lại cả phần màn theo ngôn ngữ mới,
 *   để mọi ô số đổi cùng lúc. Thẻ đang mở, phiếu dở đã nhớ ở bộ nhớ máy nên còn nguyên; dữ liệu giữ trong bộ đệm truy vấn.
 */
import { Fragment, useEffect, type CSSProperties, type ReactNode } from 'react';
import { isShellLocale, SHELL_LOCALES, useLocale, useT, type ShellLocale } from '@bizcity/web-shell/i18n';
import { datNgonNguSo } from '@/lib/format';

const KHOA = 'ketoan.ngon-ngu';

/** Ngôn ngữ đã chọn trên máy này; chưa chọn / bộ nhớ bị chặn / giá trị lạ ⇒ tiếng Việt. */
export function ngonNguDaChon(): ShellLocale {
  try {
    const v = typeof window === 'undefined' ? null : window.localStorage.getItem(KHOA);
    return isShellLocale(v) ? v : 'vi';
  } catch { return 'vi'; } // nuot-loi: trình duyệt chặn bộ nhớ (chế độ riêng tư) — dùng tiếng Việt
}

function nhoNgonNgu(l: ShellLocale): void {
  try { window.localStorage.setItem(KHOA, l); } catch { /* nuot-loi: trình duyệt chặn bộ nhớ — vẫn đổi trên màn này, chỉ không nhớ */ }
}

/** Bọc phần màn (trong `I18nProvider`): số theo ngôn ngữ đang chọn, nhớ lựa chọn, vẽ lại khi đổi. */
export function GocNgonNgu({ children }: { children?: ReactNode }) {
  const { locale } = useLocale();
  datNgonNguSo(locale); // trước khi vẽ con: ô số của lần vẽ này đã theo ngôn ngữ mới
  useEffect(() => nhoNgonNgu(locale), [locale]);
  return <Fragment key={locale}>{children}</Fragment>;
}

/** Chọn ngôn ngữ (menu tài khoản): tên mỗi ngôn ngữ viết bằng chính ngôn ngữ đó (chữ khung của lõi `shell:locale.*`). */
export function ChonNgonNgu({ className, style }: { className?: string; style?: CSSProperties }) {
  const { t } = useT();
  const { locale, setLocale } = useLocale();
  return (
    <select className={className} style={style} value={locale} aria-label={t('locale.label')}
      onChange={(e) => { if (isShellLocale(e.target.value)) void setLocale(e.target.value); }}>
      {SHELL_LOCALES.map((l) => <option key={l} value={l} lang={l}>{t(`locale.${l}`)}</option>)}
    </select>
  );
}
