// Luật của không gian làm việc: ghế, thẻ, phiếu dở, mẫu bàn theo vai, bộ lọc, phiên trên máy. Thuần, không chạm giao diện.
// Mở rộng bộ tính của van-hanh-chuoi (T, DL); không viết lại luật quyền hay luật chứng từ. Đây là MÔ PHỎNG, không chứng minh API thật.
(function (g) {
  'use strict';
  const T = g.T, DL = g.DL, nenGoc = DL.nen, lamGoc = T.lam, TOI_DA = 20;
  // Khối trên bàn làm việc. hd: quyền tối thiểu để khối có nghĩa; batBuoc: không ai ẩn được.
  const KHOI = {
    viec: { ten: 'Việc của tôi', batBuoc: true }, do: { ten: 'Phiếu đang làm dở', batBuoc: true },
    du: { ten: 'Dữ liệu đã đủ chưa', hd: 'ca.xem' }, so: { ten: 'Số của phạm vi', hd: 'no.xem', kem: 'du' }, san: { ten: 'Sẵn sàng khoá kỳ', hd: 'ky.xem' },
    hang: { ten: 'Hàng đang chờ', hd: 'ck.xem' }, hs: { ten: 'Hồ sơ ngoại lệ đang mở', hd: 'hs.xem' }, ca: { ten: 'Ca bán và tiền nộp', hd: 'ca.xem' }, loc: { ten: 'Bộ lọc đã lưu' },
  };
  const MAU = { thu_ngan: ['viec', 'do', 'ca'], cht: ['viec', 'do', 'ca', 'hs', 'hang'], thu_kho: ['viec', 'do', 'hang', 'hs'], ql_cn: ['viec', 'do', 'du', 'so', 'hs', 'hang'], kt_cn: ['viec', 'do', 'du', 'so', 'san', 'hs'], mua_ho: ['viec', 'do', 'loc'], kt_noi_bo: ['viec', 'do', 'du', 'so', 'hs', 'loc'], kt_th: ['viec', 'do', 'du', 'so', 'san', 'loc'], ktt: ['viec', 'do', 'du', 'so', 'san', 'hs', 'loc'] };
  const MANHD = { m01: 'no.xem', m02: 'ck.xem', m05: 'hs.xem', m06: 'mua.xem', m07: 'ca.xem', m08: 'qr.xem', m09: 'ck.xem', m10: 'no.xem', m11: 'von.xem', m12: 'ky.xem' };

  DL.nen = () => {
    const db = nenGoc(); const the = (ng, ghe, man, q, ten) => ({ ng, ghe, man, q, ten });
    const N = (id, ng, ghe, hd, dv, ten, luc, may, x = {}) => ({ id, ng, ghe, hd, dv, ten, luc, may, so: null, nd: {}, moc: null, tt: 'mo', cho: null, nk: [{ luc, ai: ng, viec: `Lưu dở tại ${may}` }], ...x });
    db.ws = {
      ghe: {}, an: {}, nk: [], mau: Object.fromEntries(Object.entries(MAU).map(([k, v]) => [k, { pb: 1, khoi: v }])),
      the: [the('minh', 'PC-13', 'm01', { pv: 'ABC' }, 'Trung tâm kiểm soát'), the('minh', 'PC-13', 'm05', { id: 'EXC-0412' }, 'Hồ sơ EXC-0412'), the('minh', 'PC-13', 'm12', {}, 'Sẵn sàng kỳ'),
        the('ha', 'PC-08', 'm10', { pv: 'PT' }, 'Công nợ nội bộ CN Phú Thọ'), the('ha', 'UQ-01', 'w04', { so: 'CK2600142', hd: 'ck.duyet' }, 'Duyệt CK2600142'), the('ha', 'PC-08', 'm09', { so: 'CK2600133' }, 'Phiếu CK2600133'),
        the('binh', 'PC-04', 'w04', { so: 'CK2600142', hd: 'ck.lap' }, 'Phiếu CK2600142'), the('binh', 'PC-04', 'm09', { so: 'CK2600119' }, 'Phiếu CK2600119'), the('lan', 'PC-07', 'w04', { so: 'CK2600128' }, 'Phiếu CK2600128'), the('nga', 'PC-11', 'm10', { pv: 'ABC' }, 'Công nợ nội bộ'), the('nga', 'PC-11', 'm08', {}, 'Ghép QR'), the('an', 'PC-01', 'm07', { pv: 'SD', ca: 'CA-SD-1812' }, 'Ca 18/12'), the('mai', 'PC-03', 'm01', { pv: 'PT' }, 'Số CN Phú Thọ')].map((x, i) => ({ id: 'T' + (i + 1), ...x })),
      nhap: [
        N('N-01', 'lan', 'PC-07', 'ck.nhan', 'K101', 'Nhận tiếp 2 hộp của CK2600128', '2026-12-19 09:20', 'Máy kho 101', { so: 'CK2600128', nd: { sl: 2 } }),
        N('N-02', 'binh', 'PC-04', 'ck.lap', 'K106', 'Phiếu chuyển mới: 20 hộp sữa đi CH Sơn Dương', '2026-12-19 09:45', 'Máy kho 106', { nd: { sl: 20 } }),
        N('N-03', 'nga', 'PC-11', 'pb.lap', 'ABC', 'Phân bổ cước lần 2, tỷ lệ 50/50', '2026-12-18 16:10', 'Máy HO-12', { nd: { tyle: { PT: 50, NA: 50 } } }),
        N('N-04', 'an', 'PC-01', 'ca.nop', 'SD', 'Bảng kê tiền ca chiều 19/12', '2026-12-19 09:55', 'Máy bán SD-1'),
        N('N-05', 'ha', 'PC-08', 'ck.dao', 'PT', 'Đảo phiếu CK2600119', '2026-11-30 17:20', 'Máy PT-03', { so: 'CK2600119' }),
      ],
      loc: [{ id: 'L1', ng: 'minh', ten: 'Cặp lệch với Hà Tĩnh', man: 'm10', q: { cap: 'ABC~HT' }, vt: null }, { id: 'L2', ng: 'nga', ten: 'Nghệ An và Phú Thọ nợ nhau', man: 'm10', q: { cap: 'NA~PT' }, vt: null }, { id: 'L3', ng: 'minh', ten: 'Hàng treo đầu kỳ tới cuối kỳ', man: 'm09', q: { the: 'treo' }, vt: 'kt_th' }],
      phien: [{ may: 'Máy bán SD-1', ng: 'an', mo: '2026-12-19 07:00', dong: null }, { may: 'Máy kho 106', ng: 'binh', mo: '2026-12-19 07:30', dong: null }, { may: 'Máy kho 101', ng: 'lan', mo: '2026-12-19 07:30', dong: null }],
    };
    for (const d of db.ws.nhap) if (d.so) d.moc = moc(db, d.so, d.luc);
    return db;
  };

  // ---- ghế
  const hieu = (db, ng, n) => db.pc.filter((p) => p.ng === ng && T.hieuLuc(p, n));
  function gheCua(db, ng, n) { // ghế đang ngồi; ghế đã chọn hết hạn thì về ghế chính còn hiệu lực
    const ds = hieu(db, ng, n), c = ds.find((p) => p.id === db.ws.ghe[ng]); return c || ds.find((p) => !p.uyQuyen) || ds[0] || null;
  }
  const gheMat = (db, ng, n) => { const id = db.ws.ghe[ng], p = id && db.pc.find((x) => x.id === id); return p && !T.hieuLuc(p, n) ? p : null; };
  const ttGhe = (p, n) => (T.hieuLuc(p, n) ? 'dang' : p.tu > n ? 'sap' : 'het');
  const qGhe = (db, p, hd, o, n) => (p ? T.quyen({ ...db, pc: [p] }, p.ng, hd, o, n) : { ok: false, vi: 'Chưa có ghế hiệu lực', buoc: [] });

  // ---- thẻ: xét lại quyền mỗi lần hiện, theo ghế đang ngồi
  function dkThe(db, t, n) {
    const ck = t.q.so && db.ck.find((x) => x.so === t.q.so);
    if (ck) return [t.q.hd || 'ck.xem', T.dkCK(db, ck, t.q.hd || 'ck.xem', n)];
    const h = t.q.id && db.hs.find((x) => x.id === t.q.id); if (h) return ['hs.xem', T.dkHS(db, h, 'hs.xem', n)];
    const hd = t.man === 'm12' && t.q.the === 'bo' ? 'bc.xem' : MANHD[t.man]; return hd ? [hd, { dvs: t.q.pv ? [t.q.pv] : [] }] : null;
  }
  function ttThe(db, t, n, p = gheCua(db, t.ng, n)) {
    const d = dkThe(db, t, n); if (!d) return { tt: 'dung', vi: 'Màn này không cần quyền riêng' };
    const [hd, o] = d, q = qGhe(db, p, hd, o, n); if (q.ok) return { tt: 'dung', vi: `Ghế đang ngồi làm được: ${T.HD[hd]}` };
    const k = hieu(db, t.ng, n).find((x) => x !== p && qGhe(db, x, hd, o, n).ok); if (k) return { tt: 'khac', ghe: k.id, vi: `Cần ghế khác của bạn để: ${T.HD[hd]}` };
    if (hd !== 'ck.xem' && t.q.so && hieu(db, t.ng, n).some((x) => qGhe(db, x, 'ck.xem', T.dkCK(db, db.ck.find((y) => y.so === t.q.so), 'ck.xem', n), n).ok)) return { tt: 'xem', vi: q.vi };
    return { tt: 'khoa', vi: q.vi };
  }

  // ---- phiếu dở: chưa phải chứng từ, không chạm số liệu
  function moc(db, so, n) { const p = db.ck.find((x) => x.so === so), t = T.treo(p, n); return { cho: t.sl, nhan: p.nhan.filter((x) => x.luc <= n).length, dao: !!(p.dao && p.dao.luc <= n), mat: !!(p.mat && p.mat.luc <= n) }; }
  const dk = (db, d, n) => (d.so ? T.dkCK(db, db.ck.find((x) => x.so === d.so), d.hd, n) : { dvs: [d.dv] });
  function khac(db, d, n) { // chứng từ gốc đổi gì từ lúc lưu dở
    if (!d.so) return []; const a = d.moc, c = moc(db, d.so, n), r = [];
    if (a.cho !== c.cho) r.push(['Còn chờ nhận', a.cho + ' hộp', c.cho + ' hộp']); if (a.nhan !== c.nhan) r.push(['Số lần nhận', a.nhan, c.nhan]);
    if (a.dao !== c.dao) r.push(['Phiếu đảo', 'Chưa', 'Đã đảo']); if (a.mat !== c.mat) r.push(['Biên bản thiếu', 'Chưa duyệt', 'Đã duyệt']); return r;
  }
  function ttNhap(db, d, n) {
    if (d.tt === 'cho') return { tt: 'cho', vi: `Chờ ${db.nguoi[d.cho.den]} nhận` };
    const k = khac(db, d, n); if (k.length) return { tt: 'doi', vi: 'Chứng từ gốc đã đổi sau lúc lưu dở: ' + k.map((x) => `${x[0]} ${x[1]} → ${x[2]}`).join('; ') };
    const q = T.quyen(db, d.ng, d.hd, dk(db, d, n), n); if (q.ok) return { tt: 'ok', vi: 'Còn quyền, chứng từ gốc chưa đổi', pc: q.pc };
    const g = db.pc.find((p) => p.id === d.ghe), het = g && g.den && g.den < n; return { tt: 'khong', vi: het ? `Ghế ${T.VT[g.vt].ten} @ ${db.dv[g.pv].ten} đã hết hiệu lực. Bàn giao cho người đang giữ ghế đó` : q.vi };
  }
  const nhapCua = (db, ng) => db.ws.nhap.filter((d) => ['mo', 'cho'].includes(d.tt) && d.ng === ng), choNhan = (db, ng) => db.ws.nhap.filter((d) => d.tt === 'cho' && d.cho.den === ng);
  const nguoiNhan = (db, d, n) => T.aiLam(db, d.hd, dk(db, d, n), n).filter((x) => x !== d.ng); // chỉ người làm được bước đó

  // ---- bàn làm việc và bộ lọc
  const khoiDuoc = (vt, k) => !KHOI[k].hd || T.VT[vt].hd.includes(KHOI[k].hd);
  const banCua = (db, p) => db.ws.mau[p.vt].khoi.filter((k) => khoiDuoc(p.vt, k) && !((db.ws.an[p.ng] || []).includes(k) && !KHOI[k].batBuoc));
  const locCua = (db, ng, n) => { const vts = hieu(db, ng, n).map((p) => p.vt); return db.ws.loc.filter((l) => l.ng === ng || (l.vt && vts.includes(l.vt))); };

  const ghi = (db, n, ai, viec, may) => db.ws.nk.push({ luc: n, ai, viec, may: may || null, ghe: (gheCua(db, ai, n) || {}).id || null });
  const tim = (db, a) => db.ws.nhap.find((d) => d.id === a.id);
  const cuaToi = (d, ng) => (!d || d.ng !== ng ? 'Phiếu dở này không phải của bạn' : null);
  const LAM = {
    'ws.doi': (db, a, ng, n) => { const p = db.pc.find((x) => x.id === a.ghe); if (!p || p.ng !== ng) return 'Ghế này không được giao cho bạn'; if (!T.hieuLuc(p, n)) return ttGhe(p, n) === 'sap' ? 'Ghế chưa tới ngày hiệu lực' : 'Ghế đã hết hiệu lực'; db.ws.ghe[ng] = p.id; ghi(db, n, ng, `Chuyển sang ghế ${T.VT[p.vt].ten} @ ${db.dv[p.pv].ten}`); },
    'ws.mo': (db, a, ng, n) => {
      const ds = db.ws.the.filter((t) => t.ng === ng); if (ds.some((t) => t.man === a.man && JSON.stringify(t.q) === JSON.stringify(a.q))) return;
      if (ds.length >= TOI_DA) return `Đang mở ${TOI_DA} thẻ. Đóng bớt một thẻ rồi mở tiếp; phần mềm không tự đóng thẻ của bạn`;
      const p = gheCua(db, ng, n); db.ws.the.push({ id: 'T' + (100 + db.ws.the.length), ng, ghe: p && p.id, man: a.man, q: a.q, ten: a.ten });
    },
    'ws.dong': (db, a, ng) => { const i = db.ws.the.findIndex((t) => t.id === a.id && t.ng === ng); if (i < 0) return 'Không thấy thẻ này'; db.ws.the.splice(i, 1); },
    'ws.nhap': (db, a, ng, n) => {
      const p = db.ck.find((x) => x.so === a.so), o = T.dkCK(db, p, 'ck.nhan', n), q = T.quyen(db, ng, 'ck.nhan', o, n); if (!q.ok) return q.vi; if (!(+a.sl > 0) || !Number.isInteger(+a.sl)) return 'Số lượng phải là số nguyên lớn hơn 0';
      const cu = db.ws.nhap.find((d) => d.ng === ng && d.so === a.so && d.hd === 'ck.nhan' && d.tt === 'mo'); const x = { ten: `Nhận tiếp ${+a.sl} hộp của ${a.so}`, nd: { sl: +a.sl }, luc: n, moc: moc(db, a.so, n) };
      if (cu) { Object.assign(cu, x); cu.nk.push({ luc: n, ai: ng, viec: 'Lưu dở lại' }); } else db.ws.nhap.push({ id: 'N-' + String(db.ws.nhap.length + 1).padStart(2, '0'), ng, ghe: q.pc, hd: 'ck.nhan', dv: p.kd || p.den, may: 'Máy đang dùng', so: a.so, tt: 'mo', cho: null, nk: [{ luc: n, ai: ng, viec: 'Lưu dở' }], ...x });
    },
    'ws.capNhat': (db, a, ng, n) => { const d = tim(db, a), l = cuaToi(d, ng); if (l) return l; d.moc = moc(db, d.so, n); d.nk.push({ luc: n, ai: ng, viec: 'Đã xem phần thay đổi, làm tiếp trên bản mới' }); },
    'ws.ghi': (db, a, ng, n) => {
      const d = tim(db, a), l = cuaToi(d, ng); if (l) return l; const s = ttNhap(db, d, n); if (s.tt !== 'ok') return s.vi;
      const loi = d.hd === 'ck.nhan' ? lamGoc(db, 'ck.nhan', { so: d.so, sl: d.nd.sl, khoa: d.id }, ng, n) : d.hd === 'pb.lap' ? lamGoc(db, 'pb.lap', { tyle: d.nd.tyle }, ng, n) : 'Mở chứng từ để ghi'; if (loi) return loi;
      d.tt = 'xong'; d.nk.push({ luc: n, ai: ng, viec: 'Ghi chính thức từ phiếu dở' }); ghi(db, n, ng, `Ghi chính thức phiếu dở ${d.id}`);
    },
    'ws.giao': (db, a, ng, n) => { const d = tim(db, a), l = cuaToi(d, ng); if (l) return l; if (d.tt === 'cho') return 'Đang chờ người nhận'; if (!a.den) return 'Chọn người nhận'; if (!nguoiNhan(db, d, n).includes(a.den)) return `${db.nguoi[a.den]} không có quyền làm bước này`; d.tt = 'cho'; d.cho = { den: a.den, tu: ng, luc: n }; d.nk.push({ luc: n, ai: ng, viec: `Bàn giao cho ${db.nguoi[a.den]}` }); ghi(db, n, ng, `Bàn giao phiếu dở ${d.id} cho ${db.nguoi[a.den]}`, d.may); },
    'ws.nhan': (db, a, ng, n) => { const d = tim(db, a); if (!d || d.tt !== 'cho' || d.cho.den !== ng) return 'Phiếu dở này không chờ bạn nhận'; const q = T.quyen(db, ng, d.hd, dk(db, d, n), n); if (!q.ok) return q.vi; d.ng = ng; d.ghe = q.pc; d.tt = 'mo'; d.cho = null; d.nk.push({ luc: n, ai: ng, viec: 'Nhận bàn giao' }); ghi(db, n, ng, `Nhận phiếu dở ${d.id}`); },
    'ws.tuChoi': (db, a, ng, n) => { const d = tim(db, a); if (!d || d.tt !== 'cho' || d.cho.den !== ng) return 'Phiếu dở này không chờ bạn nhận'; d.tt = 'mo'; d.cho = null; d.nk.push({ luc: n, ai: ng, viec: 'Không nhận bàn giao, trả lại người gửi' }); },
    'ws.bo': (db, a, ng, n) => { const d = tim(db, a), l = cuaToi(d, ng); if (l) return l; if (!a.ly) return 'Cần ghi lý do bỏ phiếu dở'; d.tt = 'bo'; d.nk.push({ luc: n, ai: ng, viec: 'Bỏ phiếu dở: ' + a.ly }); ghi(db, n, ng, `Bỏ phiếu dở ${d.id}: ${a.ly}`); },
    'ws.luuLoc': (db, a, ng, n) => { if (!a.ten) return 'Cần đặt tên bộ lọc'; if (a.vt) { const q = T.quyen(db, ng, 'quyen.sua', { dvs: ['ABC'] }, n); if (!q.ok) return 'Chỉ kế toán trưởng chia sẻ bộ lọc cho cả vai. ' + q.vi; } const cu = db.ws.loc.find((x) => x.ng === ng && x.ten === a.ten); if (cu) Object.assign(cu, { man: a.man, q: a.q, vt: a.vt || null }); else db.ws.loc.push({ id: 'L' + (db.ws.loc.length + 1), ng, ten: a.ten, man: a.man, q: a.q, vt: a.vt || null }); },
    'ws.mau': (db, a, ng, n) => {
      const q = T.quyen(db, ng, 'quyen.sua', { dvs: ['ABC'] }, n); if (!q.ok) return q.vi; const k = a.khoi; if (!k.includes('viec') || !k.includes('do')) return 'Không bỏ được "Việc của tôi" và "Phiếu đang làm dở"';
      const x = k.find((i) => !khoiDuoc(a.vt, i)); if (x) return `${T.VT[a.vt].ten} không có quyền "${T.HD[KHOI[x].hd]}" nên không bật được khối ${KHOI[x].ten}`; if (k.includes('so') && !k.includes('du')) return 'Khối số phải đi kèm khối "Dữ liệu đã đủ chưa"';
      const m = db.ws.mau[a.vt]; db.ws.mau[a.vt] = { pb: m.pb + 1, khoi: k, boi: ng, luc: n }; ghi(db, n, ng, `Sửa mẫu bàn ${T.VT[a.vt].ten}, phiên bản ${m.pb + 1}`);
    },
    'ws.an': (db, a, ng) => { if (KHOI[a.k].batBuoc) return `Không ẩn được khối "${KHOI[a.k].ten}"`; const s = db.ws.an[ng] || []; db.ws.an[ng] = s.includes(a.k) ? s.filter((x) => x !== a.k) : [...s, a.k]; },
    'ws.ketCa': (db, a, ng, n) => {
      const f = db.ws.phien.find((x) => x.may === a.may && !x.dong); if (!f || f.ng !== ng) return 'Bạn không phải người đang dùng máy này'; let c = 0;
      for (const d of nhapCua(db, ng).filter((x) => x.tt === 'mo')) if (a['gn_' + d.id]) { const l = LAM['ws.giao'](db, { id: d.id, den: a['gn_' + d.id] }, ng, n); if (l) return l; c++; }
      f.dong = n; f.giao = c; ghi(db, n, ng, `Kết phiên, bàn giao ${c} phiếu dở`, a.may);
    },
    'ws.vaoCa': (db, a, ng, n) => { if (db.ws.phien.some((x) => x.may === a.may && !x.dong)) return 'Máy đang có người dùng. Người đó cần kết phiên trước'; if (!gheCua(db, ng, n)) return 'Bạn chưa có ghế hiệu lực lúc này'; db.ws.phien.push({ may: a.may, ng, mo: n, dong: null }); ghi(db, n, ng, 'Mở phiên', a.may); },
  };
  T.lam = (db, ten, a, ng, n) => (LAM[ten] ? LAM[ten](db, a || {}, ng, n) || null : lamGoc(db, ten, a, ng, n));
  g.W = { KHOI, TOI_DA, hieu, gheCua, gheMat, ttGhe, qGhe, ttThe, khac, ttNhap, nhapCua, choNhan, nguoiNhan, khoiDuoc, banCua, locCua };
})(typeof window !== 'undefined' ? window : globalThis);
