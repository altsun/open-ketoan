// [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: chữ của module thu-vien (VFER-019), app gom vào bộ chữ, vùng = khoá module (đóng góp)
/**
 * Chữ của module `thu-vien`, khoá dùng ở `labelKey` của menu (`thu-vien:menu.<…>`) và `useT()` của `@ketoan/ui-kit`.
 * `menu.group`: tên nhóm menu của module. `vi` phải đúng tên đang hiện (apps/web/src/i18n/man.test.ts so). Bản `en` là nháp, CHƯA soát.
 * Chỉ dữ liệu: module không import bộ dịch (SC-MOD-1). App gom ở apps/web/src/i18n/chu.ts.
 */
export const messages = {
  vi: {
    'menu.group': 'Kho thư viện',
    'menu.kho_thu_vien': 'Kho thư viện',
    // [2026-12-20 10:27 AM Võ Hoàng] PHASE-047 — SC-UI-4 lượt C: chữ của bảng đã chuyển sang BangDong / DataGrid (đóng góp)
    'tbl.code': 'Mã',
    'tbl.level_base': 'Mức gốc',
    'tbl.level_unit': 'Mức ở đơn vị',
    'tbl.level_default': 'Mức mặc định',
    'tbl.cannot_lower': 'không hạ được',
    'tbl.need_write': 'Cần quyền cấu hình để sửa',
    'tbl.as_base': 'như gốc',
    'tbl.as_default': 'như mặc định',
    'tbl.lv_warn': 'cảnh báo',
    'tbl.lv_info': 'nhắc',
    'tbl.lv_off': 'tắt',
    'tbl.doc_field': 'Trường chứng từ',
    'tbl.item_code': 'Mã mục',
    'tbl.item_code_eg': 'vd GIO_LAM_VIEC_NGAY',
    'tbl.from': 'Từ ngày',
    'tbl.reason_basis': 'Lý do / căn cứ',
    'tbl.reason': 'Lý do',
    'tbl.remove': 'Bỏ',
    'tbl.no_override': 'Chưa có giá trị ghi đè',
    'tbl.value_from': '{v} từ {from}',
  },
  en: {
    'menu.group': 'Library',
    'menu.kho_thu_vien': 'Library',
    'tbl.code': 'Code',
    'tbl.level_base': 'Base level',
    'tbl.level_unit': 'Level at this unit',
    'tbl.level_default': 'Default level',
    'tbl.cannot_lower': 'cannot lower',
    'tbl.need_write': 'Needs settings permission to edit',
    'tbl.as_base': 'as base',
    'tbl.as_default': 'as default',
    'tbl.lv_warn': 'warning',
    'tbl.lv_info': 'notice',
    'tbl.lv_off': 'off',
    'tbl.doc_field': 'Document field',
    'tbl.item_code': 'Item code',
    'tbl.item_code_eg': 'e.g. GIO_LAM_VIEC_NGAY',
    'tbl.from': 'From date',
    'tbl.reason_basis': 'Reason / basis',
    'tbl.reason': 'Reason',
    'tbl.remove': 'Remove',
    'tbl.no_override': 'No override values yet',
    'tbl.value_from': '{v} from {from}',
  },
} as const;
