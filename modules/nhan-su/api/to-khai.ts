/**
 * Tờ khai khấu trừ thuế TNCN 05/KK-TNCN theo quý (PHASE-044 G08; tài liệu nghiệp vụ lương mục 6.4 bước 4, 6.6 dòng 2; quyết định 16/12/2026).
 *
 * - Xem: số chỉ tiêu tính lại từ bảng lương / đợt thưởng đã ghi sổ của quý (cả đơn vị), kết quả kiểm, số đã nộp 3335, hạn nộp, các lần đã nộp
 *   và chỉ tiêu đổi so với lần nộp gần nhất (cần khai bổ sung).
 * - Ghi nhận đã nộp: lưu bản chụp số chỉ tiêu, lần đầu (seq 0) hoặc bổ sung lần thứ n. Kiểm chặn sai ⇒ không lưu. Số không đổi so với lần
 *   gần nhất ⇒ không có gì để khai bổ sung. Từ đó bảng lương / đợt thưởng có kỳ trong quý không bỏ ghi sổ được (`assertNotDeclared`).
 * - Huỷ ghi nhận nộp nhầm: chỉ bản mới nhất, kèm lý do; bản trước đó (nếu có) lại là bản hiệu lực.
 * Tờ khai là của cả đơn vị (một pháp nhân): xem / nộp cần quyền mọi chi nhánh. Tệp XML chờ mẫu / XSD; thông tin người nộp thuế [04]–[10]
 * nằm ở hồ sơ sổ, module chưa có cổng đọc (ghi ở CAPABILITY-MAP).
 */
// [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 (S044-21): service tờ khai 05/KK-TNCN, ghi nhận lần nộp, khoá bỏ ghi sổ quý đã nộp (đóng góp)
import { Errors, type ActionContext } from '@bizcity/module-sdk';
import { remindDays } from './cai-dat.js';
import { deadlineState } from './domain/bao-hiem.js';
import { changedFigures, check05KK, declare05KK, quarterDeadline, quarterOf } from './domain/to-khai.js';
import { periodRange } from './domain/thue-tncn.js';
import { oneBlock, throwIfBlocked, vnToday } from './service.js';
import { taxRows } from './store-qt.js';
import { cancelDeclaration, getDeclaration, insertDeclaration, lastSubmitted, listDeclarations, pitPaid, submittedFor, toDeclaration } from './store-tk.js';
import type { Tx } from './store.js';

const QUARTER = /^\d{4}-Q[1-4]$/;
const currentQuarter = () => quarterOf(vnToday().slice(0, 7));

function assertAllBranches(ctx: ActionContext) {
  if (ctx.branchScope) throw Errors.forbidden('Tờ khai 05/KK-TNCN lập cho cả đơn vị — cần quyền với mọi chi nhánh');
}

function quarterRange(period: string) {
  if (!QUARTER.test(period)) throw oneBlock('period', 'NS_TK_PERIOD', 'Kỳ tờ khai phải là quý YYYY-Q1…Q4');
  return periodRange(period)!;
}

async function compute(tx: Tx, period: string) {
  const range = quarterRange(period);
  const rows = await taxRows(tx, range.from, range.to, null);
  const figures = declare05KK(rows);
  const paid = await pitPaid(tx, range.from, range.to);
  return { range, figures, paid, findings: check05KK(figures, paid) };
}

export async function xemToKhai(ctx: ActionContext, i: { period?: string }) {
  assertAllBranches(ctx);
  const period = i.period || currentQuarter();
  const within = await remindDays(ctx);
  return ctx.data.module(async (tx) => {
    const { range, figures, paid, findings } = await compute(tx, period);
    const history = (await listDeclarations(tx, period)).map(toDeclaration);
    const last = history.find((d) => d.status === 'submitted') ?? null;
    const deadline = quarterDeadline(period);
    const due = deadlineState(deadline.slice(0, 7), vnToday(), last ? 0 : 1, within); // [2026-12-17 11:12 AM khanhtd] PHASE-044 — G14: số ngày nhắc theo cài đặt (đóng góp)
    return {
      period, ...range, figures, paid, findings, deadline, daysLeft: due.daysLeft, state: due.state, history,
      next: last ? { seq: last.seq + 1, kind: 'bo-sung' as const } : { seq: 0, kind: 'lan-dau' as const },
      changed: changedFigures(figures, last?.figures ?? null),
    };
  });
}

export async function nopToKhai(ctx: ActionContext, i: { period: string; submittedDate: string; note?: string }) {
  assertAllBranches(ctx);
  const id = await ctx.data.module(async (tx) => {
    const { figures, findings } = await compute(tx, i.period);
    throwIfBlocked('Tờ khai chưa đạt kiểm trước khi nộp', findings);
    const last = await lastSubmitted(tx, i.period, true);
    if (last && !changedFigures(figures, last.figures).length) {
      throw oneBlock('period', 'NS_TK_NO_CHANGE', `Số liệu quý ${i.period} không đổi so với lần nộp ${last.seq ? `bổ sung lần ${last.seq}` : 'đầu'} — không có gì để khai bổ sung`);
    }
    const quarterEnd = periodRange(i.period)!.to;
    if (i.submittedDate.slice(0, 7) <= quarterEnd) {
      throw oneBlock('submittedDate', 'NS_TK_DATE', `Ngày nộp phải sau khi hết quý ${i.period}`);
    }
    try {
      return await insertDeclaration(tx, ctx.tenant.id, { period: i.period, seq: last ? last.seq + 1 : 0, figures, submittedDate: i.submittedDate, note: (i.note ?? '').trim() }, ctx.actor.id);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') throw Errors.conflict('Người khác vừa ghi nhận nộp tờ khai quý này — tải lại', { cause: err });
      throw err;
    }
  });
  return ctx.data.module(async (tx) => toDeclaration((await getDeclaration(tx, id))!));
}

export async function huyToKhai(ctx: ActionContext, i: { id: string; version: number; reason: string }) {
  assertAllBranches(ctx);
  return ctx.data.module(async (tx) => {
    const d = await getDeclaration(tx, i.id, true);
    if (!d) throw Errors.notFound(`tờ khai ${i.id}`);
    if (d.status !== 'submitted') throw oneBlock('id', 'NS_TK_CANCELLED', 'Lần nộp này đã huỷ');
    const last = await lastSubmitted(tx, d.period);
    if (last && last.id !== d.id) throw oneBlock('id', 'NS_TK_NOT_LAST', `Chỉ huỷ được lần nộp mới nhất của quý ${d.period} (bổ sung lần ${last.seq})`);
    if (!(await cancelDeclaration(tx, d.id, i.version, i.reason, ctx.actor.id))) throw Errors.conflict('Tờ khai vừa được người khác sửa — tải lại', { cause: 'version' });
    return toDeclaration((await getDeclaration(tx, d.id))!);
  });
}

/** Bảng lương / đợt thưởng có kỳ (tháng chi) thuộc quý đã nộp tờ khai thì không bỏ ghi sổ — sửa số bằng khai bổ sung (quyết định 16/12/2026). */
export async function assertNotDeclared(tx: Tx, month: string): Promise<void> {
  const q = quarterOf(month);
  const d = await submittedFor(tx, q);
  if (d) {
    throw oneBlock('id', 'NS_TK_DA_NOP', `Quý ${q} đã nộp tờ khai 05/KK-TNCN (${d.seq ? `bổ sung lần ${d.seq}` : 'lần đầu'}, ngày ${d.submitted_date}) — không bỏ ghi sổ bảng kỳ ${month}. Sửa số bằng bảng truy lĩnh / truy thu trong quý rồi khai bổ sung, hoặc huỷ ghi nhận nộp nếu nộp nhầm`);
  }
}
