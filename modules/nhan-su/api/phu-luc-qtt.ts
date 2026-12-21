/**
 * Phụ lục 05-1, 05-2, 05-3/BK-QTT-TNCN của năm (PHASE-044 G18, NT-NS-012): cùng nguồn với tờ khai chính, chỉ đọc. Cần quyền mọi chi nhánh.
 * Người thuộc nhóm lương bảo mật: không có quyền xem lương bảo mật thì số để trống (`masked`), phần đối chiếu vẫn tính đủ.
 */
// [2026-12-21 10:34 AM khanhtd] PHASE-044 — G18 / NT-NS-012: service phụ lục 05/QTT (đóng góp)
import { Errors, type ActionContext } from '@bizcity/module-sdk';
import { annexChecks, annexes } from './domain/phu-luc-qtt.js';
import { declare05QTT } from './domain/to-khai-qtt.js';
import { P, vnToday } from './service.js';
import { annexDependents, annexPeople, settledLines, taxRows } from './store-qt.js';

export async function xemPhuLucQtt(ctx: ActionContext, i: { year?: number }) {
  if (ctx.branchScope) throw Errors.forbidden('Phụ lục 05/QTT-TNCN lập cho cả đơn vị — cần quyền với mọi chi nhánh');
  const year = i.year ?? Number(vnToday().slice(0, 4)) - 1;
  const seeAll = ctx.can(P.baoMat);
  return ctx.data.module(async (tx) => {
    const rows = await taxRows(tx, `${year}-01`, `${year}-12`, null);
    const settled = await settledLines(tx, year);
    const ids = [...new Set(rows.map((r) => r.employeeId))];
    const a = annexes(year, rows, await annexPeople(tx, ids), settled, await annexDependents(tx, ids));
    const hide = (r: { confidential: boolean }) => r.confidential && !seeAll;
    return {
      year, checks: annexChecks(a, declare05QTT(rows, settled)), findings: a.findings, a3: a.a3,
      a1: a.a1.map((r) => (hide(r) ? { ...r, masked: true, c12: null, c16: null, c18: null, c20: null, c21: null, c22: null, c23: null, c24: null, small: false } : r)),
      a2: a.a2.map((r) => (hide(r) ? { ...r, masked: true, c11: null, c15: null, c20: null } : r)),
      exempt: a.exempt.map((r) => (hide(r) ? { ...r, masked: true, c57: null } : r)),
    };
  });
}
