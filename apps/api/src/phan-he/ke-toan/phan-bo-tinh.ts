// @bizcity-layer D modules/ke-toan
// [2026-12-15 04:30 PM kiennt] NT-KT-001 — hàm thuần chia chi phí chung của HO / chi nhánh xuống shop theo trọng số hạng (không đọc / ghi DB) (đóng góp)
/**
 * Chia chi phí chung (docs/nghiem-thu/ke-toan/NT-KT-001-phan-bo-chi-phi-chung-xuong-shop.md mục 1, 6, 7):
 *
 *   chi phí chuẩn = tổng chi phí chung của đơn vị nguồn (một tài khoản × khoản mục) ÷ Σ trọng số các shop thuộc đơn vị đó
 *   shop nhận     = chi phí chuẩn × trọng số shop, làm tròn đến đồng
 *
 * - Shop thuộc đơn vị nguồn = shop nhận phân bổ nằm dưới đơn vị đó ở mọi cấp. HO chia thẳng xuống toàn chuỗi (chốt #5).
 * - Trọng số theo ngày hoạt động: trọng số × số ngày hoạt động ÷ số ngày của kỳ (shop mở / đóng giữa kỳ); 0 ngày = không nhận.
 * - Làm tròn riêng từng nhóm (đơn vị nguồn × tài khoản × khoản mục); chênh lệch dồn vào shop trọng số lớn nhất, cùng trọng số thì mã nhỏ nhất.
 * - Đơn vị nguồn không còn shop nào nhận (vd chi nhánh đã đóng hết shop): chia ở đơn vị cấp trên gần nhất còn shop,
 *   dòng Có vẫn ở đơn vị nguồn; có cảnh báo (mục 7 #1).
 * - Chi phí chung nằm ở chính một shop nhận phân bổ là chi phí của shop đó, không chia.
 * Số tiền tính bằng số nguyên (BigInt) để không lệch đồng nào.
 */

export interface DonViChup {
  code: string;
  name: string;
  parentCode: string | null;
  /** Tên gọi cấp là Cửa hàng. */
  laShop: boolean;
  /** Shop đang dùng, không tích "không nhận phân bổ". */
  nhanPhanBo: boolean;
  tierCode: string | null;
  tierName: string | null;
  /** Trọng số hạng (không hạng = 1). */
  weight: number;
  /** Số ngày hoạt động trong kỳ; bỏ trống = cả kỳ. */
  soNgay?: number | null;
}

export interface NguonChiPhi { unit: string; account: string; costItem: string | null; amount: number }

export interface DongPhanBo {
  /** Đơn vị nguồn (dòng Có). */
  source: string;
  /** Đơn vị có tập shop dùng để chia (khác source khi nguồn không còn shop). */
  chiaTai: string;
  shop: string;
  account: string;
  costItem: string | null;
  tierCode: string | null;
  /** Trọng số hạng gốc. */
  weight: number;
  /** Trọng số sau tỷ lệ ngày. */
  weightEff: number;
  totalWeight: number;
  /** Tổng chi phí chung của nhóm. */
  groupTotal: number;
  /** Chi phí chuẩn = tổng ÷ Σ trọng số (2 số lẻ, chỉ để xem). */
  standard: number;
  amount: number;
  /** Phần chênh làm tròn dồn vào dòng này (đồng, có dấu). */
  rounding: number;
}

export interface KetQuaPhanBo {
  dong: DongPhanBo[];
  canhBao: string[];
  /** Nhóm nguồn không chia (số âm / 0, nằm ở shop, không có shop nào để chia). */
  boQua: { unit: string; account: string; costItem: string | null; amount: number; lyDo: string }[];
}

const SCALE = 1_000_000n; // trọng số giữ 6 số lẻ

/** Trọng số sau tỷ lệ ngày, 6 số lẻ. */
export function trongSoTheoNgay(weight: number, soNgay: number | null | undefined, soNgayKy: number): number {
  if (soNgay === null || soNgay === undefined) return weight;
  const n = Math.max(0, Math.min(soNgayKy, Math.trunc(soNgay)));
  return Math.round((weight * n / soNgayKy) * 1e6) / 1e6;
}

const vaoSoNguyen = (x: number) => BigInt(Math.round(x * 1e6));
/** a ÷ b làm tròn nửa lên (a, b ≥ 0). */
const chiaTron = (a: bigint, b: bigint) => (a * 2n + b) / (b * 2n);

/** Chia một khoản (đồng, cho phép số lẻ xu) theo trọng số; trả số từng phần (đồng) và chỉ số dòng nhận chênh lệch. */
export function chiaTheoTrongSo(amount: number, weights: { key: string; weight: number }[]): { amounts: number[]; target: number; rounding: number } {
  const cents = BigInt(Math.round(amount * 100));
  const ws = weights.map((w) => vaoSoNguyen(w.weight));
  const W = ws.reduce((s, w) => s + w, 0n);
  if (W <= 0n) throw new Error('Tổng trọng số bằng 0');
  // phần từng shop làm tròn đến đồng (100 xu)
  const parts = ws.map((w) => chiaTron(cents * w, W * 100n) * 100n);
  const diff = cents - parts.reduce((s, p) => s + p, 0n);
  let target = 0;
  weights.forEach((w, i) => {
    const t = weights[target]!;
    if (ws[i]! > ws[target]! || (ws[i] === ws[target] && w.key < t.key)) target = i;
  });
  parts[target] = parts[target]! + diff;
  return { amounts: parts.map((p) => Number(p) / 100), target, rounding: Number(diff) / 100 };
}

export function tinhPhanBo(input: { units: DonViChup[]; nguon: NguonChiPhi[]; soNgayKy: number }): KetQuaPhanBo {
  const byCode = new Map(input.units.map((u) => [u.code, u]));
  const toTien = (u: string) => {
    const out: string[] = [];
    const seen = new Set<string>([u]);
    for (let p = byCode.get(u)?.parentCode ?? null; p && !seen.has(p); p = byCode.get(p)?.parentCode ?? null) { out.push(p); seen.add(p); }
    return out;
  };
  // Shop nhận phân bổ (sau tỷ lệ ngày > 0) dưới từng đơn vị.
  const shopDuoi = new Map<string, { u: DonViChup; eff: number }[]>();
  for (const u of input.units) {
    if (!u.laShop || !u.nhanPhanBo) continue;
    const eff = trongSoTheoNgay(u.weight, u.soNgay, input.soNgayKy);
    if (eff <= 0) continue;
    for (const a of toTien(u.code)) (shopDuoi.get(a) ?? shopDuoi.set(a, []).get(a)!).push({ u, eff });
  }
  const laShopNhan = (code: string) => { const u = byCode.get(code); return Boolean(u?.laShop && u.nhanPhanBo); };

  // Gộp nguồn theo đơn vị × tài khoản × khoản mục.
  const nhom = new Map<string, NguonChiPhi>();
  for (const n of input.nguon) {
    const k = `${n.unit}\u0000${n.account}\u0000${n.costItem ?? ''}`;
    const g = nhom.get(k);
    if (g) g.amount = Math.round((g.amount + n.amount) * 100) / 100; else nhom.set(k, { ...n });
  }

  const dong: DongPhanBo[] = [];
  const canhBao: string[] = [];
  const boQua: KetQuaPhanBo['boQua'] = [];
  const daCanhBao = new Set<string>();
  const sorted = [...nhom.values()].sort((a, b) => a.unit.localeCompare(b.unit) || a.account.localeCompare(b.account) || (a.costItem ?? '').localeCompare(b.costItem ?? ''));
  for (const g of sorted) {
    if (!byCode.has(g.unit)) { boQua.push({ ...g, lyDo: 'Đơn vị không có trong cơ cấu tổ chức' }); continue; }
    if (laShopNhan(g.unit)) { boQua.push({ ...g, lyDo: 'Chi phí của chính shop, không chia' }); continue; }
    if (g.amount <= 0) { if (g.amount < 0) boQua.push({ ...g, lyDo: 'Số dư Có (âm), không chia' }); continue; }
    let chiaTai: string | null = (shopDuoi.get(g.unit)?.length ?? 0) > 0 ? g.unit : null;
    if (!chiaTai) {
      chiaTai = toTien(g.unit).find((a) => (shopDuoi.get(a)?.length ?? 0) > 0) ?? null;
      if (!chiaTai) { boQua.push({ ...g, lyDo: 'Không có shop nào nhận phân bổ' }); continue; }
      if (!daCanhBao.has(g.unit)) {
        canhBao.push(`${g.unit} không còn shop nhận phân bổ trong kỳ — chi phí chung chia ở ${chiaTai}`);
        daCanhBao.add(g.unit);
      }
    }
    const shops = [...shopDuoi.get(chiaTai)!].sort((a, b) => a.u.code.localeCompare(b.u.code));
    const r = chiaTheoTrongSo(g.amount, shops.map((s) => ({ key: s.u.code, weight: s.eff })));
    const total = Number(shops.reduce((s, x) => s + vaoSoNguyen(x.eff), 0n)) / Number(SCALE);
    const standard = Math.round((g.amount / total) * 100) / 100;
    shops.forEach((s, i) => dong.push({
      source: g.unit, chiaTai, shop: s.u.code, account: g.account, costItem: g.costItem, tierCode: s.u.tierCode,
      weight: s.u.weight, weightEff: s.eff, totalWeight: total, groupTotal: g.amount, standard,
      amount: r.amounts[i]!, rounding: i === r.target ? r.rounding : 0,
    }));
  }
  if (!shopDuoi.size) canhBao.push('Toàn chuỗi không có shop nào nhận phân bổ');
  return { dong, canhBao, boQua };
}

/** Tổng nhận theo shop (để so biến động với kỳ trước). */
export function tongTheoShop(dong: Pick<DongPhanBo, 'shop' | 'amount'>[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const d of dong) m.set(d.shop, Math.round(((m.get(d.shop) ?? 0) + d.amount) * 100) / 100);
  return m;
}

/** Shop biến động vượt ngưỡng (%) so với kỳ trước; kỳ trước không nhận gì thì không xét. Ngưỡng 0 = tắt. */
export function bienDongVuotNguong(nay: Map<string, number>, truoc: Map<string, number>, nguong: number): { shop: string; truoc: number; nay: number; pct: number }[] {
  if (!(nguong > 0)) return [];
  const out: { shop: string; truoc: number; nay: number; pct: number }[] = [];
  for (const [shop, t] of truoc) {
    if (!(t > 0)) continue;
    const n = nay.get(shop) ?? 0;
    const pct = Math.round(((n - t) / t) * 10000) / 100;
    if (Math.abs(pct) > nguong) out.push({ shop, truoc: t, nay: n, pct });
  }
  return out.sort((a, b) => a.shop.localeCompare(b.shop));
}
