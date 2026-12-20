// Bộ tính và luật của mockup. Thuần, không chạm giao diện. Đây là MÔ PHỎNG: không phải Kernel, không chứng minh API thật.
(function (g) {
  'use strict';
  const VT = {
    thu_ngan: { ten: 'Thu ngân', hd: ['ca.xem', 'ca.nop'] },
    cht: { ten: 'Cửa hàng trưởng', hd: ['ck.xem', 'ca.xem', 'hs.xem', 'hs.nhan', 'hs.giai'] },
    thu_kho: { ten: 'Thủ kho', hd: ['ck.xem', 'ck.lap', 'ck.xuat', 'ck.nhan', 'hs.xem', 'hs.nhan', 'hs.giai', 'mua.xem'] },
    ql_cn: { ten: 'Quản lý chi nhánh', hd: ['ck.xem', 'gia.xem', 'ck.duyet', 'ck.tra', 'bb.duyet', 'hs.xem', 'hs.nhan', 'hs.giai', 'hs.kiem', 'ca.xem', 'no.xem', 'von.xem', 'von.xn'] },
    kt_cn: { ten: 'Kế toán chi nhánh', hd: ['ck.xem', 'gia.xem', 'so.xem', 'ck.lap', 'ck.dao', 'hs.xem', 'hs.kiem', 'ca.xem', 'no.xem', 'mua.xem', 'von.xem', 'von.xn', 'ky.xem'] },
    mua_ho: { ten: 'Mua hàng HO', hd: ['mua.xem', 'gia.xem', 'mua.xuly'] },
    kt_noi_bo: { ten: 'Kế toán nội bộ', hd: ['ck.xem', 'gia.xem', 'so.xem', 'hs.xem', 'hs.giao', 'hs.kiem', 'hs.cap', 'ca.xem', 'ca.nhan', 'no.xem', 'no.tra', 'no.bu', 'qr.xem', 'qr.ghep', 'von.xem', 'von.xn', 'pb.xem', 'pb.lap', 'ky.xem', 'mua.xem'] },
    kt_th: { ten: 'Kế toán tổng hợp', hd: ['ck.xem', 'gia.xem', 'so.xem', 'gia.tinh', 'hs.xem', 'hs.nhan', 'hs.giai', 'no.xem', 'ca.xem', 'qr.xem', 'von.xem', 'pb.xem', 'ky.xem', 'bc.xem', 'bc.lap', 'mua.xem'] },
    ktt: { ten: 'Kế toán trưởng', hd: ['ck.xem', 'gia.xem', 'so.xem', 'ck.duyet', 'ck.tra', 'bb.duyet', 'hs.xem', 'hs.giao', 'hs.cap', 'hs.dong', 'hs.molai', 'ca.xem', 'no.xem', 'qr.xem', 'von.xem', 'pb.xem', 'pb.duyet', 'ky.xem', 'ky.khoa', 'bc.xem', 'bc.duyet', 'quyen.sua', 'cc.sua', 'mua.xem'] },
  };
  const HD = { 'ck.xem': 'Xem phiếu chuyển kho', 'gia.xem': 'Xem giá vốn, giá trị', 'so.xem': 'Xem bút toán', 'ck.lap': 'Lập phiếu chuyển kho', 'ck.duyet': 'Duyệt xuất', 'ck.tra': 'Trả lại phiếu', 'ck.xuat': 'Xuất kho', 'ck.nhan': 'Nhận hàng', 'ck.dao': 'Lập phiếu đảo', 'bb.duyet': 'Duyệt biên bản thiếu hàng', 'gia.tinh': 'Tính lại giá vốn', 'hs.xem': 'Xem hồ sơ ngoại lệ', 'hs.giao': 'Giao hồ sơ ngoại lệ', 'hs.nhan': 'Nhận việc', 'hs.giai': 'Giải trình', 'hs.kiem': 'Kiểm tra lại', 'hs.cap': 'Chuyển cấp', 'hs.dong': 'Đóng hồ sơ', 'hs.molai': 'Mở lại hồ sơ', 'ca.xem': 'Xem ca bán', 'ca.nop': 'Nộp tiền ca', 'ca.nhan': 'Xác nhận nhận tiền', 'no.xem': 'Xem công nợ nội bộ', 'no.tra': 'Ghi trả nợ nội bộ', 'no.bu': 'Bù trừ có biên bản', 'qr.xem': 'Xem ghép QR', 'qr.ghep': 'Ghép, bỏ ghép sao kê', 'von.xem': 'Xem vốn, chi phí nội bộ', 'von.xn': 'Xác nhận đã nhận', 'pb.xem': 'Xem phân bổ', 'pb.lap': 'Lập phân bổ', 'pb.duyet': 'Duyệt phân bổ', 'ky.xem': 'Xem bảng sẵn sàng', 'ky.khoa': 'Khoá kỳ', 'bc.xem': 'Xem bộ BCTC', 'bc.lap': 'Lập bộ BCTC', 'bc.duyet': 'Duyệt bộ BCTC', 'quyen.sua': 'Sửa phân công', 'cc.sua': 'Sửa cơ cấu', 'mua.xem': 'Xem đơn mua', 'mua.xuly': 'Chốt phần thiếu với NCC' };
  const DUYET = new Set(['ck.duyet', 'bb.duyet', 'pb.duyet', 'bc.duyet', 'hs.dong']);
  const KHOA = '2026-11-30'; // kỳ 11/2026 trở về trước đã khoá
  const ngay = (s) => s.slice(0, 10);
  const so = (x) => (x || 0).toLocaleString('vi-VN');
  const vn = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}${s.length > 10 ? ' ' + s.slice(11, 16) : ''}`;

  // ---- cây tổ chức theo ngày
  const cha = (db, id, n) => { const u = db.dv[id]; if (!u) return null; const l = u.lsCha.find((x) => x.tu <= ngay(n) && (!x.den || x.den >= ngay(n))); return l ? l.cha : null; };
  const toTien = (db, id, n) => { const r = []; let x = id; while (x) { r.push(x); x = cha(db, x, n); } return r; };
  const trong = (db, pv, id, n) => toTien(db, id, n).includes(pv);
  const con = (db, id, n) => Object.keys(db.dv).filter((k) => cha(db, k, n) === id);
  const keThua = (db, id, f, n) => { for (const x of toTien(db, id, n)) if (db.dv[x][f] !== undefined) return { v: db.dv[x][f], tu: x }; return { v: null, tu: null }; };
  const dvCongNo = (db, id, n) => keThua(db, id, 'dvCN', n);

  // ---- quyền: trả từng bước để giải thích được
  const hieuLuc = (p, n) => p.tu <= n && (!p.den || p.den >= n);
  function xet(db, p, hd, o, n) {
    const b = [], vt = VT[p.vt]; const them = (ten, dat, vi) => b.push({ ten, dat, vi });
    const co = vt.hd.includes(hd) && (!p.chi || p.chi.includes(hd));
    them('Vai trò', co, `${vt.ten}${p.uyQuyen ? ` (uỷ quyền từ ${db.nguoi[p.uyQuyen]})` : ''} ${co ? 'có' : 'không có'} hành động "${HD[hd]}"`);
    them('Hiệu lực', hieuLuc(p, n), `${p.id}: từ ${vn(p.tu)}${p.den ? ' đến ' + vn(p.den) : ', chưa đặt ngày hết'}`);
    const dvs = (o.dvs || []).filter(Boolean);
    if (dvs.length) { const k = dvs.find((x) => trong(db, p.pv, x, n)); them('Chi nhánh, kho', !!k, k ? `${db.dv[k].ten} thuộc phạm vi ${db.dv[p.pv].ten}` : `${dvs.map((x) => db.dv[x].ten).join(', ')} ngoài phạm vi ${db.dv[p.pv].ten}`); }
    if (o.phia && p.phia) { const t = (x) => (x === 'xuat' ? 'xuất' : 'nhận'); them('Phía chứng từ', p.phia === o.phia, p.phia === o.phia ? `Đúng phía ${t(o.phia)}` : `Phân công chỉ cho phía ${t(p.phia)}`); }
    if (o.tien != null && DUYET.has(hd)) them('Hạn mức', p.hm == null || o.tien <= p.hm, p.hm == null ? 'Không đặt hạn mức' : `${so(o.tien)} ${o.tien <= p.hm ? '≤' : '>'} hạn mức ${so(p.hm)}`);
    if (o.ghe) them('Đúng chỗ ngồi được giao', p.vt === o.ghe.vt && p.pv === o.ghe.pv, `Việc giao cho ${VT[o.ghe.vt].ten} @ ${db.dv[o.ghe.pv].ten}`);
    return b;
  }
  function quyen(db, ng, hd, o, n) {
    o = o || {}; const chung = [];
    if (o.tt) chung.push({ ten: 'Trạng thái', dat: !!o.tt[0], vi: o.tt[1] });
    if (o.cam) chung.push(o.cam[ng] ? { ten: 'Kiêm nhiệm', dat: false, vi: o.cam[ng] } : { ten: 'Kiêm nhiệm', dat: true, vi: 'Chưa làm bước xung đột trên chứng từ này' });
    if (o.ngayGhi) chung.push({ ten: 'Kỳ', dat: o.ngayGhi > KHOA, vi: o.ngayGhi > KHOA ? 'Kỳ đang mở' : 'Kỳ 11/2026 đã khoá. Lập đề nghị điều chỉnh ở kỳ mở' });
    let tot = null;
    for (const p of db.pc.filter((x) => x.ng === ng)) {
      const b = xet(db, p, hd, o, n); const diem = b.every((x) => x.dat) ? 999 : (b[0].dat ? 50 : 0) + b.filter((x) => x.dat).length;
      if (!tot || diem > tot.diem) tot = { p, b, diem };
    }
    const buoc = [...(tot ? tot.b : [{ ten: 'Vai trò', dat: false, vi: 'Chưa được phân công vai trò nào' }]), ...chung];
    const hong = buoc.find((x) => !x.dat);
    return { ok: !hong, buoc, vi: hong ? `${hong.ten}: ${hong.vi}` : 'Được phép', pc: tot && tot.p.id };
  }
  const aiLam = (db, hd, o, n) => Object.keys(db.nguoi).filter((x) => quyen(db, x, hd, o, n).ok);
  const coHD = (db, ng, hd, n) => db.pc.some((p) => p.ng === ng && hieuLuc(p, n) && VT[p.vt].hd.includes(hd) && (!p.chi || p.chi.includes(hd)));
  const xemGia = (db, ng, dvs, n) => quyen(db, ng, 'gia.xem', { dvs }, n).ok;

  // ---- chuyển kho
  const gia = (p, l) => l.gia[Math.min(p.pbGia, l.gia.length) - 1];
  const tongX = (p) => p.dong.reduce((s, l) => s + l.x, 0);
  const daNhan = (p, lk, n) => p.nhan.filter((x) => x.luc <= n).reduce((s, x) => s + (x.sl[lk] || 0), 0);
  const daMat = (p, n) => (p.mat && p.mat.luc <= n ? p.mat.sl : 0);
  function treo(p, n) { // phần còn treo của một phiếu tại thời điểm n
    if (!p.xuat || p.xuat.luc > n || (p.dao && p.dao.luc <= n)) return { sl: 0, tien: 0, chuaGia: 0, dong: [], lechLo: 0 };
    let sl = 0, tien = 0, chuaGia = 0, am = 0; const dong = [];
    for (const l of p.dong) {
      const c = l.x - daNhan(p, l.lk, n), gv = gia(p, l);
      sl += c; if (gv == null) chuaGia += c; else tien += c * gv; if (c < 0) am -= c;
      dong.push({ ...l, gv, nhan: l.x - c, cho: c });
    }
    const m = daMat(p, n); if (m) { sl -= m; const gv = gia(p, p.dong[0]); if (gv == null) chuaGia -= m; else tien -= m * gv; }
    return { sl, tien, chuaGia, dong, lechLo: am };
  }
  function ttCK(p, n) {
    if (p.dao && p.dao.luc <= n) return 'Đã đảo'; if (p.tra) return 'Bị trả lại'; if (!p.duyet) return 'Chờ duyệt xuất'; if (!p.xuat) return 'Chờ xuất kho';
    const t = treo(p, n); if (t.sl === 0) return t.lechLo ? 'Đủ tổng, sai lô' : daMat(p, n) ? 'Đã xử lý thiếu' : 'Đã nhận đủ'; return p.nhan.length ? 'Nhận thiếu' : 'Đang đi đường';
  }
  const tienCK = (p) => p.dong.reduce((s, l) => (s == null || gia(p, l) == null ? null : s + l.x * gia(p, l)), 0);
  const phieu = (db, pv, n) => db.ck.filter((p) => trong(db, pv, p.tu, n) || trong(db, pv, p.den, n));
  const cuoiKy = (ky, n) => { const [m, y] = ky.split('/'); const c = `${y}-${m}-31 23:59`; return c < n ? c : n; };
  const dauKy = (ky) => { const [m, y] = ky.split('/'); return `${y}-${m}-01 00:00`; };
  const luiPhut = (s) => new Date(new Date(s.replace(' ', 'T') + 'Z') - 60000).toISOString().slice(0, 16).replace('T', ' ');
  function treoKy(db, pv, ky, n) { // đầu kỳ + xuất − nhận − xử lý = cuối kỳ
    const a = dauKy(ky), c = cuoiKy(ky, n), truoc = luiPhut(a); const trongKy = (l) => l >= a && l <= c;
    const r = { dau: 0, xuat: 0, nhan: 0, mat: 0, cuoi: 0, tienDau: 0, tienCuoi: 0, chuaGia: 0, ds: [] };
    for (const p of phieu(db, pv, c)) {
      const x = treo(p, truoc), y = treo(p, c);
      const xu = p.xuat && trongKy(p.xuat.luc) ? tongX(p) : 0;
      const nh = p.nhan.filter((z) => trongKy(z.luc)).reduce((s, z) => s + Object.values(z.sl).reduce((i, j) => i + j, 0), 0);
      const mt = p.mat && trongKy(p.mat.luc) ? p.mat.sl : 0, da = p.dao && trongKy(p.dao.luc) ? p.dao.sl : 0;
      if (!(x.sl || xu || nh || y.sl || mt || da)) continue;
      r.dau += x.sl; r.xuat += xu; r.nhan += nh; r.mat += mt + da; r.cuoi += y.sl; r.tienDau += x.tien; r.tienCuoi += y.tien; r.chuaGia += y.chuaGia;
      r.ds.push({ p, dau: x.sl, xuat: xu, nhan: nh, mat: mt + da, cuoi: y.sl, tien: y.tien, chuaGia: y.chuaGia, lechLo: y.lechLo });
    }
    return r;
  }

  // ---- bút toán sinh từ chứng từ (minh hoạ): dòng [tk, nợ, có]
  function butToan(db, n) {
    const b = [];
    for (const c of db.ct) b.push({ ...c, goc: c.so });
    for (const c of db.ca) if (c.nhan) {
      const dt = c.tm + c.qr + c.chiu, gv = Math.round(dt * 0.7);
      b.push({ so: c.so, goc: c.so, loai: 'Ca bán', ngay: c.ngay, dv: c.dv, ten: 'Doanh thu ca', dong: [['1111', c.tm, 0], ['1131', c.qr, 0], ...(c.chiu ? [['1311', c.chiu, 0]] : []), ['5111', 0, dt], ['632', gv, 0], ['156', 0, gv]] });
      if (c.hoanSau && c.hoanSau.luc <= n) b.push({ so: c.hoanSau.so, goc: c.so, loai: 'Trả hàng bán', ngay: ngay(c.hoanSau.luc), dv: c.dv, ten: 'Hoàn sau chốt ca', dong: [['5213', c.hoanSau.tien, 0], ['1111', 0, c.hoanSau.tien]] });
      if (c.nop && c.nop.luc <= n) {
        b.push({ so: c.nop.so, goc: c.so, loai: 'Nộp tiền', ngay: ngay(c.nop.luc), dv: c.dv, ten: 'Nộp tiền ca về HO', dong: [['11319', c.nop.tien, 0], ['1111', 0, c.nop.tien]] });
        if (c.nop.nhan != null) b.push({ so: c.nop.so + '/XN', goc: c.so, loai: 'Xác nhận nhận tiền', ngay: ngay(c.nop.lucNhan), dv: 'ABC', ten: 'HO nhận tiền ca', dong: [['1121', c.nop.nhan, 0], ['11319', 0, c.nop.nhan]] });
      }
    }
    for (const p of db.ck) {
      if (!p.xuat || p.xuat.luc > n) continue;
      const v = (sl) => p.dong.reduce((s, l) => (s == null || l.gia[0] == null ? null : s + (sl ? sl[l.lk] || 0 : l.x) * l.gia[0]), 0);
      const x = v(null); if (x == null) continue; // chưa có giá: chưa có bút toán, không ghi 0
      b.push({ so: p.xuat.so, goc: p.so, bt: p.xuat.bt, loai: 'Xuất chuyển kho', ngay: ngay(p.xuat.luc), dv: p.tu, ten: `Xuất ${tongX(p)} hộp`, dong: [['1579', x, 0], ['156', 0, x]] });
      for (const r of p.nhan) if (r.luc <= n) b.push({ so: r.so, goc: p.so, bt: r.bt, loai: 'Nhận chuyển kho', ngay: ngay(r.luc), dv: p.den, ten: 'Nhập kho nhận', dong: [['156', v(r.sl), 0], ['1579', 0, v(r.sl)]] });
      if (p.pbGia > 1) {
        const d = (f) => p.dong.reduce((s, l) => s + (gia(p, l) - l.gia[0]) * f(l), 0); const dl = d((l) => l.x), dn = d((l) => daNhan(p, l.lk, n));
        b.push({ so: 'GV-12/2', goc: p.so, bt: 'BT-03', loai: 'Điều chỉnh giá vốn', ngay: ngay(p.lucGia), dv: p.tu, ten: 'Tính lại giá vốn, phần xuất', dong: [['1579', dl, 0], ['156', 0, dl]] });
        b.push({ so: 'GV-12/2', goc: p.so, bt: 'BT-04', loai: 'Điều chỉnh giá vốn', ngay: ngay(p.lucGia), dv: p.den, ten: 'Tính lại giá vốn, phần nhận', dong: [['156', dn, 0], ['1579', 0, dn]] });
      }
      if (p.mat && p.mat.luc <= n) { const t = p.mat.sl * gia(p, p.dong[0]); b.push({ so: p.mat.so, goc: p.so, loai: 'Xử lý thiếu hàng', ngay: ngay(p.mat.luc), dv: p.tu, ten: 'Thiếu hàng theo quyết định', dong: [['1381', t, 0], ['1579', 0, t]] }); }
      if (p.dao && p.dao.luc <= n) b.push({ so: p.dao.so, goc: p.so, loai: 'Bút toán đảo', ngay: ngay(p.dao.luc), dv: p.tu, ten: 'Đảo phần còn treo', dong: [['156', p.dao.tien, 0], ['1579', 0, p.dao.tien]] });
    }
    return b;
  }
  const NHOM = { quy: ['111'], nh: ['112'], dangChuyen: ['113'], hang: ['156'], di: ['1579'], khach: ['131'], ncc: ['331'], vonNhan: ['3361'], chiPhi: ['641', '642'], doanhThu: ['511', '521'] };
  const dauCo = new Set(['ncc', 'vonNhan', 'doanhThu']);
  const thuoc = (tk, k) => NHOM[k].some((x) => tk.startsWith(x));
  function soLieu(db, n, ky) { // {đơn vị: {khoá: số}} cộng từ bút toán; chi phí, doanh thu chỉ lấy phát sinh trong kỳ
    const a = ngay(dauKy(ky)), c = ngay(cuoiKy(ky, n)), kq = {};
    for (const b of butToan(db, n)) {
      if (b.ngay > c) continue; const r = (kq[b.dv] = kq[b.dv] || {});
      for (const [tk, no, co] of b.dong) for (const k in NHOM) if (thuoc(tk, k)) { if ((k === 'chiPhi' || k === 'doanhThu') && b.ngay < a) continue; r[k] = (r[k] || 0) + (dauCo.has(k) ? co - no : no - co); }
    }
    return kq;
  }
  const congPV = (db, sl, pv, n, k) => Object.keys(sl).reduce((s, d) => (trong(db, pv, d, n) ? s + (sl[d][k] || 0) : s), 0);

  // ---- nghĩa vụ nội bộ
  function nghiaVu(db, canCu, n) {
    const r = db.nv.map((x) => ({ ...x }));
    if (canCu === 'mapping') r.push({ id: 'NV-10', thuB: 'NA', noB: 'HT', ct: 'CK2600140', ngay: '2026-12-13', thu: 10e6, no: 10e6, tra: [], bu: [], nd: 'Cùng nhóm giá vốn GV-MT, khác đơn vị công nợ' });
    return r.filter((x) => x.ngay <= ngay(n)).map((x) => {
      const tra = x.tra.reduce((s, t) => s + t.tien, 0), bu = x.bu.reduce((s, t) => s + t.tien, 0);
      const conThu = x.thu - tra - bu, conNo = x.no == null ? null : x.no - tra - bu;
      const thieuMap = [x.thuB, x.noB].some((d) => !dvCongNo(db, d, n).v);
      const tt = thieuMap ? 'chua-xac-dinh' : x.no == null ? (x.canCu ? 'di-duong' : 'mot-phia') : x.thu !== x.no ? 'lech' : conThu === 0 ? 'tat-toan' : 'con-mo';
      const tuoi = Math.floor((new Date(ngay(n)) - new Date(x.ngay)) / 864e5);
      return { ...x, daTra: tra, daBu: bu, conThu, conNo, chenh: x.no == null ? null : x.thu - x.no, tt, tuoi };
    });
  }
  const THU_TU = ['lech', 'chua-xac-dinh', 'mot-phia', 'di-duong', 'con-mo', 'tat-toan'];
  function cap(db, canCu, pv, n) {
    const m = {};
    for (const x of nghiaVu(db, canCu, n)) {
      if (!trong(db, pv, x.thuB, n) && !trong(db, pv, x.noB, n)) continue;
      const [a, b] = [x.thuB, x.noB].sort(), k = a + '~' + b; const r = (m[k] = m[k] || { k, a, b, ab: 0, ba: 0, soLech: 0, chenhRong: 0, ds: [] });
      r.ds.push(x); if (x.thuB === a) r.ab += x.conThu; else r.ba += x.conThu; if (x.tt === 'lech') { r.soLech++; r.chenhRong += x.chenh; }
    }
    return Object.values(m).map((r) => ({ ...r, rong: r.ab - r.ba, tt: THU_TU.find((t) => r.ds.some((x) => x.tt === t)) }));
  }

  // ---- hồ sơ ngoại lệ
  function conLai(db, h, n) { // phần chưa xử lý, đọc lại từ chứng từ gốc chứ không từ hồ sơ
    if (h.loai === 'ket' || h.loai === 'tien') return h.qd ? { sl: 0, tien: 0 } : { sl: null, tien: h.tien };
    const p = db.ck.find((x) => x.so === h.ref), t = treo(p, n);
    if (h.loai === 'lo') return { sl: h.qd ? 0 : t.lechLo, tien: 0 };
    if (h.loai === 'gia') { const thieu = p.dong.filter((l) => gia(p, l) == null).reduce((s, l) => s + l.x, 0); return { sl: thieu, tien: thieu ? null : 0 }; }
    return { sl: t.sl, tien: t.chuaGia ? null : t.tien };
  }
  const dvHS = (db, h) => { if (h.dv) return [h.dv]; const p = db.ck.find((x) => x.so === h.ref); return [p.tu, p.den]; };
  const TTHS = { moi: 'Chưa giao', 'da-giao': 'Đã giao', 'da-nhan': 'Đang xử lý', 'da-giai': 'Đã giải trình', 'cho-kiem': 'Chờ kiểm lại', 'da-kiem': 'Đã kiểm, chờ đóng', dong: 'Đã đóng', 'mo-lai': 'Mở lại' };
  const chuCon = (c) => (c.sl != null ? `${c.sl} hộp` : `${so(c.tien)} đ`);
  function choDong(db, h, n) {
    const c = conLai(db, h, n), v = [];
    if (!h.giao) v.push('chưa giao người xử lý'); if (!h.gt.length) v.push('chưa có giải trình'); if (!h.bc.length) v.push('chưa có bằng chứng');
    if (c.sl || c.tien) v.push(`còn ${chuCon(c)} chưa xử lý`); if (!h.kiem) v.push('chưa có người kiểm tra lại'); return v;
  }

  // ---- điều kiện của từng hành động trên từng chứng từ
  function dkCK(db, p, hd, n) {
    const o = { tien: tienCK(p) || 0, dvs: [], tt: [true, ttCK(p, n)], cam: {} }, t = treo(p, n);
    if (hd === 'ck.duyet' || hd === 'ck.tra') { o.dvs = [p.tu]; o.tt = [!p.duyet && !p.tra, ttCK(p, n)]; o.cam[p.lap] = 'Người lập phiếu không được tự duyệt'; }
    if (hd === 'ck.xuat') { o.dvs = [p.kt]; o.phia = 'xuat'; o.tt = [!!p.duyet && !p.xuat, ttCK(p, n)]; if (p.duyet) o.cam[p.duyet] = 'Người duyệt không được tự xuất kho'; }
    if (hd === 'ck.nhan') { o.dvs = [p.kd || p.den]; o.phia = 'nhan'; o.tt = [!!p.xuat && !p.dao && t.sl > 0, ttCK(p, n)]; if (p.xuat && p.xuat.boi) o.cam[p.xuat.boi] = 'Người xuất kho không được tự nhận hàng'; }
    if (hd === 'ck.lap') { o.dvs = [p.kt]; o.tt = [!!p.tra, ttCK(p, n)]; }
    if (hd === 'bb.duyet') { o.dvs = [p.tu]; o.tien = t.tien; o.tt = [!!p.bb && t.sl > 0, p.bb ? (t.sl > 0 ? `Còn thiếu ${t.sl} hộp, có ${p.bb.so}` : 'Không còn hàng thiếu') : 'Chưa có biên bản']; if (p.bb) o.cam[p.bb.boi] = 'Người lập biên bản không được tự duyệt'; }
    if (hd === 'ck.xem') o.dvs = [p.tu, p.den, p.kt, p.kd];
    if (hd === 'ck.dao') { o.dvs = [p.tu]; if (p.xuat) o.ngayGhi = ngay(p.xuat.luc); o.tt = [!!p.xuat && t.sl > 0, ttCK(p, n)]; }
    return o;
  }
  function dkHS(db, h, hd, n) {
    const pk = db.ck.find((x) => x.so === h.ref); const o = { dvs: [...dvHS(db, h), pk && pk.kt, pk && pk.kd].filter(Boolean), cam: {} };
    const ok = { 'hs.giao': ['moi', 'da-giao', 'mo-lai'], 'hs.nhan': ['da-giao', 'mo-lai'], 'hs.giai': ['da-nhan', 'da-giai', 'cho-kiem'], 'hs.kiem': ['da-giai', 'cho-kiem'], 'hs.cap': ['da-giao', 'da-nhan', 'da-giai', 'cho-kiem', 'mo-lai'], 'hs.dong': ['da-kiem'], 'hs.molai': ['dong'] }[hd];
    if (ok) o.tt = [ok.includes(h.tt), TTHS[h.tt]];
    if (['hs.nhan', 'hs.giai'].includes(hd)) { delete o.dvs; if (h.giao) o.ghe = h.giao; else o.tt = [false, 'Chưa giao cho ai']; }
    if (hd === 'hs.kiem') for (const z of h.gt) o.cam[z.ai] = 'Người giải trình không được tự kiểm tra lại';
    if (hd === 'hs.dong' && h.kiem) o.cam[h.kiem.ai] = 'Người kiểm tra lại không được tự đóng';
    return o;
  }
  const pbCuoi = (db) => db.pb.pbs[db.pb.pbs.length - 1], lanCuoi = (db) => db.bc.lan[db.bc.lan.length - 1];
  const dkPB = (db, hd) => { const v = pbCuoi(db), c = v.tt === 'cho-duyet'; return hd === 'pb.duyet' ? { dvs: ['ABC'], tien: db.pb.tien, tt: [c, c ? 'Chờ duyệt' : 'Đã duyệt'], cam: { [v.boi]: 'Người lập phân bổ không được tự duyệt' } } : { dvs: ['ABC'] }; };
  const TTBC = { nhap: 'Nháp', 'cho-duyet': 'Chờ duyệt', duyet: 'Đã duyệt', tra: 'Trả lại' };
  const dkBC = (db, hd) => { const l = lanCuoi(db), c = !!l && l.tt === 'cho-duyet'; return { dvs: ['ABC'], tt: [hd === 'bc.duyet' ? c : !c, l ? TTBC[l.tt] : 'Chưa lập'], cam: l && hd === 'bc.duyet' ? { [l.boi]: 'Người lập không được tự duyệt' } : {} }; };
  const dkNhanTien = (c) => ({ dvs: ['ABC'], tt: [!!c.nop && c.nop.nhan == null, !c.nop ? 'Chưa nộp' : c.nop.nhan != null ? 'Đã xác nhận' : 'Chờ xác nhận'], cam: c.nop ? { [c.nop.boi]: 'Người nộp không được tự xác nhận' } : {} });
  const dkVon = (x) => ({ dvs: [x.den], tt: [!x.xn, x.xn ? 'Đã xác nhận' : 'Chờ xác nhận'] });

  // ---- danh sách việc, một nguồn cho mọi màn
  const NGUON = { ck: ['Chuyển kho', 'ck.xem'], hs: ['Hồ sơ ngoại lệ', 'hs.xem'], ca: ['Ca bán, nộp tiền', 'ca.xem'], mua: ['Mua hàng', 'mua.xem'], no: ['Công nợ nội bộ', 'no.xem'], von: ['Vốn, chi phí nội bộ', 'von.xem'], pb: ['Phân bổ', 'pb.xem'], bc: ['Báo cáo tài chính', 'bc.xem'] };
  function viecGoc(db, n) {
    const v = []; const them = (nguon, so_, ten, hd, o, x) => v.push({ id: nguon + ':' + so_ + ':' + hd, nguon, so: so_, ten, hd, o, ...x });
    for (const p of db.ck) {
      const x = { dv: p.tu, lap: p.lap, han: p.han, link: `m09?so=${p.so}` }, t = treo(p, n);
      if (p.tra) them('ck', p.so, `Sửa và gửi lại: ${p.tra.ly}`, 'ck.lap', dkCK(db, p, 'ck.lap', n), { ...x, tra: true, chi: p.lap });
      else if (!p.duyet) them('ck', p.so, `Duyệt xuất ${tongX(p)} hộp`, 'ck.duyet', dkCK(db, p, 'ck.duyet', n), x);
      else if (!p.xuat) them('ck', p.so, `Xuất ${tongX(p)} hộp từ ${db.dv[p.kt].ten}`, 'ck.xuat', dkCK(db, p, 'ck.xuat', n), x);
      else if (t.sl > 0) them('ck', p.so, `Nhận ${t.sl} hộp còn chờ`, 'ck.nhan', dkCK(db, p, 'ck.nhan', n), { ...x, dv: p.den, han: p.han || '2026-12-19 17:00' });
    }
    const BUOC = { moi: ['hs.giao', 'Giao người xử lý'], 'da-giao': ['hs.nhan', 'Nhận việc'], 'mo-lai': ['hs.nhan', 'Nhận lại việc'], 'da-nhan': ['hs.giai', 'Giải trình, gửi bằng chứng'], 'da-giai': ['hs.kiem', 'Kiểm tra lại'], 'cho-kiem': ['hs.kiem', 'Kiểm tra lại'], 'da-kiem': ['hs.dong', 'Duyệt đóng'] };
    for (const h of db.hs) if (h.tt !== 'dong') { const [hd, ten] = BUOC[h.tt]; them('hs', h.id, `${ten}: ${h.ten}`, hd, dkHS(db, h, hd, n), { dv: dvHS(db, h)[0], lap: h.giaoBoi || null, han: h.han, link: `m05?id=${h.id}` }); }
    for (const c of db.ca) {
      if (c.nop && c.nop.nhan == null) them('ca', c.nop.so, `Xác nhận nhận ${so(c.nop.tien)} đ tiền ca`, 'ca.nhan', dkNhanTien(c), { dv: c.dv, lap: c.nop.boi, han: '2026-12-19 17:00', link: `m07?ca=${c.so}` });
      else if (c.nhan && !c.nop && c.boi) them('ca', c.so, 'Nộp tiền ca', 'ca.nop', { dvs: [c.dv] }, { dv: c.dv, lap: c.boi, han: null, link: `m07?ca=${c.so}` });
    }
    for (const d of db.don) if (!d.xuLy) them('mua', d.so, `Chốt ${d.hd.sl - d.nhan.sl} hộp hoá đơn vượt thực nhận`, 'mua.xuly', { dvs: ['ABC'] }, { dv: 'ABC', lap: d.lap, han: '2026-12-22 17:00', link: `m06?so=${d.so}` });
    for (const x of db.von) if (!x.xn) them('von', x.so, `Xác nhận đã nhận: ${x.nd}`, 'von.xn', dkVon(x), { dv: x.den, lap: null, han: '2026-12-20 17:00', link: `m11?so=${x.so}` });
    if (pbCuoi(db).tt === 'cho-duyet') them('pb', db.pb.so, `Duyệt phân bổ cước ${so(db.pb.tien)} đ`, 'pb.duyet', dkPB(db, 'pb.duyet'), { dv: 'ABC', lap: pbCuoi(db).boi, han: '2026-12-21 12:00', link: `m11?so=${db.pb.so}` });
    const l = lanCuoi(db);
    if (l && l.tt === 'cho-duyet') them('bc', 'BCTC-11/' + l.lan, 'Duyệt bộ báo cáo tổng hợp kỳ 11', 'bc.duyet', dkBC(db, 'bc.duyet'), { dv: 'ABC', lap: l.boi, han: '2026-12-21 17:00', link: 'm12?the=bo' });
    if (l && l.tt === 'tra') them('bc', 'BCTC-11/' + l.lan, 'Lập lại bộ báo cáo bị trả: ' + l.ly, 'bc.lap', dkBC(db, 'bc.lap'), { dv: 'ABC', lap: l.boi, han: null, link: 'm12?the=bo', tra: true });
    return v;
  }
  function viecCua(db, ng, n, pv) {
    const r = { lam: [], duyet: [], cho: [], tra: [], qua: [], nguon: [] };
    for (const v of viecGoc(db, n)) {
      if (pv && !trong(db, pv, v.dv, n) && !(v.o.dvs || []).some((d) => d && trong(db, pv, d, n))) continue;
      const q = quyen(db, ng, v.hd, v.o, n), qua = !!v.han && v.han < n, x = { ...v, qua };
      if (q.ok && (!v.chi || v.chi === ng || !quyen(db, v.chi, v.hd, v.o, n).ok)) { (v.tra ? r.tra : DUYET.has(v.hd) ? r.duyet : r.lam).push(x); if (qua) r.qua.push(x); }
      else if (v.lap === ng) { x.ai = aiLam(db, v.hd, v.o, n); r.cho.push(x); if (qua) r.qua.push(x); }
    }
    for (const k in NGUON) {
      const co = coHD(db, ng, NGUON[k][1], n); let tre = [];
      if (co && k === 'ca') tre = db.ca.filter((c) => !c.nhan && quyen(db, ng, 'ca.xem', { dvs: [c.dv] }, n).ok && (!pv || trong(db, pv, c.dv, n))).map((c) => c.dv);
      r.nguon.push({ k, ten: NGUON[k][0], tt: !co ? 'khong-quyen' : tre.length ? 'thieu' : 'du', tre });
    }
    return r;
  }
  const moCoi = (db, n) => viecGoc(db, n).filter((v) => !aiLam(db, v.hd, v.o, n).length);

  // ---- BCTC tổng hợp kỳ 11 (triệu đồng)
  function bctc(b) {
    const U = ['TS', 'CN01', 'CN02'], s = {}, cong = (a, f) => a.reduce((x, y) => x + f(y), 0);
    for (const u of U) s[u] = { tien: 0, hang: 0, von: 0, dt: 0, gv: 0, ql: 0, doi: {} };
    let thu = 0, chi = 0, thuNB = 0, chiNB = 0, dauTien = 0;
    b.but.forEach((x, i) => {
      const r = s[x.dv], v = x.no - x.co;
      if (x.tk === '112') { r.tien += v; if (i === 0) dauTien = v; else if (x.dt === 'noibo') { thuNB += x.no; chiNB += x.co; } else { thu += x.no; chi += x.co; } }
      else if (x.tk === '156') r.hang += v; else if (x.tk === '411') r.von -= v; else if (x.tk.startsWith('511')) r.dt -= v; else if (x.tk === '632') r.gv += v; else if (x.tk === '642') r.ql += v;
      else { const k = x.dt + ':' + x.tk; r.doi[k] = (r.doi[k] || 0) + v; }
    });
    for (const u of U) { const r = s[u], d = Object.values(r.doi); r.pt = cong(d.filter((x) => x > 0), (x) => x); r.ptr = -cong(d.filter((x) => x < 0), (x) => x); r.ln = r.dt - r.gv - r.ql; r.ts = r.tien + r.hang + r.pt; r.nv = r.von + r.ptr + r.ln; }
    const dm = (a, c) => Object.entries(s[a].doi).filter(([k]) => k.startsWith(c + ':')).map(([, v]) => v);
    const caps = [['TS', 'CN01'], ['TS', 'CN02'], ['CN01', 'CN02']].map(([a, c]) => {
      const cc = b.motPhia.filter((x) => x.cap[0] === a && x.cap[1] === c), di = cong(cc.filter((x) => x.loai === 'hang'), (x) => x.tien), ch = cong(cc.filter((x) => x.loai === 'tien'), (x) => x.tien);
      const A = cong(dm(a, c), (x) => x), B = cong(dm(c, a), (x) => x), chenh = A + B + (c === 'CN01' ? b.chuaGiaiThich : 0);
      return { a, c, A, B, chenh, di, ch, con: chenh - di - ch, duCo: -cong([...dm(a, c), ...dm(c, a)].filter((x) => x < 0), (x) => x) };
    });
    const lt = b.motPhia.map((x) => ({ ma: 'E05', nd: `Phân loại lại ${x.ct}`, no: x.loai === 'hang' ? '140' : '110', co: '133', so: x.tien, cc: x.cc }));
    for (const c of caps) lt.push({ ma: 'E02', nd: `Bù trừ cặp ${c.a} ↔ ${c.c}`, no: '317', co: '133', so: c.duCo, cc: 'Tổng dư Có nội bộ của cặp, sau E05' });
    lt.push({ ma: 'E03', nd: 'Phí dịch vụ nội bộ', no: '01', co: '26', so: cong(b.but.filter((x) => x.tk === '51136'), (x) => x.co), cc: 'Sổ TK 51136 đối ứng 6427' });
    const L = (ma, ten, f, dau, bc) => { const c = cong(U, (u) => s[u][f]), l = dau * cong(lt, (x) => (x.no === ma ? x.so : 0) - (x.co === ma ? x.so : 0)); return { ma, ten, bc, cot: U.map((u) => s[u][f]), cong: c, loai: l, th: c + l }; };
    const tong = (a, ma, ten) => ({ ma, ten, bc: 'B01', dam: true, cot: U.map((_, i) => cong(a, (y) => y.cot[i])), cong: cong(a, (y) => y.cong), loai: cong(a, (y) => y.loai), th: cong(a, (y) => y.th) });
    const d = [L('110', 'Tiền', 'tien', 1, 'B01'), L('133', 'Phải thu nội bộ ngắn hạn', 'pt', 1, 'B01'), L('140', 'Hàng tồn kho', 'hang', 1, 'B01')], ts = tong(d, '280', 'Tổng tài sản');
    const e = [L('317', 'Phải trả nội bộ ngắn hạn', 'ptr', -1, 'B01'), L('411', 'Vốn góp', 'von', -1, 'B01'), L('421', 'Lợi nhuận chưa phân phối', 'ln', -1, 'B01')], nvn = tong(e, '440', 'Tổng nguồn vốn');
    const k = [L('01', 'Doanh thu', 'dt', -1, 'B02'), L('11', 'Giá vốn hàng bán', 'gv', 1, 'B02'), L('26', 'Chi phí quản lý doanh nghiệp', 'ql', 1, 'B02')];
    const ln = { ma: '50', ten: 'Lợi nhuận trước thuế', bc: 'B02', dam: true, cot: U.map((u) => s[u].ln) }; for (const f of ['cong', 'loai', 'th']) ln[f] = k[0][f] - k[1][f] - k[2][f];
    const B = (ma, ten, c, l) => ({ ma, ten, bc: 'B03', cot: null, cong: c, loai: l, th: c + l }); const tdc = cong(b.motPhia.filter((x) => x.loai === 'tien'), (x) => x.tien);
    const b3 = [B('01', 'Thu từ bán hàng', thu, 0), B('02', 'Chi ra bên ngoài', -chi, 0), B('06', 'Thu khác (nội bộ)', thuNB, -thuNB), B('07', 'Chi khác (nội bộ)', -chiNB, chiNB), B('60', 'Tiền đầu kỳ', dauTien, 0)];
    b3.push({ ...B('70', 'Tiền cuối kỳ', cong(b3, (x) => x.cong), cong(b3, (x) => x.loai)), dam: true });
    const kt = [['Tổng tài sản bằng tổng nguồn vốn', ts.th === nvn.th, `${so(ts.th)} = ${so(nvn.th)}`], ['Phải thu nội bộ [133] về 0', d[1].th === 0, so(d[1].th)], ['Phải trả nội bộ [317] về 0', e[0].th === 0, so(e[0].th)], ['Tiền cuối kỳ B03 bằng tiền B01', b3[5].th === d[0].th, `${so(b3[5].th)} = ${so(d[0].th)}`], ['Lợi nhuận không đổi bởi loại trừ', ln.loai === 0, so(ln.loai)], ['Chênh nội bộ đều có căn cứ', caps.every((c) => c.con === 0), caps.map((c) => so(c.con)).join(' / ')]];
    return { U, s, caps, lt, b01: [...d, ts, ...e, nvn], b02: [...k, ln], b03: b3, kt, dat: kt.every((x) => x[1]), tongLT: cong(lt, (x) => x.so), tdc };
  }
  const mocBC = (db) => { const s = JSON.stringify([db.bc.but, db.bc.motPhia, db.bc.chuaGiaiThich]); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(16).padStart(8, '0'); };

  // ---- sẵn sàng khoá kỳ 12 theo đơn vị kế toán
  function sanSang(db, n) {
    const caps = cap(db, 'cost_group', 'ABC', n), cnCua = {}; for (const d in db.dv) cnCua[d] = toTien(db, d, n).find((x) => db.dv[x].cap === 'cn') || 'ABC';
    return ['ABC', ...Object.keys(db.dv).filter((d) => db.dv[d].cap === 'cn')].map((id) => {
      const la = (d) => cnCua[d] === id, ds = db.ck.filter((p) => la(p.tu));
      const chuaGui = db.ca.filter((c) => !c.nhan && la(c.dv)).map((c) => c.dv), cho = ds.filter((p) => treo(p, n).sl > 0), gia0 = ds.filter((p) => p.xuat && p.dong.some((l) => gia(p, l) == null));
      const hs = db.hs.filter((h) => h.tt !== 'dong' && la(dvHS(db, h)[0])), no = caps.filter((c) => (la(c.a) || la(c.b)) && ['lech', 'mot-phia', 'chua-xac-dinh'].includes(c.tt)), tien = db.ca.filter((c) => c.nop && c.nop.nhan == null && la(c.dv));
      const noChan = no.filter((c) => c.tt !== 'mot-phia').length, hsChan = hs.filter((h) => h.loai !== 'thieu').length;
      return { id, chuaGui, cho, gia0, hs, no, tien, chan: chuaGui.length + gia0.length + noChan + hsChan, canh: cho.length + tien.length + (no.length - noChan) + (hs.length - hsChan), khoa: db.khoa[id] };
    });
  }

  // ---- thao tác: kiểm quyền và điều kiện rồi mới đổi dữ liệu; trả chuỗi lỗi nếu bị từ chối
  const timCK = (db, a) => db.ck.find((x) => x.so === a.so), timHS = (db, a) => db.hs.find((x) => x.id === a.id), timCa = (db, a) => db.ca.find((x) => x.so === a.so);
  const ghi = (h, luc, ai, viec) => h.nk.push({ luc, ai, viec });
  const anh = (db, q) => { const p = db.pc.find((x) => x.id === q.pc); return { pc: p.id, vt: p.vt, pv: p.pv, hm: p.hm, uyQuyen: p.uyQuyen, giaoDich: 'AZ-' + (7900 + db.ky.length) }; };
  const kyTen = (db, p, hd, ng, n, q) => db.ky.push({ so: p.so, hd, ng, luc: n, anh: anh(db, q) });
  const conBill = (db, i) => db.qr.bill[i].tien - db.qr.ghep.filter((x) => x.con).reduce((s, x) => s + x.ph.filter((y) => y.i === i).reduce((t, y) => t + y.t, 0), 0);
  const ck = (hd, f) => (db, a, ng, n) => { const p = timCK(db, a), q = quyen(db, ng, hd, dkCK(db, p, hd, n), n); return q.ok ? f(db, a, ng, n, p, q) : q.vi; };
  const hs = (hd, f) => (db, a, ng, n) => { const h = timHS(db, a), q = quyen(db, ng, hd, dkHS(db, h, hd, n), n); return q.ok ? f(db, a, ng, n, h) : q.vi; };
  const chung = (hd, f) => (db, a, ng, n) => { const q = quyen(db, ng, hd, { dvs: ['ABC'] }, n); return q.ok ? f(db, a, ng, n) : q.vi; };
  const molaiKiem = (db, so_) => db.hs.forEach((h) => { if (h.ref === so_ && h.tt === 'da-kiem') { h.kiem = null; h.tt = 'cho-kiem'; } });
  const LAM = {
    'ck.duyet': ck('ck.duyet', (db, a, ng, n, p, q) => { p.duyet = ng; kyTen(db, p, 'ck.duyet', ng, n, q); }),
    'ck.tra': ck('ck.tra', (db, a, ng, n, p) => { if (!a.ly) return 'Cần ghi lý do trả lại'; p.tra = { boi: ng, luc: n, ly: a.ly }; }),
    'ck.guiLai': ck('ck.lap', (db, a, ng, n, p) => { p.lap = ng; p.tra = null; p.gui++; }),
    'ck.xuat': ck('ck.xuat', (db, a, ng, n, p, q) => { p.xuat = { so: 'XK-' + p.so.slice(-3), boi: ng, luc: n }; kyTen(db, p, 'ck.xuat', ng, n, q); }),
    'ck.nhan': (db, a, ng, n) => {
      const p = timCK(db, a); if (a.khoa && p.nhan.some((x) => x.khoa === a.khoa)) return 'Trùng mã gửi: phiếu nhận này đã ghi, không ghi lần hai';
      const q = quyen(db, ng, 'ck.nhan', dkCK(db, p, 'ck.nhan', n), n); if (!q.ok) return q.vi;
      const l = treo(p, n).dong.find((x) => (a.lk ? x.lk === a.lk : x.cho > 0)), sl = +a.sl; if (!(sl > 0) || !Number.isInteger(sl)) return 'Số lượng phải là số nguyên lớn hơn 0'; if (sl > l.cho) return `Chỉ còn ${l.cho} hộp chờ nhận ở lô ${l.lo}`;
      p.nhan.push({ so: 'NK-0' + (55 + db.ck.reduce((s, x) => s + x.nhan.filter((y) => y.khoa).length, 0)), boi: ng, luc: n, sl: { [l.lk]: sl }, khoa: a.khoa || 'K' + p.nhan.length }); kyTen(db, p, 'ck.nhan', ng, n, q); molaiKiem(db, p.so);
    },
    'ck.dao': ck('ck.dao', (db, a, ng, n, p) => { const t = treo(p, n); if (t.chuaGia) return 'Chưa có giá vốn: chưa có bút toán để đảo'; p.dao = { so: 'DAO-' + p.so.slice(-3), luc: n, boi: ng, sl: t.sl, tien: t.tien }; molaiKiem(db, p.so); }),
    'bb.duyet': ck('bb.duyet', (db, a, ng, n, p) => { const t = treo(p, n); p.mat = { so: 'QD-' + p.so.slice(-3), sl: t.sl, luc: n, boi: ng }; const h = db.hs.find((x) => x.ref === p.so && x.tt !== 'dong'); if (h) { h.qd = { so: p.mat.so, ai: ng, luc: n }; ghi(h, n, ng, `Duyệt biên bản thiếu ${t.sl} hộp (${p.mat.so})`); } }),
    'gia.tinh': chung('gia.tinh', (db, a, ng, n) => { const p = timCK(db, a); if (a.gia) { if (p.dong[0].gia[0] != null) return 'Đã có giá vốn'; if (!(+a.gia > 0)) return 'Giá vốn phải lớn hơn 0'; p.dong[0].gia = [+a.gia]; return; } if (p.dong[0].gia.length <= p.pbGia) return 'Chưa có lần tính giá mới'; p.pbGia++; p.lucGia = n; }),
    'hs.giao': hs('hs.giao', (db, a, ng, n, h) => { if (!a.vt || !a.pv) return 'Chọn chỗ ngồi nhận việc'; if (!a.han || a.han <= n) return 'Hạn phải sau thời điểm hiện tại'; h.giao = { vt: a.vt, pv: a.pv }; h.han = a.han; h.giaoBoi = ng; h.tt = 'da-giao'; ghi(h, n, ng, `Giao ${VT[a.vt].ten} @ ${db.dv[a.pv].ten}, hạn ${vn(a.han)}`); }),
    'hs.nhan': hs('hs.nhan', (db, a, ng, n, h) => { h.tt = 'da-nhan'; ghi(h, n, ng, 'Nhận việc'); }),
    'hs.giai': hs('hs.giai', (db, a, ng, n, h) => { if (!a.nd) return 'Cần ghi nội dung giải trình'; if (!a.bc) return 'Cần ít nhất một bằng chứng'; h.gt.push({ ai: ng, luc: n, nd: a.nd, nn: a.nn }); h.bc.push({ ten: a.bc, ai: ng, luc: n }); h.tt = 'da-giai'; h.kiem = null; ghi(h, n, ng, `Giải trình, gửi bằng chứng "${a.bc}"`); }),
    'hs.bl': hs('hs.xem', (db, a, ng, n, h) => { if (!a.nd) return 'Nội dung trống'; h.bl.push({ ai: ng, luc: n, nd: a.nd }); ghi(h, n, ng, `Bình luận: ${a.nd} (không đổi trạng thái)`); }),
    'hs.cap': hs('hs.cap', (db, a, ng, n, h) => { h.cap++; h.giao = { vt: 'ql_cn', pv: toTien(db, dvHS(db, h)[0], n).find((x) => ['cn', 'cty'].includes(db.dv[x].cap)) }; h.tt = 'da-giao'; if (a.han) h.han = a.han; h.giaoBoi = ng; ghi(h, n, ng, `Chuyển cấp lên Quản lý chi nhánh @ ${db.dv[h.giao.pv].ten}`); }),
    'hs.kiem': hs('hs.kiem', (db, a, ng, n, h) => { const c0 = conLai(db, h, n); if (a.qd && ['lo', 'ket', 'tien'].includes(h.loai)) h.qd = { so: 'QD-' + h.id.slice(-4), ai: ng, luc: n }; const c = conLai(db, h, n); if (c.sl || c.tien) { h.tt = 'cho-kiem'; ghi(h, n, ng, `Kiểm lại từ chứng từ gốc: còn ${chuCon(c0)}, chưa đạt`); return; } h.kiem = { ai: ng, luc: n }; h.tt = 'da-kiem'; ghi(h, n, ng, 'Kiểm lại từ chứng từ gốc: còn 0, đạt'); }),
    'hs.dong': (db, a, ng, n) => { const h = timHS(db, a), v = choDong(db, h, n); if (v.length) return 'Chưa đóng được: ' + v.join('; '); const q = quyen(db, ng, 'hs.dong', dkHS(db, h, 'hs.dong', n), n); if (!q.ok) return q.vi; h.tt = 'dong'; ghi(h, n, ng, 'Đóng hồ sơ'); },
    'hs.molai': hs('hs.molai', (db, a, ng, n, h) => { if (!a.ly) return 'Cần ghi lý do mở lại'; h.tt = 'mo-lai'; h.kiem = null; h.qd = null; ghi(h, n, ng, 'Mở lại: ' + a.ly); }),
    'pc.them': chung('quyen.sua', (db, a, ng, n) => { if (!a.ng || !a.vt || !a.pv) return 'Chọn đủ người, vai trò, phạm vi'; const tu = a.tu || n; if (a.den && a.den < tu) return 'Ngày hết phải sau ngày bắt đầu'; db.pc.push({ id: 'PC-' + (20 + db.pc.length), ng: a.ng, vt: a.vt, pv: a.pv, tu, den: a.den || null, hm: a.hm ? +a.hm : null, phia: a.phia || null, chi: null, uyQuyen: null, moi: true }); }),
    'pc.ngung': chung('quyen.sua', (db, a, ng, n) => { const p = db.pc.find((x) => x.id === a.id); if (p.ng === ng) return 'Không tự ngừng phân công của chính mình'; p.den = luiPhut(n); p.ngung = true; }),
    'cc.doiCha': chung('cc.sua', (db, a, ng, n) => { if (!a.tu || a.tu <= ngay(n)) return 'Ngày hiệu lực phải sau hôm nay'; if (!db.dv[a.cha] || trong(db, a.id, a.cha, n) || cha(db, a.id, a.tu) === a.cha) return 'Cấp quản lý mới không hợp lệ'; const u = db.dv[a.id]; u.lsCha = u.lsCha.filter((x) => x.tu < a.tu); u.lsCha[u.lsCha.length - 1].den = new Date(new Date(a.tu) - 864e5).toISOString().slice(0, 10); u.lsCha.push({ cha: a.cha, tu: a.tu, den: null }); db.nkCoCau.push({ luc: n, ai: ng, id: a.id, cha: a.cha, tu: a.tu }); }),
    'cc.anhXa': chung('cc.sua', (db, a, ng, n) => { if (db.dv[a.id].dvCN !== null) return 'Đơn vị đã có đơn vị công nợ'; delete db.dv[a.id].dvCN; delete db.dv[a.id].ngoaiLe; db.nkCoCau.push({ luc: n, ai: ng, id: a.id, anhXa: true }); }),
    'ca.nop': (db, a, ng, n) => { const c = timCa(db, a), q = quyen(db, ng, 'ca.nop', { dvs: [c.dv], tt: [!c.nop && c.nhan, c.nop ? 'Ca này đã nộp tiền' : c.nhan ? 'Chờ nộp' : 'Chưa nhận dữ liệu ca'] }, n); if (!q.ok) return q.vi; c.nop = { so: 'NT-' + c.dv, tien: c.tm, luc: n, boi: ng, nhan: null }; },
    'ca.nhan': (db, a, ng, n) => { const c = timCa(db, a), q = quyen(db, ng, 'ca.nhan', dkNhanTien(c), n); if (!q.ok) return q.vi; const t = +a.tien; if (!(t > 0) || !Number.isInteger(t) || t > c.nop.tien) return 'Số thực nhận phải lớn hơn 0 và không vượt số nộp'; c.nop.nhan = t; c.nop.lucNhan = n; const d = c.nop.tien - t; if (d) db.hs.push({ id: 'EXC-0420', loai: 'tien', ref: c.nop.so, dv: c.dv, tien: d, ten: `HO nhận thiếu ${so(d)} đ tiền ca`, mo: n, han: null, tt: 'moi', giao: null, gt: [], bc: [], bl: [], kiem: null, qd: null, cap: 0, nk: [{ luc: n, ai: 'Phần mềm', viec: 'Mở hồ sơ từ ' + c.nop.so }] }); },
    'ca.dongBo': (db, a, ng, n) => { const c = timCa(db, a); if (c.nhan) return 'Đã nhận dữ liệu ca này'; c.nhan = true; db.dv[c.dv].gui = n; },
    'mua.xuly': chung('mua.xuly', (db, a, ng, n) => { const d = db.don.find((x) => x.so === a.so); if (d.xuLy) return 'Đã chốt'; d.xuLy = { cach: a.cach, ai: ng, luc: n }; }),
    'no.tra': chung('no.tra', (db, a, ng, n) => { const y = nghiaVu(db, 'cost_group', n).find((z) => z.id === a.id), t = +a.tien; if (!y || y.tt !== 'con-mo') return 'Chỉ ghi trả vào nghĩa vụ hai bên đã khớp và còn mở'; if (!(t > 0) || t > y.conThu) return 'Số trả phải lớn hơn 0 và không vượt số còn mở'; db.nv.find((z) => z.id === a.id).tra.push({ so: 'PCT-000' + (50 + db.nv.reduce((s, z) => s + z.tra.length, 0)), tien: t, ngay: ngay(n) }); }),
    'no.bu': chung('no.bu', (db, a, ng, n) => { if (!a.bb) return 'Bù trừ cần số biên bản hai bên ký'; const ds = nghiaVu(db, 'cost_group', n), x = ds.find((z) => z.id === a.x), y = ds.find((z) => z.id === a.y), t = +a.tien; if (!x || !y || x.tt !== 'con-mo' || y.tt !== 'con-mo' || x.thuB !== y.noB || x.noB !== y.thuB) return 'Cần hai nghĩa vụ ngược chiều, đã khớp và còn mở'; if (!(t > 0) || t > Math.min(x.conThu, y.conThu)) return 'Số bù trừ vượt phần còn mở của một chiều'; for (const i of [a.x, a.y]) db.nv.find((z) => z.id === i).bu.push({ so: a.bb, tien: t, ngay: ngay(n) }); }),
    'qr.ghep': chung('qr.ghep', (db, a, ng) => {
      const r = db.qr, bs = a.bills || []; if (r.khoa) return 'Kỳ 01/2027 đã khoá'; if (!bs.length) return 'Chọn bill để ghép'; const s = r.sk.find((x) => x.so === a.sk); if (r.ghep.some((x) => x.con && x.sk === s.so)) return 'Dòng sao kê này đã ghép';
      if (bs.some((i) => r.bill[i].trung)) return 'Có bill trùng mã thanh toán đang giữ. Không ghép, không ghi tiền lần hai'; if (bs.some((i) => conBill(db, i) <= 0)) return 'Có bill đã ghép đủ';
      const can = s.tien + s.phi, co = bs.reduce((x, i) => x + conBill(db, i), 0); if (co < can) return `Bill chọn ${so(co)} nhỏ hơn báo có cộng phí ${so(can)}`; if (co > can && bs.length > 1) return `Bill chọn ${so(co)} khác báo có cộng phí ${so(can)}. Nhận một phần chỉ ghép từng bill`;
      let du = can; const ph = bs.map((i) => { const t = Math.min(du, conBill(db, i)); du -= t; return { i, t }; }); r.ghep.push({ id: 'GH-' + (r.ghep.length + 1), sk: s.so, ph, tien: s.tien, phi: s.phi, con: true, ai: ng }); r.nk.push({ ai: ng, viec: `Ghép ${bs.map((i) => r.bill[i].so).join(' + ')} với ${s.so}` });
    }),
    'qr.bo': chung('qr.ghep', (db, a, ng) => { const r = db.qr; if (r.khoa) return 'Kỳ 01/2027 đã khoá, không bỏ ghép. Ghi điều chỉnh ở kỳ mở'; if (!a.ly) return 'Cần ghi lý do bỏ ghép'; if (r.hoan) return 'Bill đã hoàn tiền, không bỏ ghép'; const x = r.ghep.find((z) => z.id === a.id); x.con = false; x.ly = a.ly; r.nk.push({ ai: ng, viec: `Bỏ ghép ${x.id}: ${a.ly}. Dòng ghép cũ vẫn lưu, bút toán được đảo` }); }),
    'qr.khoa': chung('ky.khoa', (db, a, ng) => { if (db.qr.khoa) return 'Kỳ đã khoá'; db.qr.khoa = true; db.qr.nk.push({ ai: ng, viec: 'Khoá kỳ thử 01/2027' }); }),
    'qr.hoan': chung('qr.ghep', (db, a, ng) => { const r = db.qr; if (r.hoan) return 'Đã ghi hoàn cho bill này'; if (conBill(db, 0) > 0) return 'Chỉ hoàn bill đã có tiền về'; r.hoan = { so: 'HOAN-0201', bill: r.bill[0].so, tien: 200000, ky: r.khoa ? '02/2027' : '01/2027' }; r.nk.push({ ai: ng, viec: `Hoàn 200.000 của ${r.bill[0].so}, ghi ở kỳ ${r.hoan.ky}` }); }),
    'von.xn': (db, a, ng, n) => { const x = db.von.find((z) => z.so === a.so), q = quyen(db, ng, 'von.xn', dkVon(x), n); if (!q.ok) return q.vi; x.xn = true; x.xnBoi = ng; },
    'pb.lap': chung('pb.lap', (db, a, ng, n) => { const t = Object.values(a.tyle).reduce((x, y) => x + +y, 0); if (t !== 100) return `Tỷ lệ cộng được ${t}, phải bằng 100`; const v = db.pb.pbs; if (pbCuoi(db).tt === 'cho-duyet') pbCuoi(db).tt = 'thay'; v.push({ v: v.length + 1, tyle: a.tyle, boi: ng, luc: n, tt: 'cho-duyet' }); }),
    'pb.duyet': (db, a, ng, n) => { const q = quyen(db, ng, 'pb.duyet', dkPB(db, 'pb.duyet'), n); if (!q.ok) return q.vi; db.pb.pbs.forEach((x) => { if (x.tt === 'duyet') x.tt = 'dao'; }); pbCuoi(db).tt = 'duyet'; pbCuoi(db).duyet = ng; },
    'ky.khoa': (db, a, ng, n) => { const x = sanSang(db, n).find((z) => z.id === a.id), q = quyen(db, ng, 'ky.khoa', { dvs: [a.id], tt: [x.chan === 0 && !x.khoa, x.khoa ? 'Đã khoá' : x.chan ? `Còn ${x.chan} việc chặn khoá` : 'Đủ điều kiện'] }, n); if (!q.ok) return q.vi; db.khoa[a.id] = { ai: ng, luc: n }; },
    'bc.lap': (db, a, ng, n) => { const q = quyen(db, ng, 'bc.lap', dkBC(db, 'bc.lap'), n); if (!q.ok) return q.vi; const k = bctc(db.bc); db.bc.lan.push({ lan: db.bc.lan.length + 1, boi: ng, luc: n, tt: 'nhap', moc: mocBC(db), ts: k.b01[3].th, lt: k.tongLT, dat: k.dat }); },
    'bc.gui': (db, a, ng) => { const l = lanCuoi(db); if (!l || l.boi !== ng || l.tt !== 'nhap') return 'Chỉ người lập gửi duyệt bản nháp của mình'; if (!bctc(db.bc).dat) return 'Còn kiểm tra chưa đạt: có chênh chưa rõ căn cứ. Phần mềm không tự cân'; if (l.moc !== mocBC(db)) return 'Sổ đã đổi sau lần lập. Lập lần mới trước khi gửi'; l.tt = 'cho-duyet'; },
    'bc.duyet': (db, a, ng, n) => { const l = lanCuoi(db), q = quyen(db, ng, 'bc.duyet', dkBC(db, 'bc.duyet'), n); if (!q.ok) return q.vi; if (l.moc !== mocBC(db)) return 'Sổ đã đổi sau lần lập. Trả lại để lập lần mới'; l.tt = 'duyet'; l.duyet = ng; },
    'bc.tra': (db, a, ng, n) => { const l = lanCuoi(db), q = quyen(db, ng, 'bc.duyet', dkBC(db, 'bc.duyet'), n); if (!q.ok) return q.vi; if (!a.ly) return 'Cần ghi lý do trả lại'; l.tt = 'tra'; l.ly = a.ly; },
    'bc.thu': (db) => { db.bc.chuaGiaiThich = db.bc.chuaGiaiThich ? 0 : 5; },
  };
  const lam = (db, ten, a, ng, n) => LAM[ten](db, a || {}, ng, n) || null;
  g.T = { VT, HD, DUYET, KHOA, cha, toTien, trong, con, keThua, dvCongNo, hieuLuc, quyen, aiLam, coHD, xemGia, gia, tongX, daNhan, treo, ttCK, tienCK, phieu, cuoiKy, dauKy, treoKy, butToan, NHOM, thuoc, soLieu, congPV, nghiaVu, cap, conLai, dvHS, TTHS, TTBC, choDong, dkCK, dkHS, dkPB, dkBC, dkNhanTien, dkVon, NGUON, viecGoc, viecCua, moCoi, bctc, mocBC, sanSang, lam, conBill, ngay };
})(typeof window !== 'undefined' ? window : globalThis);
