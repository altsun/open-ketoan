// @bizcity-layer D modules/mua-hang
// [2026-12-16 Nguyễn Văn Thủy] HD-DK — yêu cầu 11 "Mở rộng điều khoản hợp đồng" (đặc tả Điều khoản bổ sung hợp đồng) (đóng góp)
//   1) một phép kiểm dùng chung cho hợp đồng và phụ lục: bỏ dòng trống hoàn toàn; tối đa 50 dòng, tiêu đề 200, nội dung 2.000 ký tự;
//      dòng mới hoặc đã sửa bắt buộc có tiêu đề và nội dung — dòng cũ giữ nguyên (kể cả dòng cũ thiếu nội dung) thì không bắt;
//   2) danh mục mẫu điều khoản theo bộ sổ: mã duy nhất, tiêu đề, nội dung mặc định, đang dùng / ngừng. Chèn mẫu = chép nội dung vào hợp đồng,
//      đổi hoặc ngừng mẫu về sau không đổi hợp đồng đã lưu. Lưu ở cấu hình bộ sổ (tenants.settings), không thêm bảng.
import { writeTenantSection } from '@bizcity/platform/core/settings';
import type { Db } from '../../db/client.js';
import { Errors } from '../../core/errors.js';

export interface DieuKhoan { title: string; content: string }
export const DK_TOI_DA = { dong: 50, tieuDe: 200, noiDung: 2000 } as const;

/** Kiểm và chuẩn hoá danh sách điều khoản bổ sung. `cu` = danh sách đang lưu (để không bắt lỗi dòng cũ không sửa). Lỗi ghi rõ dòng, ô. */
export function kiemDieuKhoan(v: unknown, cu: DieuKhoan[] = [], nhan = 'Điều khoản bổ sung'): DieuKhoan[] {
  if (v === null || v === undefined || v === '') return [];
  if (!Array.isArray(v)) throw Errors.validation(`${nhan}: danh sách điều khoản`);
  const raw = (v as { title?: unknown; content?: unknown }[]).map((t) => ({ title: String(t?.title ?? ''), content: String(t?.content ?? '') }));
  const daCo = new Set(cu.map((t) => `${(t.title ?? '').trim()}\u0000${(t.content ?? '').trim()}`));
  const loi: { path: string; message: string }[] = [];
  const out: DieuKhoan[] = [];
  raw.forEach((t, i) => {
    const title = t.title.trim(); const content = t.content.replace(/\s+$/g, '').replace(/^\s+/g, '');
    if (!title && !content) return; // dòng trống hoàn toàn: bỏ qua
    const n = i + 1;
    if (title.length > DK_TOI_DA.tieuDe) loi.push({ path: `otherTerms.${i}.title`, message: `Dòng ${n}: tiêu đề tối đa ${DK_TOI_DA.tieuDe} ký tự` });
    if (content.length > DK_TOI_DA.noiDung) loi.push({ path: `otherTerms.${i}.content`, message: `Dòng ${n}: nội dung tối đa ${DK_TOI_DA.noiDung.toLocaleString('vi-VN')} ký tự` });
    if (!daCo.has(`${title}\u0000${content}`)) {
      if (!title) loi.push({ path: `otherTerms.${i}.title`, message: `Dòng ${n}: thiếu tiêu đề` });
      if (!content) loi.push({ path: `otherTerms.${i}.content`, message: `Dòng ${n}: thiếu nội dung` });
    }
    out.push({ title, content });
  });
  if (out.length > DK_TOI_DA.dong) loi.unshift({ path: 'otherTerms', message: `Tối đa ${DK_TOI_DA.dong} điều khoản bổ sung (đang có ${out.length})` });
  if (loi.length) throw Errors.validation(`${nhan}: ${loi.map((x) => x.message).join('; ')}`, loi);
  return out;
}

// ---------------- Danh mục mẫu điều khoản
export interface MauDieuKhoan { code: string; title: string; content: string; isActive: boolean; updatedAt?: string; updatedBy?: string }
const KHOA = 'contract_term_templates';

export async function dsMauDieuKhoan(trx: Db, tenantId: string): Promise<MauDieuKhoan[]> {
  const t = await trx.selectFrom('tenants').select('settings').where('id', '=', tenantId).executeTakeFirst();
  const s = ((t?.settings ?? {}) as Record<string, unknown>)[KHOA] as { items?: MauDieuKhoan[] } | undefined;
  return (s?.items ?? []).map((m) => ({ ...m, isActive: m.isActive !== false })).sort((a, b) => a.code.localeCompare(b.code, 'vi'));
}

/** Thêm / sửa một mẫu. `goc` = mã đang sửa (trống = thêm mới). Mã duy nhất trong bộ sổ (không phân biệt hoa thường). */
export async function luuMauDieuKhoan(trx: Db, tenantId: string, actor: string, b: { goc?: string; code: string; title: string; content: string; isActive: boolean }) {
  const code = b.code.trim().toUpperCase(); const title = b.title.trim(); const content = b.content.trim();
  const loi: { path: string; message: string }[] = [];
  if (!code) loi.push({ path: 'code', message: 'Thiếu mã mẫu' }); else if (!/^[A-Z0-9][A-Z0-9._-]{0,39}$/.test(code)) loi.push({ path: 'code', message: 'Mã mẫu: chữ không dấu, số, dấu . _ - (tối đa 40 ký tự)' });
  if (!title) loi.push({ path: 'title', message: 'Thiếu tiêu đề' }); else if (title.length > DK_TOI_DA.tieuDe) loi.push({ path: 'title', message: `Tiêu đề tối đa ${DK_TOI_DA.tieuDe} ký tự` });
  if (!content) loi.push({ path: 'content', message: 'Thiếu nội dung mặc định' }); else if (content.length > DK_TOI_DA.noiDung) loi.push({ path: 'content', message: `Nội dung tối đa ${DK_TOI_DA.noiDung.toLocaleString('vi-VN')} ký tự` });
  const ds = await dsMauDieuKhoan(trx, tenantId);
  const goc = (b.goc ?? '').trim().toUpperCase();
  if (goc && !ds.some((m) => m.code === goc)) throw Errors.notFound(`Không có mẫu ${goc}`);
  if (code && ds.some((m) => m.code === code && m.code !== goc)) loi.push({ path: 'code', message: `Mã ${code} đã có` });
  if (loi.length) throw Errors.validation(loi.map((x) => x.message).join('; '), loi);
  const m: MauDieuKhoan = { code, title, content, isActive: b.isActive, updatedAt: new Date().toISOString(), updatedBy: actor };
  const moi = goc ? ds.map((x) => (x.code === goc ? m : x)) : [...ds, m];
  if (moi.length > 500) throw Errors.validation('Tối đa 500 mẫu điều khoản');
  await writeTenantSection(trx, tenantId, KHOA, { items: moi });
  return m;
}
