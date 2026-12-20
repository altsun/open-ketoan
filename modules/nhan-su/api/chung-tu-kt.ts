/**
 * Chứng từ khấu trừ thuế TNCN (PHASE-044 G16, NT-NS-008, NSU11 thẻ Chứng từ khấu trừ): lập từ bảng lương / đợt thưởng đã ghi sổ của một người
 * trong một năm × khoảng tháng, cấp số liên tục theo ký hiệu ở cài đặt, lưu ảnh chụp (tổ chức trả thu nhập tạm lấy ở cài đặt — module chưa đọc
 * được hồ sơ sổ, obs-0007); huỷ có lý do giữ số; lập thay thế ghi số bị thay. Bảng sửa sau khi cấp: không chặn, danh sách đánh dấu lệch.
 * Chưa ký số / gửi cơ quan thuế (BLOCKED). Cấp cho cả đơn vị: cần quyền mọi chi nhánh.
 */
// [2026-12-18 08:44 AM khanhtd] PHASE-044 — G16 / NT-NS-008: lập, huỷ, danh sách chứng từ khấu trừ (đóng góp)
import { Errors, type ActionContext } from '@bizcity/module-sdk';
import { settingText } from './cai-dat.js';
import { certChanged, certFigures, certNo, certRange, monthsOverlap } from './domain/chung-tu-kt.js';
import { oneBlock, vnToday } from './service.js';
import { getEmployee } from './store.js';
import { activeCertsOf, cancelCert, getCert, insertCert, listCerts, nextCertNumber, replacedBy, type CertRow, type CertSnapshot } from './store-ct.js';
import { taxRows } from './store-qt.js';
import type { Tx } from './store.js';

function assertAllBranches(ctx: ActionContext) {
  if (ctx.branchScope) throw Errors.forbidden('Chứng từ khấu trừ thuế TNCN cấp cho cả đơn vị — cần quyền với mọi chi nhánh');
}

/** Số liệu hiện tại của một người trong khoảng tháng (mọi chi nhánh). */
async function figuresNow(tx: Tx, employeeId: string, year: number, from: number, to: number) {
  const r = certRange(year, from, to);
  return certFigures((await taxRows(tx, r.from, r.to, null)).filter((x) => x.employeeId === employeeId));
}

const toCert = (r: CertRow, changed: string[] | null) => ({
  id: r.id, employeeId: r.employee_id, year: r.year, fromMonth: r.from_month, toMonth: r.to_month, symbol: r.symbol, number: r.number, no: certNo(r.number),
  issueDate: r.issue_date, snapshot: r.snapshot, status: r.status, replacesId: r.replaces_id, replacesNo: r.replaces_no === null ? null : certNo(r.replaces_no),
  cancelledReason: r.cancelled_reason, cancelledAt: r.cancelled_at, createdBy: r.created_by, createdAt: r.created_at, version: r.row_version,
  changed, stale: !!changed && changed.length > 0,
});

export async function dsChungTu(ctx: ActionContext, i: { year?: number }) {
  assertAllBranches(ctx);
  const year = i.year ?? Number(vnToday().slice(0, 4));
  return ctx.data.module(async (tx) => {
    const rows = await listCerts(tx, year);
    const items = [];
    for (const r of rows) {
      const changed = r.status === 'active' ? certChanged(r.snapshot.figures, (await figuresNow(tx, r.employee_id, r.year, r.from_month, r.to_month)).figures) : null;
      items.push(toCert(r, changed));
    }
    return { year, items, stale: items.filter((c) => c.stale).length };
  });
}

async function payer(ctx: ActionContext) {
  const symbol = await settingText(ctx, 'pitCertSymbol');
  const name = await settingText(ctx, 'payerName');
  const taxCode = await settingText(ctx, 'payerTaxCode');
  const address = (await settingText(ctx, 'payerAddress')) ?? '';
  if (!symbol || !name || !taxCode) {
    throw oneBlock('symbol', 'NS_CT_SETUP', 'Chưa khai ký hiệu chứng từ khấu trừ, tên hoặc MST tổ chức trả thu nhập ở NSU09 Cài đặt nhân sự – lương');
  }
  return { symbol, payer: { name, taxCode, address } };
}

type LapIn = { employeeId: string; year: number; fromMonth: number; toMonth: number; replacesId?: string };

export async function lapChungTu(ctx: ActionContext, i: LapIn) {
  assertAllBranches(ctx);
  if (i.fromMonth > i.toMonth) throw oneBlock('toMonth', 'VALIDATION_ERROR', 'Tháng cuối phải từ tháng đầu trở đi');
  const setup = await payer(ctx);
  const id = await ctx.data.module(async (tx) => {
    const e = await getEmployee(tx, i.employeeId, true); // khoá hồ sơ: hai người lập cùng lúc cho một người thì lần sau thấy chứng từ lần trước
    if (!e) throw Errors.notFound(`nhân viên ${i.employeeId}`);
    if (i.replacesId) {
      const old = await getCert(tx, i.replacesId);
      if (!old || old.employee_id !== i.employeeId || old.status !== 'cancelled' || (await replacedBy(tx, old.id))) {
        throw oneBlock('replacesId', 'NS_CT_REPLACE', 'Chỉ lập thay thế cho chứng từ đã huỷ của cùng người, chưa có chứng từ thay thế');
      }
    }
    const clash = (await activeCertsOf(tx, i.employeeId, i.year)).find((c) => monthsOverlap({ from: c.from_month, to: c.to_month }, { from: i.fromMonth, to: i.toMonth }));
    if (clash) {
      throw oneBlock('fromMonth', 'NS_CT_OVERLAP', `${e.code} đã có chứng từ ${clash.symbol} số ${certNo(clash.number)} còn hiệu lực cho tháng ${clash.from_month}–${clash.to_month}/${i.year} — huỷ chứng từ đó rồi lập thay thế`);
    }
    const { figures, sources } = await figuresNow(tx, i.employeeId, i.year, i.fromMonth, i.toMonth);
    if (!sources.length) throw oneBlock('fromMonth', 'NS_CT_NO_INCOME', `${e.code} không có bảng lương / đợt thưởng đã ghi sổ trong tháng ${i.fromMonth}–${i.toMonth}/${i.year}`);
    const snapshot: CertSnapshot = {
      payer: setup.payer,
      employee: { code: e.code, name: e.full_name, taxCode: e.personal_tax_code, idNumber: e.id_number, resident: e.tax_resident },
      figures, sources,
    };
    try {
      const number = await nextCertNumber(tx, setup.symbol);
      return await insertCert(tx, ctx.tenant.id, {
        employeeId: i.employeeId, year: i.year, fromMonth: i.fromMonth, toMonth: i.toMonth, symbol: setup.symbol, number, issueDate: vnToday(), snapshot,
        replacesId: i.replacesId ?? null,
      }, ctx.actor.id);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') throw Errors.conflict('Người khác vừa cấp số chứng từ này — lập lại', { cause: err });
      throw err;
    }
  });
  return ctx.data.module(async (tx) => toCert((await getCert(tx, id))!, []));
}

export async function huyChungTu(ctx: ActionContext, i: { id: string; version: number; reason: string }) {
  assertAllBranches(ctx);
  const reason = i.reason.trim();
  if (!reason) throw oneBlock('reason', 'VALIDATION_ERROR', 'Ghi lý do huỷ chứng từ');
  return ctx.data.module(async (tx) => {
    const c = await getCert(tx, i.id, true);
    if (!c) throw Errors.notFound(`chứng từ khấu trừ ${i.id}`);
    if (c.status === 'cancelled') throw oneBlock('id', 'NS_CT_CANCELLED', `Chứng từ số ${certNo(c.number)} đã huỷ`);
    if (!(await cancelCert(tx, i.id, i.version, reason, ctx.actor.id))) throw Errors.conflict('Chứng từ vừa được người khác sửa — tải lại');
    return toCert((await getCert(tx, i.id))!, null);
  });
}
