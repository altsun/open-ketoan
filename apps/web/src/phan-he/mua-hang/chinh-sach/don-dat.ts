// [2026-12-16 Nguyễn Văn Thủy] CSTM — khai chính sách một lần, phía sau tự chạy: từ chính sách lập thẳng ĐƠN ĐẶT HÀNG điền sẵn (đóng góp)
//   - Khai trương (CS12): quyền lợi có mã hàng → dòng hàng tặng 0đ; quyền lợi chỉ ghi chữ → ghi vào ghi chú đơn; ngày giao = trước ngày khai trương 2 ngày.
//   - Mua X tặng Y: dòng hàng mua theo mức mua (giá NCC tự lấy), phiếu tự thêm hàng tặng.
//   - Chính sách khác áp trên đơn: mở đơn đúng NCC, đúng hợp đồng.
//   Đơn lập từ đây mang mã chính sách (dòng: program, phiếu: ghi chú) → màn Theo dõi tự biết đã đặt / đã nhận hàng.
import { csOf, giftItemsOf, priceFor, scopeBranches, type PDoc, type Policy, type ProductUnit, type SupplierProduct } from '@bizcity/mua-hang-domain';
import { purchaseApi, today, type StoredDoc } from '../du-lieu';
import { docStatusOf } from './trang-thai';

export interface QuyenLoi { name: string; promised?: string; sku?: string; qty?: number; unit?: string; kt?: string }
export interface KhaiTruong { branch: string; date: string; note?: string }
type R = Record<string, unknown>;
export const quyenLoiCua = (p: Policy) => ((p.rule as R).items ?? []) as QuyenLoi[];
export const lichKhaiTruong = (p: Policy) => (((p.rule as R).openings ?? []) as KhaiTruong[]).filter((o) => o.branch && o.date);

const AP_TREN_DON: Policy['kind'][] = ['promo_gift', 'trade_discount', 'item_discount', 'qty_tier'];
/** Chính sách này có ý nghĩa khi lập đơn đặt hàng (đã duyệt, còn dùng). */
export const taoDonDuoc = (p: Policy) => Boolean(p.scope.partnerCode) && docStatusOf(p) === 'approved' && p.isActive && (!p.validTo || p.validTo >= today())
  && (AP_TREN_DON.includes(p.kind) || (p.kind === 'trade_support' && ['CS12', 'CS13', 'CS16', 'CS17'].includes(csOf(p))));

/** Đường mở đơn đặt hàng mới điền sẵn từ chính sách (ChungTuPage đọc ?cs). */
export const duongTaoDon = (p: Policy, branch = '') => `/mua-hang/tong-hop?${new URLSearchParams({ moi: 'order', ncc: p.scope.partnerCode ?? '', cs: p.id, ...(p.scope.contractCode ? { hd: p.scope.contractCode } : {}), ...(branch ? { cn: branch } : {}) })}`;

const truNgay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
const vi = (d: string) => d.split('-').reverse().join('/');

/** Phần điền sẵn của đơn đặt hàng theo chính sách. */
export async function donTuChinhSach(p: Policy, branch = ''): Promise<Partial<PDoc>> {
  const ngay = today(); const t = Date.now();
  const opening = csOf(p) === 'CS12';
  const muc: { sku: string; qty: number; unit: string; gift: boolean }[] = opening ? quyenLoiCua(p).filter((x) => x.sku).map((x) => ({ sku: x.sku!, qty: Number(x.qty) || 1, unit: x.unit ?? '', gift: true }))
    : p.kind === 'promo_gift' ? giftItemsOf(p).filter((x) => x.sku).slice(0, 50).map((x) => ({ sku: x.sku, qty: x.buyQty || 1, unit: x.buyUnit, gift: false }))
      : p.kind === 'item_discount' ? (((p.rule as R).items ?? []) as { sku: string; unit?: string; minQty?: number }[]).filter((x) => x.sku && x.minQty).slice(0, 50).map((x) => ({ sku: x.sku, qty: x.minQty!, unit: x.unit ?? '', gift: false })) : [];
  const skus = [...new Set(muc.map((m) => m.sku))];
  const sp = skus.length ? await purchaseApi.lookupProducts(skus) : [];
  let rows: SupplierProduct[] = []; let units: Record<string, ProductUnit[]> = {};
  // nuot-loi: chưa có bảng giá NCC → đơn giá để trống, người lập nhập
  if (muc.some((m) => !m.gift)) try { const g = await purchaseApi.supplierProducts({ partnerCode: p.scope.partnerCode, withGeneral: true }); rows = g.rows; units = g.units; } catch { rows = []; }
  const lines = muc.map((m, i) => {
    const h = sp.find((x) => x.sku === m.sku); const unit = m.unit || h?.unit || '';
    const g = m.gift ? undefined : priceFor(rows, { date: ngay, partnerCode: p.scope.partnerCode, sku: m.sku, unit, contractCode: p.scope.contractCode }, units[m.sku] ?? []);
    return { lineKey: `cs-${t}-${i + 1}`, sku: m.sku, name: h?.name ?? '', unit, qty: m.qty, price: g && !g.row.priceIncludesVat ? g.price : 0, taxCode: h?.taxInCode ?? '', brandCode: h?.brandCode ?? undefined,
      lineType: m.gift ? 'gift_consumer' : 'buy', ...(m.gift ? { program: p.code } : {}) };
  }) as PDoc['lines'];
  const lich = lichKhaiTruong(p).filter((x) => !branch || x.branch === branch).sort((a, b) => a.date.localeCompare(b.date));
  const o = opening ? lich.find((x) => x.date >= ngay) ?? lich[lich.length - 1] : undefined;
  const chu = opening ? quyenLoiCua(p).filter((x) => !x.sku && x.name).map((x) => `${x.name}${x.promised ? ` (${x.promised})` : ''}`).join('; ') : '';
  const cn = branch || o?.branch || scopeBranches(p.scope)[0];
  const giao = o ? truNgay(o.date, 2) : '';
  return {
    lines, ...(cn ? { branchCode: cn } : {}), ...(p.scope.contractCode ? { contractCode: p.scope.contractCode } : {}),
    ...(opening && lines.length ? { invoicePlan: { mode: 'none' as const } } : {}), // hàng tặng không hoá đơn; phiếu nhập lập từ đơn lấy theo, có hoá đơn thì đổi ở ô Hoá đơn
    ...(giao ? { deliveryDate: giao < ngay ? ngay : giao } : {}),
    note: `${opening ? `Hàng NCC tặng khai trương${o ? ` ngày ${vi(o.date)}` : ''}` : p.name} — chính sách ${p.code}${chu ? `. NCC hỗ trợ thêm: ${chu}` : ''}`.slice(0, 500),
  };
}

/** Đơn đặt đã lập từ chính sách (cho một chi nhánh) + đã nhận hàng chưa (phiếu nhập đã ghi sổ lập từ đơn đó). */
export function donCuaChinhSach(p: Policy, docs: StoredDoc[], branch = ''): { don: StoredDoc; daNhan: boolean; skuNhan: Set<string> }[] {
  return docs.filter((d) => d.kind === 'order' && d.status !== 'cancelled' && d.partnerCode === p.scope.partnerCode && (!branch || d.branchCode === branch)
    && (d.lines.some((l) => l.program === p.code) || (d.note ?? '').includes(`chính sách ${p.code}`)))
    .map((don) => {
      const nhap = docs.filter((d) => d.kind === 'receipt' && d.status === 'approved' && (d.refIds ?? []).includes(don.id));
      return { don, daNhan: nhap.length > 0, skuNhan: new Set(nhap.flatMap((d) => d.lines.map((l) => l.sku))) };
    });
}
