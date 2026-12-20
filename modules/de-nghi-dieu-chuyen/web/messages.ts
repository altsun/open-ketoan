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
    // [2026-12-20 10:27 AM Võ Hoàng] PHASE-047 — SC-UI-4 lượt C: chữ của bảng đã chuyển sang BangDong / DataGrid (đóng góp)
    'tbl.pick_item': 'Chọn mặt hàng',
    'tbl.unit_base': 'ĐVT nhỏ nhất',
    'tbl.kho04_stock': 'Tồn kho xuất của chi nhánh đề nghị (ĐVT nhỏ nhất)',
    'tbl.kho04_qty': 'Số lượng điều chuyển (≤ tồn)',
    'tbl.only_left': 'Chỉ còn {n}',
    'tbl.lot_optional': 'Số lô (không bắt buộc)',
    'tbl.exp_format': 'Hạn dùng dd/mm/yyyy hoặc yyyy-mm-dd',
    'tbl.line_note': 'Ghi chú dòng',
    'tbl.add_item_line': 'Thêm một dòng hàng',
  },
  en: {
    'menu.group': 'Transfer requests',
    'menu.phieu': 'Transfer requests',
    'tbl.pick_item': 'Select item',
    'tbl.unit_base': 'Base unit',
    'tbl.kho04_stock': 'Stock at the requesting branch (base unit)',
    'tbl.kho04_qty': 'Transfer quantity (≤ stock)',
    'tbl.only_left': 'Only {n} left',
    'tbl.lot_optional': 'Lot number (optional)',
    'tbl.exp_format': 'Expiry dd/mm/yyyy or yyyy-mm-dd',
    'tbl.line_note': 'Line note',
    'tbl.add_item_line': 'Add an item line',
  },
} as const;
