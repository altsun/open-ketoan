// [2026-12-16 10:16 AM Võ Hoàng] PHASE-047 MH-17 — "Bộ lọc của tôi" = SavedViews của lõi (@bizcity/web-shell 0.9.0) qua cửa khung; bộ chuyển call lưu theo đơn vị × người dùng (đóng góp)
/**
 * BỘ LỌC ĐÃ LƯU CỦA LÕI QUA CỬA KHUNG — màn của app không import thẳng `@bizcity/web-shell/*`.
 *
 * - Trạng thái danh sách nằm trên URL theo khuôn lõi (`?q=&f.<trường>.<phép>=`): `parseListUrl` / `listUrl` của lõi,
 *   màn khai `ScreenMeta` tối thiểu (các bộ lọc của nó). F5, quay lại thẻ, gửi link đều về đúng bộ lọc.
 * - `BoLocCuaToi` vẽ `SavedViews` của lõi (lưu / áp / xoá, trùng tên thì thay, trần 20 bộ lọc một màn).
 * - Lõi đọc / ghi qua action `core.me.meta.list` / `core.me.meta.set`; máy chủ open-ketoan chưa có hai action này, nên
 *   `boLocCall` giữ giá trị ở bộ nhớ trình duyệt, khoá theo đơn vị × người dùng (như cấu hình cột của DataGrid).
 *   Bộ lọc dùng chung của đơn vị (`core.views.shared.*`) chưa có máy chủ ⇒ trả NOT_FOUND không kèm status, lõi tự ẩn phần đó.
 *   Khi máy chủ có `core.me.meta`: đổi `boLocCall` sang gọi máy chủ, màn không đổi.
 */
import { useMemo } from 'react';
import { SavedViews } from '@bizcity/web-shell/components';
import { useAuth } from '@/lib/auth';
import type { ScreenMeta } from '@bizcity/web-shell/model';

export { listUrl, parseListUrl, type ListFilter, type ListState, type ScreenMeta } from '@bizcity/web-shell/model';

type Call = (id: string, input: Record<string, unknown>) => Promise<unknown>;

/** Kho khoá–giá trị tối thiểu (localStorage hoặc bản giả trong test). */
export interface KhoBoLoc { getItem(k: string): string | null; setItem(k: string, v: string): void }

const KHONG_CO = (id: string) => Promise.reject({ code: 'NOT_FOUND', message: `open-ketoan chưa có ${id}` });

/**
 * Bộ chuyển `call` cho `SavedViews`: `core.me.meta.list` / `set` đọc / ghi một khối JSON dưới `goc`;
 * action khác (bộ lọc dùng chung) ⇒ NOT_FOUND để lõi ẩn phần đó. Kho hỏng / bị chặn ⇒ trả lỗi, lõi hiện "không đọc được".
 */
export function boLocCall(goc: string, kho: KhoBoLoc): Call {
  const doc = (): Record<string, unknown> => {
    const raw = kho.getItem(goc);
    if (!raw) return {};
    const v = JSON.parse(raw) as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  };
  return async (id, input) => {
    if (id === 'core.me.meta.list') {
      const prefix = String(input.prefix ?? '');
      return { values: Object.fromEntries(Object.entries(doc()).filter(([k]) => k.startsWith(prefix))) };
    }
    if (id === 'core.me.meta.set') {
      const key = String(input.key ?? '');
      if (!key) throw { code: 'VALIDATION_ERROR', status: 400, message: 'Thiếu khoá' };
      kho.setItem(goc, JSON.stringify({ ...doc(), [key]: input.value }));
      return {};
    }
    return KHONG_CO(id);
  };
}

/** Nút "Bộ lọc của tôi ▾" của lõi cho một màn danh sách. `search` = chuỗi query đang xem; `onSearch` nhận chuỗi của bộ lọc được chọn. */
export function BoLocCuaToi({ meta, search, onSearch }: { meta: ScreenMeta; search: string; onSearch: (s: string) => void }) {
  const { user } = useAuth();
  const goc = `ketoan.views.${user?.tenant.id ?? '-'}.${user?.id ?? '-'}`;
  const call = useMemo(() => boLocCall(goc, window.localStorage), [goc]);
  return <SavedViews meta={meta} call={call} viewsKey={`views.${meta.key}`} search={search} onSearch={onSearch} />;
}
