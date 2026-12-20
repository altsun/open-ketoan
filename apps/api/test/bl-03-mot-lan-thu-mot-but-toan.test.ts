// [2026-12-20 09:35 PM Johnny Chu - Chu Hoàng Anh] BL-03 — ca tái hiện D10: cùng một lần thu đến từ phiếu bán (sale.payments) và phiếu thu (customer_payment)
/**
 * BL-03 · D10 (L1-C12). Ba ca `it.fails` là LỖI ĐANG MỞ: cùng một lần thu 400.000 ghi tiền hai lần. Chưa sửa vì sửa chạm cửa nạp, cần chữ chốt
 * (docs/dac-ta-nghiep-vu/van-hanh-chuoi/BL-03-DE-XUAT.md). Sửa xong thì đổi `it.fails` thành `it`.
 * Các ca `it` là đối chứng: máy đo đọc đúng sổ, và hai lần thu thật trên cùng một bill, cùng số tiền, vẫn phải được nhận.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb } from '../src/db/client.js';
import { call, saleDoc, setupTenant, type TestCtx } from './helpers.js';

let ctx: TestCtx;
beforeAll(async () => { ctx = await setupTenant(); });
afterAll(async () => { await ctx.app.close(); await closeDb(); });

const AMOUNT = 400_000;
const partner = { code: '0900000400', name: 'Khách giả lập D10' };

const sale = (key: string, total: number, paid: number, ref: string) => saleDoc({
  docKey: key, docNo: key, partner, invoice: undefined,
  lines: [{ lineKey: 'l1', sku: 'BL03', name: 'Hàng giả lập', unit: 'Cái', qty: 1, amountBeforeTax: total, taxCode: 'R00', taxAmount: 0 }],
  payments: paid ? [{ methodCode: 'TM', amount: paid, reference: ref }] : [],
  totals: { beforeTax: total, tax: 0, total },
});
const receipt = (key: string, saleKey: string, ref: string) => ({
  docType: 'customer_payment', docKey: key, docNo: ref, branchCode: 'CN01', docDate: '2026-10-05', partner, methodCode: 'TM',
  lines: [{ lineKey: 'l1', amount: AMOUNT, invoiceDocKey: saleKey }], totals: { total: AMOUNT },
});

const send = (doc: unknown) => call(ctx, 'POST', '/api/v1/documents', doc);
const posted = async (doc: unknown) => {
  const r = await send(doc);
  expect(r.body.data?.status, JSON.stringify(r.body)).toBe('posted');
};

/** Tiền mặt ròng (Nợ − Có nhóm 111) trên sổ của các chứng từ nêu theo docKey. Chứng từ không được nhận / đang chờ thì góp 0. */
async function cashFor(...keys: string[]): Promise<number> {
  let total = 0;
  for (const key of keys) {
    const list = await call(ctx, 'GET', `/api/v1/documents?search=${encodeURIComponent(key)}`);
    const found = list.body.data.find((d: any) => d.docKey === key);
    if (!found) continue;
    const one = await call(ctx, 'GET', `/api/v1/documents/${found.id}`);
    expect(one.status, JSON.stringify(one.body)).toBe(200);
    for (const e of one.body.data.entries.filter((x: any) => x.status === 'posted' && !x.isReversal)) {
      for (const l of e.lines) if (String(l.accountCode).startsWith('111')) total += Number(l.debit) - Number(l.credit);
    }
  }
  return total;
}

describe('BL-03 — đối chứng', () => {
  it('phiếu bán thu ngay 400.000 ghi tiền đúng một lần (máy đo đọc đúng sổ)', async () => {
    await posted(sale('C0-SALE', AMOUNT, AMOUNT, 'TXN-C0'));
    expect(await cashFor('C0-SALE')).toBe(AMOUNT);
  });

  it('hai lần trả hợp lệ cùng 400.000 cho một bill 1.000.000 đều được nhận', async () => {
    await posted(sale('C1-SALE', 1_000_000, 0, ''));
    await posted(receipt('C1-R1', 'C1-SALE', 'TXN-C1-A'));
    await posted(receipt('C1-R2', 'C1-SALE', 'TXN-C1-B'));
    expect(await cashFor('C1-SALE', 'C1-R1', 'C1-R2')).toBe(2 * AMOUNT);
  });

  it('trả 400.000 lúc bán rồi trả tiếp 400.000 khác (mã giao dịch khác) đều được nhận', async () => {
    await posted(sale('C2-SALE', 1_000_000, AMOUNT, 'TXN-C2-A'));
    await posted(receipt('C2-R', 'C2-SALE', 'TXN-C2-B'));
    expect(await cashFor('C2-SALE', 'C2-R')).toBe(2 * AMOUNT);
  });
});

describe('BL-03 — D10: cùng một lần thu đến từ hai cửa (đang lỗi)', () => {
  it.fails('phiếu bán rồi phiếu thu cùng mã giao dịch: tiền chỉ ghi một lần', async () => {
    await send(sale('D10a-SALE', AMOUNT, AMOUNT, 'TXN-D10A'));
    await send(receipt('D10a-R', 'D10a-SALE', 'TXN-D10A'));
    expect(await cashFor('D10a-SALE', 'D10a-R')).toBe(AMOUNT);
  });

  it.fails('thứ tự ngược (phiếu thu đến trước): tiền chỉ ghi một lần', async () => {
    await send(receipt('D10b-R', 'D10b-SALE', 'TXN-D10B'));
    await send(sale('D10b-SALE', AMOUNT, AMOUNT, 'TXN-D10B'));
    expect(await cashFor('D10b-SALE', 'D10b-R')).toBe(AMOUNT);
  });

  it.fails('hai cửa gửi đồng thời: tiền chỉ ghi một lần', async () => {
    await Promise.all([send(sale('D10c-SALE', AMOUNT, AMOUNT, 'TXN-D10C')), send(receipt('D10c-R', 'D10c-SALE', 'TXN-D10C'))]);
    expect(await cashFor('D10c-SALE', 'D10c-R')).toBe(AMOUNT);
  });
});
