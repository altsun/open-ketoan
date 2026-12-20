// Chụp MÀN THẬT đang chạy ở máy thử, theo từng vai. node chup-hien-trang.mjs <web> <thư mục playwright> <thư mục ra> [mã ảnh, cách nhau dấu phẩy]
import { createRequire } from 'node:module';
import path from 'node:path';
const [WEB, PW, RA, CHI = ''] = process.argv.slice(2);
const { chromium } = createRequire(path.resolve(PW, 'x.js'))('playwright');
const vai = {
  admin: ['admin@ketoan.local', 'Admin@123', [['tc02-a', '/app/tra-cuu/kiem-soat-noi-bo'], ['tc02-b', '/app/tra-cuu/kiem-soat-noi-bo', 'B · Cặp đơn vị'], ['hh01', '/bao-cao/chuyen-kho'], ['dm16', '/danh-muc/so-do-to-chuc'], ['ti16', '/app/thiet-lap/don-vi-cong-no'], ['ht12', '/app/phan-quyen/vai-tro'], ['kho01', '/kho/chuyen-kho'], ['ht18', '/he-thong/so-chung-tu'], ['acc2', '/cau-hinh/ky-ke-toan'], ['acc99', '/tong-hop/lap-bctc'], ['mh21', '/mua-hang/doi-chieu'], ['bh15', '/app/pos/ca-ban'], ['q2', '/quy/phieu-chuyen-tien'], ['acc11', '/nghiep-vu/phan-bo-chi-phi-chung'], ['tong-quan', '/']]],
  lan: ['lan@abc.local', 'ChuoiThu@123', [['lan-viec', '/', null, true], ['lan-tc02', '/app/tra-cuu/kiem-soat-noi-bo'], ['lan-kho01', '/kho/chuyen-kho'], ['lan-hh01', '/bao-cao/chuyen-kho']]],
};
async function chay([ten, [email, mk, ds]]) {
  const r = await (await fetch(`${WEB}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tenantCode: 'demo', email, password: mk }) })).json();
  for (const [f, u, bam, viec] of ds) {
    if (CHI && !CHI.split(',').includes(f)) continue;
    const b = await chromium.launch({ channel: 'chrome' }); const c = await b.newContext({ viewport: { width: 1600, height: 900 }, locale: 'vi-VN' });
    await c.addInitScript((t) => localStorage.setItem('ketoan.token', t), r.data.token ?? r.data.accessToken); const p = await c.newPage();
    const loi = []; const nghe = (x) => { if (x.url().includes('/api/') && x.status() >= 400) loi.push(`${x.status()} ${new URL(x.url()).pathname}`); }; p.on('response', nghe);
    try {
      await p.goto(WEB + u, { waitUntil: 'commit', timeout: 25000 }); await p.waitForFunction(() => /phân hệ/i.test(document.body.innerText), null, { timeout: 25000 }); await p.waitForFunction(() => !/Đang tải/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500);
      if (bam) { await p.getByText(bam).first().click({ timeout: 4000 }); await p.waitForTimeout(1200); }
      if (viec) { await p.locator('.rail-btn').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(800); }
      await p.waitForTimeout(400); await p.screenshot({ path: path.join(RA, `${f}.png`) }); console.log('✓', ten, f, [...new Set(loi)].join(' · '));
    } catch (e) { console.log('✗', ten, f, e.message.split('\n')[0]); }
    await b.close().catch(() => {});
  }
}
await Promise.all(Object.entries(vai).map(chay));
