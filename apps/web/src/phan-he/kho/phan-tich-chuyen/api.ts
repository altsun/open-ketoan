// [2026-12-17 11:00 PM Nguyễn Văn Thủy] KHO13 — kiểu dữ liệu + gọi API phân tích chuyển kho (đóng góp)
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type Muc = 'het' | 'nhieu' | 'it' | 'du';
export interface CuaHang { code: string; name: string; warehouse: string; soMa: number; thieu: number; het: number; nhieu: number; it: number; can: number; nhap: number; dat: number }
export interface Dong { sku: string; name: string; unit: string; max: number; ton: number; dangVe: number; nhap: number; can: number; capDuoc: number; khoTon: number; muc: Muc }
export interface PhieuDangXuLy { id: string; docNo: string; docDate: string; shopCode: string; status: 'draft' | 'shipped'; soDong: number; sl: number; createdBy: string }
/** Lịch chuyển kho: thu 1 = thứ Hai … 7 = Chủ nhật. */
export interface Lich { thu: number[]; tuGio: string; denGio: string; phuTrach: string; soXe: string; ghiChu: string }
export interface LichCuaHang { code: string; name: string; lich: Lich | null; daLap: boolean }
export interface PhanTich {
  ngay: string; thu: number; parent: { code: string; name: string }; fromWarehouse: string; warehouses: { code: string; name: string }[]; chuaKhaiMax: number; can: number; khoCo: number;
  cuaHang: CuaHang[]; lines: Dong[]; lich: LichCuaHang[]; phieu: PhieuDangXuLy[];
}

/** Kho tổng = chi nhánh cấp "branch" (có cửa hàng trực thuộc). */
export function useKhoTong() {
  return useQuery({
    queryKey: ['kho', 'kho-tong'], staleTime: 60_000,
    queryFn: async () => {
      const ds = (await api.get<{ branches: { code: string; name: string; level: string; parentCode: string | null; isActive: boolean }[] }>('/api/v1/stock/hierarchy')).branches;
      return { khoTong: ds.filter((b) => b.level === 'branch' && b.isActive), chaCua: new Map(ds.map((b) => [b.code, b.level === 'shop' ? b.parentCode ?? '' : b.code])) };
    },
  });
}
export function usePhanTich(branchCode: string, fromWarehouse: string, shopCode: string) {
  return useQuery({ queryKey: ['kho', 'phan-tich-chuyen', branchCode, fromWarehouse, shopCode], enabled: Boolean(branchCode),
    queryFn: () => api.get<PhanTich>('/api/v1/stock/transfer-analysis', { branchCode, fromWarehouse: fromWarehouse || undefined, shopCode: shopCode || undefined }) });
}

export const luuLich = (branchCode: string, items: { shopCode: string; lich: Lich }[]) => api.put<{ saved: number }>('/api/v1/stock/transfer-schedules', { branchCode, items });

export const THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const tenThu = (t: number) => (t === 7 ? 'Chủ nhật' : `Thứ ${['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy'][t - 1]}`);
export const gioLich = (l: Lich) => [l.tuGio, l.denGio].filter(Boolean).join(' – ');

export const MUC: Record<Muc, { ten: string; lop: string; thuTu: number; title: string }> = {
  het: { ten: 'Hết hàng', lop: 'chip-crit', thuTu: 0, title: 'Cửa hàng không còn tồn' },
  nhieu: { ten: 'Thiếu nhiều', lop: 'chip-warn', thuTu: 1, title: 'Tồn dưới một nửa tồn max, hoặc dưới tồn min' },
  it: { ten: 'Thiếu ít', lop: 'chip-flat', thuTu: 2, title: 'Tồn từ một nửa tồn max trở lên' },
  du: { ten: 'Đủ', lop: 'chip-ok', thuTu: 3, title: 'Đủ tồn max, tính cả hàng đang về và phiếu nháp' },
};
