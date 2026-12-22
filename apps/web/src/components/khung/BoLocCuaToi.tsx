// [2026-12-16 10:16 AM Võ Hoàng] PHASE-047 MH-17 — "Bộ lọc của tôi" = SavedViews của lõi (@bizcity/web-shell 0.9.0) qua cửa khung; bộ chuyển call lưu theo đơn vị × người dùng (đóng góp)
// [2026-12-21 11:55 PM Võ Hoàng] BL-22 — "Bộ lọc của tôi" lưu trên máy chủ (khoá lõi `bizcity.list.saved_views`), đi theo tài khoản; bộ lọc cũ trên máy đẩy lên một lần (L2-C02) (đóng góp)
/**
 * BỘ LỌC ĐÃ LƯU CỦA LÕI QUA CỬA KHUNG — màn của app không import thẳng `@bizcity/web-shell/*`.
 *
 * - Trạng thái danh sách nằm trên URL theo khuôn lõi (`?q=&f.<trường>.<phép>=`): `parseListUrl` / `listUrl` của lõi,
 *   màn khai `ScreenMeta` tối thiểu (các bộ lọc của nó). F5, quay lại thẻ, gửi link đều về đúng bộ lọc.
 * - `BoLocCuaToi` vẽ `SavedViews` của lõi (lưu / áp / xoá, trùng tên thì thay, trần 20 bộ lọc một màn).
 * - Lõi đọc / ghi qua action `core.me.meta.list` / `core.me.meta.set`. Từ BL-22 hai action này đi máy chủ (`boLocMayChu`, `lib/tuy-chon-may-chu.ts`):
 *   đăng nhập máy khác vẫn thấy bộ lọc của mình. `boLocCall` (bộ nhớ trình duyệt, trước BL-22) chỉ còn để đọc bản cũ khi chuyển lên máy chủ.
 *   Bộ lọc dùng chung của đơn vị (`core.views.shared.*`, BL-28) cũng đi máy chủ: ai cũng đọc, người có `settings:write` lưu / xoá; máy chủ lọc theo vai.
 *   Chọn vai khi lưu (`SharedRolesProvider` của lõi) bật khi app lên bản lõi có open-silk #895.
 * [2026-12-22 09:07 AM Võ Hoàng] BL-28 — nối bộ lọc dùng chung của lõi qua máy chủ (UAT80) (đóng góp)
 */
import { useMemo } from 'react';
import { SavedViews } from '@bizcity/web-shell/components';
import { useAuth } from '@/lib/auth';
import { boLocMayChu, KHOA_BO_LOC, mayChu, type KhoMay } from '@/lib/tuy-chon-may-chu';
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

/** Bộ nhớ trình duyệt; chế độ riêng tư chặn thì không có (chỉ mất phần chuyển bộ lọc cũ lên máy chủ). */
function khoTrinhDuyet(): KhoMay | null {
  try { return window.localStorage; } catch { /* nuot-loi: trình duyệt chặn bộ nhớ — máy chủ vẫn là nguồn chính */ return null; }
}

/** Nút "Bộ lọc của tôi ▾" của lõi cho một màn danh sách. `search` = chuỗi query đang xem; `onSearch` nhận chuỗi của bộ lọc được chọn. */
export function BoLocCuaToi({ meta, search, onSearch }: { meta: ScreenMeta; search: string; onSearch: (s: string) => void }) {
  const { user } = useAuth();
  const goc = `ketoan.views.${user?.tenant.id ?? '-'}.${user?.id ?? '-'}`;
  const call = useMemo(() => boLocMayChu(mayChu, khoTrinhDuyet(), goc, meta.key), [goc, meta.key]);
  return <SavedViews meta={meta} call={call} viewsKey={KHOA_BO_LOC} search={search} onSearch={onSearch} />;
}
