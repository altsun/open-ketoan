// @bizcity-layer K kernel/posting
// [2026-12-20 11:56 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-21: phía công ty của tiền thu / hoàn qua tài khoản công ty (QR, thẻ), chữ chốt 26
/**
 * Khách trả QR / thẻ vào tài khoản CÔNG TY: cửa hàng ghi Nợ 13681 (nơi nhận) / Có 1311; từ ngày chính sách đơn vị công nợ là `mapping`,
 * nơi nhận ghi phía của mình trong CÙNG chứng từ, theo từng bill:
 *   Thu : Nợ tiền đang chuyển (cash_in_transit) / Có phải trả nội bộ (đối tượng = cửa hàng)
 *   Hoàn: Nợ phải trả nội bộ (cửa hàng) / Có tiền đang chuyển
 * Tiền về ngân hàng: nơi nhận lập phiếu chuyển tiền trong chi nhánh, Nợ 112 / Có tiền đang chuyển.
 *
 * Nơi nhận = "Đối tượng nhận hộ" của hình thức thanh toán (DM05, thuộc bản chính sách theo ngày chứng từ), mã CN-<chi nhánh> / DV-<đơn vị>.
 * Đối tượng nội bộ không chỉ ra chi nhánh (NC600000) → không ghi một phía: lỗi định khoản, sửa DM05 rồi định khoản lại.
 * Trước ngày `mapping`: không tra gì thêm, bút toán y như trước.
 */
import { sql } from 'kysely';
import type { IngestDocument } from '@ketoan/contracts';
import type { Db } from '@bizcity/platform/db/client';
import { Errors } from '@bizcity/platform/core/errors';
import { partnerRepository } from '@ketoan/legacy/masterdata/partner.repository';
import type { PostingConfig } from '../posting-config/posting-config.repository.js';
import type { AccountResolver } from './account-resolver.js';
import { EntryBuilder } from './entry-builder.js';
import { internalUnitPolicy } from './internal-unit.js';
import type { PostingPart } from './rules/stock.rule.js';

export interface MoneyHolder {
  branchId: string;
  branchCode: string;
  /** Đối tượng đại diện nơi nhận, gắn vào phải thu nội bộ của cửa hàng. */
  partnerId: string;
  /** Chi nhánh lập phiếu chính là nơi nhận: ghi thẳng tiền đang chuyển, không ghi nội bộ với chính mình. */
  own: boolean;
  shopCode: string;
  shopPartnerId: string;
}

declare module './rules/sale.rule.js' {
  interface RuleContext {
    /** Hình thức thanh toán có nơi nhận tiền là một chi nhánh (S048-21); trống khi chính sách chưa phải `mapping`. */
    holders?: Map<string, MoneyHolder>;
  }
}

function methodsOf(doc: IngestDocument): string[] {
  if (doc.docType === 'sale' || doc.docType === 'sale_return') return doc.payments.map((p) => p.methodCode);
  return doc.docType === 'customer_payment' ? [doc.methodCode] : [];
}

/** Đối tượng CN-<mã>: đọc trước, chỉ thêm khi chưa có — upsert sẽ khoá dòng của công ty và bắt mọi cửa hàng ghi sổ lần lượt. */
async function branchPartner(trx: Db, tenantId: string, b: { code: string; name: string }): Promise<string> {
  const row = await trx.selectFrom('partners').select('id').where('tenant_id', '=', tenantId).where('code', '=', `CN-${b.code}`).executeTakeFirst();
  return row ? String(row.id) : partnerRepository.upsert(trx, tenantId, { code: `CN-${b.code}`, name: b.name || `Chi nhánh ${b.code}` }, 'internal');
}

export async function loadMoneyHolders(trx: Db, tenantId: string, doc: IngestDocument, branchId: string, cfg: PostingConfig): Promise<Map<string, MoneyHolder> | undefined> {
  const receivable = cfg.defaults.get('internal_receivable');
  const used = [...new Set(methodsOf(doc))].map((c) => cfg.paymentMethods.get(c)).filter((m) => m?.partner_code && receivable && m.account_code.startsWith(receivable));
  if (!used.length) return undefined;
  if ((await internalUnitPolicy(trx, tenantId, doc.docDate.slice(0, 10))).policy !== 'mapping') return undefined;
  const codes = [...new Set(used.map((m) => m!.partner_code!))];
  const found = (await sql<{ pcode: string; pid: string; id: string | null; code: string | null }>`
    SELECT p.code AS pcode, p.id::text AS pid, b.id::text AS id, b.code
      FROM partners p LEFT JOIN branches b ON b.tenant_id = p.tenant_id AND left(p.code, 3) IN ('CN-', 'DV-') AND b.code = substr(p.code, 4)
     WHERE p.tenant_id = ${tenantId} AND p.kind = 'internal' AND p.code = ANY(${codes}::text[])`.execute(trx)).rows;
  if (!found.length) return undefined; // người nhận hộ là bên ngoài (hãng voucher…): chỉ có phía cửa hàng
  const bad = found.filter((f) => !f.id).map((f) => f.pcode);
  if (bad.length) {
    const ds = used.filter((m) => bad.includes(m!.partner_code!)).map((m) => `${m!.code} (${m!.partner_code})`).join(', ');
    throw Errors.posting(`Chưa biết chi nhánh nào nhận tiền của hình thức ${ds}. Ở Hình thức thanh toán (DM05), chọn Đối tượng nhận hộ là CN-<mã chi nhánh giữ tài khoản ngân hàng> rồi định khoản lại.`, { code: 'COMPANY_RECEIPT_BRANCH_MISSING', partners: bad });
  }
  const shop = await trx.selectFrom('branches').select(['id', 'code', 'name']).where('tenant_id', '=', tenantId).where('id', '=', branchId).executeTakeFirstOrThrow();
  const shopPartnerId = await branchPartner(trx, tenantId, shop);
  const by = new Map(found.map((f) => [f.pcode, f]));
  const out = new Map<string, MoneyHolder>();
  for (const m of used) {
    const f = by.get(m!.partner_code!);
    if (f) out.set(m!.code, { branchId: f.id!, branchCode: f.code!, partnerId: f.pid, own: f.id === String(branchId), shopCode: shop.code, shopPartnerId });
  }
  return out;
}

const transit = (r: AccountResolver) => r.defaultAccount('cash_in_transit', 'tài khoản tiền đang chuyển');

/** Tài khoản tiền phía cửa hàng: nơi nhận là chính mình thì tiền đang chuyển, không thì tài khoản của hình thức. */
export function shopMoneyAccount(r: AccountResolver, h: MoneyHolder | undefined, account: string): string {
  return h?.own ? transit(r) : account;
}

/** Bút toán phía nơi nhận tiền; trống khi không có nơi nhận hoặc nơi nhận là chính chi nhánh lập phiếu. */
export function companySide(r: AccountResolver, h: MoneyHolder | undefined, amount: number, direction: 'in' | 'out', head: Pick<PostingPart, 'docNo' | 'reasonCode' | 'noInvoice' | 'docType'> = {}): PostingPart[] {
  if (!h || h.own || !amount) return [];
  const money = transit(r);
  const payable = r.defaultAccount('internal_payable', 'tài khoản phải trả nội bộ');
  const description = direction === 'in' ? `Nhận tiền khách của ${h.shopCode}` : `Hoàn tiền khách của ${h.shopCode}`;
  const b = new EntryBuilder().add(direction === 'in'
    ? { part: 'payment', debitAccount: money, creditAccount: payable, amount, debitPartnerId: h.shopPartnerId, creditPartnerId: h.shopPartnerId, description }
    : { part: 'payment', debitAccount: payable, creditAccount: money, amount, debitPartnerId: h.shopPartnerId, creditPartnerId: h.shopPartnerId, description });
  return [{ ...head, branchId: h.branchId, description, lines: b.toLines() }];
}
