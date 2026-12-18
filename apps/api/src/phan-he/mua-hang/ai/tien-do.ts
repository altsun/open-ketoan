// @bizcity-layer D modules/mua-hang
// [2026-12-17 11:45 AM Nguyễn Văn Thủy] HD — TIẾN ĐỘ ĐỌC BẰNG AI: mỗi lượt đọc (hợp đồng, chính sách, hoá đơn) ghi từng việc đang làm để màn hình
// hỏi mỗi giây và hiện trực tiếp. Chỉ nằm trong bộ nhớ, chỉ người bấm đọc xem được, tự hết hạn — nhật ký lâu dài vẫn là JSONL (đóng góp)
import { z } from 'zod';

export type GiaiDoan = 'gui' | 'xem' | 'viet' | 'doi_chieu';
export interface DongTienDo { giay: number; loai: 'viec' | 'nghi' | 'loi'; chu: string }
export interface TienDo { giaiDoan: GiaiDoan; trangThai: 'dang' | 'xong' | 'loi'; dong: DongTienDo[]; dangNghi: string; kyTu: number; soDong: number; giay: number; imLangGiay: number }

/** Nơi nhận tiến độ. Bên đọc tài liệu chỉ gọi, không biết ai đang xem. */
export interface BaoTienDo {
  viec(chu: string, giaiDoan?: GiaiDoan): void;
  /** Bản tóm tắt suy nghĩ của AI, đến từng mẩu. */
  nghi(mau: string): void;
  /** Kết quả AI đang viết, đến từng mẩu. */
  viet(mau: string): void;
  /** Bắt đầu một lượt gọi mới (đọc lại): đếm lại từ đầu. */
  luotMoi(): void;
}

export const maTienDoInput = z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional();

/** Khối trong JSON kết quả → câu báo cho người dùng. Khoá không có ở đây thì không báo. */
const KHOI: Record<string, string> = {
  van_ban: 'thông tin văn bản', cac_ben: 'các bên ký', hieu_luc: 'hiệu lực', gia_tri: 'giá trị', thanh_toan: 'điều kiện thanh toán', gia_theo_giai_doan: 'giá theo giai đoạn',
  bang_gia: 'bảng giá', chinh_sach: 'chính sách thương mại', chuong_trinh: 'chương trình', giao_hang: 'giao hàng, đổi trả', che_tai: 'chế tài', dieu_khoan: 'điều khoản',
  ghi_tay: 'chữ viết tay', canh_bao: 'cảnh báo', hoa_don: 'hoá đơn', nguoi_ban: 'người bán', nguoi_mua: 'người mua', dong: 'dòng hàng', tong: 'tổng tiền',
};
const TOI_DA_DONG = 300; const TOI_DA_LUOT = 500; const HET_HAN_MS = 15 * 60_000;

interface Luot { batDau: number; tinHieu: number; ketThuc: number | null; giaiDoan: GiaiDoan; trangThai: TienDo['trangThai']; dong: DongTienDo[]; dangNghi: string; duoi: string; daThay: Set<string>; kyTu: number; soDong: number }
const kho = new Map<string, Luot>();
const khoa = (tenantId: string, nguoiId: string, ma: string) => JSON.stringify([tenantId, nguoiId, ma]);

function don(now: number) {
  for (const [k, l] of kho) if (now - l.tinHieu > HET_HAN_MS) kho.delete(k);
  while (kho.size >= TOI_DA_LUOT) kho.delete(kho.keys().next().value!);
}

function taoBao(l: Luot): BaoTienDo {
  const them = (loai: DongTienDo['loai'], chu: string) => {
    const t = chu.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    if (!t) return;
    l.dong.push({ giay: Math.round((Date.now() - l.batDau) / 1000), loai, chu: t.slice(0, 500) });
    if (l.dong.length > TOI_DA_DONG) l.dong.shift();
  };
  const xaNghi = () => { them('nghi', l.dangNghi); l.dangNghi = ''; };
  return {
    viec(chu, giaiDoan) { l.tinHieu = Date.now(); xaNghi(); if (giaiDoan) l.giaiDoan = giaiDoan; them('viec', chu); },
    nghi(mau) {
      l.tinHieu = Date.now(); l.giaiDoan = 'xem'; l.dangNghi += mau;
      // đủ một đoạn (xuống dòng) hoặc đủ dài và hết câu → thành một dòng nhật ký
      for (let m = /\n|(?<=.{160}[.!?])\s/.exec(l.dangNghi); m; m = /\n|(?<=.{160}[.!?])\s/.exec(l.dangNghi)) { them('nghi', l.dangNghi.slice(0, m.index)); l.dangNghi = l.dangNghi.slice(m.index + 1); }
    },
    viet(mau) {
      l.tinHieu = Date.now();
      if (l.giaiDoan !== 'viet') { xaNghi(); l.giaiDoan = 'viet'; them('viec', 'Đã xem xong, đang ghi kết quả'); }
      l.kyTu += mau.length;
      // chỉ dò phần mới (giữ đuôi ngắn phòng khoá bị cắt giữa hai mẩu)
      const chu = l.duoi + mau; let cuoi = 0;
      for (const m of chu.matchAll(/"([a-z_]+)"\s*:/g)) {
        cuoi = m.index + m[0].length; const k = m[1]!;
        if (k === 'stt' || k === 'tinh_chat') l.soDong += 1;
        if (KHOI[k] && !l.daThay.has(k)) { l.daThay.add(k); them('viec', `Đang ghi: ${KHOI[k]}`); }
      }
      l.duoi = chu.slice(Math.max(cuoi, chu.length - 60));
    },
    luotMoi() { xaNghi(); l.duoi = ''; l.kyTu = 0; l.soDong = 0; l.daThay.clear(); },
  };
}

/** Chạy một lượt đọc có tiến độ; không có mã (gọi từ nơi khác) thì vẫn chạy bình thường. */
export async function voiTienDo<T>(tenantId: string, nguoiId: string, ma: string | undefined, chay: (bao: BaoTienDo) => Promise<T>): Promise<T> {
  const now = Date.now();
  const l: Luot = { batDau: now, tinHieu: now, ketThuc: null, giaiDoan: 'gui', trangThai: 'dang', dong: [], dangNghi: '', duoi: '', daThay: new Set(), kyTu: 0, soDong: 0 };
  if (ma) { don(now); kho.set(khoa(tenantId, nguoiId, ma), l); }
  const bao = taoBao(l);
  try {
    const kq = await chay(bao);
    bao.viec('Đọc xong'); l.trangThai = 'xong';
    return kq;
  } catch (e) {
    l.trangThai = 'loi'; l.dong.push({ giay: Math.round((Date.now() - l.batDau) / 1000), loai: 'loi', chu: 'Lượt đọc dừng vì lỗi' });
    throw e;
  } finally { l.ketThuc = Date.now(); }
}

/** Tiến độ của lượt do chính người này bấm; chưa có / đã hết hạn → null. */
export function docTienDo(tenantId: string, nguoiId: string, ma: string): TienDo | null {
  const l = kho.get(khoa(tenantId, nguoiId, ma));
  if (!l) return null;
  const now = l.ketThuc ?? Date.now();
  return { giaiDoan: l.giaiDoan, trangThai: l.trangThai, dong: l.dong, dangNghi: l.dangNghi.slice(-400), kyTu: l.kyTu, soDong: l.soDong, giay: Math.round((now - l.batDau) / 1000), imLangGiay: Math.round((now - l.tinHieu) / 1000) };
}
