/**
 * Duyệt, khoá và ghi sổ bảng lương (PHASE-044 B4, S044-6).
 *
 * Luồng: draft —gửi duyệt→ submitted —duyệt (1 hoặc 2 cấp)→ approved —ghi sổ→ posted —(chi đủ, B5)→ paid.
 *        submitted / approved —trả lại→ draft;  posted —bỏ ghi sổ→ draft (huỷ chứng từ trong sổ: đảo bút toán).
 * - Phân tách nhiệm vụ (D044-7, 00 §8.1): người tính lại lần cuối và người gửi duyệt không được duyệt; 2 cấp thì hai người duyệt khác nhau.
 * - Bảng đã gửi duyệt bị khoá: muốn sửa phải trả lại về nháp. Bảng đã ghi sổ chỉ sửa được bằng bỏ ghi sổ (khi chưa chi lương), tính lại,
 *   duyệt lại, ghi sổ lại — cùng docKey, phiên bản tăng (Kernel ghi phiên bản mới sau chứng từ đã huỷ).
 * - Ghi sổ: dựng chứng từ payroll (domain/so-sach.ts) rồi ctx.port(LEDGER).submit trong cùng giao dịch với đổi trạng thái; Kernel từ chối
 *   (khoá tài khoản thiếu, đối tượng thiếu, kỳ khoá) thì không gì được ghi.
 */
// [2026-12-11 09:40 AM khanhtd] PHASE-044 — B4 (S044-6): gửi duyệt, trả lại, duyệt có phân tách nhiệm vụ, ghi sổ, bỏ ghi sổ bảng lương (đóng góp)
import { Errors, type ActionContext } from '@bizcity/module-sdk';
import { LEDGER } from '@ketoan/ledger-port';
import { chiTietBangLuong } from './bang-luong.js';
import { liveTimesheet } from './store-cc.js';
import { approvalLevels, postingSettings } from './cai-dat.js';
import { buildPayrollDoc, checkPayrollDoc, checkPostingSettings, payrollDocKey, payrollDocNo, type LineResult } from './domain/so-sach.js';
import { periodEnd } from './domain/luong.js';
import { assertBranch, oneBlock, throwIfBlocked } from './service.js';
import { getRun, postingLines, setRunState, type RunRow, type RunStatus, type Tx } from './store.js';
import { activePaymentCount } from './store-chi.js';

type VersionIn = { id: string; version: number };

const STATUS_LABEL: Record<RunStatus, string> = {
  draft: 'nháp', submitted: 'chờ duyệt', approved: 'đã duyệt', posted: 'đã ghi sổ', paid: 'đã chi lương', cancelled: 'đã huỷ',
};

/** Đọc + khoá bảng, kiểm chi nhánh, phiên bản, trạng thái. */
async function lockRun(ctx: ActionContext, tx: Tx, i: VersionIn, allowed: RunStatus[], what: string): Promise<RunRow> {
  const run = await getRun(tx, i.id, true);
  if (!run) throw Errors.notFound(`bảng lương ${i.id}`);
  assertBranch(ctx, run.branch_code);
  if (!allowed.includes(run.status)) {
    throw Errors.conflict(`Bảng lương kỳ ${run.period} đang ở trạng thái "${STATUS_LABEL[run.status]}" — không ${what} được`, { cause: 'state', status: run.status });
  }
  if (i.version !== run.row_version) throw Errors.conflict(`Bảng lương kỳ ${run.period} vừa được người khác sửa — tải lại`, { cause: 'version' });
  return run;
}

const stale = (run: RunRow) => Errors.conflict(`Bảng lương kỳ ${run.period} vừa được người khác sửa — tải lại`, { cause: 'version' });
/** Phân tách nhiệm vụ: FORBIDDEN (người này không có quyền với bước này của bảng này). Mã NS_BL_SOD nằm trong câu báo. */
const sod = (title: string) => Errors.forbidden(`${title} [NS_BL_SOD]`);

/**
 * Bảng công của kỳ (B6): chưa chốt thì không gửi duyệt; đã chốt lại / huỷ sau lần tính gần nhất thì phải tính lại.
 * Kỳ không có bảng công: công nhập tay như B2.
 */
// [2026-12-12 10:40 AM khanhtd] PHASE-044 — B6 (S044-8): chặn gửi duyệt khi bảng công chưa chốt hoặc đã đổi sau lần tính (đóng góp)
async function assertTimesheetCurrent(tx: Tx, run: RunRow) {
  const t = await liveTimesheet(tx, run.period, run.branch_code);
  if (t && t.status !== 'closed') {
    throw oneBlock('timesheet', 'NS_BL_TIMESHEET_OPEN', `Bảng công kỳ ${run.period} chi nhánh ${run.branch_code} chưa chốt — chốt công rồi tính lại bảng lương trước khi gửi duyệt`);
  }
  const used = run.timesheet_closed_at ? new Date(run.timesheet_closed_at).getTime() : null;
  const now = t?.closed_at ? new Date(t.closed_at).getTime() : null;
  if ((t?.id ?? null) !== run.timesheet_id || used !== now) {
    throw oneBlock('timesheet', 'NS_BL_TIMESHEET_STALE', `Bảng công kỳ ${run.period} đã chốt lại / đổi sau lần tính gần nhất — bấm Tính lại rồi gửi duyệt`);
  }
}

export async function guiDuyet(ctx: ActionContext, i: VersionIn) {
  const levels = await approvalLevels(ctx);
  await ctx.data.module(async (tx) => {
    const run = await lockRun(ctx, tx, i, ['draft'], 'gửi duyệt');
    if (!Number((run.totals as { count?: number }).count ?? 0)) throw Errors.validation('Bảng lương không có dòng nào — không gửi duyệt');
    await assertTimesheetCurrent(tx, run);
    const n = await setRunState(tx, run.id, i.version, ['draft'], {
      status: 'submitted', submitted_by: ctx.actor.id, submitted_at: 'now', approval_levels: levels, approved1_by: null, approved1_at: null, returned_reason: null,
    }, ctx.actor.id);
    if (!n) throw stale(run);
  });
  return chiTietBangLuong(ctx, i.id);
}

export async function traLai(ctx: ActionContext, i: VersionIn & { reason: string }) {
  await ctx.data.module(async (tx) => {
    const run = await lockRun(ctx, tx, i, ['submitted', 'approved'], 'trả lại');
    const n = await setRunState(tx, run.id, i.version, ['submitted', 'approved'], {
      status: 'draft', returned_reason: i.reason, approved1_by: null, approved1_at: null, approved_by: null, approved_at: null,
    }, ctx.actor.id);
    if (!n) throw stale(run);
  });
  return chiTietBangLuong(ctx, i.id);
}

export async function duyetBangLuong(ctx: ActionContext, i: VersionIn) {
  await ctx.data.module(async (tx) => {
    const run = await lockRun(ctx, tx, i, ['submitted'], 'duyệt');
    const me = ctx.actor.id;
    if (me === run.computed_by) throw sod('Bạn là người tính bảng lương này — người khác phải duyệt (phân tách nhiệm vụ)');
    if (me === run.submitted_by) throw sod('Bạn là người gửi duyệt bảng lương này — người khác phải duyệt (phân tách nhiệm vụ)');
    if (run.approval_levels === 2 && !run.approved1_by) {
      if (!(await setRunState(tx, run.id, i.version, ['submitted'], { approved1_by: me, approved1_at: 'now' }, me))) throw stale(run);
      return;
    }
    if (me === run.approved1_by) throw sod('Bạn đã duyệt cấp 1 — người duyệt cấp 2 phải là người khác');
    if (!(await setRunState(tx, run.id, i.version, ['submitted'], { status: 'approved', approved_by: me, approved_at: 'now' }, me))) throw stale(run);
  });
  return chiTietBangLuong(ctx, i.id);
}

/**
 * Ghi sổ bảng đã duyệt: gửi chứng từ payroll (phiên bản = lần gửi trước + 1). Phần dữ liệu module chạy trong ctx.data.module (vai trò CSDL của
 * module); gọi sổ đứng ngoài khối đó nhưng cùng giao dịch của runtime — sổ từ chối thì cả action huỷ (mẫu modules/phieu-ban/api/order-service.ts).
 */
// [2026-12-11 02:40 PM khanhtd] PHASE-044 — B4: tách gọi sổ ra ngoài ctx.data.module (vai trò module không đọc được bảng nhân của trigger sổ) (đóng góp)
export async function ghiSo(ctx: ActionContext, i: VersionIn) {
  const settings = await postingSettings(ctx);
  const { run, doc } = await ctx.data.module(async (tx) => {
    const run = await lockRun(ctx, tx, i, ['approved'], 'ghi sổ');
    const rows = await postingLines(tx, run.id);
    const src = {
      runId: run.id, period: run.period, branchCode: run.branch_code, docDate: periodEnd(run.period), version: run.ledger_version + 1,
      lines: rows.map((r) => ({ employeeCode: r.employee_code, costGroup: r.cost_group, orgUnitCode: r.org_unit_code, partnerCode: r.partner_code, result: r.result as unknown as LineResult })),
    };
    throwIfBlocked('Chưa khai đủ cài đặt ghi sổ bảng lương — xem Cài đặt nhân sự – lương (NSU09)', checkPostingSettings(src, settings));
    const doc = buildPayrollDoc(src, settings);
    throwIfBlocked('Bảng lương lệch phép cộng — tính lại bảng', checkPayrollDoc(doc));
    return { run, doc };
  });
  if (run.ledger_version > 0) {
    const st = await ctx.port(LEDGER).get(doc.docKey);
    if (st && st.status !== 'cancelled') throw Errors.conflict(`Chứng từ bảng lương trong sổ đang ở trạng thái "${st.status}" — chờ huỷ xong ở Trạm chứng từ (ACC14) rồi ghi sổ lại`);
  }
  const res = await ctx.port(LEDGER).submit(doc);
  if (res.status === 'error') {
    throw Errors.validation(`Sổ không nhận bảng lương: ${res.error?.message ?? 'lỗi định khoản'} — sửa ở Quy tắc hạch toán (ACC41) / cài đặt rồi ghi sổ lại`,
      { findings: [{ code: res.error?.code ?? 'NS_SO_REJECTED', title: res.error?.message ?? 'Sổ không nhận bảng lương', level: 'block' }] });
  }
  await ctx.data.module(async (tx) => {
    const n = await setRunState(tx, run.id, i.version, ['approved'], {
      status: 'posted', doc_key: payrollDocKey(run.id), doc_no: payrollDocNo(run.period, run.branch_code), ledger_version: doc.version,
      ledger_status: res.status, posted_by: ctx.actor.id, posted_at: 'now',
    }, ctx.actor.id);
    if (!n) throw stale(run);
  });
  return chiTietBangLuong(ctx, i.id);
}

/** Bỏ ghi sổ (bảng chưa chi lương): huỷ chứng từ trong sổ (đảo bút toán; chế độ chờ duyệt → chờ huỷ ở ACC14), bảng về nháp. */
export async function boGhiSo(ctx: ActionContext, i: VersionIn & { reason: string }) {
  const run = await ctx.data.module(async (tx) => {
    const run = await lockRun(ctx, tx, i, ['posted'], 'bỏ ghi sổ');
    const paid = await activePaymentCount(tx, run.id);
    if (paid) {
      throw Errors.conflict(`Bảng lương kỳ ${run.period} đã có ${paid} phiếu chi / nộp — huỷ các phiếu đó trước, hoặc điều chỉnh ở kỳ sau bằng truy lĩnh / truy thu`,
        { findings: [{ code: 'NS_BL_HAS_PAYMENTS', title: 'Bảng lương đã có phiếu chi / nộp', level: 'block' }] });
    }
    return run;
  });
  const res = await ctx.port(LEDGER).cancel(run.doc_key!, i.reason);
  await ctx.data.module(async (tx) => {
    const n = await setRunState(tx, run.id, i.version, ['posted'], {
      status: 'draft', returned_reason: i.reason, ledger_status: res.cancelled ? 'cancelled' : res.requested ? 'cancel_requested' : run.ledger_status,
      approved1_by: null, approved1_at: null, approved_by: null, approved_at: null, submitted_by: null, submitted_at: null,
    }, ctx.actor.id);
    if (!n) throw stale(run);
  });
  return chiTietBangLuong(ctx, i.id);
}
