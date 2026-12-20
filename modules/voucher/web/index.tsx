// [2026-11-18 Võ Hoàng] NGHIEM-THU — NT-BH-026: màn BH21 Voucher (đóng góp)
/** Module voucher — phần giao diện: màn BH21 Voucher dưới /app/voucher/ (đợt phát, sinh / nạp mã, tra cứu, báo cáo). Quyền voucher:read. */
import { defineWebModule } from '@bizcity/module-sdk/web';
import { VoucherPage } from './screens/VoucherPage';

export default defineWebModule({
  key: 'voucher',
  label: 'Voucher',
  // [2026-12-20 12:40 AM Võ Hoàng] PHASE-047 — I18N đợt 3: labelKey cho mục menu, chữ ở web/messages.ts (đóng góp)
  menu: [{ key: 'voucher-main', label: 'Voucher', labelKey: 'voucher:menu.main', path: '/app/voucher', code: 'BH21', permission: 'voucher:read' }],
  routes: [{ path: '/app/voucher', component: VoucherPage, permission: 'voucher:read' }],
});
