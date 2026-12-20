/** POST /api/v1/m/nhan-su/thue-tncn/to-khai/mo-bo-sung — mở khai bổ sung quý đã nộp (lý do bắt buộc): bảng trong quý bỏ ghi sổ được tới khi nộp bổ sung. */
// [2026-12-18 08:23 AM khanhtd] PHASE-044 — G10 / NT-NS-007: mở khai bổ sung (đóng góp)
import { defineAction, z } from '@bizcity/module-sdk';
import { moKhaiBoSung } from '../to-khai.js';
import { P } from '../service.js';

export default defineAction({
  id: 'nhan-su.to-khai-tncn.mo-bo-sung', title: 'Mở khai bổ sung tờ khai 05/KK-TNCN', tags: ['Nhân sự'],
  permission: P.tncnDuyet, effect: 'write', sideEffects: ['documents'], idempotency: 'required',
  errors: ['VALIDATION_ERROR', 'CONFLICT', 'FORBIDDEN'],
  input: z.object({ period: z.string().trim().max(10), reason: z.string().trim().min(1, 'Ghi lý do mở khai bổ sung').max(500) }),
  output: z.record(z.string(), z.unknown()),
  expose: { http: { method: 'POST', path: '/thue-tncn/to-khai/mo-bo-sung' }, mcp: false, ai: 'deny' },
  evidence: { objectType: 'nhan-su.pit-declaration', objectId: (i) => i.period },
  handler: async (ctx, i) => moKhaiBoSung(ctx, i),
});
