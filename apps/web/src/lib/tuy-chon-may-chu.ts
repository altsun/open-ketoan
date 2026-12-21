// [2026-12-21 11:55 PM Võ Hoàng] BL-22 — thẻ đang mở, mục ghim, bộ lọc của tôi lưu trên máy chủ (`core.me.meta.*` của L1-12), đi theo tài khoản (L2-C02) (đóng góp)
/**
 * TUỲ CHỌN CÁ NHÂN TRÊN MÁY CHỦ — một chỗ đọc / ghi `GET /api/v1/me/meta?prefix=` và `PUT /api/v1/me/meta/:khoá`.
 *
 * - Máy chủ là nguồn chính: đăng nhập máy khác vẫn thấy thẻ, ghim, bộ lọc của mình; người khác không thấy (máy chủ lọc theo người đăng nhập).
 * - Bộ nhớ trình duyệt chỉ làm bộ đệm để vẽ ngay khi mở trang. Lần đầu máy chủ chưa có gì mà máy còn dữ liệu cũ (trước BL-22)
 *   thì đẩy dữ liệu đó lên một lần (`chonNguon`), người dùng không mất ghim / bộ lọc đã có.
 * - Khoá: `ketoan.ui.tabs`, `ketoan.ui.pins` (app khai ở `apps/api/src/modules/system/tuy-chon-ca-nhan.ts`), `bizcity.list.saved_views` (khoá lõi).
 */
import { api } from './api';
import { chuMay } from './auth';

export const KHOA_THE = 'ketoan.ui.tabs';
export const KHOA_GHIM = 'ketoan.ui.pins';
export const KHOA_BO_LOC = 'bizcity.list.saved_views';
/** Máy chủ nhận tối đa 16 KB một giá trị; vượt thì không gửi (giữ bản ở máy). */
export const TRAN_BYTE = 16_000;

/** Cửa đọc / ghi tuỳ chọn của người đang đăng nhập (test thay bằng bản giả). */
export interface TuyChonMayChu {
  doc(prefix: string): Promise<Record<string, unknown>>;
  ghi(key: string, value: unknown): Promise<void>;
}

export const mayChu: TuyChonMayChu = {
  doc: (prefix) => api.getQuiet<{ values?: Record<string, unknown> }>('/api/v1/me/meta', { prefix }).then((r) => r.data?.values ?? {}),
  ghi: (key, value) => api.put(`/api/v1/me/meta/${encodeURIComponent(key)}`, { value }).then(() => undefined),
};

/** Vừa trần của máy chủ. */
export const vuaTran = (value: unknown): boolean => new Blob([JSON.stringify(value)]).size <= TRAN_BYTE;

/**
 * Chọn giá trị khi mở trang: máy chủ có (kể cả rỗng — người dùng đã bỏ hết) ⇒ dùng máy chủ;
 * máy chủ chưa có mà máy có dữ liệu cũ không rỗng ⇒ dùng bản máy và đẩy lên (`dayLen`).
 */
export function chonNguon<T>(tuMayChu: T | undefined, tuMay: T | undefined, rong: (v: T) => boolean): { gia: T | undefined; dayLen: boolean } {
  if (tuMayChu !== undefined) return { gia: tuMayChu, dayLen: false };
  return { gia: tuMay, dayLen: tuMay !== undefined && !rong(tuMay) };
}

/** Đọc một khoá của người đang đăng nhập, mỗi phiên một lần (mọi chỗ dùng cùng khoá chờ chung một lời gọi). */
const daDoc = new Map<string, Promise<unknown>>();
export function docMotLan(key: string, mc: TuyChonMayChu = mayChu): Promise<unknown> {
  const chu = chuMay();
  if (!chu) return Promise.resolve(undefined);
  const k = `${chu}|${key}`;
  let p = daDoc.get(k);
  if (!p) {
    p = mc.doc(key).then((v) => v[key], (e: unknown) => { daDoc.delete(k); throw e; });
    daDoc.set(k, p);
  }
  return p;
}
/** Ghi xong thì lần đọc sau trong phiên thấy giá trị mới. */
export function nhoDaGhi(key: string, value: unknown): void {
  const chu = chuMay();
  if (chu) daDoc.set(`${chu}|${key}`, Promise.resolve(value));
}

/** Kho khoá–giá trị của trình duyệt (localStorage hoặc bản giả trong test). */
export interface KhoMay { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
type Call = (id: string, input: Record<string, unknown>) => Promise<unknown>;

/** Bộ lọc cũ trên máy (trước BL-22): `{ "views.<màn>": { "<màn>": { views } } }` dưới `gocCu` ⇒ gộp thành một bản đồ theo màn. */
function boLocCu(kho: KhoMay | null, gocCu: string): Record<string, unknown> | undefined {
  const raw = kho?.getItem(gocCu);
  if (!raw) return undefined;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const gop: Record<string, unknown> = {};
    for (const m of Object.values(v as Record<string, unknown>)) if (m && typeof m === 'object' && !Array.isArray(m)) Object.assign(gop, m);
    return gop;
  } catch { /* nuot-loi: bản cũ hỏng thì coi như không có, máy chủ vẫn là nguồn chính */ return undefined; }
}

/**
 * Bộ chuyển `call` cho `SavedViews` của lõi: `core.me.meta.list` / `set` đi máy chủ (khoá `bizcity.list.saved_views`, bản đồ theo màn).
 * Máy chủ chưa có ⇒ gộp bộ lọc cũ của máy, đẩy lên, xoá bản cũ. Bộ lọc dùng chung ⇒ NOT_FOUND không status (lõi ẩn, chờ BL-28).
 * Có `man` (mã màn): ghi chỉ thay phần của màn đó trên bản mới nhất của máy chủ — mọi thẻ cùng dựng, bản chụp cũ của màn khác không đè mất bộ lọc vừa lưu ở thẻ khác.
 */
export function boLocMayChu(mc: TuyChonMayChu, kho: KhoMay | null, gocCu: string, man?: string): Call {
  return async (id, input) => {
    if (id === 'core.me.meta.list') {
      const prefix = String(input.prefix ?? KHOA_BO_LOC);
      const values = await mc.doc(prefix);
      if (prefix !== KHOA_BO_LOC || values[KHOA_BO_LOC] !== undefined) return { values };
      const { gia, dayLen } = chonNguon(undefined, boLocCu(kho, gocCu), (v) => Object.keys(v).length === 0);
      if (dayLen) { await mc.ghi(KHOA_BO_LOC, gia); kho?.removeItem(gocCu); }
      return { values: gia === undefined ? values : { ...values, [KHOA_BO_LOC]: gia } };
    }
    if (id === 'core.me.meta.set') {
      const key = String(input.key ?? '');
      if (!man || key !== KHOA_BO_LOC) { await mc.ghi(key, input.value); return {}; }
      const moi = (await mc.doc(KHOA_BO_LOC))[KHOA_BO_LOC];
      const nen = moi && typeof moi === 'object' && !Array.isArray(moi) ? (moi as Record<string, unknown>) : {};
      const cua = (input.value as Record<string, unknown> | null | undefined)?.[man];
      const khac = { ...nen };
      delete khac[man];
      await mc.ghi(KHOA_BO_LOC, cua === undefined ? khac : { ...khac, [man]: cua });
      return {};
    }
    return Promise.reject({ code: 'NOT_FOUND', message: `open-ketoan chưa mở ${id} ở màn này (BL-28)` });
  };
}

/** Thẻ khôi phục ở máy mới: thẻ của máy chủ trước, thẻ vừa mở trên máy này ở cuối (không trùng); quá trần thì bớt thẻ của máy chủ. */
export function gopThe<T extends { pathname: string }>(tuMayChu: T[], dangMo: T[], max: number): T[] {
  const them = tuMayChu.filter((t) => !dangMo.some((x) => x.pathname === t.pathname));
  return [...them.slice(0, Math.max(0, max - dangMo.length)), ...dangMo];
}
