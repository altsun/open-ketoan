/**
 * BH17 khối Kết nối bot (phiếu NT-BH-126) — phần thuần: địa chỉ cổng bot, nội dung gửi bên triển khai bot, tài liệu API đã điền địa chỉ.
 * Khoá API do lõi tạo (core.api-key.create), phạm vi chỉ `pos:online`.
 */
// [2026-12-16 12:20 AM Võ Hoàng] NGHIEM-THU — NT-BH-126 (đóng góp)
export const BOT_SCOPE = 'pos:online';
export const BOT_PATH = '/api/v1/m/pos/online/bot';

export interface KhoaApi { id: string; name: string; keyPrefix: string; scopes: string[]; lastUsedAt: string | null; revokedAt: string | null; createdAt: string }

/** Khoá của bot còn hiệu lực (mọi khoá mang phạm vi bot, kể cả lập ở nơi khác). */
export const khoaBot = (list: readonly KhoaApi[]): KhoaApi[] => list.filter((k) => !k.revokedAt && k.scopes.includes(BOT_SCOPE));

export const diaChiBot = (origin: string): string => `${origin.replace(/\/+$/, '')}${BOT_PATH}`;

/** Bên ngoài không gọi được: không có https, hoặc là địa chỉ máy / mạng nội bộ. */
export function diaChiNoiBo(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname) || /\.(local|localhost|test)$/.test(u.hostname);
  } catch { return true; } // nuot-loi: địa chỉ không đọc được thì coi như chưa gửi được
}

/** Nội dung dán cho bên triển khai bot — có khoá, chỉ dựng lúc khoá vừa tạo. */
export const thongTinGui = (origin: string, key: string): string => [
  'THÔNG TIN KẾT NỐI BOT',
  `Địa chỉ gốc: ${diaChiBot(origin)}`,
  'Xác thực: gửi header X-Api-Key trong mọi lần gọi',
  `Khoá API: ${key}`,
  '',
  'Gọi thử (trả về danh sách cửa hàng là kết nối được):',
  `curl -H "X-Api-Key: ${key}" "${diaChiBot(origin)}/shops"`,
  '',
  'Cách gọi từng API: xem tệp tai-lieu-api-bot.md gửi kèm.',
  'Chỉ đặt khoá ở máy chủ của bot. Lộ khoá thì báo ngay để thu hồi.',
].join('\n');

/** Tài liệu gửi đi: điền địa chỉ, bỏ dòng ghi chú nội bộ. */
export const taiLieuGui = (md: string, origin: string): string => md.replace(/<!--[\s\S]*?-->\r?\n?/g, '').replaceAll('{{DIA_CHI}}', origin.replace(/\/+$/, ''));
