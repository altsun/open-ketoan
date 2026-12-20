// [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: chữ của module xuat-dieu-chinh (VFER-019), app gom vào bộ chữ, vùng = khoá module (đóng góp)
/**
 * Chữ của module `xuat-dieu-chinh`, khoá dùng ở `labelKey` của menu (`xuat-dieu-chinh:menu.<…>`) và `useT()` của `@ketoan/ui-kit`.
 * `menu.group`: tên nhóm menu của module. `vi` phải đúng tên đang hiện (apps/web/src/i18n/man.test.ts so). Bản `en` là nháp, CHƯA soát.
 * Chỉ dữ liệu: module không import bộ dịch (SC-MOD-1). App gom ở apps/web/src/i18n/chu.ts.
 */
export const messages = {
  vi: {
    'menu.group': 'Phiếu xuất điều chỉnh',
    'menu.phieu': 'Xuất kho điều chỉnh',
    // [2026-12-20 10:27 AM Võ Hoàng] PHASE-047 — SC-UI-4 lượt C: chữ của bảng đã chuyển sang BangDong / DataGrid (đóng góp)
    'tbl.pick_item_active': 'Chọn mặt hàng đang dùng',
    'tbl.pick_item_first': 'Chọn mặt hàng trước',
    'tbl.lot_auto': 'Tự chọn (hạn sớm nhất)',
    'tbl.lot_auto_short': 'Trống = tự chọn',
    'tbl.lot_left': '{lot} — còn {n}',
    'tbl.lot_none': '(không số)',
    'tbl.price_incl_h': 'Đơn giá (gồm thuế)',
    'tbl.price_incl': 'Đơn giá gồm thuế',
    'tbl.below_cost': 'Dưới giá vốn — vẫn lưu được, có ghi nhật ký',
    'tbl.add_item_line': 'Thêm một dòng hàng',
  },
  en: {
    'menu.group': 'Adjustment issue slips',
    'menu.phieu': 'Adjustment stock issue',
    'tbl.pick_item_active': 'Select an active item',
    'tbl.pick_item_first': 'Select the item first',
    'tbl.lot_auto': 'Auto (earliest expiry)',
    'tbl.lot_auto_short': 'Empty = auto',
    'tbl.lot_left': '{lot} — {n} left',
    'tbl.lot_none': '(no number)',
    'tbl.price_incl_h': 'Unit price (incl. tax)',
    'tbl.price_incl': 'Unit price incl. tax',
    'tbl.below_cost': 'Below cost — can still save, logged',
    'tbl.add_item_line': 'Add an item line',
  },
} as const;
