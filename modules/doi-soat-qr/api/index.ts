/** Đối soát bill QR (PHASE-048 S048-23) — phần máy chủ. Mọi action khai ở đây VÀ trong bizcity.module.json (`actions`). */
// [2026-12-20 09:30 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-23: đăng ký action
import { defineModule } from '@bizcity/module-sdk';
import manifest from '../bizcity.module.json' with { type: 'json' };
import batchCancel from './actions/batch-cancel.js';
import batchList from './actions/batch-list.js';
import batchSave from './actions/batch-save.js';
import billPending from './actions/bill-pending.js';

export default defineModule({ manifest, actions: [billPending, batchList, batchSave, batchCancel], subscribers: [] });
