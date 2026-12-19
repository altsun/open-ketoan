/** Thiết lập nhanh — phần giao diện (TI15, PHASE-036 · 00 §12): một màn bốn bước dưới /app/thiet-lap. Lối vào ở biểu ngữ đơn vị trắng (Tổng quan). */
import { defineWebModule } from '@bizcity/module-sdk/web';
import { ThietLapPage } from './screens/ThietLapPage';

export default defineWebModule({
  key: 'thiet-lap',
  label: 'Thiết lập nhanh',
  // [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: labelKey cho mục menu, chữ ở web/messages.ts (đóng góp)
  menu: [{ key: 'thiet-lap-nhanh', label: 'Thiết lập nhanh', labelKey: 'thiet-lap:menu.nhanh', path: '/app/thiet-lap', code: 'TI15', permission: 'settings:write' }],
  routes: [{ path: '/app/thiet-lap', component: ThietLapPage, permission: 'settings:write' }],
});
