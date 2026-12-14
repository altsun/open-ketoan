// @bizcity-layer M data/masterdata
// [2026-12-11 06:00 PM Nguyễn Văn Thủy] GIABAN — #20b GIÁ BÁN THEO TỶ LỆ LÃI: khai % lãi trên cây nhóm hàng (ngành / nhãn / nhóm, 0234); xem trước giá đề xuất
// của một bảng giá = giá vốn bình quân (kỳ đã tính gần nhất) × tỷ lệ quy đổi × (1 + % lãi) × (1 + thuế suất đầu ra), làm tròn lên 1.000 đ. Không tự ghi:
// người dùng chọn dòng rồi Áp dụng bằng lệnh ghi giá của bảng giá (savePriceRows) — giá vẫn khai một nơi. Thứ tự ưu tiên: ô đã có giá cố định không chọn sẵn;
// bảng giá chi nhánh: ô trống mà bảng giá công ty đã có giá thì đang lấy giá công ty → không chọn sẵn (đóng góp)
import { sql } from 'kysely';
import { toNumber, type Db } from '../../db/client.js';
import { Errors } from '../../core/errors.js';
import { writeAudit } from '../../core/audit.js';
import { addTombstones } from './catalog.service.js';

const LOAI = ['industry', 'brand', 'group'] as const;
type Loai = (typeof LOAI)[number];
const TEN_LOAI: Record<Loai, string> = { industry: 'ngành', brand: 'nhãn', group: 'nhóm' };

// [2026-12-14 06:00 PM Võ Hoàng] NGHIEM-THU — NT-DM-025 (đặc tả giá bán cố định 14/12): giá bán cố định = ROUND(giá vốn ĐVT × (1 + % lãi) / 500) × 500,
// làm tròn GẦN NHẤT 500 đ, điểm giữa làm tròn lên (half-up); KHÔNG nhân thuế GTGT (thay công thức cũ × (1 + thuế), làm tròn lên 1.000 đ) (đóng góp)
/** Làm tròn gần nhất bội 500 đ, điểm giữa làm tròn lên (506.250 → 506.500; 495.110 → 495.000; 495.330 → 495.500). */
export const tron500 = (v: number) => Math.floor(Math.round(v * 100) / 50000 + 0.5) * 500;
/** Giá bán cố định của một ĐVT: giá vốn ĐVT gốc × hệ số quy đổi × (1 + % lãi / 100), làm tròn gần nhất 500 đ. Không nhân thuế. */
export const giaCoDinh = (costBase: number, ratio: number, pct: number) => tron500((costBase * ratio * (100 + pct)) / 100);

export async function listMarkups(trx: Db, tenantId: string) {
  const r = await trx.selectFrom('item_classes').select(['kind', 'code', 'name', 'parent_code', 'is_active', 'sale_markup_pct'])
    .where('tenant_id', '=', tenantId).where('kind', 'in', [...LOAI]).orderBy('kind').orderBy('code').execute();
  return r.map((x) => ({ kind: x.kind as Loai, code: x.code, name: x.name, parentCode: x.parent_code, isActive: x.is_active, pct: x.sale_markup_pct === null ? null : toNumber(x.sale_markup_pct) }));
}

export async function saveMarkups(trx: Db, tenantId: string, actor: string, rows: { kind: Loai; code: string; pct: number | null }[]) {
  const before = new Map((await listMarkups(trx, tenantId)).map((x) => [`${x.kind}|${x.code}`, x.pct]));
  const thieu = rows.filter((x) => !before.has(`${x.kind}|${x.code}`));
  if (thieu.length) throw Errors.validation(`Không có trong cây nhóm hàng: ${thieu.slice(0, 5).map((x) => `${TEN_LOAI[x.kind]} ${x.code}`).join(', ')}`);
  let doi = 0;
  for (const x of rows) {
    if ((before.get(`${x.kind}|${x.code}`) ?? null) === x.pct) continue;
    await trx.updateTable('item_classes').set({ sale_markup_pct: x.pct === null ? null : String(x.pct) })
      .where('tenant_id', '=', tenantId).where('kind', '=', x.kind).where('code', '=', x.code).execute();
    doi++;
  }
  if (doi) await writeAudit(trx, { tenantId, actor, action: 'catalog.sale_markup', objectType: 'item_class', objectId: 'ty-le-lai',
    before: Object.fromEntries(rows.map((x) => [`${x.kind}:${x.code}`, before.get(`${x.kind}|${x.code}`) ?? null])), after: Object.fromEntries(rows.map((x) => [`${x.kind}:${x.code}`, x.pct])) });
  // [2026-12-12 11:30 PM Nguyễn Văn Thủy] GIABAN — đổi % lãi thì ghi lại bảng giá tự động (đóng góp)
  if (doi) await capNhatGiaTuDong(trx, tenantId, actor);
  return { changed: doi };
}

/** Giá vốn bình quân hiện tại theo ĐVT gốc: kỳ đã tính gần nhất của từng mã (mọi nhóm tính giá, kho thường) — giá trị tồn / số lượng tồn,
 *  không tồn thì bình quân đơn giá. sku có thì chỉ lấy một mã (form khai mặt hàng). */
export async function vonBinhQuan(trx: Db, tenantId: string, sku?: string) {
  const chiMa = sku ? sql`AND sku = ${sku}` : sql``;
  return new Map((await sql<{ sku: string; y: number; m: number; cost: string }>`
    WITH k AS (SELECT sku, max(year * 12 + month) AS p FROM inventory_costs WHERE tenant_id = ${tenantId} AND wh_type = '' AND unit_cost > 0 ${chiMa} GROUP BY sku)
    SELECT c.sku, max(c.year) AS y, max(c.month) AS m,
           (CASE WHEN sum(c.closing_qty) > 0 THEN sum(c.closing_value) / sum(c.closing_qty) ELSE avg(c.unit_cost) END)::text AS cost
      FROM inventory_costs c JOIN k ON k.sku = c.sku AND c.year * 12 + c.month = k.p
     WHERE c.tenant_id = ${tenantId} AND c.wh_type = '' AND c.unit_cost > 0
     GROUP BY c.sku`.execute(trx)).rows.map((x) => [x.sku, { cost: toNumber(x.cost), ky: `${String(x.m).padStart(2, '0')}/${x.y}` }]));
}

// [2026-12-14 11:50 AM Võ Hoàng] NGHIEM-THU — NT-DM-024: mã chưa có giá vốn bình quân (mặt hàng mới, chưa tính giá vốn kỳ nào) thì lấy giá mua NCC
// đang hiệu lực, quy về chưa thuế và về ĐVT gốc — cùng cách form khai mặt hàng gợi ý (useGoiYLai); có giá vốn kỳ đầu thì giá vốn thắng (đóng góp)
/** Giá mua NCC theo ĐVT gốc, chưa thuế: dòng đang hiệu lực hôm nay, có giá; ưu tiên dòng của NCC (không phải giá chung), ĐVT NCC giao mặc định,
 *  ngày hiệu lực mới nhất. Dòng gồm thuế chia (1 + thuế của dòng; dòng không khai thuế thì thuế đầu ra của mặt hàng). */
export async function giaMuaNcc(trx: Db, tenantId: string, skus?: string[]) {
  const chiMa = skus ? sql`AND s.sku IN (${sql.join(skus)})` : sql``;
  const r = await sql<{ sku: string; partner_code: string | null; price: string; inc: boolean; ratio: string; rate: string | null }>`
    SELECT DISTINCT ON (s.sku) s.sku, s.partner_code, s.price::text, s.price_includes_vat AS inc, u.ratio::text,
           COALESCE(ts.rate, tp.rate)::text AS rate
      FROM supplier_products s
      JOIN product_units u ON u.tenant_id = s.tenant_id AND u.sku = s.sku AND u.unit = s.unit
      JOIN products p ON p.tenant_id = s.tenant_id AND p.sku = s.sku
      LEFT JOIN tax_codes ts ON ts.tenant_id = s.tenant_id AND ts.code = NULLIF(s.tax_code, '')
      LEFT JOIN tax_codes tp ON tp.tenant_id = s.tenant_id AND tp.code = p.tax_out_code
     WHERE s.tenant_id = ${tenantId} AND s.is_active AND s.price IS NOT NULL AND s.price > 0
       AND (s.valid_from IS NULL OR s.valid_from <= current_date) AND (s.valid_to IS NULL OR s.valid_to >= current_date) ${chiMa}
     ORDER BY s.sku, (s.partner_code IS NULL), s.is_default_unit DESC, s.valid_from DESC NULLS LAST, s.updated_at DESC, s.id DESC`.execute(trx);
  return new Map(r.rows.map((x) => {
    const thue = toNumber(x.rate ?? '0');
    const gia = x.inc ? toNumber(x.price) / (1 + thue / 100) : toNumber(x.price);
    return [x.sku, { cost: gia / (toNumber(x.ratio) || 1), ncc: x.partner_code ?? 'giá chung' }];
  }));
}

/** Giá vốn dùng cho giá tự động: giá vốn bình quân kỳ gần nhất; chưa có thì giá mua NCC (giaMuaNcc). from = nguồn để hiện cho người dùng. */
export async function giaVonApGia(trx: Db, tenantId: string, skus?: string[]) {
  const von = await vonBinhQuan(trx, tenantId, skus?.length === 1 ? skus[0] : undefined);
  const out = new Map<string, { cost: number; ky: string; from: string }>();
  for (const [sku, v] of von) if (!skus || skus.includes(sku)) out.set(sku, { ...v, from: `giá vốn bình quân kỳ ${v.ky}` });
  const thieu = skus ? skus.filter((s) => !out.has(s)) : undefined;
  if (thieu && !thieu.length) return out;
  for (const [sku, m] of await giaMuaNcc(trx, tenantId, thieu)) if (!out.has(sku)) out.set(sku, { cost: m.cost, ky: '', from: `giá mua NCC ${m.ncc} (chưa tính giá vốn kỳ nào)` });
  return out;
}

export interface DongDeXuat {
  sku: string; name: string; unit: string; ratio: number; isDefault: boolean;
  /** Giá vốn bình quân của ĐVT này (đã nhân tỷ lệ quy đổi), kỳ lấy giá vốn MM/YYYY. */
  cost: number | null; costPeriod: string; /** Nguồn giá vốn: giá vốn bình quân kỳ … / giá mua NCC … (NT-DM-024). */ costFrom: string; pct: number | null; pctFrom: string; taxRate: number;
  suggested: number | null; price: number | null; companyPrice: number | null; preselect: boolean; reason: string;
}

// [2026-12-12 11:30 PM Nguyễn Văn Thủy] GIABAN — % lãi áp cho một mã: % khai trên mặt hàng, trống thì nhóm → nhãn → ngành (đóng góp)
type MaLai = { own_pct: string | null; group_code: string | null; brand_code: string | null; industry_code: string | null };
function layLai(pct: Map<string, { pct: number; name: string }>, x: MaLai): { pct: number; from: string } | undefined {
  if (x.own_pct !== null) return { pct: toNumber(x.own_pct), from: 'mặt hàng' };
  const y = ([['group', x.group_code], ['brand', x.brand_code], ['industry', x.industry_code]] as [Loai, string | null][])
    .map(([k, c]) => (c ? { k, c, v: pct.get(`${k}|${c}`) } : undefined)).find((z) => z?.v);
  return y ? { pct: y.v!.pct, from: `${TEN_LOAI[y.k]} ${y.v!.name || y.c}` } : undefined;
}

/** Xem trước giá đề xuất theo tỷ lệ lãi cho một bảng giá. Chỉ đọc. */
export async function previewMarkupPrices(trx: Db, tenantId: string, code: string): Promise<{ code: string; isCompany: boolean; rows: DongDeXuat[] }> {
  const list = await trx.selectFrom('price_lists').select(['code', 'is_company']).where('tenant_id', '=', tenantId).where('code', '=', code).executeTakeFirst();
  if (!list) throw Errors.notFound(`bảng giá ${code}`);
  const company = await trx.selectFrom('price_lists').select('code').where('tenant_id', '=', tenantId).where('is_company', '=', true).executeTakeFirst();
  const pct = new Map((await listMarkups(trx, tenantId)).filter((x) => x.pct !== null).map((x) => [`${x.kind}|${x.code}`, { pct: x.pct!, name: x.name }]));
  const thue = new Map((await trx.selectFrom('tax_codes').select(['code', 'rate']).where('tenant_id', '=', tenantId).execute()).map((x) => [x.code, toNumber(x.rate)]));
  const von = await giaVonApGia(trx, tenantId); // [2026-12-14 11:50 AM Võ Hoàng] NT-DM-024 — chưa có giá vốn thì giá mua NCC (đóng góp)
  const r = await sql<{ sku: string; name: string; own_pct: string | null; group_code: string | null; brand_code: string | null; industry_code: string | null; tax_out_code: string | null;
    unit: string; ratio: string; is_default: boolean; price: string | null; company_price: string | null }>`
    SELECT u.sku, p.name, p.sale_markup_pct::text AS own_pct, p.group_code, p.brand_code, p.industry_code, p.tax_out_code, u.unit, u.ratio::text, u.is_default, pp.price::text, cp.price::text AS company_price
      FROM product_units u
      JOIN products p ON p.tenant_id = u.tenant_id AND p.sku = u.sku AND p.is_active AND NOT p.no_sale
      LEFT JOIN product_prices pp ON pp.tenant_id = u.tenant_id AND pp.price_list_code = ${code} AND pp.sku = u.sku AND pp.unit = u.unit
      LEFT JOIN product_prices cp ON cp.tenant_id = u.tenant_id AND cp.price_list_code = ${company?.code ?? ''} AND cp.sku = u.sku AND cp.unit = u.unit
     WHERE u.tenant_id = ${tenantId}
     ORDER BY u.sku, u.ratio`.execute(trx);
  const rows = r.rows.map((x): DongDeXuat => {
    const lay = layLai(pct, x);
    const ratio = toNumber(x.ratio) || 1;
    const v = von.get(x.sku);
    const tax = x.tax_out_code ? (thue.get(x.tax_out_code) ?? (Number.isFinite(Number(x.tax_out_code)) ? Number(x.tax_out_code) : 0)) : 0;
    const cost = v ? Math.round(v.cost * ratio) : null;
    const price = x.price === null ? null : toNumber(x.price), companyPrice = x.company_price === null ? null : toNumber(x.company_price);
    const suggested = v && lay ? giaCoDinh(v.cost, ratio, lay.pct) : null; // [2026-12-14 06:00 PM Võ Hoàng] NT-DM-025 — không nhân thuế, tròn 500 đ (đóng góp)
    const reason = !lay ? 'Chưa khai tỷ lệ lãi cho mặt hàng / nhóm / nhãn / ngành của mã' : cost === null ? 'Chưa có giá vốn bình quân và chưa khai giá mua NCC'
      : price !== null ? 'Đã có giá cố định — chỉ ghi đè khi chọn' : !list.is_company && companyPrice !== null ? 'Đang lấy giá bảng giá công ty — chỉ ghi khi chọn' : '';
    return { sku: x.sku, name: x.name, unit: x.unit, ratio, isDefault: x.is_default, cost, costPeriod: v?.ky ?? '', costFrom: v?.from ?? '', pct: lay?.pct ?? null,
      pctFrom: lay?.from ?? '', taxRate: tax, suggested, price, companyPrice,
      preselect: suggested !== null && price === null && (list.is_company || companyPrice === null) && suggested !== price, reason };
  });
  return { code: list.code, isCompany: list.is_company, rows };
}

// [2026-12-11 10:00 PM Nguyễn Văn Thủy] GIABAN — lãi thực tế của một ngành / nhãn / nhóm để khai % có căn cứ: mỗi mã đang bán có giá công ty
// (ĐVT bán chính) và giá vốn → lãi thực = giá bán chưa thuế ÷ giá vốn − 1. Biểu đồ phân bố + danh sách mã lãi thấp nhất ở màn Tỷ lệ lãi (đóng góp)
export interface DongLaiThuc { sku: string; name: string; unit: string; cost: number | null; price: number | null; taxRate: number; markup: number | null }
export async function markupInsight(trx: Db, tenantId: string, kind: Loai, code: string) {
  const ds = await listMarkups(trx, tenantId);
  const node = ds.find((x) => x.kind === kind && x.code === code);
  if (!node) throw Errors.notFound(`${TEN_LOAI[kind]} ${code}`);
  // % đang áp cho cấp này: tự khai, không thì lấy cấp trên (nhóm → nhãn → ngành).
  const cha = (k: Loai, c: string | null) => (c ? ds.find((x) => x.kind === k && x.code === c) : undefined);
  const chuoi = [node, ...(kind === 'group' ? [cha('brand', node.parentCode)] : []), ...(kind !== 'industry' ? [cha('industry', kind === 'group' ? cha('brand', node.parentCode)?.parentCode ?? null : node.parentCode)] : [])];
  const ap = chuoi.find((x) => x && x.pct !== null);
  const company = await trx.selectFrom('price_lists').select('code').where('tenant_id', '=', tenantId).where('is_company', '=', true).executeTakeFirst();
  const thue = new Map((await trx.selectFrom('tax_codes').select(['code', 'rate']).where('tenant_id', '=', tenantId).execute()).map((x) => [x.code, toNumber(x.rate)]));
  const von = await vonBinhQuan(trx, tenantId);
  const cot = kind === 'group' ? sql.ref('p.group_code') : kind === 'brand' ? sql.ref('p.brand_code') : sql.ref('p.industry_code');
  const r = await sql<{ sku: string; name: string; unit: string; ratio: string; tax_out_code: string | null; price: string | null }>`
    SELECT p.sku, p.name, u.unit, u.ratio::text, p.tax_out_code, pp.price::text
      FROM products p
      JOIN product_units u ON u.tenant_id = p.tenant_id AND u.sku = p.sku AND u.is_default
      LEFT JOIN product_prices pp ON pp.tenant_id = p.tenant_id AND pp.price_list_code = ${company?.code ?? ''} AND pp.sku = p.sku AND pp.unit = u.unit
     WHERE p.tenant_id = ${tenantId} AND p.is_active AND NOT p.no_sale AND ${cot} = ${code}
     ORDER BY p.sku`.execute(trx);
  const rows = r.rows.map((x): DongLaiThuc => {
    const v = von.get(x.sku);
    const tax = x.tax_out_code ? (thue.get(x.tax_out_code) ?? 0) : 0;
    const cost = v ? Math.round(v.cost * (toNumber(x.ratio) || 1)) : null;
    const price = x.price === null ? null : toNumber(x.price);
    const markup = cost && price ? Math.round(((price / (1 + tax / 100)) / cost - 1) * 1000) / 10 : null;
    return { sku: x.sku, name: x.name, unit: x.unit, cost, price, taxRate: tax, markup };
  });
  return { kind, code, name: node.name, pct: node.pct, applied: ap ? { pct: ap.pct!, from: `${TEN_LOAI[ap.kind]} ${ap.name}` } : null, rows };
}

// [2026-12-12 11:30 PM Nguyễn Văn Thủy] GIABAN — BẢNG GIÁ TỰ ĐỘNG (0240, yêu cầu tester 12/12): phần mềm tự ghi giá = giá vốn bình quân × quy đổi ĐVT
// × (1 + % lãi) × (1 + thuế đầu ra), làm tròn lên 1.000 đ; % lãi của mặt hàng → nhóm → nhãn → ngành. Hàng chính không vào (luôn giá công ty).
// Mã chưa có giá vốn hoặc chưa khai % thì bỏ khỏi bảng (bán hàng lấy giá công ty). Không gõ tay ở bảng này. (đóng góp)
// [2026-12-14 11:50 AM Võ Hoàng] NGHIEM-THU — NT-DM-024 (kế toán chốt 14/12): hàng chính CŨNG vào bảng giá tự động — máy bán dùng khi mã chưa có giá
// công ty (khung nhìn 0245); mã chưa có giá vốn thì lấy giá mua NCC (giaVonApGia) — lưu mặt hàng mới là có ngay dòng giá tự động (đóng góp)
export const MA_BANG_TU_DONG = 'TU-DONG';

export async function bangGiaTuDong(trx: Db, tenantId: string): Promise<string> {
  const co = await trx.selectFrom('price_lists').select('code').where('tenant_id', '=', tenantId).where('is_auto', '=', true).executeTakeFirst();
  if (co) return co.code;
  await trx.insertInto('price_lists').values({ tenant_id: tenantId, code: MA_BANG_TU_DONG, name: 'Bảng giá tự động (theo tỷ lệ lãi)', is_auto: true,
    note: 'Giá bán cố định — phần mềm tự ghi: giá vốn × (1 + % lãi), làm tròn gần nhất 500 đ, không nhân thuế' }).onConflict((oc) => oc.columns(['tenant_id', 'code']).doNothing()).execute();
  const lai = await trx.selectFrom('price_lists').select(['code', 'is_auto']).where('tenant_id', '=', tenantId).where('code', '=', MA_BANG_TU_DONG).executeTakeFirst();
  if (!lai?.is_auto) throw Errors.conflict(`Mã bảng giá ${MA_BANG_TU_DONG} đang dùng cho bảng giá khác — đổi mã bảng giá đó để phần mềm tạo bảng giá tự động`);
  return lai.code;
}

// [2026-12-14 06:00 PM Võ Hoàng] NGHIEM-THU — NT-DM-025 (đặc tả giá bán cố định 14/12): (1) công thức giaCoDinh — không nhân thuế, tròn gần nhất 500 đ;
// (2) mã thiếu giá vốn / giá vốn 0 / thiếu % lãi / hệ số quy đổi không hợp lệ → GIỮ giá hợp lệ cũ + cảnh báo (trước đây xoá dòng); chỉ bỏ dòng khi mặt hàng
// ngừng theo dõi / không bán hoặc ĐVT đã gỡ; (3) lịch sử từng ô: giá cũ, giá mới, giá vốn, % lãi, thời điểm, trạng thái (nhật ký catalog.price_list.auto) (đóng góp)
export interface CanhBaoGia { sku: string; unit: string; reason: string; keptPrice: number | null }
export interface DoiGia { sku: string; unit: string; old: number | null; new: number; cost: number; pct: number; costFrom: string }

/** Ghi lại bảng giá tự động (bảng giá bán cố định); skus có thì chỉ các mã đó (lưu mặt hàng), không thì toàn bộ. Chạy lại bao nhiêu lần cũng ra cùng kết quả. */
export async function capNhatGiaTuDong(trx: Db, tenantId: string, actor: string, skus?: string[]) {
  if (skus && !skus.length) return { code: '', saved: 0, removed: 0, warnings: [] as CanhBaoGia[] };
  const code = await bangGiaTuDong(trx, tenantId);
  const pct = new Map((await listMarkups(trx, tenantId)).filter((x) => x.pct !== null).map((x) => [`${x.kind}|${x.code}`, { pct: x.pct!, name: x.name }]));
  const von = await giaVonApGia(trx, tenantId, skus);
  const chiMa = (cot: string) => (skus ? sql`AND ${sql.ref(cot)} IN (${sql.join(skus)})` : sql``);
  const r = await sql<MaLai & { sku: string; unit: string; ratio: string }>`
    SELECT u.sku, p.sale_markup_pct::text AS own_pct, p.group_code, p.brand_code, p.industry_code, u.unit, u.ratio::text
      FROM product_units u
      JOIN products p ON p.tenant_id = u.tenant_id AND p.sku = u.sku AND p.is_active AND NOT p.no_sale
     WHERE u.tenant_id = ${tenantId} ${chiMa('u.sku')}`.execute(trx);
  const cu = new Map((await sql<{ sku: string; unit: string; price: string | null }>`
    SELECT sku, unit, price::text FROM product_prices WHERE tenant_id = ${tenantId} AND price_list_code = ${code} ${chiMa('sku')}`.execute(trx)).rows
    .map((x) => [`${x.sku}|${x.unit}`, x.price === null ? null : toNumber(x.price)]));
  const conBan = new Set<string>();
  const doi: DoiGia[] = [];
  const warnings: CanhBaoGia[] = [];
  for (const x of r.rows) {
    const k = `${x.sku}|${x.unit}`;
    conBan.add(k);
    const lay = layLai(pct, x), v = von.get(x.sku), ratio = toNumber(x.ratio);
    const reason = !v ? 'Thiếu giá vốn (chưa tính giá vốn kỳ nào, chưa khai giá mua NCC)' : !(v.cost > 0) ? 'Giá vốn bằng 0'
      : !lay ? 'Chưa khai tỷ lệ lãi yêu cầu (mặt hàng / nhóm / nhãn / ngành)' : lay.pct < 0 ? 'Tỷ lệ lãi âm' : !(ratio > 0) ? 'Hệ số quy đổi ĐVT không hợp lệ' : '';
    if (reason) { warnings.push({ sku: x.sku, unit: x.unit, reason, keptPrice: cu.get(k) ?? null }); continue; }
    const gia = giaCoDinh(v!.cost, ratio, lay!.pct);
    if (cu.get(k) !== gia) doi.push({ sku: x.sku, unit: x.unit, old: cu.get(k) ?? null, new: gia, cost: Math.round(v!.cost * ratio), pct: lay!.pct, costFrom: v!.from });
  }
  const now = new Date();
  for (const d of doi) {
    await trx.insertInto('product_prices').values({ tenant_id: tenantId, price_list_code: code, sku: d.sku, unit: d.unit, price: String(d.new), updated_at: now })
      .onConflict((oc) => oc.columns(['tenant_id', 'price_list_code', 'sku', 'unit']).doUpdateSet({ price: String(d.new), updated_at: now })).execute();
  }
  // Bỏ dòng chỉ khi mặt hàng ngừng theo dõi / không bán, hoặc ĐVT đã gỡ — thiếu giá vốn / % lãi thì giữ giá cũ (cảnh báo).
  const bo = [...cu.keys()].filter((k) => !conBan.has(k));
  for (const k of bo) {
    const [sku, unit] = k.split('|') as [string, string];
    await trx.deleteFrom('product_prices').where('tenant_id', '=', tenantId).where('price_list_code', '=', code).where('sku', '=', sku).where('unit', '=', unit).execute();
  }
  await addTombstones(trx, tenantId, 'price', bo.map((k) => `${code}|${k}`));
  if (doi.length || bo.length) {
    await trx.updateTable('price_lists').set({ updated_at: now }).where('tenant_id', '=', tenantId).where('code', '=', code).execute();
    await writeAudit(trx, { tenantId, actor, action: 'catalog.price_list.auto', objectType: 'price_list', objectId: code,
      before: { prices: doi.slice(0, 2000).map((d) => ({ sku: d.sku, unit: d.unit, price: d.old })) },
      after: { status: warnings.length ? 'ghi-mot-phan' : 'thanh-cong', saved: doi.length, removed: bo.length, skus: skus?.slice(0, 50) ?? 'all',
        changes: doi.slice(0, 2000), removedRows: bo.slice(0, 500), warnings: warnings.slice(0, 500) } });
  }
  return { code, saved: doi.length, removed: bo.length, warnings };
}
