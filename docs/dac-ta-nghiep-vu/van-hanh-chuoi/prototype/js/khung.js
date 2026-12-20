// Khung: ngữ cảnh (vai, lúc, phạm vi, kỳ), điều hướng bằng địa chỉ, phát lại thao tác, thành phần dùng chung.
'use strict';
const KHOA_LUU = globalThis.KHOA_RIENG || 'okt-mockup-chuoi-1'; // bộ không gian làm việc dùng lại tệp này với khoá riêng
const LUC = { '2026-12-19 10:00': '19/12/2026 10:00', '2026-12-19 18:00': '19/12/2026 18:00', '2026-12-21 09:00': '21/12/2026 09:00' };
const MAN = {
  m01: ['Trung tâm kiểm soát chuỗi', 'TC02', 'Tra cứu'], m05: ['Hồ sơ ngoại lệ', 'TC02', 'Tra cứu'], m10: ['Công nợ nội bộ hai chiều', 'TC02', 'Tra cứu'],
  m04: ['Việc của tôi', 'Thanh việc', 'Tra cứu'], m02: ['Cơ cấu tổ chức', 'DM16, TI16', 'Danh mục, quyền'], m03: ['Phân quyền', 'HT12', 'Danh mục, quyền'],
  m06: ['Đơn mua giao thẳng', 'MH21', 'Nghiệp vụ'], m09: ['Truy vết chuyển kho', 'KHO01, HT18', 'Nghiệp vụ'], m07: ['Ca bán và nộp tiền', 'BH15', 'Nghiệp vụ'], m08: ['Ghép QR với sao kê', 'Q2', 'Nghiệp vụ'], m11: ['Vốn và chi phí nội bộ', 'Q2, ACC11', 'Nghiệp vụ'],
  m12: ['Sẵn sàng kỳ và BCTC tổng hợp', 'ACC2, ACC99', 'Tổng hợp'],
};
const VE = {}; // mỗi màn một hàm vẽ
const FN = {}; // thao tác giao diện không đổi dữ liệu nghiệp vụ
let S = { ng: 'minh', n: '2026-12-19 10:00', ba: true, ev: [], mo: {} };
let db, SL, Q = {}, M = 'm01', TB = '';

const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const f = (x) => (x == null ? '' : (x || 0).toLocaleString('vi-VN'));
const ngayVN = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}${s.slice(0, 4) !== '2026' ? '/' + s.slice(0, 4) : ''}${s.length > 10 ? ' ' + s.slice(11, 16) : ''}` : '');
const b = (chu, loai = '') => `<span class="b ${loai}">${e(chu)}</span>`;
const KHONG_GIA = () => `<span class="mo" title="Vai này không có quyền xem giá vốn">Ẩn theo quyền</span>`;
const CHUA_GIA = b('Chưa có giá', 'warn');
const tien = (x, duoc = true) => (!duoc ? KHONG_GIA() : x == null ? CHUA_GIA : f(x));
const ba = (so, html) => `<div class="ba" data-ba="${so}"><span class="so-ba">${so}</span>${html}</div>`;
const ten = (id) => (db.dv[id] ? db.dv[id].ten : id);
const ng = (id) => db.nguoi[id] || id || 'Chưa có';
const lk = (man, q, chu, lop = '') => `<a class="${lop}" href="${dc(man, q)}">${chu}</a>`;
function dc(man, q = {}) { const t = { pv: Q.pv, ky: Q.ky, ...q }; const p = Object.entries(t).filter(([, v]) => v != null && v !== ''); return `#${man}${p.length ? '?' + p.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') : ''}`; }
const di = (man, q) => { location.hash = dc(man, q); };
const giu = (q) => dc(M, { ...Q, ...q });
const luu = () => { try { sessionStorage.setItem(KHOA_LUU, JSON.stringify(S)); } catch { /* chế độ riêng tư: vẫn chạy, chỉ không nhớ */ } };
const q_ = (hd, o) => T.quyen(db, S.ng, hd, o, S.n);
const gia_ = (...dvs) => T.xemGia(db, S.ng, dvs, S.n);

// Bảng: cột [tên, lớp]; dòng là mảng ô hoặc {o, di, lop}
function bang(cot, dong, o = {}) {
  const c = (x, i, t) => `<${t} class="${cot[i][1] || ''}">${x}</${t}>`;
  if (!dong.length) return `<div class="trong">${o.trong || 'Không có dòng nào theo bộ lọc này'}</div>`;
  return `<div class="cuon"><table><thead><tr>${cot.map((x, i) => c(e(x[0]), i, 'th')).join('')}</tr></thead><tbody>${dong.map((d) => { const r = Array.isArray(d) ? { o: d } : d; return `<tr class="${r.lop || ''}"${r.di ? ` data-di="${e(r.di)}"` : ''}${r.id ? ` data-id="${e(r.id)}"` : ''}>${r.o.map((x, i) => c(x, i, 'td')).join('')}</tr>`; }).join('')}</tbody>${o.chan ? `<tfoot><tr>${o.chan.map((x, i) => c(x, i, 'td')).join('')}</tr></tfoot>` : ''}</table></div>`;
}
// Nút gắn quyền: không đủ quyền thì khoá và cho xem vì sao
function nut(chu, lam, a, hd, o, lop = '') {
  const q = hd ? q_(hd, o) : { ok: true }; const d = `data-lam="${lam}" data-a="${e(JSON.stringify(a || {}))}"`;
  return q.ok ? `<button class="nut ${lop}" ${d}>${chu}</button>` : `<span><button class="nut" disabled title="${e(q.vi)}">${chu}</button><button class="vs" data-visao="${e(JSON.stringify([hd, o]))}">Vì sao?</button></span>`;
}
const fnut = (chu, fn, a, lop = '') => `<button class="nut ${lop}" data-fn="${fn}" data-a="${e(JSON.stringify(a || {}))}">${chu}</button>`;
const buocHTML = (q) => `<ul class="buoc">${q.buoc.map((x) => `<li>${b(x.dat ? 'Đạt' : 'Không', x.dat ? 'ok' : 'bad')}<b>${e(x.ten)}</b><span>${e(x.vi)}</span></li>`).join('')}</ul>`;
const tabs = (ds, k, hien) => `<div class="tab">${ds.map(([v, t, sl]) => `<a href="${giu({ [k]: v })}" class="${hien === v ? 'on' : ''}" data-tab="${v}">${e(t)}${sl != null ? ` (<span data-dem="${v}">${sl}</span>)` : ''}</a>`).join('')}</div>`;
const chon = (tenO, ds, v, them = '') => `<select name="${tenO}" ${them}>${ds.map(([k, t]) => `<option value="${e(k)}"${k === v ? ' selected' : ''}>${e(t)}</option>`).join('')}</select>`;
function chan(hd, dvs, tenMan) { // màn bị chặn: nói rõ là thiếu quyền, không hiện 0
  const q = q_(hd, { dvs }); if (q.ok) return null;
  const hep = dvs[0] === Q.pv && db.pc.find((x) => x.ng === S.ng && T.trong(db, Q.pv, x.pv, S.n) && T.quyen(db, S.ng, hd, { dvs: [x.pv] }, S.n).ok && T.VT[x.vt].hd.includes(hd) && T.hieuLuc(x, S.n) && !x.chi);
  if (hep) { TB = `<div class="bao" data-hep>Đã thu về phạm vi được cấp cho ${e(ng(S.ng))}: <b>${e(ten(hep.pv))}</b>. Số dưới đây không phải của ${e(ten(Q.pv))}.</div>`; Q.pv = hep.pv; SL = T.soLieu(db, S.n, Q.ky); return null; }
  const p = db.pc.filter((x) => x.ng === S.ng && T.hieuLuc(x, S.n) && T.VT[x.vt].hd.includes(hd));
  return `<div class="the" data-chan="1"><h2>${e(ng(S.ng))} không được cấp quyền xem phần này</h2><p>Đây không phải là "không có số liệu". ${e(q.vi)}.</p>${p.length ? `<div class="hang"><span>Phạm vi được cấp:</span>${p.map((x) => lk(M, { ...Q, pv: x.pv }, 'Xem ' + e(ten(x.pv)), 'nut')).join('')}</div>` : ''}${buocHTML(q)}</div>`;
}
function dsDon() { const r = []; for (const u of Object.values(db.dv)) if (['cty', 'mien', 'cn'].includes(u.cap)) r.push([u.id, (u.cap === 'cn' ? '— ' : '') + u.ten]); if (!r.some((x) => x[0] === Q.pv) && db.dv[Q.pv]) r.push([Q.pv, ten(Q.pv)]); return r; }
function toast(t, loi) { const x = document.getElementById('toast'); x.className = loi ? 'loi' : ''; x.textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => { x.textContent = ''; }, 6000); }
function dung() { db = DL.nen(); for (const v of S.ev) T.lam(db, v.t, v.a, v.ng, v.n); }
function lamViec(t, a, xong) { const loi = T.lam(db, t, a, S.ng, S.n); if (loi) { dung(); ve(); toast(loi, true); return false; } S.ev.push({ t, a, ng: S.ng, n: S.n }); luu(); ve(); toast(xong || 'Đã ghi. Mọi màn tính lại từ chứng từ này'); return true; }
function hop(html) { const d = document.getElementById('hop'); d.innerHTML = html + '<div class="hang" style="margin-top:12px;justify-content:flex-end"><button class="nut" data-fn="dongHop">Đóng</button></div>'; if (!d.open) d.showModal(); }
FN.dongHop = () => document.getElementById('hop').close();
FN.butToan = ({ so, goc }) => {
  const ds = T.butToan(db, S.n).filter((x) => (so ? x.so === so : x.goc === goc)); const q = q_('so.xem', { dvs: ds.length ? [ds[0].dv] : ['ABC'] });
  if (!q.ok) return hop(`<h2>Không được cấp quyền xem bút toán</h2>${buocHTML(q)}`);
  hop(`<h2>Chứng từ ${e(so || goc)} và bút toán minh họa</h2>${ds.length ? ds.map((x) => `<p><b>${e(x.loai)}</b> ${e(x.so)} · ${ngayVN(x.ngay)} · sổ ${e(ten(x.dv))}</p>${bang([['Tài khoản'], ['Nợ', 'so'], ['Có', 'so']], x.dong.map((d) => [e(d[0]), d[1] ? f(d[1]) : '', d[2] ? f(d[2]) : '']), { chan: x.loai === 'Số dư đầu kỳ' ? null : ['Cộng', f(x.dong.reduce((s, d) => s + d[1], 0)), f(x.dong.reduce((s, d) => s + d[2], 0))] })}`).join('') : '<div class="trong">Chưa có bút toán: chứng từ chưa có giá vốn hoặc chưa ghi sổ</div>'}`);
};
function taiCSV(tenTep, cot, dong) { // xuất đúng những gì vai này được thấy
  const ch = [cot, ...dong].map((r) => r.map((x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(',')).join('\r\n'); window.__csv = ch;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + ch], { type: 'text/csv' })); a.download = tenTep; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã xuất tệp theo quyền đang xem');
}
function gomForm(el) { const a = {}; const x = el.closest('[data-form]'); if (x) for (const i of x.querySelectorAll('[name]')) a[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); return a; }

function ghiChu(m) {
  const g = GC[m]; if (!g) return '';
  return `<section class="the ghichu"><h2>Ghi chú cho BA · phần khoanh đỏ là phần cần bổ sung</h2><table><thead><tr><th>Số</th><th>Cần bổ sung</th><th>Nghiệp vụ</th><th>Điều kiện nghiệm thu</th><th>Mã</th></tr></thead><tbody>${g.ba.map((x, i) => `<tr><td><span class="soba">${i + 1}</span></td><td><b>${e(x[0])}</b></td><td>${e(x[1])}</td><td>${e(x[2])}</td><td class="ma">${e(x[3])}</td></tr>`).join('')}</tbody></table></section>`;
}
function ve() {
  const h = decodeURI(location.hash.slice(1) || 'm01'); const [m, qs] = h.split('?'); M = VE[m] ? m : 'm01'; Q = { pv: 'ABC', ky: '12/2026' };
  for (const p of (qs || '').split('&')) if (p) { const [k, v] = p.split('='); Q[k] = decodeURIComponent(v); }
  if (!db.dv[Q.pv]) Q.pv = 'ABC'; SL = T.soLieu(db, S.n, Q.ky); TB = ''; const than = Q.bs === 'B' ? '' : VE[M]();
  document.body.className = S.ba ? 'che-ba' : ''; const v = T.viecCua(db, S.ng, S.n); const dem = v.lam.length + v.duyet.length + v.tra.length; let nhom = '';
  const menu = Object.entries(MAN).map(([k, x]) => `${x[2] !== nhom ? ((nhom = x[2]), `<h6>${x[2]}</h6>`) : ''}<a href="${dc(k)}" class="${k === M ? 'on' : ''}" data-man="${k}"><span>${x[0]}${k === 'm04' && dem ? ` (${dem})` : ''}</span><small>${k.toUpperCase()}</small></a>`).join('');
  const vt = (x) => db.pc.filter((p) => p.ng === x && T.hieuLuc(p, S.n)).map((p) => T.VT[p.vt].ten + ' @ ' + ten(p.pv)).filter((t, i, a) => a.indexOf(t) === i).join(' + ') || 'chưa có phân công hiệu lực';
  document.getElementById('app').innerHTML = `<header class="top"><b>Open-Kế toán</b><span class="an-hep">Công ty ABC</span><span class="nhan-mh">Minh họa · dữ liệu giả lập</span><span class="cach"></span>
    <label>Vai ${chon('vai', Object.keys(db.nguoi).map((x) => [x, `${ng(x)} · ${vt(x)}`]), S.ng, 'id="vai" style="width:300px"')}</label><label>Lúc ${chon('luc', Object.entries(LUC), S.n, 'id="luc"')}</label>
    <label><input type="checkbox" id="ba"${S.ba ? ' checked' : ''}> Bản BA</label><button class="nut" data-fn="datLai" title="Bỏ mọi thao tác, về dữ liệu ban đầu">Đặt lại${S.ev.length ? ` (${S.ev.length})` : ''}</button></header>
  <div class="khung"><nav class="menu">${menu}</nav><main><div class="dau"><h1>${MAN[M][0]}</h1><span class="mo">${M.toUpperCase()} · mở rộng ${MAN[M][1]}</span>${history.length > 1 && M !== 'm01' ? '<button class="vs" data-fn="lui">Quay lại màn trước</button>' : ''}</div>
    ${['m08'].includes(M) ? '' : `<div class="loc"><label>Phạm vi ${chon('pv', dsDon(), Q.pv, 'id="pv"')}</label>${M === 'm12' && Q.the && Q.the !== 'san' ? '<span class="b info">Bộ BCTC minh họa: kỳ 11/2026, triệu đồng</span>' : `<label>Kỳ ${chon('ky', [['12/2026', '12/2026 (đang mở)'], ['11/2026', '11/2026 (đã khoá)']], Q.ky, 'id="ky"')}</label>`}<label>Bộ sổ ${chon('bs', [['ABC', 'Công ty ABC'], ['B', 'Công ty B (pháp nhân khác)']], Q.bs || 'ABC', 'id="bs"')}</label></div>`}
    ${Q.bs === 'B' ? `<div class="the" data-chan="1"><h2>Công ty B là một bộ sổ riêng</h2><p>Công ty B có mã số thuế và sổ cái riêng. Các màn này tổng hợp đơn vị phụ thuộc trong cùng Công ty ABC, không cộng hai pháp nhân. Hợp nhất mẹ và con là bài toán khác: tỷ lệ sở hữu, lợi thế thương mại, lợi ích cổ đông không kiểm soát.</p>${lk(M, { ...Q, bs: null }, 'Về sổ Công ty ABC', 'nut')}</div>` : TB + than}${ghiChu(M)}</main></div><dialog id="hop"></dialog><div id="toast" role="status"></div>`;
  document.title = `${M.toUpperCase()} ${MAN[M][0]} · minh họa`;
}
FN.datLai = () => { S.ev = []; luu(); dung(); ve(); toast('Đã về dữ liệu ban đầu'); };
FN.lui = () => history.back();
FN.moCay = ({ id }) => { S.mo[id] = !S.mo[id]; luu(); ve(); };

document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-lam],[data-fn],[data-visao]');
  if (t) {
    ev.preventDefault(); const a = { ...JSON.parse(t.dataset.a || '{}'), ...gomForm(t) };
    if (t.dataset.visao) { const [hd, o] = JSON.parse(t.dataset.visao); const q = q_(hd, o), ai = T.aiLam(db, hd, o, S.n); hop(`<h2>${e(ng(S.ng))} không làm được: ${e(T.HD[hd])}</h2>${buocHTML(q)}<p>Người làm được lúc này: <b>${ai.length ? ai.map(ng).join(', ') : 'không có ai'}</b></p>`); }
    else if (t.dataset.lam) lamViec(t.dataset.lam, a); else FN[t.dataset.fn](a, t);
    return;
  }
  const r = ev.target.closest('tr[data-di]'); if (r && !ev.target.closest('a,button,input,select')) location.hash = r.dataset.di;
});
document.addEventListener('change', (ev) => {
  const t = ev.target; if (t.id === 'vai') S.ng = t.value; else if (t.id === 'luc') S.n = t.value; else if (t.id === 'ba') S.ba = t.checked; else if (['pv', 'ky', 'bs'].includes(t.id)) { location.hash = giu({ [t.id]: t.id === 'bs' && t.value === 'ABC' ? null : t.value, dv: null, trang: null }); return; } else if (t.dataset.q) { location.hash = giu({ [t.dataset.q]: t.value, trang: null }); return; } else return;
  luu(); ve();
});
window.addEventListener('hashchange', () => { ve(); window.scrollTo(0, 0); });
function chay() { try { const x = JSON.parse(sessionStorage.getItem(KHOA_LUU)); if (x && x.ev) S = x; } catch { /* bắt đầu mới */ } dung(); ve(); }
