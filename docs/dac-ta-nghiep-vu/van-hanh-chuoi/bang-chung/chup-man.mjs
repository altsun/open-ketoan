// Chụp mọi màn của prototype (bản BA và bản sạch), đồng thời đo tràn chữ ở hai cỡ màn.
// node chup-man.mjs <thư mục playwright> [m01,m02…] [--khong-chup]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const [PW, CHI = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), KHONG = process.argv.includes('--khong-chup');
const { chromium } = PW ? createRequire(path.resolve(PW, 'x.js'))('playwright') : {}; // tệp khác chỉ nạp danh sách cảnh thì không cần Playwright
const G = [{ t: 'qr.ghep', a: { sk: 'SK-0107-01', bills: [0, 1] }, ng: 'nga' }], BC = [{ t: 'bc.lap', a: {}, ng: 'tuan' }];
const GIAI = [{ t: 'hs.giao', a: { id: 'EXC-0412', vt: 'cht', pv: 'SD', han: '2026-12-20 17:00' }, ng: 'minh' }, { t: 'hs.nhan', a: { id: 'EXC-0412' }, ng: 'cuong' }, { t: 'hs.giai', a: { id: 'EXC-0412', nd: 'Đếm lại thùng số 7, thiếu 2 hộp, tem còn nguyên', bc: 'Biên bản kiểm đếm tại kho 101.pdf' }, ng: 'cuong' }];
// [tên ảnh, địa chỉ, vai, thao tác dựng sẵn, lúc]
export const CANH = [
  ['m01', 'm01'], ['m01-chi-tiet', 'm01?pv=PT&ky=12/2026&kpi=di', 'minh'], ['m01-chi-nhanh', 'm01', 'mai'], ['m01-khong-quyen', 'm01', 'lan'],
  ['m02', 'm02'], ['m02-thieu', 'm02?pv=TH&dv=TH12'], ['m02-khong-quyen', 'm02', 'an'], ['m03-khong-quyen', 'm03', 'an'], ['m11-khong-quyen', 'm11', 'lan'], ['m02-ngay-doi', 'm02?pv=VP&dv=TD&ngay=2027-01-01'],
  ['m03', 'm03'], ['m03-thu', 'm03?the=thu&ai=mai&hd=ck.duyet&so=CK2600143'], ['m03-xung-dot', 'm03?the=xungdot'], ['m03-luc-ky', 'm03?the=lucky', 'minh', [], '2026-12-21 09:00'],
  ['m04', 'm04', 'minh'], ['m04-cho', 'm04?the=cho', 'binh'], ['m04-khong-quyen', 'm04', 'dung'],
  ['m05', 'm05?id=EXC-0412', 'nga', GIAI], ['m05-ghe-trong', 'm05?id=EXC-0410', 'minh'], ['m05-khong-quyen', 'm05', 'an'],
  ['m06', 'm06', 'phuc'], ['m06-kho', 'm06', 'lan'], ['m07', 'm07', 'nga'], ['m07-chua-gui', 'm07?ky=12/2026&pv=ABC&loc=chua&ca=CA-TD-1812', 'nga'], ['m07-khong-quyen', 'm07', 'phuc'],
  ['m08', 'm08', 'nga', G], ['m08-khong-quyen', 'm08', 'ha'],
  ['m09', 'm09?so=CK2600128', 'minh'], ['m09-treo', 'm09?the=treo', 'minh'], ['m09-chua-gia', 'm09?so=CK2600133', 'tuan'], ['m09-kho', 'm09?so=CK2600128', 'lan'],
  ['m10', 'm10?cap=NA~PT', 'nga'], ['m10-lech', 'm10?cap=ABC~HT', 'nga'], ['m10-khong-quyen', 'm10', 'binh'],
  ['m11', 'm11', 'minh'], ['m11-chi-nhanh', 'm11?pv=PT', 'mai'], ['m12', 'm12', 'minh'], ['m12-bo', 'm12?the=bo', 'tuan', BC], ['m12-loai-tru', 'm12?the=loaitru', 'tuan'], ['m12-rieng', 'm12?the=rieng', 'tuan'], ['m12-khong-quyen', 'm12?the=bo', 'ha'],
];
export async function chup(GOC, CANH, KHOA) { // GOC: thư mục bộ tài liệu; KHOA: khoá sessionStorage của prototype
  const br = await chromium.launch(); const loi = []; const ds = CANH.filter((c) => !CHI || CHI.split(',').some((x) => c[0] === x || c[0].startsWith(x + '-') || c[0] === x));
  for (const d of ['ba', 'sach']) fs.mkdirSync(path.join(GOC, 'anh', d), { recursive: true });
  const viec = ds.flatMap((c) => [[c, 1600, 900, true], [c, 1600, 900, false], [c, 1366, 768, true], [c, 1366, 768, false]]);
  async function tho() {
    for (let v = viec.shift(); v; v = viec.shift()) {
      const [[ten, url, ng = 'minh', ev = [], n = '2026-12-19 10:00'], w, h, ba] = v; const c = await br.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', (e) => loi.push(`${ten}: lỗi JS ${e.message}`)); p.on('console', (m) => m.type() === 'error' && loi.push(`${ten}: ${m.text()}`));
      await p.addInitScript((s) => sessionStorage.setItem(s[0], s[1]), [KHOA, JSON.stringify({ ng, n, ba, ev: ev.map((x) => ({ n, ...x })), mo: {} })]);
      await p.goto(pathToFileURL(path.join(GOC, 'prototype', 'index.html')).href + '#' + url); await p.evaluate(() => document.fonts.ready);
      const do_ = await p.evaluate(() => {
        const r = []; if (document.documentElement.scrollWidth > innerWidth + 1) r.push(`trang rộng ${document.documentElement.scrollWidth}/${innerWidth}`);
        for (const x of document.querySelectorAll('.cuon')) if (x.scrollWidth > x.clientWidth + 1) r.push(`bảng "${(x.closest('.the')?.querySelector('h2')?.innerText || '').slice(0, 40)}" cần cuộn ${x.scrollWidth}/${x.clientWidth}`);
        for (const x of document.querySelectorAll('.kpi b,.kpi span,.top label,h2,.b')) if (x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).overflow !== 'visible') r.push('cắt chữ: ' + x.innerText.slice(0, 40));
        const so = [...document.querySelectorAll('.so-ba')].filter((x) => x.offsetParent); // số khung không được đè lên chữ
        for (const x of so) { const a = x.getBoundingClientRect(); const cay = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); for (let t = cay.nextNode(); t; t = cay.nextNode()) { if (!t.textContent.trim() || x.contains(t)) continue; const g = document.createRange(); g.selectNodeContents(t); for (const b of g.getClientRects()) if (b.width && b.left < a.right - 1 && b.right > a.left + 1 && b.top < a.bottom - 1 && b.bottom > a.top + 1) { r.push(`khung ${x.innerText} đè "${t.textContent.trim().slice(0, 30)}"`); break; } } }
        return { r: [...new Set(r)], cao: document.querySelector('.khung').offsetHeight, rong: /undefined|NaN|\[object/.test(document.body.innerText) };
      });
      if (do_.rong) loi.push(`${ten}: có undefined/NaN`); for (const x of do_.r) loi.push(`${ten} ${w}${ba ? ' BA' : ''}: ${x}`);
      if (!KHONG && w === 1600) { if (ba) await p.evaluate(() => document.querySelector('.ghichu')?.remove()); await p.screenshot({ path: path.join(GOC, 'anh', ba ? 'ba' : 'sach', ten + '.png'), fullPage: true }); }
      await c.close();
    }
  }
  await Promise.all(Array.from({ length: 4 }, tho)); await br.close();
  console.log(`${ds.length} cảnh × 2 cỡ × 2 bản; ${loi.length} vấn đề`); for (const l of loi.sort()) console.log(' -', l); process.exitCode = loi.length ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await chup(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CANH, 'okt-mockup-chuoi-1');
