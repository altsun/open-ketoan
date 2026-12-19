// @bizcity-layer D modules/kho
// [2026-11-13 05:30 PM kiennt] PHAN-QUYEN — bản thử: phân hệ Kho tự đăng ký màn hình + thao tác (thêm / sửa / huỷ / nút riêng); quyền khai ở permissions[] của manifest (đóng góp)
import { dangKyManHinh } from '../../modules/access/man-hinh.js';
dangKyManHinh({
  key: 'kho.chuyen-kho', ma: 'KHO01', nhom: 'Kho', nhan: 'Phiếu chuyển kho', duongDan: '/kho/chuyen-kho',
  thaoTac: {
    xem: { quyen: 'kho:chuyen-kho-xem', nhan: 'Xem', loai: 'xem' },
    them: { quyen: 'kho:chuyen-kho-lap', nhan: 'Thêm', loai: 'ghi' },
    sua: { quyen: 'kho:chuyen-kho-sua', nhan: 'Sửa', loai: 'ghi' },
    nhan: { quyen: 'kho:chuyen-kho-nhan', nhan: 'Nhận hàng / bỏ nhận', loai: 'ghi' },
    // [2026-12-19 09:19 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: tách duyệt xuất / điều chỉnh / duyệt điều chỉnh khỏi Sửa, từ chối khỏi Huỷ (82 §5.2)
    duyetXuat: { quyen: 'kho:chuyen-kho-duyet-xuat', nhan: 'Duyệt xuất', loai: 'ghi' },
    dieuChinh: { quyen: 'kho:chuyen-kho-dieu-chinh', nhan: 'Mở / huỷ điều chỉnh', loai: 'ghi' },
    duyetDieuChinh: { quyen: 'kho:chuyen-kho-duyet-dieu-chinh', nhan: 'Duyệt điều chỉnh', loai: 'ghi' },
    huy: { quyen: 'kho:chuyen-kho-huy', nhan: 'Huỷ', loai: 'huy' },
    tuChoi: { quyen: 'kho:chuyen-kho-tu-choi', nhan: 'Từ chối nhận (bên nhận)', loai: 'huy' },
  },
});
// [2026-12-09 kiennt] NT-KHO-011 — KHO02 không mượn kéo theo từ documents:read / write: quyền kiểm kê đi đúng `roles` khai ở manifest
//   (ghi nhận / quyết định xử lý chênh lệch sinh bút toán — Kế toán không tự có quyền quyết định) (đóng góp)
dangKyManHinh({
  key: 'kho.kiem-ke', ma: 'KHO02', nhom: 'Kho', nhan: 'Kiểm kê kho', duongDan: '/kho/kiem-ke',
  khongKeoTheo: true,
  thaoTac: {
    xem: { quyen: 'kho:kiem-ke-xem', nhan: 'Xem', loai: 'xem' },
    them: { quyen: 'kho:kiem-ke-lap', nhan: 'Thêm', loai: 'ghi' },
    sua: { quyen: 'kho:kiem-ke-sua', nhan: 'Sửa nháp', loai: 'ghi' },
    ghiNhan: { quyen: 'kho:kiem-ke-ghi-nhan', nhan: 'Ghi nhận chênh lệch', loai: 'ghi' },
    boGhiNhan: { quyen: 'kho:kiem-ke-bo-ghi-nhan', nhan: 'Bỏ ghi nhận', loai: 'huy' },
    xacMinh: { quyen: 'kho:kiem-ke-xac-minh', nhan: 'Xác minh', loai: 'ghi' },
    quyetDinh: { quyen: 'kho:kiem-ke-quyet-dinh', nhan: 'Quyết định xử lý', loai: 'ghi' },
    huyQuyetDinh: { quyen: 'kho:kiem-ke-huy-quyet-dinh', nhan: 'Huỷ quyết định', loai: 'huy' },
  },
});
