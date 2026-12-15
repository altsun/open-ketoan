// [2026-12-16 12:20 AM Võ Hoàng] NGHIEM-THU — NT-BH-126: phần thuần của khối Kết nối bot (đóng góp)
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from '../bizcity.module.json';
import { BOT_PATH, diaChiBot, diaChiNoiBo, khoaBot, taiLieuGui, thongTinGui, type KhoaApi } from '../web/screens/ket-noi-bot.js';

const md = readFileSync(new URL('../docs/api-don-online.md', import.meta.url), 'utf8');
const khoa = (id: string, scopes: string[], revokedAt: string | null = null): KhoaApi => ({ id, name: id, keyPrefix: 'kt_x', scopes, lastUsedAt: null, revokedAt, createdAt: '2026-12-16T00:00:00Z' });

describe('NT-BH-126 — khối Kết nối bot', () => {
  it('chỉ liệt kê khoá mang phạm vi bot còn hiệu lực', () => {
    expect(khoaBot([khoa('bot', ['pos:online']), khoa('cu', ['pos:online'], '2026-12-15T00:00:00Z'), khoa('web', ['documents:write'])]).map((k) => k.id)).toEqual(['bot']);
  });

  it('thông tin gửi bên bot: địa chỉ, khoá, lệnh gọi thử', () => {
    const s = thongTinGui('https://ketoan.vidu.vn/', 'kt_abc');
    expect(s).toContain('Địa chỉ gốc: https://ketoan.vidu.vn/api/v1/m/pos/online/bot\n');
    expect(s).toContain('Khoá API: kt_abc');
    expect(s).toContain('curl -H "X-Api-Key: kt_abc" "https://ketoan.vidu.vn/api/v1/m/pos/online/bot/shops"');
  });

  it('địa chỉ máy / mạng nội bộ / không https thì nhắc', () => {
    for (const o of ['http://localhost:8088', 'https://192.168.1.5', 'http://ketoan.vidu.vn', 'https://shop.local', 'hong']) expect(diaChiNoiBo(o), o).toBe(true);
    expect(diaChiNoiBo('https://ketoan.vidu.vn')).toBe(false);
  });

  it('tài liệu tải về: điền địa chỉ, không còn chỗ trống, không lộ ghi chú nội bộ', () => {
    const s = taiLieuGui(md, 'https://ketoan.vidu.vn');
    expect(s).toContain(diaChiBot('https://ketoan.vidu.vn'));
    expect(s).not.toMatch(/\{\{|<!--|TÊN-MIỀN/);
  });

  it('tài liệu nhắc đủ mọi cổng bot của module', () => {
    const src = readFileSync(new URL('../api/actions/online-bot-api.ts', import.meta.url), 'utf8') + readFileSync(new URL('../api/actions/online-bot-catalog.ts', import.meta.url), 'utf8');
    const paths = [...src.matchAll(/method: '(GET|POST)', path: '\/online\/bot(\/[^']+)'/g)].map((m) => `${m[1]} ${m[2]!.replace(/:(\w+)/g, '{$1}')}`);
    expect(paths).toHaveLength(manifest.actions.filter((a) => a.startsWith('pos.online.bot.')).length);
    for (const p of paths) expect(md, p).toContain(p);
    expect(BOT_PATH).toBe('/api/v1/m/pos/online/bot');
  });
});
