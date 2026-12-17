// [2026-12-17 11:30 AM khanhtd] PHASE-044 — G14 / NT-NS-002: thông báo hằng ngày việc sắp hạn / quá hạn (BH, tờ khai thuế, đợt trả lương) (đóng góp)
/**
 * Nghe `bizcity.clock.daily` (01:00 giờ Việt Nam, mỗi đơn vị một lần mỗi ngày): gom việc cần làm của cả đơn vị (collectTodo) rồi gửi chuông
 * theo quyền (xem chi lương: BH, lương; xem thuế TNCN: tờ khai). Khoá chống trùng = việc × mức nhắc, nên mỗi việc chỉ báo một lần mỗi mức
 * (sắp hạn → quá hạn → phải trả lãi); giao lại sự kiện không gửi lần hai. Nội dung không số tiền, không tên nhân viên.
 */
import { defineSubscriber } from '@bizcity/module-sdk';
import { remindDays } from '../cai-dat.js';
import type { Tx } from '../store.js';
import { collectTodo } from '../viec-can-lam.js';

const TITLE = { 'sap-han': 'Sắp hạn', 'qua-han': 'Quá hạn', 'tra-lai': 'Trả lương chậm' } as const;

export default defineSubscriber({
  id: 'nhan-su.nhac-han-daily', module: 'nhan-su', on: ['bizcity.clock.daily'],
  handle: async (ctx, evt) => {
    const data = evt.data as { date?: string; at?: string };
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date ?? '')) ? String(data.date) : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(String(data.at ?? Date.now())));
    const within = await remindDays(ctx);
    const items = await ctx.module((raw) => collectTodo(raw as unknown as Tx, { today, within, branches: null, kinds: ['bh', 'thue', 'luong'] }));
    for (const it of items) {
      await ctx.notify.send({
        to: { permission: it.permission }, title: `${TITLE[it.level]}: ${it.title}`, body: it.detail, link: it.link,
        dedupeKey: `nhan-su:nhac-han:${it.key}:${it.level}`,
      });
    }
  },
});
