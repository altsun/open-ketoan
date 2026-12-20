// Dữ liệu GIẢ LẬP của mockup. Mọi màn tính số từ đây; không màn nào mang số viết tay riêng.
(function (g) {
  'use strict';
  const HS = 100000;
  function nen() {
    const dv = {}; // đơn vị: cây tổ chức có hiệu lực theo ngày
    const them = (id, ten, cap, cha, o = {}) => { dv[id] = { id, ten, cap, lsCha: [{ cha, tu: '2025-01-01', den: null }], gui: '2026-12-19 07:30', ...o }; };
    them('ABC', 'Công ty ABC (HO)', 'cty', null, { nhomGV: 'GV-HO', dvCN: 'ABC', mst: '0100000001', khaiThue: 'Khai tập trung tại HO' });
    them('MB', 'Miền Bắc', 'mien', 'ABC'); them('MT', 'Miền Trung', 'mien', 'ABC'); them('MN', 'Miền Nam', 'mien', 'ABC');
    const cn = { MB: ['PT:Phú Thọ', 'VP:Vĩnh Phúc', 'HNO:Hà Nội', 'HP:Hải Phòng', 'QN:Quảng Ninh', 'BN:Bắc Ninh', 'BG:Bắc Giang', 'TN:Thái Nguyên', 'LC:Lào Cai', 'YB:Yên Bái', 'ND:Nam Định', 'TB:Thái Bình'], MT: ['NA:Nghệ An', 'HT:Hà Tĩnh', 'TH:Thanh Hoá', 'QB:Quảng Bình', 'QT:Quảng Trị', 'HUE:Huế', 'DN:Đà Nẵng', 'QNA:Quảng Nam', 'QNG:Quảng Ngãi', 'BD:Bình Định', 'KH:Khánh Hoà'], MN: ['HCM:TP Hồ Chí Minh', 'BDU:Bình Dương', 'DNA:Đồng Nai', 'VT:Vũng Tàu', 'LA:Long An', 'TG:Tiền Giang', 'CT:Cần Thơ', 'AG:An Giang', 'KG:Kiên Giang', 'CM:Cà Mau', 'DL:Đắk Lắk', 'LD:Lâm Đồng'] };
    let h = 20261219; const r = () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ct = []; // chứng từ thường: {so, loai, ngay, dv, ten, dong:[[tk, no, co]]}
    const ca = []; // sổ ca bán
    let ic = 0;
    for (const m of Object.keys(cn)) for (const x of cn[m]) {
      const [id, ten] = x.split(':'); ic++;
      them(id, 'CN ' + ten, 'cn', m, { nhomGV: ['NA', 'HT'].includes(id) ? 'GV-MT' : 'GV-' + id, dvCN: id, mst: '0100000001-' + String(ic).padStart(3, '0'), khaiThue: ic % 4 === 1 ? 'Khai riêng tại nơi đóng' : 'Khai tập trung tại HO' });
      const n = id === 'PT' ? 19 : 20;
      for (let i = 1; i <= n; i++) {
        const k = id + String(i).padStart(2, '0'); let sid = k, tenCH = `CH ${ten} ${String(i).padStart(2, '0')}`, o = {};
        if (k === 'PT01') { sid = 'SD'; tenCH = 'CH Sơn Dương (CH 8)'; }
        if (k === 'PT02') { sid = 'TD'; tenCH = 'CH Tam Dương'; o = { gui: '2026-12-17 21:40' }; }
        if (k === 'PT03') { sid = 'VTR'; tenCH = 'CH Việt Trì'; o = { nhomGV: 'GV-VTR', ngoaiLe: 'Nhóm giá vốn riêng (hàng lạnh), đơn vị công nợ vẫn theo CN Phú Thọ' }; }
        if (['HP07', 'DN14', 'CT03'].includes(k)) o = { gui: '2026-12-18 12:05' };
        if (k === 'TH12') o = { dvCN: null, ngoaiLe: 'Chưa khai đơn vị công nợ' };
        them(sid, tenCH, 'ch', id, { pos: 'POS-' + k, ...o });
      }
    }
    them('HD', 'CH Hà Đông', 'ch', 'ABC', { pos: 'POS-HD', ngoaiLe: 'Trực thuộc HO, không qua chi nhánh' });
    them('K106', 'Kho 106', 'kho', 'PT'); them('K109', 'Kho 109', 'kho', 'PT'); them('K101', 'Kho 101 (tại CH Sơn Dương)', 'kho', 'SD'); them('KHO-NA', 'Kho CN Nghệ An', 'kho', 'NA'); them('KHO-HT', 'Kho CN Hà Tĩnh', 'kho', 'HT'); them('KHO-HO', 'Kho tổng HO', 'kho', 'ABC');
    dv.TD.lsCha = [{ cha: 'PT', tu: '2025-01-01', den: '2026-12-31' }, { cha: 'VP', tu: '2027-01-01', den: null }];
    // Dư đầu tháng 12 và phát sinh của từng cửa hàng
    for (const u of Object.values(dv)) {
      if (u.cap === 'cn') ct.push({ so: 'SDDK-' + u.id, loai: 'Số dư đầu kỳ', ngay: '2026-11-30', dv: u.id, ten: 'Số dư đầu tháng 12', dong: [['1121', 80 * 1e6, 0], ['156', 400 * 1e6, 0], ['33611', 0, 480 * 1e6]] });
      if (u.cap !== 'ch') continue;
      const ton = 40e6 + Math.round(r() * 400) * 1e5;
      ct.push({ so: 'SDDK-' + u.id, loai: 'Số dư đầu kỳ', ngay: '2026-11-30', dv: u.id, ten: 'Số dư đầu tháng 12', dong: [['1111', 3e6, 0], ['156', ton, 0], ['33611', 0, ton + 3e6]] });
      let tm = 1e6 + Math.round(r() * 40) * 1e5, qr = 5e5 + Math.round(r() * 30) * 1e5, chiu = r() < 0.25 ? Math.round(r() * 12) * 1e5 : 0;
      if (u.id === 'SD') { tm = 2400000; qr = 1000000; chiu = 1600000; }
      const tre = u.gui < '2026-12-18 22:00';
      const c = { so: 'CA-' + u.id + '-1812', dv: u.id, ngay: '2026-12-18', chot: '2026-12-18 22:05', boi: u.id === 'SD' ? 'an' : null, tm, qr, chiu, nhan: !tre, nop: null };
      ca.push(c);
      ct.push({ so: 'CP-' + u.id, loai: 'Phiếu chi', ngay: '2026-12-10', dv: u.id, ten: 'Chi điện, nước cửa hàng', dong: [['6417', 8e5, 0], ['1111', 0, 8e5]] });
    }
    ct.push({ so: 'SDDK-ABC', loai: 'Số dư đầu kỳ', ngay: '2026-11-30', dv: 'ABC', ten: 'Số dư đầu tháng 12', dong: [['1121', 9000 * 1e6, 0], ['156', 2500 * 1e6, 0], ['331', 0, 1500 * 1e6], ['4111', 0, 10000 * 1e6]] });
    const caSD = ca.find((x) => x.dv === 'SD'); caSD.hoanSau = { so: 'TH-SD-0031', tien: 150000, luc: '2026-12-19 08:40', ly: 'Khách trả 1 hộp, hoàn tiền mặt ở ca sau' };
    caSD.nop = { so: 'NT-118', tien: 2400000, luc: '2026-12-19 09:30', boi: 'an', nhan: null };

    const nguoi = { an: 'An', cuong: 'Cường', mai: 'Mai', binh: 'Bình', lan: 'Lan', dung: 'Dũng', ha: 'Hà', yen: 'Yến', phuc: 'Phúc', nga: 'Nga', tuan: 'Tuấn', minh: 'Minh' };
    const pc = [ // phân công: người × vai trò × phạm vi × loại chứng từ × phía × hạn mức × ngày giờ
      ['PC-01', 'an', 'thu_ngan', 'SD'], ['PC-02', 'cuong', 'cht', 'SD'], ['PC-03', 'mai', 'ql_cn', 'PT', { hm: 50e6 }],
      ['PC-04', 'binh', 'thu_kho', 'K106', { den: '2026-12-19 23:59', phia: 'xuat' }], ['PC-05', 'binh', 'thu_kho', 'K109', { tu: '2026-12-20 00:00', phia: 'xuat' }],
      ['PC-06', 'dung', 'thu_kho', 'K106', { tu: '2026-12-20 00:00', phia: 'xuat' }], ['PC-07', 'lan', 'thu_kho', 'K101', { phia: 'nhan' }],
      ['PC-08', 'ha', 'kt_cn', 'PT'], ['PC-09', 'yen', 'kt_cn', 'NA'], ['PC-10', 'phuc', 'mua_ho', 'ABC'], ['PC-11', 'nga', 'kt_noi_bo', 'ABC'], ['PC-12', 'tuan', 'kt_th', 'ABC'], ['PC-13', 'minh', 'ktt', 'ABC'],
      ['UQ-01', 'ha', 'ql_cn', 'PT', { tu: '2026-12-18 08:00', den: '2026-12-19 17:00', hm: 20e6, chi: ['ck.duyet'], uyQuyen: 'mai' }],
    ].map(([id, ng, vt, pv, o = {}]) => ({ id, ng, vt, pv, tu: '2026-07-01 00:00', den: null, hm: null, phia: null, chi: null, uyQuyen: null, ...o }));

    const d = (lk, lo, x, gia) => ({ lk, lo, x, gia });
    const ck = [
      { so: 'CK2600119', trf: 'TRF-00119', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: 'mai', xuat: { so: 'XK-029', boi: 'binh', luc: '2026-11-25 14:10' }, dong: [d('L1', 'L2610-02', 5, [HS])], nhan: [] },
      { so: 'CK2600128', dc: 'DC-001', ap: 'AP-01', trf: 'TRF-00128', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: 'mai', xuat: { so: 'XK-037', boi: 'binh', luc: '2026-12-18 08:10', giaoDich: 'AZ-7790', suKien: 'E01', bt: 'BT-01' }, dong: [d('L1', 'L2611-07', 100, [HS, 105000])], nhan: [{ so: 'NK-052', boi: 'lan', luc: '2026-12-18 15:05', sl: { L1: 98 }, suKien: 'E02', bt: 'BT-02' }], bb: { so: 'BB-017', boi: 'lan', luc: '2026-12-18 15:20', sl: 2, ly: 'Thùng số 7 thiếu 2 hộp, tem còn nguyên' } },
      { so: 'CK2600131', trf: 'TRF-00131', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: 'mai', xuat: { so: 'XK-039', boi: 'binh', luc: '2026-12-17 09:00' }, dong: [d('L1', 'Lô A', 60, [HS]), d('L2', 'Lô B', 40, [HS])], nhan: [{ so: 'NK-049', boi: 'lan', luc: '2026-12-17 16:00', sl: { L1: 58, L2: 42 } }] },
      { so: 'CK2600133', trf: 'TRF-00133', tu: 'PT', kt: 'K109', den: 'SD', kd: 'K101', lap: 'ha', duyet: 'mai', xuat: { so: 'XK-040', boi: 'binh', luc: '2026-12-17 10:30' }, dong: [d('L1', 'L2612-01', 30, [null])], nhan: [{ so: 'NK-050', boi: 'lan', luc: '2026-12-18 09:10', sl: { L1: 20 } }] },
      { so: 'CK2600136', trf: 'TRF-00136', tu: 'PT', kt: 'K109', den: 'SD', kd: 'K101', lap: 'ha', duyet: 'mai', xuat: null, dong: [d('L1', 'L2612-03', 50, [HS])], nhan: [], han: '2026-12-20 12:00' },
      { so: 'CK2600140', trf: 'TRF-00140', tu: 'NA', kt: 'KHO-NA', den: 'HT', kd: 'KHO-HT', lap: 'yen', duyet: 'minh', xuat: { so: 'XK-041', boi: 'yen', luc: '2026-12-12 08:00' }, dong: [d('L1', 'L2611-09', 100, [HS])], nhan: [{ so: 'NK-047', boi: null, luc: '2026-12-13 10:00', sl: { L1: 100 } }] },
      { so: 'CK2600141', trf: 'TRF-00141', tu: 'PT', kt: 'K106', den: 'VTR', kd: null, lap: 'binh', duyet: 'mai', xuat: { so: 'XK-042', boi: 'binh', luc: '2026-12-14 08:00' }, dong: [d('L1', 'L2611-10', 50, [HS])], nhan: [{ so: 'NK-048', boi: null, luc: '2026-12-14 13:00', sl: { L1: 50 } }] },
      { so: 'CK2600142', trf: 'TRF-00142', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: null, xuat: null, dong: [d('L1', 'L2612-04', 40, [HS])], nhan: [], han: '2026-12-19 16:00' },
      { so: 'CK2600143', trf: 'TRF-00143', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: null, xuat: null, dong: [d('L1', 'L2612-05', 600, [HS])], nhan: [], han: '2026-12-20 16:00' },
      { so: 'CK2600144', trf: 'TRF-00144', tu: 'PT', kt: 'K106', den: 'SD', kd: 'K101', lap: 'binh', duyet: null, tra: { boi: 'mai', luc: '2026-12-18 17:00', ly: 'Thiếu phiếu đề nghị của cửa hàng' }, xuat: null, dong: [d('L1', 'L2612-06', 12, [HS])], nhan: [], han: '2026-12-21 12:00' },
    ];
    for (const p of ck) { p.pbGia = 1; p.dao = false; p.mat = null; p.gui = 1; p.han = p.han || null; }
    // Ảnh chụp thẩm quyền lúc ký: chỉ phiếu từ 01/12 có; phiếu tháng 11 ký trước khi lưu bằng chứng.
    const ky = [
      { so: 'CK2600119', hd: 'ck.xuat', ng: 'binh', luc: '2026-11-25 14:10', anh: null },
      { so: 'CK2600128', hd: 'ck.duyet', ng: 'mai', luc: '2026-12-18 07:50', anh: { pc: 'PC-03', vt: 'ql_cn', pv: 'PT', hm: 50e6, tien: 10e6, giaoDich: 'AZ-7781' } },
      { so: 'CK2600128', hd: 'ck.xuat', ng: 'binh', luc: '2026-12-18 08:10', anh: { pc: 'PC-04', vt: 'thu_kho', pv: 'K106', giaoDich: 'AZ-7790' } },
      { so: 'CK2600128', hd: 'ck.nhan', ng: 'lan', luc: '2026-12-18 15:05', anh: { pc: 'PC-07', vt: 'thu_kho', pv: 'K101', giaoDich: 'AZ-7802' } },
    ];
    const hs = [
      { id: 'EXC-0405', loai: 'thieu', ref: 'CK2600119', ten: 'Phiếu xuất tháng 11 chưa nhận', mo: '2026-12-01 08:00', han: null },
      { id: 'EXC-0412', loai: 'thieu', ref: 'CK2600128', ten: 'Nhận 98 trên 100 hộp', mo: '2026-12-18 15:20', han: null },
      { id: 'EXC-0413', loai: 'lo', ref: 'CK2600131', ten: 'Đủ tổng, sai lô: A thiếu 2, B thừa 2', mo: '2026-12-17 16:05', han: null },
      { id: 'EXC-0415', loai: 'gia', ref: 'CK2600133', ten: 'Chưa có giá vốn', mo: '2026-12-18 09:15', han: '2026-12-22 17:00', giao: { vt: 'kt_th', pv: 'ABC' }, tt: 'da-giao' },
      { id: 'EXC-0410', loai: 'ket', ref: 'CA-PT05-1812', dv: 'PT05', tien: 50000, ten: 'Két thiếu 50.000 khi chốt ca', mo: '2026-12-18 22:10', han: '2026-12-18 23:00', giao: { vt: 'cht', pv: 'PT05' }, tt: 'da-giao' },
    ].map((x) => ({ tt: 'moi', giao: null, gt: [], bc: [], bl: [], kiem: null, qd: null, cap: 0, nk: [{ luc: x.mo, ai: 'Phần mềm', viec: 'Mở hồ sơ từ chứng từ ' + x.ref }], ...x }));
    const don = [{ so: 'DMH-2600077', ncc: 'Công ty Sữa Mẫu', lap: 'phuc', ngay: '2026-12-15', ma: 'SUA-HOP', dat: 100, gia: HS, noiNhan: 'SD', nhan: { so: 'NM-0310', sl: 98, luc: '2026-12-16 10:20', boi: 'lan' }, hd: { so: '0001892', sl: 100, gia: HS, thueSuat: 8, ngay: '2026-12-16' }, cuoc: { so: 'HDVC-221', tien: 294000 }, tra: [{ so: 'UNC-0801', tien: 5000000, ngay: '2026-12-18' }], xuLy: null }];
    const tr = 1e6; // nghĩa vụ nội bộ: thu = sổ bên phải thu, no = sổ bên phải trả (null = chưa ghi)
    const nv = [
      { id: 'NV-01', thuB: 'PT', noB: 'NA', ct: 'CK2600097', ngay: '2026-10-20', thu: 100 * tr, no: 100 * tr, nd: 'Phú Thọ giao hàng cho Nghệ An' },
      { id: 'NV-02', thuB: 'NA', noB: 'PT', ct: 'CHI-0088', ngay: '2026-12-02', thu: 100 * tr, no: 100 * tr, nd: 'Nghệ An chi hộ Phú Thọ' },
      { id: 'NV-03', thuB: 'ABC', noB: 'NA', ct: 'TRF-00200', ngay: '2026-11-28', thu: 100 * tr, no: 100 * tr, tra: [{ so: 'PCT-00031', tien: 60 * tr, ngay: '2026-12-08' }], nd: 'HO cấp hàng cho Nghệ An' },
      { id: 'NV-04', thuB: 'ABC', noB: 'HT', ct: 'CK2600103', ngay: '2026-12-03', thu: 50 * tr, no: 40 * tr, nd: 'HO giao hàng, bên nhận ghi thiếu' },
      { id: 'NV-05', thuB: 'ABC', noB: 'HT', ct: 'CK2600104', ngay: '2026-12-04', thu: 30 * tr, no: 40 * tr, nd: 'HO giao hàng, bên nhận ghi thừa' },
      { id: 'NV-06', thuB: 'ABC', noB: 'PT', ct: 'UNC-0771', ngay: '2026-12-18', thu: 30 * tr, no: null, canCu: 'Uỷ nhiệm chi UNC-0771, ngân hàng báo nợ 18/12', nd: 'HO chuyển tiền, Phú Thọ chưa xác nhận' },
      { id: 'NV-07', thuB: 'ABC', noB: 'TH', ct: 'CK2600088', ngay: '2026-11-10', thu: 7 * tr, no: null, nd: 'HO ghi, Thanh Hoá chưa ghi, chưa có căn cứ' },
      { id: 'NV-08', thuB: 'ABC', noB: 'TH12', ct: 'CK2600151', ngay: '2026-12-11', thu: 2 * tr, no: 2 * tr, nd: 'Bên nhận chưa khai đơn vị công nợ' },
      { id: 'NV-09', thuB: 'ABC', noB: 'PT', ct: 'CK2600092', ngay: '2026-11-05', thu: 15 * tr, no: 15 * tr, tra: [{ so: 'PCT-00028', tien: 15 * tr, ngay: '2026-11-30' }], nd: 'Hàng tháng 11, đã trả đủ' },
    ].map((x) => ({ tra: [], bu: [], ...x }));
    const qr = { // kỳ thử 01/2027, cách ghi theo đơn vị công nợ (chưa bật)
      bill: [{ so: 'BILL-7711', tien: 600000, ma: 'TT-7711', kenh: 'sale.payments' }, { so: 'BILL-7712', tien: 400000, ma: 'TT-7712', kenh: 'sale.payments' }, { so: 'BILL-7712', tien: 400000, ma: 'TT-7712', kenh: 'customer_payment', trung: true }, { so: 'BILL-7720', tien: 300000, ma: 'TT-7720', kenh: 'sale.payments' }],
      sk: [{ so: 'SK-0107-01', tien: 995000, phi: 5000, ngay: '2027-01-07', nd: 'Báo có gộp QR, đã trừ phí 5.000' }, { so: 'SK-0107-02', tien: 120000, phi: 0, ngay: '2027-01-07', nd: 'TT-7720 nhận một phần' }],
      ghep: [], hoan: null, khoa: false, nk: [] };
    const von = [
      { so: 'PCT-00040', loai: 'von', nd: 'HO cấp vốn hoạt động', tu: 'ABC', den: 'PT', tien: 50 * tr, ngay: '2026-12-05', cc: 'Quyết định cấp vốn 12/2026-QĐ', xn: true, dk: 'HO Nợ 13611 / Có 1121 · PT Nợ 1121 / Có 33611' },
      { so: 'PCT-00041', loai: 'nop', nd: 'Chi nhánh nộp tiền bán hàng về HO', tu: 'PT', den: 'ABC', tien: 20 * tr, ngay: '2026-12-15', cc: 'Bảng kê ca 10–14/12', xn: true, dk: 'PT Nợ 13681 / Có 1121 · HO Nợ 1121 / Có 33681' },
      { so: 'PCT-00042', loai: 'tra', nd: 'Trả nợ nội bộ', tu: 'HT', den: 'ABC', tien: 40 * tr, ngay: '2026-12-16', cc: 'Trả cho CK2600103', xn: false, dk: 'HT Nợ 33681 / Có 1121 · HO Nợ 1121 / Có 13681 khi xác nhận' },
      { so: 'CHI-0093', loai: 'chiho', nd: 'HO chi hộ tiền điện', tu: 'ABC', den: 'PT', tien: 3 * tr, ngay: '2026-12-12', cc: 'Hoá đơn tiền điện 0007781', xn: true, dk: 'HO Nợ 13681 / Có 1121 · PT Nợ 6427 / Có 33681' },
      { so: 'CCDC-015', loai: 'ts', nd: 'Chuyển tủ mát (CCDC, giá trị còn lại)', tu: 'ABC', den: 'SD', tien: 6 * tr, ngay: '2026-12-11', cc: 'Biên bản bàn giao BBTS-015', xn: false, dk: 'HO Nợ 13681 / Có 242 · PT Nợ 242 / Có 33681 khi xác nhận' },
    ];
    const pb = { so: 'PB-1226-01', nd: 'Cước vận chuyển chung', ct: 'HDVC-300', tien: 1200000, pbs: [{ v: 1, tyle: { PT: 60, NA: 40 }, boi: 'nga', luc: '2026-12-18 10:00', tt: 'cho-duyet' }] };
    // Bộ BCTC kỳ 11/2026, triệu đồng (giữ nguyên ví dụ mục 10 của đặc tả BCTC tổng hợp)
    const J = (dv, tk, no, co, dt, nd) => ({ dv, tk, no, co, dt, nd });
    const bc = { but: [
      J('TS', '112', 5000, 0), J('TS', '156', 3000, 0), J('TS', '411', 0, 8000),
      J('TS', '13681', 500, 0, 'CN01', 'Tiền cấp'), J('TS', '13681', 300, 0, 'CN02', 'Tiền cấp'), J('TS', '112', 0, 800, 'noibo'), J('CN01', '112', 500, 0, 'noibo'), J('CN01', '33681', 0, 500, 'TS'), J('CN02', '112', 300, 0, 'noibo'), J('CN02', '33681', 0, 300, 'TS'),
      J('TS', '13681', 1200, 0, 'CN01', 'Hàng'), J('TS', '156', 0, 1200), J('CN01', '156', 1200, 0), J('CN01', '13681', 0, 1200, 'TS'),
      J('TS', '13681', 600, 0, 'CN02', 'Hàng'), J('TS', '156', 0, 600), J('CN02', '156', 500, 0), J('CN02', '13681', 0, 500, 'TS'),
      J('CN01', '13681', 100, 0, 'CN02', 'Hàng'), J('CN01', '156', 0, 100), J('CN02', '156', 100, 0), J('CN02', '13681', 0, 100, 'CN01'),
      J('CN01', '112', 1500, 0), J('CN01', '511', 0, 1500), J('CN01', '632', 900, 0), J('CN01', '156', 0, 900), J('CN02', '112', 800, 0), J('CN02', '511', 0, 800), J('CN02', '632', 500, 0), J('CN02', '156', 0, 500),
      J('TS', '13681', 30, 0, 'CN01', 'Phí DV'), J('TS', '13681', 20, 0, 'CN02', 'Phí DV'), J('TS', '51136', 0, 50), J('CN01', '642', 30, 0, 'TS'), J('CN01', '33681', 0, 30, 'TS'), J('CN02', '642', 20, 0, 'TS'), J('CN02', '33681', 0, 20, 'TS'),
      J('TS', '642', 120, 0), J('TS', '112', 0, 120),
      J('TS', '112', 1000, 0, 'noibo'), J('TS', '13681', 0, 1000, 'CN01'), J('CN01', '33681', 1000, 0, 'TS'), J('CN01', '112', 0, 1000, 'noibo'),
      J('CN02', '33681', 400, 0, 'TS'), J('CN02', '112', 0, 400, 'noibo') ],
      motPhia: [{ ct: 'CK-000123', cap: ['TS', 'CN02'], loai: 'hang', tien: 100, cc: 'Phiếu chuyển kho đã xuất 29/11, chưa nhận' }, { ct: 'PCT-000456', cap: ['TS', 'CN02'], loai: 'tien', tien: 400, cc: 'Ngân hàng báo nợ CN02 ngày 30/11, TS chưa xác nhận' }],
      chuaGiaiThich: 0, lan: [] };
    return { dv, ct, ca, nguoi, pc, ck, ky, hs, don, nv, qr, von, pb, bc, khoa: {}, nkCoCau: [], saoDem: {} };
  }
  g.DL = { nen };
})(typeof window !== 'undefined' ? window : globalThis);
