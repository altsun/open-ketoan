/** GET /api/v1/m/nhan-su/thue-tncn/quyet-toan-qtt — số chỉ tiêu tờ khai quyết toán năm 05/QTT-TNCN (mặc định năm trước), kiểm trước khi nộp, hạn nộp, các lần đã nộp. */
// [2026-12-18 09:02 PM khanhtd] PHASE-044 — G18 / NT-NS-012: tờ khai 05/QTT-TNCN (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { xemQtt } from '../to-khai-qtt.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-qtt.xem', title: 'Xem tờ khai quyết toán 05/QTT-TNCN', tags: ['Nhân sự'],
  permission: P.tncnXem, effect: 'read', idempotency: 'none', errors: ['VALIDATION_ERROR', 'FORBIDDEN'],
  input: z.object({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'GET', path: '/thue-tncn/quyet-toan-qtt' }, mcp: false, ai: 'deny' },
  handler: async (ctx, i) => xemQtt(ctx, i),
});
