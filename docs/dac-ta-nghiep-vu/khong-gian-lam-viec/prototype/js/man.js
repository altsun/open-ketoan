// Sáu màn không gian làm việc, và dải ngữ cảnh, thẻ, phiếu dở bao quanh mọi màn.
'use strict';
const TENW = { w01: ['Bàn làm việc', 'Tổng quan, HT08'], w02: ['Đổi nơi làm việc', 'HT04'], w03: ['Thẻ và phiếu làm dở', 'vùng thẻ, thanh dưới'], w04: ['Khung chứng từ', 'KHO01, phiếu mua, thu chi'], w05: ['Mẫu bàn theo vai', 'HT12'], w06: ['Máy dùng chung, bàn giao', 'Đăng xuất, BH15'] };
{ const cu = { ...MAN }; for (const k in MAN) delete MAN[k]; for (const k in TENW) MAN[k] = [TENW[k][0], TENW[k][1], 'Không gian làm việc']; Object.assign(MAN, cu); }
const tenGhe = (p) => `${T.VT[p.vt].ten} @ ${ten(p.pv)}`, gheNay = () => W.gheCua(db, S.ng, S.n);
const vao = () => { const p = gheNay(); if (p) { Q.pv = p.pv; SL = T.soLieu(db, S.n, Q.ky); } return p; };
const khongGhe = () => {
  const sap = db.pc.filter((p) => p.ng === S.ng && p.tu > S.n);
  return `<div class="the" data-khongghe><h2>${e(ng(S.ng))} chưa có ghế hiệu lực lúc ${LUC[S.n]}</h2><p>Đây là chưa được giao vai trò, không phải là hết việc.${sap.length ? ` Ghế gần nhất: <b>${e(tenGhe(sap[0]))}</b>, bắt đầu ${ngayVN(sap[0].tu)}.` : ''} Cần vào sớm hơn thì hỏi kế toán trưởng.</p></div>`;
};
const TTT = { dung: ['Dùng tiếp', 'ok'], khac: ['Cần ghế khác', 'warn'], xem: ['Chỉ xem', 'info'], khoa: ['Khoá', 'bad'] };
const TTN = { ok: ['Làm tiếp được', 'ok'], doi: ['Chứng từ gốc đã đổi', 'warn'], khong: ['Không ghi được', 'bad'], cho: ['Chờ người nhận', 'info'] };
const hienTT = (b_, x) => b(b_[x][0], b_[x][1]);
const lkThe = (t) => `#${t.man}?${Object.entries({ pv: t.q.pv || (gheNay() || {}).pv || 'ABC', ky: '12/2026', ...t.q }).filter(([k]) => k !== 'hd').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')}`;
const lkNhap = (d, chu) => lk('w03', { nd: d.id }, chu || e(d.ten));

// ---------------- W01 Bàn làm việc
function khoi(k, p) {
  const pv = p.pv, the = (than, them = '') => `<div class="the" data-khoi="${k}"><div class="dauthe"><h2>${W.KHOI[k].ten}</h2>${them}</div>${than}</div>`;
  if (k === 'viec') {
    const v = T.viecCua(db, S.ng, S.n), ds = [...v.tra, ...v.duyet, ...v.lam].map((x) => ({ ...x, pc: T.quyen(db, S.ng, x.hd, x.o, S.n).pc || p.id })), thieu = v.nguon.filter((x) => x.tt === 'thieu');
    const nhom = [...new Set([p.id, ...ds.map((x) => x.pc)])].map((id) => [db.pc.find((x) => x.id === id), ds.filter((x) => x.pc === id)]).filter((x) => x[1].length);
    const bangViec = ([g, l]) => `<h3 data-nhomghe="${g.id}">${e(tenGhe(g))}${g.id === p.id ? ' · ghế đang ngồi' : g.uyQuyen ? ' · uỷ quyền tới ' + ngayVN(g.den) : ''} (${l.length})</h3>${bang([['Việc'], ['Nơi'], ['Hạn'], ['']], l.slice(0, 5).map((x) => ({ id: x.id, o: [`${x.tra ? b('Bị trả lại', 'bad') + ' ' : ''}<b class="ma">${x.so}</b> ${e(x.ten)}`, e(ten(x.dv)), x.han ? (x.qua ? b('Quá hạn ' + ngayVN(x.han), 'bad') : ngayVN(x.han)) : 'Chưa đặt', g.id === p.id ? `<a class="nut" href="#${x.link}">Mở</a>` : fnut('Đổi ghế và mở', 'doiVaMo', { ghe: g.id, link: x.link })] })))}`;
    return the((nhom.map(bangViec).join('') || '<div class="trong">Ghế đang giữ không có việc nào chờ.</div>') + (thieu.length ? `<div class="bao warn" style="margin:8px 0 0">Chưa kết luận là đủ việc: ${thieu.map((x) => `${x.ten.toLowerCase()} còn ${x.tre.length} cửa hàng chưa gửi`).join('; ')}.</div>` : ''), lk('m04', { pv: 'ABC' }, `Tất cả (<span data-tongviec>${ds.length}</span>)`));
  }
  if (k === 'do') {
    const a = W.nhapCua(db, S.ng), c = W.choNhan(db, S.ng);
    return the(bang([['Phiếu dở'], ['Lưu lúc'], ['Tình trạng']], [...c.map((d) => [`${lkNhap(d)}<br><span class="mo">${e(ng(d.cho.tu))} bàn giao</span>`, ngayVN(d.luc), b('Chờ bạn nhận', 'warn')]), ...a.map((d) => [lkNhap(d), ngayVN(d.luc), hienTT(TTN, W.ttNhap(db, d, S.n).tt)])], { trong: 'Không có phiếu nào đang làm dở' }), lk('w03', {}, 'Mở danh sách'));
  }
  const cas = db.ca.filter((x) => T.trong(db, pv, x.dv, S.n)), chua = cas.filter((x) => !x.nhan);
  if (k === 'du') return the(`<div class="bao ${chua.length ? 'warn' : 'ok'}" style="margin:0" data-du="${chua.length}">${chua.length ? `<b>${chua.length} / ${f(cas.length)} cửa hàng chưa gửi ca 18/12.</b> Số bên dưới chưa gồm ${chua.slice(0, 3).map((x) => e(ten(x.dv))).join(', ')}${chua.length > 3 ? ' và nơi khác' : ''}. ${lk('m07', { loc: 'chua' }, 'Xem')}` : `<b>Đủ ${f(cas.length)} / ${f(cas.length)} cửa hàng</b> đã gửi ca 18/12.`}</div>`);
  if (k === 'so') return the(`<div class="luoi l2" style="margin:0">${[['tien', 'Tiền mặt và tiền gửi'], ['hang', 'Hàng tại kho'], ['di', 'Hàng đi đường'], ['noibo', 'Công nợ nội bộ còn mở']].map(([x, t]) => `<a class="kpi" data-so="${x}" href="${dc('m01', { pv, kpi: x })}"><span>${t}</span><b>${f(soKPI(x, pv))}</b><small>${chua.length ? `chưa gồm ${chua.length} nơi` : 'đủ dữ liệu'}</small></a>`).join('')}</div>`, `<span class="mo">${e(ten(pv))} · kỳ ${Q.ky}</span>`);
  if (k === 'san') {
    const s = T.sanSang(db, S.n), ds = pv === 'ABC' ? s : s.filter((x) => x.id === pv), ok = ds.filter((x) => !x.chan).length;
    return the(pv === 'ABC' ? `<p><b>${ok} / ${ds.length}</b> đơn vị đủ điều kiện khoá kỳ 12/2026.</p><p class="mo">Còn vướng: ${ds.filter((x) => x.chan).slice(0, 4).map((x) => `${e(ten(x.id))} (${x.chan})`).join(', ')}${ds.length - ok > 4 ? ' và nơi khác' : ''}</p>` : `<p>${ds[0].chan ? `Còn <b>${ds[0].chan}</b> việc chặn và ${ds[0].canh} việc nhắc trước khi khoá kỳ.` : 'Đủ điều kiện khoá kỳ.'}</p>`, lk('m12', {}, 'Mở'));
  }
  if (k === 'hang') {
    const ds = db.ck.filter((x) => W.qGhe(db, p, 'ck.xem', T.dkCK(db, x, 'ck.xem', S.n), S.n).ok && !x.tra && (!x.xuat || T.treo(x, S.n).sl > 0));
    return the(bang([['Phiếu'], ['Tới'], ['Đang chờ']], ds.slice(0, 6).map((x) => [lk('w04', { so: x.so }, x.so), e(ten(x.kd || x.den)), x.xuat ? `Nhận ${T.treo(x, S.n).sl} hộp` : x.duyet ? `Xuất ${T.tongX(x)} hộp` : `Duyệt ${T.tongX(x)} hộp`]), { trong: 'Không có hàng nào đang chờ' }), `<span class="mo">${ds.length} phiếu</span>`);
  }
  if (k === 'hs') {
    const ds = db.hs.filter((h) => h.tt !== 'dong' && W.qGhe(db, p, 'hs.xem', T.dkHS(db, h, 'hs.xem', S.n), S.n).ok);
    return the(bang([['Hồ sơ'], ['Trạng thái'], ['Hạn']], ds.slice(0, 5).map((h) => [`${lk('m05', { id: h.id }, h.id)} ${e(h.ten)}`, ttHS(h), h.han ? (h.han < S.n ? b('Quá hạn', 'bad') : ngayVN(h.han)) : 'Chưa đặt']), { trong: 'Không có hồ sơ nào đang mở' }), `<span class="mo">${ds.length} hồ sơ</span>`);
  }
  if (k === 'ca') return the(bang([['Ca 18/12'], ['Trạng thái']], cas.slice(0, 4).map((c) => [lk('m07', { ca: c.so }, e(ten(c.dv))), !c.nhan ? b('Chưa gửi', 'warn') : c.nop ? (c.nop.nhan == null ? b('Chờ HO nhận tiền', 'info') : b('HO đã nhận', 'ok')) : 'Chưa nộp']), { trong: 'Không có ca nào' }));
  return the(bang([['Bộ lọc'], ['Màn'], ['Dùng chung']], W.locCua(db, S.ng, S.n).map((l) => [`<a href="${dc(l.man, l.q)}" data-loc="${l.id}">${e(l.ten)}</a>`, MAN[l.man][0], l.vt ? 'Vai ' + T.VT[l.vt].ten : 'Riêng bạn']), { trong: 'Chưa lưu bộ lọc nào' }), lk('w05', {}, 'Quản lý'));
}
FN.doiVaMo = ({ ghe: g, link }) => { if (lamViec('ws.doi', { ghe: g }, 'Đã đổi ghế')) location.hash = link; };
VE.w01 = () => {
  const p = vao(); if (!p) return khongGhe();
  const ds = W.banCua(db, p), trai = ds.filter((k) => ['viec', 'do', 'hs'].includes(k)), phai = ds.filter((k) => !trai.includes(k)), so = phai.filter((k) => ['du', 'so'].includes(k)), con = phai.filter((k) => !so.includes(k)), an = (db.ws.an[S.ng] || []).length, khac = W.hieu(db, S.ng, S.n).filter((x) => x !== p);
  return ba(1, `<div class="the" style="margin:0"><div class="dauthe"><h2>${e(ng(S.ng))} đang làm với tư cách ${e(tenGhe(p))}</h2>${khac.length ? lk('w02', { ghe: khac[0].id }, 'Đổi ghế', 'nut') : ''}</div><div class="hang"><span class="mo">Phạm vi</span> ${e(ten(p.pv))} <span class="mo">Hiệu lực</span> ${p.den ? 'tới ' + ngayVN(p.den) : 'không đặt ngày hết'} ${p.uyQuyen ? `<span class="mo">Uỷ quyền từ</span> ${e(ng(p.uyQuyen))}` : ''} ${p.hm ? `<span class="mo">Hạn mức duyệt</span> ${f(p.hm)}` : ''}${khac.length ? `<span class="mo">Ghế khác đang giữ</span> ${khac.map((x) => e(tenGhe(x))).join('; ')}` : ''}</div></div>`)
    + `<div class="haicot"><div>${ba(2, khoi('viec', p))}${trai.filter((k) => k !== 'viec').map((k) => khoi(k, p)).join('')}</div><div>${so.length ? ba(3, so.map((k) => khoi(k, p)).join('')) : ''}${con.map((k) => khoi(k, p)).join('')}${so.length ? '' : '<p class="mo">Bàn này không có khối tiền vì vai trò không được xem công nợ và giá vốn.</p>'}${an ? `<p class="mo">Bạn đang ẩn ${an} khối. ${lk('w05', {}, 'Hiện lại')}</p>` : ''}</div></div>`;
};

// ---------------- W02 Đổi nơi làm việc
const bangThe = (ds, p, cuoi) => bang([['Thẻ'], ['Mở từ ghế'], ['Tình trạng'], ['Vì sao'], ...(cuoi ? [['']] : [])], ds.map((t) => {
  const s = W.ttThe(db, t, S.n, p), g = db.pc.find((x) => x.id === t.ghe);
  return { id: t.id, o: [`<b>${e(t.ten)}</b>`, g ? e(tenGhe(g)) : '', `<span data-tt="${s.tt}">${hienTT(TTT, s.tt)}</span>`, e(s.vi), ...(cuoi ? [cuoi(t, s)] : [])] };
}), { trong: 'Không có thẻ nào đang mở' });
VE.w02 = () => {
  const p = vao(), ds = db.pc.filter((x) => x.ng === S.ng); if (!ds.length) return khongGhe();
  const den = ds.find((x) => x.id === Q.ghe) || p || ds[0], tt = W.ttGhe(den, S.n), the = db.ws.the.filter((t) => t.ng === S.ng), nh = W.nhapCua(db, S.ng), dem = (x) => `<b data-dem="${x}">${the.filter((t) => W.ttThe(db, t, S.n, den).tt === x).length}</b>`;
  const TTG = { dang: b('Đang hiệu lực', 'ok'), sap: b('Chưa tới ngày', 'warn'), het: b('Đã hết hạn') };
  const oGhe = (x) => { const t = W.ttGhe(x, S.n); return `<a class="ghe${x === den ? ' on' : ''}${t === 'dang' ? '' : ' tat'}" data-ghe="${x.id}" href="${dc('w02', { ghe: x.id })}"><span style="float:right">${x === p ? b('Đang ngồi', 'info') : TTG[t]}</span><b>${e(T.VT[x.vt].ten)}</b><br>${e(ten(x.pv))}${x.uyQuyen ? ` · uỷ quyền từ ${e(ng(x.uyQuyen))}` : ''}<br><span class="mo">${ngayVN(x.tu)} đến ${x.den ? ngayVN(x.den) : 'khi có thay đổi'}${x.hm ? ` · duyệt tới ${f(x.hm)}` : ''}${x.chi ? ' · chỉ được: ' + x.chi.map((h) => T.HD[h].toLowerCase()).join(', ') : ''}</span></a>`; };
  const sauKhi = (d) => { const s = W.ttNhap(db, d, S.n); return s.tt === 'ok' ? `Vẫn của ${e(ten(d.dv))}, ghi với ghế ${e(tenGhe(db.pc.find((x) => x.id === s.pc)))}` : `${hienTT(TTN, s.tt)} ${e(s.vi)}`; };
  return `<div class="haicot" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)"><div>${ba(1, `<div class="the" style="margin:0"><h2>Ghế của ${e(ng(S.ng))}</h2>${ds.map(oGhe).join('')}<p class="mo">Công ty B là bộ sổ riêng: đổi bộ sổ là đăng nhập đơn vị khác, không phải đổi ghế.</p></div>`)}</div>
  <div>${ba(2, `<div class="the" style="margin:0"><div class="dauthe"><h2>${den === p ? 'Ghế đang ngồi' : 'Nếu chuyển sang'}: ${e(tenGhe(den))}</h2>${den === p ? '' : tt === 'dang' ? nut('Chuyển sang ghế này', 'ws.doi', { ghe: den.id }, null, null, 'chinh') : '<button class="nut" disabled>Chưa chuyển được</button>'}</div>${tt === 'dang' ? `<p>${den === p ? 'Các thẻ đang mở' : 'Thẻ đang mở sẽ ra sao'}: ${dem('dung')} dùng tiếp, ${dem('khac')} cần ghế khác, ${dem('xem')} chỉ xem, ${dem('khoa')} khoá.</p>${bangThe(the, den)}` : `<div class="bao warn">${tt === 'sap' ? `Ghế này bắt đầu ${ngayVN(den.tu)}.` : `Ghế này hết hiệu lực từ ${ngayVN(den.den)}.`} Không chọn được.</div>`}</div>`)}
  ${ba(3, `<div class="the" style="margin:0"><h2>Phiếu đang làm dở giữ nguyên nơi của nó</h2>${bang([['Phiếu dở'], ['Thuộc nơi'], ['Sau khi đổi ghế']], nh.map((d) => ({ id: d.id, o: [lkNhap(d), `<b>${e(ten(d.dv))}</b>`, sauKhi(d)] })), { trong: 'Không có phiếu nào đang làm dở' })}</div>`)}
  <div class="the"><h2>Đổi gì thì cái gì đổi theo</h2>${bang([['Khi đổi'], ['Đổi theo'], ['Giữ nguyên']], [['Ghế', 'Bàn làm việc, menu, nút thao tác, phạm vi lọc mặc định', 'Phiếu dở, chứng từ đã ghi'], ['Kỳ', 'Số liệu trên thẻ và khối', 'Ngày trên phiếu đang nhập'], ['Bộ sổ', 'Toàn bộ: đăng nhập đơn vị khác, thẻ và phiếu dở riêng', 'Không trộn gì giữa hai đơn vị'], ['Người trên cùng máy', 'Dọn thẻ, phiếu dở, bộ lọc khỏi máy', 'Phiếu dở của người trước vẫn ở máy chủ']])}</div></div></div>`;
};

// ---------------- W03 Thẻ và phiếu làm dở
function chiTietNhap(d) {
  const s = W.ttNhap(db, d, S.n), k = W.khac(db, d, S.n), nn = W.nguoiNhan(db, d, S.n), ghiDuoc = ['ck.nhan', 'pb.lap'].includes(d.hd), nh = d.cho && d.cho.den === S.ng; let lam;
  if (nh) lam = `<div class="hang" style="margin-top:10px">${nut('Nhận làm tiếp', 'ws.nhan', { id: d.id }, null, null, 'chinh')}${nut('Không nhận', 'ws.tuChoi', { id: d.id })}</div>`;
  else if (d.tt === 'cho') lam = '<p class="mo">Người nhận bấm nhận thì phiếu mới chuyển. Trong lúc chờ, bạn vẫn là người giữ.</p>';
  else lam = `<div class="hang" style="margin-top:10px">${s.tt === 'ok' ? (ghiDuoc ? nut('Ghi chính thức', 'ws.ghi', { id: d.id }, null, null, 'chinh') : '<span class="mo">Mở chứng từ để hoàn tất và ghi.</span>') : s.tt === 'doi' ? nut('Đã xem, làm tiếp trên bản mới', 'ws.capNhat', { id: d.id }, null, null, 'chinh') : ''}${d.so ? lk('w04', { so: d.so }, 'Mở ' + d.so, 'nut') : ''}</div>
    <div class="hang" data-form>${nn.length ? `${chon('den', [['', 'Chọn người nhận'], ...nn.map((x) => [x, ng(x)])], '')}${nut('Bàn giao', 'ws.giao', { id: d.id })}` : '<span class="mo">Không ai khác có quyền làm bước này, nên không bàn giao được.</span>'}</div><div class="hang" data-form><input name="ly" placeholder="Lý do bỏ" style="width:220px">${nut('Bỏ phiếu dở', 'ws.bo', { id: d.id })}</div>`;
  return `<div class="the" style="margin:0" data-nhap="${d.id}" data-ttn="${s.tt}"><div class="dauthe"><h2>${e(d.ten)}</h2>${nh ? b('Chờ bạn nhận', 'warn') : hienTT(TTN, s.tt)}</div><dl><dt>Bước</dt><dd>${e(T.HD[d.hd])}</dd><dt>Thuộc nơi</dt><dd>${e(ten(d.dv))}</dd><dt>Lưu lần cuối</dt><dd>${ngayVN(d.luc)}, ${e(d.may)}</dd><dt>Tình trạng</dt><dd>${e(s.vi)}</dd></dl>
    ${k.length ? `<h3>Chứng từ gốc khác lúc lưu dở</h3>${bang([['Mục'], ['Lúc lưu'], ['Bây giờ']], k.map((x) => x.map((y) => e(y))))}` : ''}${lam}<h3>Lịch sử</h3><ul class="nk">${d.nk.map((x) => `<li><span class="mo">${ngayVN(x.luc)}</span><b>${e(ng(x.ai))}</b><span>${e(x.viec)}</span></li>`).join('')}</ul></div>`;
}
VE.w03 = () => {
  const p = vao(), the = db.ws.the.filter((t) => t.ng === S.ng), a = [...W.choNhan(db, S.ng), ...W.nhapCua(db, S.ng)], d = a.find((x) => x.id === Q.nd) || a[0];
  const bThe = bangThe(the, p, (t, s) => `<span class="hang" style="flex-wrap:nowrap">${s.tt === 'khoa' ? '' : s.tt === 'khac' ? fnut('Đổi ghế và mở', 'doiVaMo', { ghe: s.ghe, link: lkThe(t).slice(1) }) : `<a class="nut" href="${lkThe(t)}">Mở</a>`}${nut('Đóng', 'ws.dong', { id: t.id })}</span>`);
  return `${ba(1, `<div class="the" style="margin:0"><div class="dauthe"><h2>Thẻ đang mở (${the.length})</h2><span class="mo">Xét theo ghế: ${p ? e(tenGhe(p)) : 'chưa có ghế'}</span></div>${bThe}</div>`)}
  <div class="haicot" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)"><div>${ba(2, `<div class="the" style="margin:0"><h2>Phiếu đang làm dở của ${e(ng(S.ng))} (${a.length})</h2>${bang([['Phiếu dở'], ['Nơi'], ['Lưu lúc'], ['Lưu tại'], ['Tình trạng']], a.map((x) => ({ id: x.id, di: dc('w03', { nd: x.id }), lop: x === d ? 'on' : '', o: [`<b>${e(x.ten)}</b>${x.cho ? `<br><span class="mo">${e(ng(x.cho.tu))} bàn giao cho ${e(ng(x.cho.den))}</span>` : ''}`, e(ten(x.dv)), ngayVN(x.luc), e(x.may), x.cho && x.cho.den === S.ng ? b('Chờ bạn nhận', 'warn') : hienTT(TTN, W.ttNhap(db, x, S.n).tt)] })), { trong: 'Không có phiếu nào đang làm dở' })}<p class="mo">Lưu trên máy chủ theo người, mở máy nào cũng thấy. Chưa phải chứng từ: không có số, không vào sổ, không đổi tồn kho.</p></div>`)}
  ${ba(4, `<div class="the" style="margin:0"><div class="dauthe"><h2>Giới hạn ${W.TOI_DA} thẻ</h2>${fnut('Thử mở tới thẻ 21', 'thuDay', {})}</div><p class="mo" style="margin:0">Tới giới hạn thì hỏi đóng thẻ nào. Phần mềm không tự đóng thẻ, nên không mất chữ đang nhập.</p></div>`)}</div><div>${d ? ba(3, chiTietNhap(d)) : ''}</div></div>`;
};
FN.thuDay = () => {
  const cua = () => db.ws.the.filter((t) => t.ng === S.ng);
  for (const c of db.ca) { if (cua().length >= W.TOI_DA) break; const a = { man: 'm07', q: { ca: c.so }, ten: 'Ca ' + ten(c.dv) }; if (T.lam(db, 'ws.mo', a, S.ng, S.n)) break; S.ev.push({ t: 'ws.mo', a, ng: S.ng, n: S.n }); }
  luu(); ve(); const loi = T.lam(db, 'ws.mo', { man: 'm02', q: {}, ten: 'Cơ cấu tổ chức' }, S.ng, S.n);
  hop(`<h2>Đang mở đủ ${W.TOI_DA} thẻ</h2><p data-day>${e(loi)}.</p>${bang([['Thẻ mở lâu nhất'], ['']], cua().slice(0, 5).map((t) => [e(t.ten), nut('Đóng thẻ này', 'ws.dong', { id: t.id })]))}`);
};

// ---------------- W04 Khung chứng từ
const BUOC_CK = { 'Bị trả lại': ['ck.lap', 'Sửa và gửi lại'], 'Chờ duyệt xuất': ['ck.duyet', 'Duyệt xuất'], 'Chờ xuất kho': ['ck.xuat', 'Xuất kho'], 'Đang đi đường': ['ck.nhan', 'Nhận hàng'], 'Nhận thiếu': ['ck.nhan', 'Nhận tiếp'] };
VE.w04 = () => {
  const p = vao(); if (!p) return khongGhe();
  const xem = (x, g) => W.qGhe(db, g, 'ck.xem', T.dkCK(db, x, 'ck.xem', S.n), S.n), moi = W.hieu(db, S.ng, S.n), ds = db.ck.filter((x) => xem(x, p).ok), c = db.ck.find((x) => x.so === Q.so) || ds.find((x) => x.so === 'CK2600128') || ds[0];
  if (!c) return `<div class="the" data-chan="1"><h2>Ghế ${e(tenGhe(p))} không có chứng từ chuyển kho nào để xem</h2><p>Khung này minh họa bằng phiếu chuyển kho. Đây là thiếu quyền, không phải thiếu dữ liệu.</p></div>`;
  if (!xem(c, p).ok) { const k = moi.find((x) => xem(c, x).ok); return `<div class="the" data-chan="1"><h2>${c.so} ngoài phạm vi của ghế ${e(tenGhe(p))}</h2><p>Nội dung phiếu không được tải.</p>${k ? fnut('Đổi sang ' + e(tenGhe(k)), 'doiVaMo', { ghe: k.id, link: 'w04?so=' + c.so }, 'chinh') : ''}${buocHTML(xem(c, p))}</div>`; }
  const o = (hd) => T.dkCK(db, c, hd, S.n), t = T.treo(c, S.n), g = W.qGhe(db, p, 'gia.xem', { dvs: [c.tu, c.den] }, S.n).ok, tt = T.ttCK(c, S.n), the = Q.the || 'dong', hs = db.hs.filter((h) => h.ref === c.so), cuoi = c.nhan[c.nhan.length - 1];
  const BUOC = BUOC_CK[tt], hd = BUOC && BUOC[0], ai = hd ? T.aiLam(db, hd, o(hd), S.n) : [], qn = hd && W.qGhe(db, p, hd, o(hd), S.n), kh = hd && !qn.ok && moi.find((x) => W.qGhe(db, x, hd, o(hd), S.n).ok), nd = W.nhapCua(db, S.ng).find((x) => x.so === c.so && x.tt === 'mo');
  const bc = [['Lập', c.lap, ''], ['Duyệt', c.duyet, c.tra ? 'Bị trả lại' : ''], ['Xuất', c.xuat && c.xuat.boi, c.xuat ? ngayVN(c.xuat.luc) : ''], ['Nhận', cuoi && (cuoi.boi || 'Kho nhận'), cuoi ? (t.sl ? `còn ${t.sl} hộp` : 'đủ') : '']], nay = c.tra || !c.duyet ? 1 : !c.xuat ? 2 : t.sl > 0 ? 3 : 4;
  let lam = '';
  if (!hd) lam = '<p>Không còn bước nào trên phiếu này.</p>';
  else if (hd === 'ck.nhan' && qn.ok) { const l = t.dong.find((x) => x.cho > 0); lam = `<div class="hang" data-form><label>Số hộp nhận <input type="number" name="sl" value="${nd ? nd.nd.sl : l.cho}" style="width:80px"></label>${nut('Ghi nhận hàng', 'ck.nhan', { so: c.so, khoa: c.so + '-' + c.nhan.length }, null, null, 'chinh')}${nut('Lưu dở', 'ws.nhap', { so: c.so })}</div>`; }
  else if (qn.ok) lam = hd === 'ck.duyet' ? `<div class="hang" data-form>${nut('Duyệt xuất', hd, { so: c.so }, null, null, 'chinh')}<input name="ly" placeholder="Lý do trả lại" style="width:200px">${nut('Trả lại', 'ck.tra', { so: c.so }, 'ck.tra', o('ck.tra'))}</div>` : `<div class="hang">${nut(BUOC[1], hd === 'ck.lap' ? 'ck.guiLai' : hd, { so: c.so }, null, null, 'chinh')}</div>`;
  else if (kh) lam = fnut(`Đổi sang ${e(tenGhe(kh))} để ${BUOC[1].toLowerCase()}`, 'doiVaMo', { ghe: kh.id, link: `w04?so=${c.so}` }, 'chinh');
  const bt = T.butToan(db, S.n).filter((x) => x.goc === c.so), soq = W.qGhe(db, p, 'so.xem', { dvs: [c.tu, c.den] }, S.n), dong = c.xuat ? t.dong : c.dong.map((l) => ({ ...l, nhan: 0, cho: 0, gv: T.gia(c, l) }));
  const than = the === 'bt' ? (!soq.ok ? buocHTML(soq) : bt.length ? bt.map((x) => `<p><b>${e(x.loai)}</b> ${e(x.so)} · ${ngayVN(x.ngay)}</p>${bang([['Tài khoản'], ['Nợ', 'so'], ['Có', 'so']], x.dong.map((d) => [d[0], d[1] ? f(d[1]) : '', d[2] ? f(d[2]) : '']))}`).join('') : '<div class="trong">Chưa có bút toán. Phiếu chưa xuất hoặc chưa có giá vốn.</div>')
    : the === 'ky' ? bang([['Bước'], ['Người ký'], ['Lúc'], ['Ghế lúc ký']], db.ky.filter((x) => x.so === c.so).map((x) => [T.HD[x.hd], ng(x.ng), ngayVN(x.luc), x.anh ? `${T.VT[x.anh.vt].ten} @ ${e(ten(x.anh.pv))}` : 'Không kết luận được']), { trong: 'Chưa có chữ ký nào được lưu bằng chứng' })
      : bang([['Lô'], ['Xuất', 'so'], ['Đã nhận', 'so'], ['Còn chờ', 'so'], ...(g ? [['Giá vốn', 'so'], ['Giá trị còn chờ', 'so']] : [])], dong.map((l) => [l.lo, l.x, l.nhan, `<b data-cho>${l.cho}</b>`, ...(g ? [tien(l.gv), tien(l.gv == null ? null : l.cho * l.gv)] : [])]));
  const trai = `<div class="the" style="margin:0" data-ct="${c.so}" data-ttct="${tt}"><div class="dauthe"><h2>Phiếu chuyển kho ${c.so} ${b(tt, { 'Nhận thiếu': 'warn', 'Đã nhận đủ': 'ok', 'Bị trả lại': 'bad', 'Đủ tổng, sai lô': 'bad' }[tt] || 'info')}</h2><label class="mo">Phiếu khác ${chon('so', ds.map((x) => [x.so, x.so]), c.so, 'data-q="so"')}</label></div><p>${e(ten(c.kt))} → <b>${e(ten(c.kd || c.den))}</b> · ${T.tongX(c)} hộp${g && T.tienCK(c) != null ? ` · ${f(T.tienCK(c))} đồng` : ''}</p><ol class="buocct">${bc.map((x, i) => `<li class="${i < nay ? 'xong' : i === nay ? (c.tra && i === 1 ? 'hong' : 'nay') : ''}"><b>${x[0]}</b><span class="mo">${x[1] ? e(ng(x[1])) : 'Đang chờ'} ${e(x[2])}</span></li>`).join('')}</ol>${tabs([['dong', 'Dòng hàng'], ['bt', 'Bút toán', soq.ok ? bt.length : null], ['ky', 'Chữ ký']], 'the', the)}${than}</div>`;
  const lq = [...(c.dc ? [[c.dc, 'Đề nghị chuyển hàng']] : []), ...(c.xuat ? [[c.xuat.so, 'Phiếu xuất']] : []), ...c.nhan.map((x) => [x.so, `Phiếu nhập ${Object.values(x.sl).reduce((i, j) => i + j, 0)} hộp`]), ...(c.bb ? [[c.bb.so, 'Biên bản thiếu']] : []), ...hs.map((h) => [q_('hs.xem', T.dkHS(db, h, 'hs.xem', S.n)).ok ? lk('m05', { id: h.id }, h.id) : h.id, `Hồ sơ ngoại lệ, ${T.TTHS[h.tt].toLowerCase()}`])];
  const trao = hs.length ? `<h3>Trao đổi</h3><ul class="nk">${hs[0].bl.map((x) => `<li><span class="mo">${ngayVN(x.luc)}</span><b>${e(ng(x.ai))}</b><span>${e(x.nd)}</span></li>`).join('') || '<li style="display:block" class="mo">Chưa có lời nhắn</li>'}</ul><div class="hang" data-form style="margin-top:8px"><input name="nd" placeholder="Nhắn người cùng xử lý" style="width:190px">${nut('Gửi', 'hs.bl', { id: hs[0].id }, 'hs.xem', T.dkHS(db, hs[0], 'hs.xem', S.n))}</div>` : '';
  return `<div class="haicot" style="grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)"><div>${ba(1, trai)}${ba(3, `<div class="the" style="margin:0" data-lamgi><h2>Việc của ghế ${e(tenGhe(p))}</h2>${nd ? `<div class="bao warn">Bạn đang có phiếu dở trên chứng từ này, lưu ${ngayVN(nd.luc)}. ${lkNhap(nd, 'Mở phiếu dở')}</div>` : ''}${lam || `<p>Ghế này không làm bước <b>${BUOC[1].toLowerCase()}</b>. ${e(qn.vi)}.</p>`}<p class="mo">Lưu dở chưa phải chứng từ: không đổi số chờ nhận, tồn kho hay sổ.</p></div>`)}</div>
  <div>${ba(2, `<div class="the" style="margin:0"><h2>Bước tiếp theo</h2>${hd ? `<p><b>${BUOC[1]}</b>${c.han ? `, hạn ${ngayVN(c.han)}${c.han < S.n ? ' ' + b('Quá hạn', 'bad') : ''}` : ''}</p><p data-ailam>${ai.length ? `Người làm được lúc này: <b>${ai.map(ng).join(', ')}</b>` : b('Không ai làm được lúc này', 'bad')}</p>` : '<p>Phiếu đã xong.</p>'}</div>`)}
  ${ba(4, `<div class="the" style="margin:0"><h2>Liên quan</h2>${bang([['Chứng từ'], ['Là gì']], lq, { trong: 'Chưa có chứng từ liên quan' })}<p>${lk('m09', { so: c.so }, 'Truy vết đầy đủ ở M09')}</p>${trao}</div>`)}</div></div>`;
};

// ---------------- W05 Mẫu bàn theo vai
VE.w05 = () => {
  const p = vao(); if (!p) return khongGhe();
  const sua = q_('quyen.sua', { dvs: ['ABC'] }).ok, vt = sua ? Q.vt || 'cht' : p.vt, m = db.ws.mau[vt], con = Object.keys(W.KHOI).filter((k) => !m.khoi.includes(k)), a_ = (k) => ({ vt, khoi: k }), len = (i) => { const a = [...m.khoi]; [a[i], a[i - 1]] = [a[i - 1], a[i]]; return a; };
  const hang = [...m.khoi, ...con].map((k, i) => {
    const bat = i < m.khoi.length, x = W.KHOI[k], duoc = W.khoiDuoc(vt, k);
    return { id: k, o: [`<b>${x.ten}</b>`, x.hd ? T.HD[x.hd] : 'Không cần quyền riêng', x.batBuoc ? b('Bắt buộc', 'info') : bat ? b('Đang hiện', 'ok') : duoc ? b('Đang tắt') : b('Vai không có quyền', 'bad'), sua ? `<span class="hang" style="flex-wrap:nowrap">${x.batBuoc ? '' : bat ? nut('Tắt', 'ws.mau', a_(m.khoi.filter((y) => y !== k))) : nut('Bật', 'ws.mau', a_([...m.khoi, k]))}${bat && i > 0 ? nut('Lên', 'ws.mau', a_(len(i))) : ''}</span>` : ''] };
  });
  const o = (k) => `<span>${W.KHOI[k].ten}</span>`, tr = m.khoi.filter((k) => ['viec', 'do', 'hs'].includes(k)), cua = W.locCua(db, S.ng, S.n), rieng = db.ws.mau[p.vt].khoi.filter((k) => W.khoiDuoc(p.vt, k)), an = db.ws.an[S.ng] || [];
  return `<div class="haicot"><div>${ba(1, `<div class="the" style="margin:0"><div class="dauthe"><h2>Bàn của vai ${e(T.VT[vt].ten)} <span class="mo" data-pb="${m.pb}">phiên bản ${m.pb}${m.boi ? `, ${e(ng(m.boi))} sửa ${ngayVN(m.luc)}` : ''}</span></h2>${sua ? `<label>Vai ${chon('vt', Object.keys(T.VT).map((k) => [k, T.VT[k].ten]), vt, 'data-q="vt"')}</label>` : ''}</div>${sua ? '' : '<p class="mo">Bạn xem được mẫu của vai mình. Kế toán trưởng là người sửa.</p>'}${bang([['Khối'], ['Cần quyền'], ['Trạng thái'], ['']], hang)}</div>`)}
  ${ba(4, `<div class="the" style="margin:0"><h2>Bộ lọc đã lưu</h2>${bang([['Tên'], ['Màn'], ['Người lưu'], ['Ai thấy']], cua.map((l) => [`<a href="${dc(l.man, l.q)}">${e(l.ten)}</a>`, MAN[l.man][0], ng(l.ng), l.vt ? 'Vai ' + T.VT[l.vt].ten : 'Riêng bạn']), { trong: 'Chưa có bộ lọc nào' })}<div class="hang" data-form style="margin-top:8px"><input name="ten" placeholder="Tên bộ lọc" style="width:180px">${chon('vt', [['', 'Riêng tôi'], ...Object.keys(T.VT).map((k) => [k, 'Dùng chung vai ' + T.VT[k].ten])], '')}${nut('Lưu: chứng từ nội bộ lệch', 'ws.luuLoc', { man: 'm10', q: { tt: 'lech' } })}</div><p class="mo">Chia sẻ cách lọc, không chia sẻ số liệu. Mỗi người mở ra thấy số theo quyền của mình.</p></div>`)}</div>
  <div>${ba(2, `<div class="the" style="margin:0"><h2>Xem trước bàn của vai ${e(T.VT[vt].ten)}</h2><div class="xemmau" data-xemmau><div>${tr.map(o).join('')}</div><div>${m.khoi.filter((k) => !tr.includes(k)).map(o).join('')}</div></div><p class="mo">Bật khối không cấp thêm quyền. Vai không có quyền thì không bật được; sau này vai bị bớt quyền thì khối tự mất.</p></div>`)}
  ${ba(3, `<div class="the" style="margin:0"><h2>Bàn của riêng ${e(ng(S.ng))}</h2>${bang([['Khối'], ['']], rieng.map((k) => ({ id: 'r-' + k, o: [W.KHOI[k].ten, W.KHOI[k].batBuoc ? '<span class="mo">Luôn hiện</span>' : nut(an.includes(k) ? 'Hiện lại' : 'Ẩn khỏi bàn của tôi', 'ws.an', { k })] })))}</div>`)}</div></div>`;
};

// ---------------- W06 Máy dùng chung
VE.w06 = () => {
  const MAY = [...new Set(db.ws.phien.map((x) => x.may))], cuaToi = db.ws.phien.find((x) => x.ng === S.ng && !x.dong) || db.ws.phien.filter((x) => x.ng === S.ng).pop(), may = Q.may || (cuaToi ? cuaToi.may : MAY[0]), ph = db.ws.phien.find((x) => x.may === may && !x.dong), truoc = db.ws.phien.filter((x) => x.may === may && x.dong).pop(), toi = ph && ph.ng === S.ng, nh = W.nhapCua(db, S.ng).filter((d) => d.tt === 'mo'), cho = W.choNhan(db, S.ng);
  const ktt = db.pc.some((x) => x.ng === S.ng && T.hieuLuc(x, S.n) && x.vt === 'ktt'), nk = db.ws.nk.filter((x) => ktt || x.ai === S.ng);
  const dongGiao = (d) => { const nn = W.nguoiNhan(db, d, S.n); return { id: d.id, o: [e(d.ten), e(ten(d.dv)), nn.length ? chon('gn_' + d.id, [['', 'Giữ lại cho tôi'], ...nn.map((x) => [x, ng(x)])], '') : 'Giữ lại cho tôi. Không ai khác đủ quyền làm bước này'] }; };
  const ket = toi ? `<div data-form>${bang([['Phiếu đang làm dở'], ['Nơi'], ['Giao cho']], nh.map(dongGiao), { trong: 'Không có phiếu nào đang làm dở' })}<div class="hang" style="margin-top:10px">${nut('Kết phiên', 'ws.ketCa', { may }, null, null, 'chinh')}</div></div>`
    : ph ? `<p>${e(ng(ph.ng))} đang dùng máy này. Chỉ người đó kết phiên được. Bạn không thấy thẻ hay phiếu dở của họ.</p>` : `<p>${truoc ? `${e(ng(truoc.ng))} đã kết phiên lúc ${ngayVN(truoc.dong)}, bàn giao ${truoc.giao} phiếu dở.` : ''}</p>${nut('Vào làm trên máy này', 'ws.vaoCa', { may }, null, null, 'chinh')}`;
  return `<div class="the"><div class="dauthe"><h2>${e(may)}</h2><label>Máy ${chon('may', MAY.map((x) => [x, x]), may, 'data-q="may"')}</label></div><p data-dangdung>${ph ? `Đang dùng: <b>${e(ng(ph.ng))}</b>, từ ${ngayVN(ph.mo)}.` : 'Không có ai đang dùng. Màn hình ở trang đăng nhập.'}</p></div>
  <div class="haicot"><div>${ba(2, `<div class="the" style="margin:0"><h2>Kết phiên và bàn giao</h2>${ket}</div>`)}
  ${ba(3, `<div class="the" style="margin:0"><h2>Nhật ký ghế và máy</h2>${bang([['Lúc'], ['Người'], ['Ghế'], ['Máy'], ['Việc']], [...nk].reverse().slice(0, 8).map((x) => { const g = db.pc.find((z) => z.id === x.ghe); return [ngayVN(x.luc), ng(x.ai), g ? e(tenGhe(g)) : 'Chưa có ghế', e(x.may || 'Máy đang dùng'), e(x.viec)]; }), { trong: 'Chưa có thao tác nào trong lần thử này' })}<p class="mo">${ktt ? 'Kế toán trưởng thấy nhật ký của mọi người.' : 'Bạn thấy nhật ký của chính mình.'}</p></div>`)}</div>
  <div>${ba(1, `<div class="the" style="margin:0"><h2>${e(ng(S.ng))} thấy gì trên máy này</h2>${bang([['Mục'], ['Thấy']], [['Thẻ', `${db.ws.the.filter((t) => t.ng === S.ng).length} thẻ của mình`], ['Phiếu dở của mình', `<span data-cuatoi>${nh.length}</span>`], ['Phiếu dở chờ mình nhận', cho.length ? lkNhap(cho[0], cho.length + ' phiếu, mở để nhận') : '0'], ['Thẻ, phiếu dở của người khác', 'Không hiện, không còn trong bộ nhớ máy']])}</div>`)}
  <div class="the"><h2>Phần mềm hiện tại làm khác</h2><p>Đã chạy thử trên thành phần thật: người sau đăng nhập cùng máy vẫn thấy tên phiếu dở của người trước ở thanh dưới, và nội dung phiếu nằm trong bộ nhớ trình duyệt. Cần sửa trước, không chờ các phần khác.</p></div></div></div>`;
};

// ---------------- Dải ngữ cảnh, thẻ, phiếu dở bao quanh mọi màn của bản này
const veTrong = ve;
ve = function () {
  veTrong();
  const main = document.querySelector('main'), p = gheNay(), w = M[0] === 'w', mat = W.gheMat(db, S.ng, S.n); if (w) main.querySelector('.loc')?.remove();
  const dung_ = (t) => t.man === M && (!t.q.so || t.q.so === Q.so) && (!t.q.id || t.q.id === Q.id), the = db.ws.the.filter((t) => t.ng === S.ng), nh = W.nhapCua(db, S.ng), cho = W.choNhan(db, S.ng);
  const nc = `<div class="nc" data-nc><span><span class="mo">Bộ sổ</span><b>Công ty ABC</b></span><span><span class="mo">Ghế</span><b data-ghenay="${p ? p.id : ''}">${p ? e(tenGhe(p)) : 'Chưa có ghế hiệu lực'}</b>${p && p.uyQuyen ? ' ' + b('Uỷ quyền tới ' + ngayVN(p.den), 'warn') : ''}</span><span><span class="mo">Kỳ</span><b>${Q.ky}</b></span><span class="cach"></span>${M === 'w02' ? '' : lk('w02', {}, 'Đổi nơi làm việc', 'nut')}</div>`;
  const oThe = (t) => { const s = W.ttThe(db, t, S.n), nay = dung_(t); return `<span class="${nay ? 'on' : s.tt === 'khoa' ? 'khoa' : ''}" title="${e(s.vi)}"><a href="${['khoa', 'khac'].includes(s.tt) ? dc('w03', {}) : lkThe(t)}">${e(t.ten)}</a>${s.tt === 'dung' || nay ? '' : hienTT(TTT, s.tt)}<button data-lam="ws.dong" data-a="${e(JSON.stringify({ id: t.id }))}" aria-label="Đóng thẻ ${e(t.ten)}">×</button></span>`; };
  const dai = `<div class="dai" data-dai>${the.slice(0, 6).map(oThe).join('')}${the.length > 6 ? `<span>${lk('w03', {}, `và ${the.length - 6} thẻ khác`)}</span>` : ''}${!w && p && !the.some(dung_) ? fnut('+ Giữ thành thẻ', 'giuThe', {}) : ''}</div>`;
  const hetGhe = mat ? `<div class="bao warn" data-ghemat>Ghế <b>${e(tenGhe(mat))}</b> hết hiệu lực lúc ${ngayVN(mat.den)}. Đã về ghế <b>${p ? e(tenGhe(p)) : 'trống'}</b>. Phiếu dở vẫn còn; thẻ cần ghế cũ chuyển sang chỉ xem hoặc khoá.</div>` : '';
  main.insertAdjacentHTML('afterbegin', nc + dai + hetGhe);
  const day = nh.length + cho.length ? `<div class="day" data-lamdo><b>Đang làm dở</b>${[...cho, ...nh].map((d) => `<a class="${['doi', 'khong'].includes(W.ttNhap(db, d, S.n).tt) ? 'xau' : ''}" href="${dc('w03', { nd: d.id })}">${e(d.ten)}</a>`).join('')}</div>` : '', gc = main.querySelector('.ghichu');
  if (gc) gc.insertAdjacentHTML('beforebegin', day); else main.insertAdjacentHTML('beforeend', day);
};
FN.giuThe = () => { const q = { ...Q }; delete q.ky; lamViec('ws.mo', { man: M, q, ten: MAN[M][0] + (q.so ? ' ' + q.so : q.pv && q.pv !== 'ABC' ? ' ' + ten(q.pv) : '') }, 'Đã giữ thành thẻ'); };
