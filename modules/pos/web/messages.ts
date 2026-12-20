// [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: chữ của module pos (VFER-019), app gom vào bộ chữ, vùng = khoá module (đóng góp)
/**
 * Chữ của module `pos`, khoá dùng ở `labelKey` của menu (`pos:menu.<…>`) và `useT()` của `@ketoan/ui-kit`.
 * `menu.group`: tên nhóm menu của module. `vi` phải đúng tên đang hiện (apps/web/src/i18n/man.test.ts so). Bản `en` là nháp, CHƯA soát.
 * Chỉ dữ liệu: module không import bộ dịch (SC-MOD-1). App gom ở apps/web/src/i18n/chu.ts.
 */
export const messages = {
  vi: {
    'menu.group': 'Bán lẻ máy POS',
    'menu.don_ban': 'Đơn bán máy POS',
    'menu.tra_hang': 'Phiếu trả hàng máy POS',
    'menu.ca_ban': 'Sổ ca bán',
    'menu.cai_dat': 'Cài đặt bán hàng',
    'menu.khuyen_mai': 'Chương trình khuyến mại',
    'menu.kenh_ban': 'Kênh bán hàng',
    'menu.bao_cao_khach': 'Báo cáo khách hàng',
    'menu.chi_phi_km': 'Chi phí khuyến mại',
    'menu.quyet_toan_qua': 'Quyết toán quà',
    'menu.canh_bao': 'Cảnh báo cửa hàng',
    'menu.hoa_don_cho': 'Hoá đơn chờ phát hành',
    'menu.dieu_chuyen_don_tam': 'Điều chuyển cho đơn tạm',
  },
  en: {
    'menu.group': 'POS retail',
    'menu.don_ban': 'POS sales orders',
    'menu.tra_hang': 'POS return slips',
    'menu.ca_ban': 'Shift book',
    'menu.cai_dat': 'Sales settings',
    'menu.khuyen_mai': 'Promotions',
    'menu.kenh_ban': 'Sales channels',
    'menu.bao_cao_khach': 'Customer report',
    'menu.chi_phi_km': 'Promotion costs',
    'menu.quyet_toan_qua': 'Gift settlement',
    'menu.canh_bao': 'Store alerts',
    'menu.hoa_don_cho': 'Invoices pending issue',
    'menu.dieu_chuyen_don_tam': 'Transfers for draft orders',
  },
} as const;
