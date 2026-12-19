/** Kho thư viện — phần giao diện (HT14): một màn ba thẻ dưới /app/thu-vien/. Biểu tượng / màu / thứ tự ở bizcity.module.json `ui`. */
import { defineWebModule } from '@bizcity/module-sdk/web';
import { KhoThuVienPage } from './screens/KhoThuVienPage';

export default defineWebModule({
  key: 'thu-vien',
  label: 'Kho thư viện',
  // [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: labelKey cho mục menu, chữ ở web/messages.ts (đóng góp)
  menu: [{ key: 'kho-thu-vien', label: 'Kho thư viện', labelKey: 'thu-vien:menu.kho_thu_vien', path: '/app/thu-vien/kho', code: 'HT14', permission: 'catalog:read' }],
  routes: [{ path: '/app/thu-vien/kho', component: KhoThuVienPage, permission: 'catalog:read' }],
});
