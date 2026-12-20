// Sinh phần màn, yêu cầu, nghiệm thu của van-hanh-chuoi.md từ prototype/js/ghi-chu.js; vẽ hai hình quy trình; xuất ba PDF.
// node tao-tai-lieu.mjs [--pdf]        (không có --pdf thì chỉ cập nhật Markdown và hình)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const DAY = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(DAY, '../../../..');
export const es = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const chu = (x, y, s, o = '') => s.split('\n').map((d, i) => `<text x="${x}" y="${y + i * 17}" ${o}>${es(d)}</text>`).join('');
export const hop = (x, y, w, h, s, p = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${p.nen || '#fff'}" stroke="${p.vien || '#5b6b7f'}" stroke-width="${p.vien ? 2 : 1.2}"/>` + chu(x + w / 2, y + h / 2 + 5 - (s.split('\n').length - 1) * 8.5, s, 'text-anchor="middle"');
export const mt = (d, x = '', kx, ky) => `<path d="${d}" fill="none" stroke="#5b6b7f" stroke-width="1.4" marker-end="url(#m)"/>` + (x ? chu(kx, ky, x, 'text-anchor="middle" fill="#445" font-size="12"') : '');
export const svg = (w, h, t, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${es(t)}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="13.5" fill="#1b1f24"><defs><marker id="m" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 8 4 0 8z" fill="#5b6b7f"/></marker></defs><rect width="${w}" height="${h}" fill="#fff"/>${b}</svg>\n`;

// Hàm chung cho mọi bộ tài liệu có prototype. C: GOC thư mục, GC ghi chú, CANH cảnh, TEN, CHU, BL, tep (tên tệp .md), ten, ngan, soMan, font, duyet, hinh(ghi)
export async function taoTaiLieu({ GOC, GC, CANH, TEN, CHU, BL, tep, ten, ngan, soMan, font, duyet, hinh }) {
for (const c of CANH) if (!CHU[c[0]]) throw new Error('Cảnh thiếu chú thích: ' + c[0]);
const canhCua = (m) => CANH.map((c) => c[0]).filter((x) => x === m || x.startsWith(m + '-')).sort((a, b) => (a !== m) - (b !== m) || a.endsWith('khong-quyen') - b.endsWith('khong-quyen'));
const tach = (s) => s.replace(/\|/g, '/'), FR = Object.entries(GC).flatMap(([m, g]) => g.ba.map((b, i) => ({ m, i: i + 1, ten: b[0], nv: b[1], nt: b[2], fr: b[3], uat: b[3].replace('FR', 'UAT') })));

// ---- Markdown
let so = 0;
const man = Object.entries(GC).map(([m, g]) => `### ${m.toUpperCase()}. ${TEN[m]}

**${g.kieu}.** Xuất phát: ${g.goc}. Mã việc hiện có: ${g.viec}.

> ${g.us}

${canhCua(m).filter((x) => CHU[x][0] === '*').map((x) => `![${TEN[m]}: ${CHU[x].slice(1)}](anh/ba/${x}.png)\n\n*Hình ${++so}. ${CHU[x].slice(1)}. Mockup đề xuất, không phải ảnh chụp màn hình hiện tại.*`).join('\n\n')}

| Vùng đỏ | Phần bổ sung | Nghiệp vụ | Yêu cầu |
|---|---|---|---|
${g.ba.map((b, i) => `| ${i + 1} | ${tach(b[0])} | ${tach(b[1])} | ${b[3]} |`).join('\n')}

| Mục | Nội dung |
|---|---|
| Nguồn số | ${tach(g.nguon)} |
| Quyền | ${tach(g.quyen)} |
| Khi thiếu dữ liệu | ${tach(g.thieu)} |
| Ngoại lệ | ${tach(g.ngoaile)} |
| Đường truy vết | ${tach(g.truyvet)} |
| API đã có | ${tach(g.co)} |
| API còn thiếu | ${tach(g.chua)} |
| Phụ thuộc open-silk | ${tach(g.phu)} |
| Silk | ${g.silk.join(', ')} |
`).join('\n');
const fr = `| Mã | Yêu cầu | Màn | Việc |\n|---|---|---|---|\n${FR.map((f) => `| ${f.fr} | **${tach(f.ten)}.** ${tach(f.nv)} | ${f.m.toUpperCase()} | BL-${BL[f.fr.slice(2)]} |`).join('\n')}\n`;
const uat = `| Mã | Kết quả mong đợi | Yêu cầu | Màn | Đạt / Không |\n|---|---|---|---|---|\n${FR.map((f) => `| ${f.uat} | ${tach(f.nt)} | ${f.fr} | ${f.m.toUpperCase()} | |`).join('\n')}\n`;
const MD = path.join(GOC, tep + '.md'); let md = fs.readFileSync(MD, 'utf8').replace(/\r\n/g, '\n');
for (const [k, v] of Object.entries({ man, fr, uat })) { const r = new RegExp(`(<!-- sinh:${k} -->\\n)[\\s\\S]*?(<!-- /sinh:${k} -->)`); if (!r.test(md)) throw new Error('Thiếu chỗ chèn ' + k); md = md.replace(r, (_, a, b) => `${a}\n${v}\n${b}`); }
md = md.replace('[@FR@]', () => `[${FR.map((f) => f.fr).join(', ')}]`).replace('[@UAT@]', () => `[${FR.map((f) => f.uat).join(', ')}]`);
fs.writeFileSync(MD, md);

// ---- Hình quy trình
const HINH = path.join(GOC, 'hinh'); fs.mkdirSync(HINH, { recursive: true });
hinh((t, x) => fs.writeFileSync(path.join(HINH, t), x));
console.log(`${FR.length} FR, ${so} hình màn, ${CANH.length} cảnh`);
if (!process.argv.includes('--pdf')) return;

// ---- PDF
const TD = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
const u = (p) => pathToFileURL(path.join(GOC, p)).href, tam = fs.mkdtempSync(path.join(os.tmpdir(), 'vhc-'));
const in_ = (html, ra, ten) => { const t = path.join(tam, ten + '.html'); fs.writeFileSync(t, html); execFileSync(TD, ['--headless', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${path.join(tam, ten)}`, `--print-to-pdf=${ra}`, pathToFileURL(t).href], { stdio: 'ignore', timeout: 110_000 }); };
const CSS = `@font-face{font-family:I;src:url(${u(font + '/inter-latin-wght-normal.woff2')});font-weight:100 900}@font-face{font-family:I;src:url(${u(font + '/inter-vietnamese-wght-normal.woff2')});font-weight:100 900;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9,U+20AB}
@page{size:A3 landscape;margin:11mm 14mm 13mm;@bottom-right{content:counter(page) " / " counter(pages);font:9pt Arial;color:#555}@bottom-left{content:"Dữ liệu giả lập. Mockup đề xuất, không phải ảnh chụp phần mềm hiện tại.";font:9pt Arial;color:#555}}
*{box-sizing:border-box}html{font:12pt/1.5 I,Arial,sans-serif;color:#1b1f24;print-color-adjust:exact}body{margin:0}section{break-after:page;height:271mm;display:flex;flex-direction:column}section:last-child{break-after:auto}
h1{font-size:30pt;line-height:1.2;margin:0 0 6mm;max-width:300mm}h2{font-size:17pt;margin:0 0 2mm}h2 small{font-weight:400;font-size:12pt;color:#555}.a{flex:1;min-height:0;display:flex;align-items:flex-start;justify-content:center}.a img{max-width:100%;max-height:100%;border:1px solid #cdd5dd}
table{border-collapse:collapse;width:100%;font-size:11pt}th,td{border:1px solid #c9d1d9;padding:2mm 3mm;text-align:left;vertical-align:top}th{background:#f3f5f7}.us{font-size:14pt;max-width:330mm;margin:2mm 0 5mm}.n{color:#fff;background:#c62828;border-radius:3px;padding:0 2mm;font-weight:700}.c2{columns:2;column-gap:14mm}.c2 p{margin:0 0 2mm;break-inside:avoid}`;
const trang = (t, b) => `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${t}</title><style>${CSS}</style></head><body>${b}</body></html>`;
const anh = (d, x, m) => `<section><h2>${m.toUpperCase()}. ${es(TEN[m])} <small>${es(CHU[x].replace('*', ''))}</small></h2><div class="a"><img src="${u(`anh/${d}/${x}.png`)}"></div></section>`;
const bia = (ba) => `<section><h1>${ten}: ${ba ? 'màn đề xuất có đánh dấu phần bổ sung' : 'màn đề xuất, bản sạch'}</h1><p class="us">Ngày 20/12/2026 · ${duyet} · ${CANH.length} trạng thái của ${soMan} màn, khung 1600 × 900</p><p style="max-width:300mm">${ba ? 'Vùng khoanh đỏ có số là phần cần bổ sung. Phần không khoanh là phần phần mềm đã có, dùng lại. Trước ảnh của mỗi màn là một trang ghi người dùng cần gì, nghiệp vụ của từng vùng đỏ và điều kiện nghiệm thu.' : 'Bộ ảnh này để đánh giá trải nghiệm: cùng màn, cùng số với bản có khoanh đỏ, không kèm đánh dấu.'} Mọi số, tên người, tên đơn vị là giả lập. Các màn này chưa phải chức năng đã triển khai.</p><h2 style="margin-top:6mm">Các màn</h2><div class="c2">${Object.keys(GC).map((m) => `<p><b>${m.toUpperCase()}</b> ${es(TEN[m])} <span style="color:#555">(${es(GC[m].kieu.toLowerCase())})</span></p>`).join('')}</div></section>`;
const ghi = (m) => { const g = GC[m]; return `<section><h2>${m.toUpperCase()}. ${es(TEN[m])} <small>${es(g.kieu)} · ${es(g.goc)}</small></h2><p class="us">${es(g.us)}</p><table><thead><tr><th style="width:14mm">Vùng</th><th style="width:70mm">Phần bổ sung</th><th>Nghiệp vụ</th><th>Điều kiện nghiệm thu</th><th style="width:18mm">Mã</th></tr></thead><tbody>${g.ba.map((b, i) => `<tr><td><span class="n">${i + 1}</span></td><td><b>${es(b[0])}</b></td><td>${es(b[1])}</td><td>${es(b[2])}</td><td>${b[3]}</td></tr>`).join('')}</tbody></table><div class="c2" style="margin-top:6mm">${[['Nguồn số', g.nguon], ['Quyền', g.quyen], ['Khi thiếu dữ liệu', g.thieu], ['Ngoại lệ', g.ngoaile], ['Đường truy vết', g.truyvet], ['API đã có', g.co], ['API còn thiếu', g.chua], ['Mã việc hiện có', g.viec]].map(([a, b]) => `<p><b>${a}:</b> ${es(b)}</p>`).join('')}</div></section>`; };
in_(trang(ngan + ': bản BA', bia(true) + Object.keys(GC).map((m) => ghi(m) + canhCua(m).map((x) => anh('ba', x, m)).join('')).join('')), path.join(GOC, 'man-hinh-ban-ba.pdf'), 'ba');
in_(trang(ngan + ': bản sạch', bia(false) + Object.keys(GC).map((m) => canhCua(m).map((x) => anh('sach', x, m)).join('')).join('')), path.join(GOC, 'man-hinh-ban-sach.pdf'), 'sach');
// Tài liệu chính: bộ xuất PDF của repo, thêm khổ ngang để ảnh màn đọc được.
const nh = path.join(GOC, '.tam-khong-luu.md'); fs.writeFileSync(nh, md.replace(/^# /m, () => '<style>@page{size:A4 landscape;margin:13mm 14mm 14mm}p:has(>img){break-inside:avoid;text-align:center;margin-bottom:2pt}p>img{max-width:100%;max-height:136mm;border:1px solid #cdd5dd}h3{font-size:13pt}h3:has(+p>strong:first-child){break-before:page}.q{white-space:nowrap}figure svg{max-height:120mm}</style>\n\n# ').replace(/^\| (Q-\d\d) \|/gm, '| <span class="q">$1</span> |'));
try { execFileSync(process.execPath, [path.join(REPO, 'skills/business-specification/xuat-pdf.mjs'), nh, '--out', path.join(GOC, tep + '.pdf')], { stdio: 'inherit', timeout: 110_000 }); } finally { fs.rmSync(nh, { force: true }); fs.rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const GOC = path.join(DAY, '..'); await import(pathToFileURL(path.join(GOC, 'prototype/js/ghi-chu.js')).href); const { CANH } = await import('./chup-man.mjs');
const TEN = { m01: 'Trung tâm kiểm soát chuỗi', m02: 'Cơ cấu tổ chức và đơn vị công nợ', m03: 'Phân quyền và thử quyền', m04: 'Việc của tôi', m05: 'Hồ sơ ngoại lệ', m06: 'Mua HO, giao thẳng cửa hàng', m07: 'Ca bán và nộp tiền', m08: 'Ghép QR với sao kê', m09: 'Truy vết chuyển kho', m10: 'Công nợ nội bộ hai chiều', m11: 'Vốn, tiền và chi phí nội bộ', m12: 'Sẵn sàng khoá kỳ và BCTC tổng hợp' };
const CHU = { // [tên ảnh]: điều người đọc cần thấy; ảnh có * được nhúng vào tài liệu chính
  m01: '*Kế toán trưởng mở toàn chuỗi', 'm01-chi-tiet': 'Bấm "Hàng đi đường" của CN Phú Thọ: danh sách chứng từ cộng đúng bằng chỉ số', 'm01-chi-nhanh': 'Quản lý chi nhánh mở cùng màn: số thu về đúng chi nhánh được cấp', 'm01-khong-quyen': '*Thủ kho mở màn này: nói rõ thiếu quyền, không hiện số 0',
  m02: '*Hồ sơ một cửa hàng', 'm02-thieu': 'Cửa hàng chưa khai đơn vị công nợ', 'm02-khong-quyen': 'Thu ngân không được xem cơ cấu', 'm02-ngay-doi': '*Cùng cửa hàng tại ngày 01/01/2027, sau khi đổi chi nhánh quản lý',
  m03: 'Bảng phân công', 'm03-thu': '*Vì sao Mai không duyệt được phiếu 60 triệu', 'm03-xung-dot': 'Việc không ai làm được, kiêm nhiệm, uỷ quyền', 'm03-luc-ky': '*Quyền lúc ký so với hôm nay', 'm03-khong-quyen': 'Thu ngân chỉ thấy phân công của chính mình',
  m04: '*Hàng việc của kế toán trưởng', 'm04-cho': 'Việc tôi đang chờ người khác', 'm04-khong-quyen': '*Chưa có phân công khác với hết việc',
  m05: '*Hồ sơ đang chờ kiểm lại', 'm05-ghe-trong': 'Hồ sơ giao cho ghế đang trống', 'm05-khong-quyen': 'Thu ngân không được mở hồ sơ',
  m06: '*Đặt 100, nhận 98, hoá đơn 100', 'm06-kho': 'Thủ kho xem cùng đơn: chỉ thấy số lượng',
  m07: '*Đối chiếu một ca của CH Sơn Dương', 'm07-chua-gui': '*Cửa hàng chưa gửi dữ liệu', 'm07-khong-quyen': 'Mua hàng không được xem ca bán',
  m08: '*Hai bill ghép một dòng báo có', 'm08-khong-quyen': 'Kế toán chi nhánh không được ghép sao kê',
  m09: '*Một phiếu, hai bên, theo lô', 'm09-treo': '*Treo đầu kỳ tới cuối kỳ', 'm09-chua-gia': 'Hàng chưa có giá vốn', 'm09-kho': 'Thủ kho xem cùng phiếu: không có cột tiền',
  m10: '*Hai đơn vị nợ nhau 100 triệu mỗi chiều', 'm10-lech': '*Hai chứng từ lệch ngược nhau, chênh ròng 0 vẫn là lệch', 'm10-khong-quyen': 'Thủ kho không được xem công nợ',
  m11: '*Bốn bản chất, bốn cột', 'm11-chi-nhanh': 'Quản lý chi nhánh xem phần của mình', 'm11-khong-quyen': 'Thủ kho không được xem',
  m12: '*Đơn vị nào khoá được kỳ', 'm12-bo': '*Bộ báo cáo tổng hợp', 'm12-loai-tru': 'Loại trừ và căn cứ hai bên', 'm12-rieng': 'Ca riêng E01 và E04', 'm12-khong-quyen': 'Vai không được xem bộ tổng hợp',
};
const BL = { 21: '08', 22: '14', 23: '14', 24: '14', 25: '15', 26: '15', 27: '15', 28: '16', 29: '16', 30: '17', 31: '16', 32: '16', 33: '17', 34: '01', 35: '05', 36: '05', 37: '05', 38: '09', 39: '09', 40: '09', 41: '07', 42: '07', 43: '18', 44: '18', 45: '18', 46: '06', 47: '19', 48: '06', 49: '19', 50: '02', 51: '02', 52: '02', 53: '10', 54: '10', 55: '10', 56: '11', 57: '12', 58: '12', 59: '12', 60: '12', 61: '12', 62: '12' };
const hinh = (ghi) => {
const L = [['Kế toán trưởng', 20], ['Cửa hàng trưởng', 125], ['Kho nhận', 230], ['Kế toán nội bộ', 335]], DO = { vien: '#c62828' };
ghi('quy-trinh-ngoai-le.svg', svg(1100, 450, 'Vòng xử lý một sai lệch', L.map(([t, y], i) => `<rect x="0" y="${y}" width="1100" height="105" fill="${i % 2 ? '#fff' : '#f5f7f9'}"/>${chu(12, y + 57, t, 'font-weight="600"')}`).join('')
  + hop(150, 42, 150, 60, 'M01: bấm vào\nhàng đi đường') + hop(335, 42, 150, 60, 'M05: giao việc\nkèm hạn', DO) + hop(930, 42, 150, 60, 'Đóng hồ sơ,\nsố M01 đổi theo', DO)
  + hop(335, 147, 150, 60, 'M04: nhận việc,\ngiải trình, bằng chứng', DO) + hop(545, 252, 170, 60, 'M09: nhận tiếp, hoặc\nlập biên bản thiếu') + hop(735, 357, 150, 60, 'Kiểm lại trên\nchứng từ gốc', DO)
  + mt('M300 72H333') + mt('M410 102V145') + mt('M485 177H630V250') + mt('M630 312V387H733') + mt('M885 387H1005V104', 'Hết lệch', 950, 378) + mt('M810 357V282H717', 'Còn lệch', 845, 300)
  + chu(12, 442, 'Viền đỏ: bước cần bổ sung. Không có viền đỏ: đã có trên phần mềm.', 'fill="#556" font-size="12"')));
const B = [['DC-001', 'Đề nghị'], ['AP-01', 'Duyệt'], ['CK2600128', 'Phiếu chuyển'], ['XK-037', 'Xuất 100'], ['NK-052', 'Nhận 98'], ['BB-017', 'Biên bản thiếu 2'], ['EXC-0412', 'Hồ sơ ngoại lệ']];
ghi('duong-chung-tu.svg', svg(1100, 235, 'Đường đi của ca CK2600128', B.map(([a, b], i) => hop(12 + i * 156, 30, 132, 62, a + '\n' + b, i === 6 ? DO : {}) + (i ? mt(`M${12 + i * 156 - 24} 61H${10 + i * 156}`) : '')).join('')
  + hop(324, 150, 200, 58, 'Bút toán xuất\n10.000.000') + hop(548, 150, 200, 58, 'Tính lại giá 105.000\ncòn treo 210.000', DO) + mt('M546 92V120H424V148') + `<path d="M648 92V148" stroke="#5b6b7f" stroke-width="1.4" stroke-dasharray="5 4" fill="none"/>`
  + chu(12, 172, 'Nét liền: chứng từ sinh ra nhau.\nNét đứt: cùng giao dịch, không sinh ra nhau.', 'fill="#556" font-size="12"')));
};
await taoTaiLieu({ GOC, GC: globalThis.GC, CANH, TEN, CHU, BL, tep: 'van-hanh-chuoi', ten: 'Vận hành chuỗi cửa hàng', ngan: 'Vận hành chuỗi', soMan: 12, font: 'prototype/font', duyet: 'Chủ dự án đã duyệt mockup, chưa nghiệm thu trên phần mềm thật', hinh });
}
