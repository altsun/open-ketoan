/**
 * Người mua trên hoá đơn điện tử của phiếu bán BH10 (NT-BH-130 P1) — hàm thuần. Luật bắt buộc như máy bán (module pos
 * domain/invoice-buyer.ts, NT-BH-034 — module không import chéo được, chép luật):
 * - Mã số thuế / căn cước: 10 số (doanh nghiệp), 12 số (căn cước công dân), 13 số (chi nhánh, có thể viết 10 số + "-" + 3 số).
 * - Có mã: tên người mua hoặc tên công ty phải có, không là nhãn "Khách lẻ"; bắt buộc địa chỉ.
 * - Mã 12 số: bắt buộc email. Email đã gõ thì đúng định dạng.
 * Lưu ở phiếu (nháp sửa tự do); kiểm luật lúc phát hành hoá đơn (P3) — `nguoiMuaProblem`.
 */
// [2026-12-16 08:15 PM Võ Hoàng] NGHIEM-THU — NT-BH-130 P1: người mua hoá đơn trên phiếu bán (đóng góp)
import { z } from '@bizcity/module-sdk';

export const TAX_CODE_RE = /^(\d{10}|\d{12}|\d{13}|\d{10}-\d{3})$/;
export const TAX_CODE_MESSAGE = 'Mã số thuế phải có 10 số, 12 số nếu là căn cước công dân, hoặc 13 số nếu là chi nhánh';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const taxDigits = (code: string | null | undefined): string => String(code ?? '').replace(/\D/g, '');

const text = (max: number) => z.string().trim().max(max).optional();
/** Ô người mua trên phiếu (mọi ô tuỳ chọn ở nháp). */
export const nguoiMuaInput = z.object({
  name: text(200), companyName: text(300), taxCode: text(20), address: text(500), phone: text(20), email: text(200),
}).optional();
export type NguoiMua = { name?: string; companyName?: string; taxCode?: string; address?: string; phone?: string; email?: string };

/** Chỉ giữ ô có chữ; không còn ô nào → undefined. */
export function gonNguoiMua(b: NguoiMua | null | undefined): NguoiMua | undefined {
  if (!b) return undefined;
  const out = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : '']).filter(([, v]) => v)) as NguoiMua;
  return Object.keys(out).length ? out : undefined;
}

/** Nhãn nội bộ "Khách lẻ" / trống. */
export function laKhachLe(name: string | null | undefined): boolean {
  const s = String(name ?? '').trim();
  if (!s) return true;
  const f = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ');
  return ['khach le', 'khach hang le', 'khach vang lai'].includes(f);
}

export type NguoiMuaProblem = { field: 'taxCode' | 'name' | 'address' | 'email'; message: string } | null;
/** Ô thiếu / sai đầu tiên theo thứ tự trên form (mã → tên → địa chỉ → email); null = phát hành được. */
export function nguoiMuaProblem(b: NguoiMua | null | undefined): NguoiMuaProblem {
  const v = b ?? {};
  const email = (v.email ?? '').trim();
  const code = (v.taxCode ?? '').trim();
  if (code) {
    if (!TAX_CODE_RE.test(code)) return { field: 'taxCode', message: TAX_CODE_MESSAGE };
    if (laKhachLe(v.name) && !(v.companyName ?? '').trim()) return { field: 'name', message: 'Có mã số thuế / căn cước thì phải có tên người mua hoặc tên công ty' };
    if (!(v.address ?? '').trim()) return { field: 'address', message: 'Có mã số thuế / căn cước thì phải có địa chỉ' };
    if (taxDigits(code).length === 12 && !email) return { field: 'email', message: 'Căn cước công dân (12 số) phải có email nhận hoá đơn' };
  }
  if (email && !EMAIL_RE.test(email)) return { field: 'email', message: 'Email không đúng định dạng' };
  return null;
}
