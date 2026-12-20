// [2026-12-20 07:45 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — nhật ký mua hàng gọi đúng tên và nêu đủ phiếu thay thế, lý do, bút toán đã đảo
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LogRow } from '../du-lieu';
import { EVENT_LABEL, logSummary } from '../thanh-phan/LichSu';
import { brief, EVENT } from './NhatKyMuaPage';

const dong = (event: string, data: Record<string, unknown>) => ({ ts: '2026-12-20T10:00:00.000Z', event, docNo: 'NM1', user: 'Kế toán', data }) as unknown as LogRow;

describe('Nhật ký mua hàng — sự kiện điều chỉnh, huỷ', () => {
  it('mọi sự kiện vòng đời phiếu mà máy chủ ghi đều có tên tiếng Việt ở cả hai màn', () => {
    const dir = path.resolve(import.meta.dirname, '../../../../../api/src/phan-he/mua-hang');
    const ghi = new Set(readdirSync(dir).filter((f) => f.endsWith('.ts')).flatMap((f) => [...readFileSync(path.join(dir, f), 'utf8').matchAll(/event: '((?:doc_adjust|doc_cancel|doc_delete|doc_renumber|invoice_replace)[a-z_]*)'/g)].map((m) => m[1]!)));
    expect([...ghi].sort()).toEqual(['doc_adjust_cancelled', 'doc_adjust_started', 'doc_adjusted', 'doc_cancelled', 'doc_deleted', 'doc_renumbered', 'invoice_replaced']);
    for (const e of ghi) { expect(EVENT[e]?.[0], `MH10 thiếu tên ${e}`).toBeTruthy(); expect(EVENT_LABEL[e], `Lịch sử thiếu tên ${e}`).toBeTruthy(); }
  });

  it('phiếu bị điều chỉnh: nêu phiếu thay, lý do, bút toán đã đảo', () => {
    const r = dong('doc_adjusted', { by: 'NM2', reason: 'Giao thêm 1 hộp', cancelled: ['PN01'] });
    expect(brief(r)).toBe('Được điều chỉnh bởi phiếu NM2 — lý do: Giao thêm 1 hộp (đã đảo bút toán PN01)');
    expect(logSummary(r)).toBe('bởi phiếu NM2 · lý do: Giao thêm 1 hộp · đã đảo PN01');
  });

  it('lập điều chỉnh: nêu số phiếu điều chỉnh và phiếu nào còn hiệu lực; nhật ký cũ chưa có số phiếu thì giữ câu cũ', () => {
    expect(brief(dong('doc_adjust_started', { adjustDocNo: 'NM2', reason: 'Kiểm lại' }))).toBe('Lập phiếu điều chỉnh NM2 — lý do: Kiểm lại (phiếu này còn hiệu lực tới khi ghi sổ phiếu NM2)');
    expect(brief(dong('doc_adjust_started', { reason: 'Kiểm lại', ledger: ['PN01'] }))).toContain('sổ giữ PN01');
  });

  it('huỷ phiếu: hiện lý do; phiếu nháp không có bút toán thì không nhắc đảo', () => {
    expect(brief(dong('doc_cancelled', { reason: 'Lập nhầm', cancelled: ['PN01'] }))).toBe('Huỷ phiếu — lý do: Lập nhầm (đã đảo bút toán PN01)');
    expect(brief(dong('doc_cancelled', { cancelled: [] }))).toBe('Huỷ phiếu');
    expect(logSummary(dong('doc_cancelled', { reason: 'Lập nhầm', cancelled: [] }))).toBe('lý do: Lập nhầm');
  });

  it('hoá đơn: phân biệt thay thế với điều chỉnh', () => {
    expect(brief(dong('invoice_replaced', { quanHe: 'thay_the', invoice: 'C26-201', goc: 'C26-200' }))).toBe('Hoá đơn C26-201 thay thế cho hoá đơn C26-200');
    expect(logSummary(dong('invoice_replaced', { quanHe: 'dieu_chinh', invoice: 'C26-202', goc: 'C26-201' }))).toBe('C26-202 điều chỉnh cho C26-201');
  });
});
