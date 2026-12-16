// [2026-12-16 10:17 AM Võ Hoàng] PHASE-047 MH-17 — bộ lọc MH11 trên URL theo khuôn lõi (parseListUrl / listUrl): F5, quay lại, gửi link, bộ lọc đã lưu về đúng chỗ (đóng góp)
import { listUrl, parseListUrl, type ListFilter, type ScreenMeta } from '@/components/khung';

/** Bộ lọc MH11 được giữ trên URL. Chuỗi rỗng = không lọc. `branchCodes` / `whCodes`: mã cách nhau bằng dấu phẩy. */
export interface BoLocMH11 { search: string; from: string; to: string; branchCodes: string; whCodes: string; status: string; partner: string }

const loc = (name: string, label: string, type: string, ops: string[]) => ({ name, label, type, ops });

/**
 * Khai báo tối thiểu của danh sách MH11 cho lõi: chỉ phần `list.filters` được dùng (`parseListUrl` bỏ trường / phép lạ).
 * Không phải siêu dữ liệu đầy đủ của màn — không có cột, không có action danh sách phía máy chủ.
 */
export const MH11_META: ScreenMeta = {
  kind: 'document', key: 'mua-hang.chung-tu', entity: 'purchase_document', class: 'document', label: 'MH11', views: ['list'],
  list: {
    action: 'mua-hang.purchase.documents-list', columns: [], search: ['doc_no'], defaultSort: [], archived: false,
    filters: [
      loc('doc_date', 'doc_date', 'date', ['gte', 'lte']),
      loc('branch', 'branch', 'text', ['in']),
      loc('wh', 'wh', 'text', ['in']),
      loc('status', 'status', 'text', ['eq']),
      loc('partner', 'partner', 'text', ['eq']),
    ],
  },
  form: null, detail: null, actions: [], bulk: [], import: null, export: null,
};

const TRUONG: [keyof BoLocMH11, string, string][] = [
  ['from', 'doc_date', 'gte'], ['to', 'doc_date', 'lte'], ['branchCodes', 'branch', 'in'], ['whCodes', 'wh', 'in'], ['status', 'status', 'eq'], ['partner', 'partner', 'eq'],
];
/** Tham số cũ cùng nghĩa (liên kết từ sơ đồ quy trình, màn khác): đọc khi URL chưa có khoá lõi, bỏ khi đã ghi khoá lõi. */
const CU: Partial<Record<keyof BoLocMH11, string>> = { status: 'trang-thai', partner: 'ncc' };

/** URL có khoá danh sách của lõi (`q`, `f.*`) không — có thì kỳ trống trên URL nghĩa là không giới hạn kỳ. */
export function coBoLocTrenUrl(search: string): boolean {
  return [...new URLSearchParams(search.replace(/^\?/, '')).keys()].some((k) => k === 'q' || k.startsWith('f.'));
}

/** Đọc bộ lọc từ chuỗi query. Chỉ trả trường có trên URL (khoá lõi trước, tham số cũ sau); trường / phép lạ bị bỏ. */
export function boLocTuUrl(search: string): Partial<BoLocMH11> {
  const st = parseListUrl(search, MH11_META);
  const out: Partial<BoLocMH11> = {};
  if (st.q) out.search = st.q;
  for (const [k, field, op] of TRUONG) {
    const f = st.filters.find((x) => x.field === field && x.op === op);
    if (f) out[k] = f.value;
  }
  const p = new URLSearchParams(search.replace(/^\?/, ''));
  for (const [k, cu] of Object.entries(CU) as [keyof BoLocMH11, string][]) if (out[k] === undefined && p.get(cu)) out[k] = p.get(cu)!;
  return out;
}

/** Chuỗi query chuẩn của lõi (không dấu "?") cho bộ lọc đang xem — cùng bộ lọc thì cùng chuỗi (so "Bộ lọc của tôi" đang áp). */
export function chuoiBoLoc(b: BoLocMH11): string {
  const filters: ListFilter[] = TRUONG.filter(([k]) => b[k].trim()).map(([k, field, op]) => ({ field, op, value: b[k].trim() }));
  return listUrl({ q: b.search.trim(), filters, sort: [], cursor: '' }).replace(/^\?/, '');
}

/**
 * Ghép bộ lọc vào URL đang có: giữ tham số khác của màn (`loai`, `xem`, `mo`…), thay toàn bộ khoá danh sách,
 * bỏ tham số cũ cùng nghĩa (`trang-thai`, `ncc`) để F5 không quay về giá trị cũ. Trả "" hoặc chuỗi bắt đầu bằng "?".
 */
export function ganBoLoc(current: string, b: BoLocMH11): string {
  const p = new URLSearchParams(current.replace(/^\?/, ''));
  for (const k of [...p.keys()]) if (k === 'q' || k.startsWith('f.') || Object.values(CU).includes(k)) p.delete(k);
  for (const [k, v] of new URLSearchParams(chuoiBoLoc(b))) p.append(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
}
