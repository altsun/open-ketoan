// [2026-12-21 07:00 PM Võ Hoàng] NGHIEM-THU — NT-KHO-018: test logic thuần màn nhập tồn khởi đầu — dữ liệu giả theo phiếu §3 (đóng góp)
/** NT-KHO-018 — logic thuần của màn Nhập tồn khởi đầu (TI17). Dữ liệu giả, không lấy từ tệp của đơn vị. */
import { describe, expect, it } from 'vitest';
import { theoLo, chuanHoa, docDong, docSo, dungCay, kyGiaVon, lapKeHoach, laDongBo, loiDong, maNhomTuTen, timCapGop, type DongNhap, type DongTep, type NhomCo } from '../web/lib/nhap-ton';

const dong = (x: Partial<DongTep> & { ma: string }): DongTep => ({ row: 2, loai: 'Hàng hóa', nhom: 'Rau , củ , quả', maVach: '', ten: `Hàng ${x.ma}`, giaBan: 10000, giaVon: 6000, ton: 5, ...x });
const NHOM_CO: NhomCo[] = [{ code: 'CCDC', name: 'Công cụ dụng cụ', parentCode: null, skuCode: 'CCDC', role: 'tool' }, { code: '11', name: 'Sữa bột', parentCode: null, skuCode: '11' }];

describe('đọc số', () => {
  it('ô Excel đã định dạng và kiểu gõ Việt', () => {
    expect(docSo('13,000')).toBe(13000);
    expect(docSo('53,448.27')).toBe(53448.27);
    expect(docSo('0.25')).toBe(0.25);
    expect(docSo('0,25')).toBe(0.25);
    expect(docSo('1.586.384.334,69')).toBe(1586384334.69);
    expect(docSo('-8')).toBe(-8);
    expect(docSo('(3)')).toBe(-3);
    expect(docSo('')).toBeNull();
    expect(docSo('abc')).toBeNull();
    expect(docSo(42)).toBe(42);
  });
});

describe('đọc dòng', () => {
  it('dòng trống bỏ; dòng có mã thì đủ 8 cột', () => {
    expect(docDong({}, 3)).toBeNull();
    expect(docDong({ loai: 'Hàng hóa', nhom: 'Hoa quả', ma: 'SP900001', ten: ' Nho  đỏ ', giaBan: '79,000', giaVon: '53,448.27', ton: '0.25' }, 2))
      .toEqual({ row: 2, loai: 'Hàng hóa', nhom: 'Hoa quả', ma: 'SP900001', maVach: '', ten: 'Nho đỏ', giaBan: 79000, giaVon: 53448.27, ton: 0.25 });
  });
  it('lỗi chặn: thiếu mã, mã có khoảng trắng, thiếu nhóm, tồn không phải số', () => {
    expect(loiDong(dong({ ma: '' }))).toContain('thieu_ma');
    expect(loiDong(dong({ ma: 'SP 1' }))).toContain('ma_khoang_trang');
    expect(loiDong(dong({ ma: 'A', nhom: '' }))).toContain('thieu_nhom');
    expect(loiDong(dong({ ma: 'A', ton: null }))).toContain('ton_khong_so');
    expect(loiDong(dong({ ma: 'A' }))).toEqual([]);
  });
});

describe('chuẩn hoá (R04, R06)', () => {
  it('bỏ nhóm Chạy Pot; tồn âm ghi 0; giá vốn 0 không ghi giá vốn', () => {
    expect(laDongBo({ nhom: 'Chạy  Pot' })).toBe(true);
    const r = chuanHoa([dong({ ma: 'P1', nhom: 'Chạy Pot' }), dong({ ma: 'A', ton: -8 }), dong({ ma: 'B', giaVon: 0 }), dong({ ma: 'C', ton: 1.5, giaVon: 1000.456 })]);
    expect(r.map((d) => d.ma)).toEqual(['A', 'B', 'C']);
    expect(r[0]).toMatchObject({ tonGhi: 0, canhBao: ['ton_am'] });
    expect(r[1]).toMatchObject({ giaVonGhi: null, canhBao: ['gia_von_0'] });
    expect(r[2]).toMatchObject({ tonGhi: 1.5, giaVonGhi: 1000.46, canhBao: ['ton_le'] });
  });
  it('vật tư tiêu hao → CCDC; tài sản dưới 30 triệu → CCDC, từ 30 triệu → không nhập, cảnh báo', () => {
    const r = chuanHoa([dong({ ma: 'V', nhom: 'Vật Tư Tiêu Hao' }), dong({ ma: 'T1', nhom: 'Tài Sản Cố Đinh', giaVon: 151666.67 }), dong({ ma: 'T2', nhom: 'Tài sản cố định', giaVon: 30_000_000 })]);
    expect(r.map((d) => d.dich)).toEqual(['ccdc', 'ccdc', 'khong']);
    expect(r[2]!.canhBao).toContain('tscd_lon');
  });
  it('tên dài cắt còn 50 ký tự, cảnh báo', () => {
    const [d] = chuanHoa([dong({ ma: 'L', ten: 'x'.repeat(60) })]);
    expect(d!.tenGhi).toHaveLength(50);
    expect(d!.canhBao).toContain('ten_dai');
  });
});

describe('cặp trùng tên (R05, Q2)', () => {
  it('gợi ý tỉ lệ từ giá bán, chờ người nhập quyết', () => {
    const ds = chuanHoa([dong({ ma: 'LON', ten: 'Bia lon X', giaBan: 13000 }), dong({ ma: 'THUNG', ten: 'Bia lon  x', giaBan: 299000 })]);
    expect(ds.every((d) => d.canhBao.includes('trung_ten'))).toBe(true);
    expect(timCapGop(ds)).toEqual([{ khoa: 'bia lon x', nho: 'LON', lon: 'THUNG', tiLeGoiY: 23, tiLe: null, trangThai: 'cho', dvtLon: '' }]);
  });
});

describe('cây nhóm (R02)', () => {
  it('Loại → cấp 1, Nhóm → cấp 2, mã ngắn còn trống; CCDC dưới nhóm cố định; tìm theo tên không tạo lại', () => {
    const ds = chuanHoa([dong({ ma: 'A' }), dong({ ma: 'B', nhom: 'Hoa quả' }), dong({ ma: 'V', nhom: 'Vật tư tiêu hao' })]);
    const c = dungCay(ds, NHOM_CO);
    expect(c.loi).toEqual([]);
    expect(c.tao).toEqual([
      { code: 'TK-HANG-HOA', name: 'Hàng hóa', parentCode: null, skuCode: '10' },
      { code: 'TK-RAU-CU-QUA', name: 'Rau , củ , quả', parentCode: 'TK-HANG-HOA', skuCode: '001' },
      { code: 'TK-HOA-QUA', name: 'Hoa quả', parentCode: 'TK-HANG-HOA', skuCode: '002' },
      { code: 'TK-VAT-TU-TIEU-HAO', name: 'Vật tư tiêu hao', parentCode: 'CCDC' },
    ]);
    const lan2 = dungCay(ds, [...NHOM_CO, ...c.tao.map((x) => ({ ...x, skuCode: x.skuCode ?? '' }))]);
    expect(lan2.tao).toEqual([]);
    expect([...lan2.maNhom.values()]).toEqual([...c.maNhom.values()]);
  });
  it('mã nhóm trùng thì thêm số', () => {
    const da = new Set(['TK-HOA-QUA']);
    expect(maNhomTuTen('Hoa quả', da)).toBe('TK-HOA-QUA-2');
  });
});

describe('kế hoạch ghi', () => {
  const chon = (ds: DongNhap[], dvt = 'Kg') => ds.map((d) => ({ ...d, dvt }));
  it('chặn khi còn cặp chưa quyết, thiếu ĐVT, thiếu kho', () => {
    const ds = chuanHoa([dong({ ma: 'LON', ten: 'Bia', giaBan: 13000 }), dong({ ma: 'THUNG', ten: 'Bia', giaBan: 299000 }), dong({ ma: 'A' })]);
    const cay = dungCay(ds, NHOM_CO);
    const kh = lapKeHoach(ds, timCapGop(ds), cay, { hang: '', ccdc: '' });
    expect(kh.chan).toEqual(expect.arrayContaining(['cap_cho:LON', 'thieu_dvt:A', 'thieu_kho']));
  });
  it('gộp: một mặt hàng hai ĐVT, tồn và giá vốn quy về ĐVT nhỏ, giá bán cả hai ĐVT', () => {
    const ds = chon(chuanHoa([dong({ ma: 'LON', ten: 'Bia', giaBan: 13000, giaVon: 10000, ton: 6 }), dong({ ma: 'THUNG', ten: 'Bia', giaBan: 299000, giaVon: 240000, ton: 2 })]), 'Lon');
    const caps = timCapGop(ds).map((c) => ({ ...c, trangThai: 'gop' as const, tiLe: 24, dvtLon: 'Thùng' }));
    const kh = lapKeHoach(ds, caps, dungCay(ds, NHOM_CO), { hang: 'K1', ccdc: 'K2' });
    expect(kh.chan).toEqual([]);
    expect(kh.hang).toHaveLength(1);
    expect(kh.hang[0]!.units).toEqual([{ unit: 'Lon', ratio: 1, isDefault: true, isPurchaseDefault: true }, { unit: 'Thùng', ratio: 24 }]);
    expect(kh.ton).toEqual([{ row: 2, kho: 'K1', sku: 'LON', name: 'Bia', qty: 54 }]);
    expect(kh.giaVon).toEqual([{ sku: 'LON', unitCost: 10000 }]);
    expect(kh.gia).toEqual(expect.arrayContaining([{ sku: 'LON', unit: 'Lon', price: 13000 }, { sku: 'LON', unit: 'Thùng', price: 299000 }]));
  });
  it('tách: giữ hai mặt hàng, tên dòng ĐVT lớn thêm ĐVT để không trùng tên', () => {
    const ds = chon(chuanHoa([dong({ ma: 'LON', ten: 'Bia', giaBan: 13000 }), dong({ ma: 'THUNG', ten: 'Bia', giaBan: 299000 })]));
    const caps = timCapGop(ds).map((c) => ({ ...c, trangThai: 'tach' as const, dvtLon: 'Thùng' }));
    const kh = lapKeHoach(ds, caps, dungCay(ds, NHOM_CO), { hang: 'K1', ccdc: 'K2' });
    expect(kh.hang.map((h) => h.name)).toEqual(['Bia', 'Bia (Thùng)']);
  });
  it('CCDC vào kho vật tư, không tính vào tổng giá trị hàng hoá; tồn 0 không có dòng cân tồn; giá vốn trống không ghi', () => {
    const ds = chon(chuanHoa([dong({ ma: 'A', ton: 2, giaVon: 5000 }), dong({ ma: 'V', nhom: 'Vật tư tiêu hao', ton: 10, giaVon: 100 }), dong({ ma: 'Z', ton: 0 }), dong({ ma: 'G', ton: 3, giaVon: 0 })]));
    const kh = lapKeHoach(ds, [], dungCay(ds, NHOM_CO), { hang: 'K1', ccdc: 'K2' });
    expect(kh.ton.map((t) => [t.sku, t.kho, t.qty])).toEqual([['A', 'K1', 2], ['V', 'K2', 10], ['G', 'K1', 3]]);
    expect(kh.giaVon.map((g) => g.sku)).toEqual(['A', 'V']);
    expect(kh.tongGiaTri).toBe(10000);
  });
});

describe('tiện ích', () => {
  it('cắt lô, kỳ giá vốn tháng kế tiếp', () => {
    expect(theoLo([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(kyGiaVon('2026-10-31')).toBe('2026-11');
    expect(kyGiaVon('2026-12-31')).toBe('2027-01');
  });
});
