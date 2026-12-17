// [2026-12-17 11:00 PM Nguyễn Văn Thủy] KHO13 — mảnh dùng chung của màn phân tích chuyển kho (đóng góp)
import { ThanhTyLe } from '@/components/bieu-do/nho';
import { MUC, type Muc, type PhieuDangXuLy } from './api';

export function NhanMuc({ muc }: { muc: Muc }) {
  return <span className={`chip ${MUC[muc].lop}`} title={MUC[muc].title}>{MUC[muc].ten}</span>;
}

/** Thanh tồn so với max kèm số; đỏ khi hết, cam khi dưới một nửa. */
export function ThanhTon({ pt, chu }: { pt: number; chu: string }) {
  return <span className="ptck-ton"><ThanhTyLe pt={pt} mau={pt <= 0 ? '#DC2626' : pt < 50 ? '#D97706' : '#0F766E'} /><span className="mono">{chu}</span></span>;
}

/** Số phiếu chuyển đang xử lý của một cửa hàng; có phiếu nháp thì tô cảnh báo. Bấm để xem và mở phiếu. */
export function NutPhieu({ ds, onMo }: { ds: PhieuDangXuLy[]; onMo: () => void }) {
  if (!ds.length) return null;
  const nhap = ds.filter((p) => p.status === 'draft').length, cho = ds.length - nhap;
  return (
    <button type="button" className={`chip ptck-nut ${nhap ? 'chip-warn' : 'chip-flat'}`} title="Xem và mở phiếu" onClick={(e) => { e.stopPropagation(); onMo(); }}>
      {[nhap > 0 && `${nhap} nháp`, cho > 0 && `${cho} chờ nhận`].filter(Boolean).join(' · ')}
    </button>
  );
}
