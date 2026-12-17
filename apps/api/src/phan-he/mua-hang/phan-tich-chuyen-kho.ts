// @bizcity-layer D modules/mua-hang
// [2026-12-17 11:00 PM Nguyễn Văn Thủy] KHO13 — phân tích chuyển kho: cửa hàng nào thiếu bao nhiêu so với tồn max, phiếu chuyển đang xử lý (đóng góp)
/**
 * PHÂN TÍCH CHUYỂN KHO (KHO13) — chỉ đọc, dùng chung số liệu tồn max với MH19 (ton-max.ts).
 *   GET /api/v1/stock/transfer-analysis?branchCode=&fromWarehouse=&shopCode=
 *
 *   Cần chuyển = tồn max − tồn − đang về (đã xuất chưa nhận + đề nghị đã chốt) − phiếu nháp; làm tròn thùng như MH19.
 *     MH19 chưa trừ phiếu chuyển NHÁP; ở đây trừ để không lập trùng.
 *   Kho xuất còn = tồn kho đang chọn − đề nghị đã chốt − phiếu nháp xuất từ kho đó.
 *   Mức thiếu chỉ theo tồn và tồn max: hết hàng (tồn ≤ 0) · thiếu nhiều (tồn dưới nửa max, hoặc dưới tồn min) · thiếu ít.
 *   Tốc độ bán không tính ở đây: bộ phận mua hàng đã tính khi khai tồn max.
 *
 * LỊCH CHUYỂN KHO: mỗi cửa hàng chọn các thứ trong tuần; khung giờ, người phụ trách xe, số xe, ghi chú để trống được.
 *   PUT /api/v1/stock/transfer-schedules { branchCode, items } — lưu ở cấu hình của kho tổng: order_formulas.config → "lichChuyen" { mã cửa hàng: lịch }.
 */
import { sql } from 'kysely';
import { z } from 'zod';
import { allocateTransfers } from '@bizcity/mua-hang-domain';
import { toNumber, type Db } from '../../db/client.js';
import { Errors } from '../../core/errors.js';
import { unitsOf } from './gia-mua.js';
import { defaultWh, packOf, snapshot, treeOf } from './ton-max.js';

export type MucThieu = 'het' | 'nhieu' | 'it' | 'du';
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Mức thiếu của một mặt hàng ở cửa hàng. */
export function mucThieu(x: { ton: number; max: number; min: number; can: number }): MucThieu {
  if (!(x.can > 0)) return 'du';
  if (x.ton <= 0) return 'het';
  return x.ton < x.max / 2 || x.ton < x.min ? 'nhieu' : 'it';
}

const gio = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ dạng HH:MM').or(z.literal('')).default('');
export const lichSchema = z.object({
  /** Thứ trong tuần: 1 = thứ Hai … 7 = Chủ nhật. */
  thu: z.array(z.number().int().min(1).max(7)).max(7).transform((a) => [...new Set(a)].sort((x, y) => x - y)),
  tuGio: gio, denGio: gio,
  phuTrach: z.string().trim().max(120).default(''), soXe: z.string().trim().max(60).default(''), ghiChu: z.string().trim().max(300).default(''),
}).refine((l) => !l.tuGio || !l.denGio || l.tuGio < l.denGio, { message: 'Giờ kết thúc phải sau giờ bắt đầu', path: ['denGio'] });
export type Lich = z.infer<typeof lichSchema>;
export const lichSaveSchema = z.object({ branchCode: z.string().trim().min(1), items: z.array(z.object({ shopCode: z.string().trim().min(1), lich: lichSchema })).min(1).max(2000) });

/** Ngày hôm nay theo giờ Việt Nam. */
const homNay = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const thuCua = (ngay: string) => new Date(`${ngay}T00:00:00Z`).getUTCDay() || 7;

async function docLich(trx: Db, tenantId: string, parentCode: string): Promise<Record<string, Lich>> {
  const r = await trx.selectFrom('order_formulas').select(sql<Record<string, Lich> | null>`config->'lichChuyen'`.as('lich')).where('tenant_id', '=', tenantId).where('branch_code', '=', parentCode).executeTakeFirst();
  return r?.lich ?? {};
}

/** Lưu lịch của các cửa hàng gửi lên (cửa hàng khác giữ nguyên); không chọn thứ nào = bỏ lịch. */
export async function luuLich(trx: Db, tenantId: string, actor: string, body: z.infer<typeof lichSaveSchema>) {
  const tree = await treeOf(trx, tenantId, body.branchCode);
  const la = body.items.find((i) => !tree.shops.some((s) => s.code === i.shopCode));
  if (la) throw Errors.validation(`${la.shopCode} không phải cửa hàng của ${body.branchCode}`);
  const moi = JSON.stringify(Object.fromEntries(body.items.filter((i) => i.lich.thu.length).map((i) => [i.shopCode, i.lich])));
  const bo = body.items.filter((i) => !i.lich.thu.length).map((i) => i.shopCode);
  await sql`INSERT INTO order_formulas (tenant_id, branch_code, config, updated_by) VALUES (${tenantId}, ${body.branchCode}, jsonb_build_object('lichChuyen', ${moi}::jsonb), ${actor})
    ON CONFLICT (tenant_id, branch_code) DO UPDATE SET updated_by = ${actor}, updated_at = now(),
      config = jsonb_set(order_formulas.config, '{lichChuyen}', (COALESCE(order_formulas.config->'lichChuyen', '{}'::jsonb) || ${moi}::jsonb) - ${bo}::text[])`.execute(trx);
  return { saved: body.items.length };
}

interface DongPhieu { sku?: string; qty?: number }
interface PhieuRow { id: string; doc_no: string; doc_date: string; from_branch_code: string; from_warehouse: string; to_branch_code: string; status: 'draft' | 'shipped'; lines: unknown; created_by: string | null }
const docLines = (v: unknown): DongPhieu[] => (typeof v === 'string' ? JSON.parse(v) : v ?? []) as DongPhieu[];

export async function phanTichChuyenKho(trx: Db, tenantId: string, parentCode: string, f: { fromWarehouse?: string; shopCode?: string } = {}) {
  const snap = await snapshot(trx, tenantId, parentCode);
  const { tree, cfg } = snap;
  const fromWh = f.fromWarehouse || defaultWh(tree.parent);
  if (fromWh && !tree.parent.warehouses.some((w) => w.code === fromWh)) throw Errors.validation(`Chi nhánh ${parentCode} không có kho ${fromWh}`);
  const shops = tree.shops.filter((s) => s.isActive);
  if (f.shopCode && !shops.some((s) => s.code === f.shopCode)) throw Errors.validation(`${f.shopCode} không phải cửa hàng đang hoạt động của ${parentCode}`);
  const codes = new Set(shops.map((s) => s.code));

  const ngay = homNay();
  const [lich, daLap, deNghi, phieu] = await Promise.all([
    docLich(trx, tenantId, parentCode),
    // Cửa hàng đã có phiếu chuyển lập cho hôm nay (mọi trạng thái trừ huỷ / từ chối).
    sql<{ to_branch_code: string }>`SELECT DISTINCT to_branch_code FROM stock_transfer_docs
      WHERE tenant_id = ${tenantId} AND doc_date = ${ngay}::date AND status IN ('draft', 'shipped', 'received') AND return_of_id IS NULL`.execute(trx).then((r) => r.rows),
    trx.selectFrom('transfer_requests').select(['to_branch', 'from_warehouse', 'data']).where('tenant_id', '=', tenantId).where('status', '=', 'open').where('from_branch', '=', parentCode).execute(),
    sql<PhieuRow>`SELECT id::text AS id, doc_no, doc_date::text AS doc_date, from_branch_code, from_warehouse, to_branch_code, status, lines, created_by FROM stock_transfer_docs
      WHERE tenant_id = ${tenantId} AND status IN ('draft', 'shipped') AND to_branch_code = ANY(${[...codes]}::text[]) ORDER BY id DESC`.execute(trx).then((r) => r.rows),
  ]);
  const cong = (m: Map<string, number>, k: string, q: number) => m.set(k, (m.get(k) ?? 0) + q);
  const daDeNghi = new Map<string, number>(), nhap = new Map<string, number>(), giuKho = new Map<string, number>();
  for (const r of deNghi) {
    const d = (typeof r.data === 'string' ? JSON.parse(r.data) : r.data) as { lines?: DongPhieu[] } | null;
    for (const l of d?.lines ?? []) {
      cong(daDeNghi, `${r.to_branch}|${l.sku}`, toNumber(l.qty));
      if ((r.from_warehouse || fromWh) === fromWh) cong(giuKho, l.sku ?? '', toNumber(l.qty));
    }
  }
  for (const p of phieu) {
    if (p.status !== 'draft') continue;
    for (const l of docLines(p.lines)) {
      cong(nhap, `${p.to_branch_code}|${l.sku}`, toNumber(l.qty));
      if (p.from_branch_code === parentCode && (p.from_warehouse || defaultWh(tree.parent)) === fromWh) cong(giuKho, l.sku ?? '', toNumber(l.qty));
    }
  }

  // Mặt hàng có tồn max ở kho chuẩn của từng cửa hàng.
  const maCua = new Map<string, string[]>();
  for (const [k, lv] of snap.levels) {
    const [bc, wh, sku] = k.split('|') as [string, string, string];
    if (codes.has(bc) && lv.max > 0 && snap.shopWh.get(bc) === wh) (maCua.get(bc) ?? maCua.set(bc, []).get(bc)!).push(sku);
  }
  const skus = [...new Set([...maCua.values()].flat())];
  const [units, prods] = await Promise.all([
    unitsOf(trx, tenantId, skus),
    skus.length ? trx.selectFrom('products').select(['sku', 'name']).where('tenant_id', '=', tenantId).where('sku', 'in', skus).execute() : [],
  ]);
  const tenMa = new Map(prods.map((p) => [p.sku, p.name]));

  const dong = (shop: string, sku: string) => {
    const k = `${shop}|${sku}`, wh = snap.shopWh.get(shop) ?? '';
    const lv = snap.levels.get(`${shop}|${wh}|${sku}`)!;
    const pk = packOf(units[sku]);
    const ton = snap.stock.get(`${shop}|${wh}|${sku}`) ?? 0;
    const dangVe = (snap.transit.get(k) ?? 0) + (daDeNghi.get(k) ?? 0), slNhap = nhap.get(k) ?? 0;
    const khoTon = r3((snap.stock.get(`${parentCode}|${fromWh}|${sku}`) ?? 0) - (giuKho.get(sku) ?? 0));
    const a = allocateTransfers([{ shopCode: shop, sku, max: lv.max, ton, diDuong: dangVe + slNhap, pack: pk.pack, mode: snap.settings.get(sku)?.transferMode ?? 'auto' }], khoTon, cfg.packThreshold)[0]!;
    return { sku, name: tenMa.get(sku) ?? sku, unit: pk.baseUnit, max: lv.max, ton: r3(ton), dangVe: r3(dangVe), nhap: r3(slNhap), can: r3(a.want), capDuoc: r3(a.qty), khoTon, muc: mucThieu({ ton, max: lv.max, min: lv.min, can: a.want }) };
  };

  let lines: ReturnType<typeof dong>[] = [];
  const theoMa = new Map<string, { can: number; khoTon: number }>();
  const cuaHang = shops.filter((s) => maCua.has(s.code)).map((s) => {
    const ds = maCua.get(s.code)!.map((sku) => dong(s.code, sku));
    if (s.code === f.shopCode) lines = ds;
    const thieu = ds.filter((d) => d.can > 0);
    for (const d of thieu) {
      const m = theoMa.get(d.sku) ?? { can: 0, khoTon: Math.max(0, d.khoTon) };
      m.can = r3(m.can + d.can); theoMa.set(d.sku, m);
    }
    const tong = (g: (d: (typeof ds)[number]) => number) => r3(ds.reduce((t, d) => t + g(d), 0));
    const dem = (m: MucThieu) => thieu.filter((d) => d.muc === m).length;
    return { code: s.code, name: s.name, warehouse: snap.shopWh.get(s.code) ?? '', soMa: ds.length, thieu: thieu.length, het: dem('het'), nhieu: dem('nhieu'), it: dem('it'), can: tong((d) => d.can), nhap: tong((d) => d.nhap),
      /** Tồn so với max (%), mỗi mặt hàng tính tối đa bằng max. */
      dat: Math.round((tong((d) => Math.min(d.max, Math.max(0, d.ton))) / (tong((d) => d.max) || 1)) * 100) };
  });
  const matHang = [...theoMa.values()];
  return {
    ngay, thu: thuCua(ngay), parent: { code: tree.parent.code, name: tree.parent.name }, fromWarehouse: fromWh,
    warehouses: tree.parent.warehouses.filter((w) => w.isActive || w.code === fromWh).map((w) => ({ code: w.code, name: w.name })),
    chuaKhaiMax: shops.length - cuaHang.length,
    can: r3(matHang.reduce((s, m) => s + m.can, 0)), khoCo: r3(matHang.reduce((s, m) => s + Math.min(m.can, m.khoTon), 0)),
    cuaHang, lines,
    /** Lịch chuyển kho của mọi cửa hàng (null = chưa xếp lịch); daLap = đã có phiếu chuyển cho hôm nay. */
    lich: shops.map((s) => ({ code: s.code, name: s.name, lich: lich[s.code] ?? null, daLap: daLap.some((x) => x.to_branch_code === s.code) })),
    phieu: phieu.map((p) => {
      const ls = docLines(p.lines);
      return { id: p.id, docNo: p.doc_no, docDate: p.doc_date, shopCode: p.to_branch_code, status: p.status, soDong: ls.length, sl: r3(ls.reduce((s, l) => s + toNumber(l.qty), 0)), createdBy: p.created_by ?? '' };
    }),
  };
}
