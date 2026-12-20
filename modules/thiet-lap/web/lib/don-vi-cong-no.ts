/**
 * Đơn vị công nợ nội bộ (TI16) — logic thuần. Khuôn dữ liệu theo core.co-cau.internal-units; chữ chốt PHASE-048 · 25.
 * `nhap` = các dòng người dùng đang sửa, chưa lưu: mã đơn vị → mã đơn vị công nợ, null = khai rõ là không thuộc đơn vị nào.
 */
export interface DongDonVi {
  code: string; name: string; levelLabel: string; parentCode: string | null; taxId: string; warehouses: string[];
  unitCode: string | null; unitName: string | null; basis: string;
  versions: { validFrom: string; validTo: string | null; unitCode: string | null; changedBy: string }[];
  suggestedUnitCode: string | null; suggestedReason: string; findings: string[];
}
export interface DonViCongNo { date: string; policy: 'cost_group' | 'mapping'; rows: DongDonVi[] }
export type Nhap = Record<string, string | null>;
export type Loc = 'tat-ca' | 'chua-khai' | 'khac-de-xuat' | 'phat-hien' | 'dang-sua';

export const NGAY_BAT_DAU = '2027-01-01';

export const LY_DO: Record<string, string> = {
  'branch-tax-id': 'Có MST chi nhánh phụ thuộc: kiểm lại có kế toán riêng không',
  'parent-branch': 'Theo chi nhánh cấp trên',
  company: 'Trực thuộc công ty',
  'other-legal-entity': 'MST của pháp nhân khác: không khai công nợ nội bộ',
  'many-roots': 'Cơ cấu có nhiều gốc, chưa đề xuất được',
};
export const PHAT_HIEN: Record<string, string> = {
  'not-declared': 'Chưa khai',
  cycle: 'Cơ cấu cha con bị vòng',
  'other-legal-entity': 'Khác pháp nhân với đơn vị công nợ',
  'unit-not-self': 'Đơn vị công nợ lại thuộc đơn vị khác',
};

/** Đơn vị công nợ của từng đơn vị khi tính cả phần đang sửa và kế thừa theo cấp trên; undefined = chưa khai. */
export function hieuLuc(rows: readonly DongDonVi[], nhap: Nhap): Map<string, string | null | undefined> {
  const by = new Map(rows.map((r) => [r.code, r]));
  const kq = new Map<string, string | null | undefined>();
  const tinh = (code: string, qua: Set<string>): string | null | undefined => {
    if (kq.has(code)) return kq.get(code);
    const r = by.get(code);
    if (!r || qua.has(code)) return undefined;
    qua.add(code);
    let v: string | null | undefined;
    if (code in nhap) v = nhap[code];
    else if (r.basis === 'direct' || r.basis === 'unmapped') v = r.unitCode;
    else v = r.parentCode ? tinh(r.parentCode, qua) : undefined;
    kq.set(code, v);
    return v;
  };
  for (const r of rows) tinh(r.code, new Set());
  return kq;
}

/**
 * Điền đề xuất cho các dòng CHƯA KHAI, không đụng dòng đã khai hoặc đang sửa. Chỉ khai ở nơi cấp trên không cho sẵn kết quả, để nơi
 * còn lại tiếp tục theo cấp trên (cửa hàng mới mở tự theo chi nhánh của nó).
 */
export function dienDeXuat(rows: readonly DongDonVi[], nhap: Nhap): Nhap {
  const by = new Map(rows.map((r) => [r.code, r]));
  const chua = new Set([...hieuLuc(rows, nhap)].filter(([, v]) => v === undefined).map(([c]) => c));
  const moi: Nhap = { ...nhap };
  const xong = new Set<string>();
  const dat = (r: DongDonVi) => {
    if (xong.has(r.code)) return;
    xong.add(r.code);
    const cha = r.parentCode ? by.get(r.parentCode) : undefined;
    if (cha) dat(cha);   // cấp trên trước
    if (!chua.has(r.code) || (r.suggestedUnitCode === null && r.suggestedReason !== 'other-legal-entity')) return;
    if (hieuLuc(rows, moi).get(r.code) !== r.suggestedUnitCode) moi[r.code] = r.suggestedUnitCode;
  };
  rows.forEach(dat);
  return moi;
}

/** Đặt một dòng; chọn lại đúng như đã lưu thì bỏ khỏi phần đang sửa. */
export function datDong(nhap: Nhap, r: DongDonVi, v: string | null): Nhap {
  const { [r.code]: _bo, ...con } = nhap;
  const daLuu = r.basis === 'direct' || r.basis === 'unmapped';
  return daLuu && r.unitCode === v ? con : { ...con, [r.code]: v };
}

/** Lựa chọn của một dòng: chính nó và mọi đơn vị đang tự là đơn vị công nợ (máy chủ từ chối trỏ dây chuyền). */
export function luaChon(r: DongDonVi, hl: ReadonlyMap<string, string | null | undefined>): string[] {
  const ds = [...hl].filter(([c, u]) => c === u).map(([c]) => c);
  return ds.includes(r.code) ? ds : [r.code, ...ds];
}

export const khacDeXuat = (r: DongDonVi, v: string | null | undefined): boolean => v !== undefined && r.suggestedReason !== 'many-roots' && v !== r.suggestedUnitCode;

export function locDong(rows: readonly DongDonVi[], loc: Loc, nhap: Nhap, hl: ReadonlyMap<string, string | null | undefined>): DongDonVi[] {
  return rows.filter((r) => {
    if (loc === 'chua-khai') return hl.get(r.code) === undefined;
    if (loc === 'khac-de-xuat') return khacDeXuat(r, hl.get(r.code));
    if (loc === 'phat-hien') return r.findings.some((f) => f !== 'not-declared');
    if (loc === 'dang-sua') return r.code in nhap;
    return true;
  });
}
