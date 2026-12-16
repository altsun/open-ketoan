// [2026-12-16 12:28 AM Võ Hoàng] PHASE-047 MH-16 — vùng danh sách luôn ở đúng một trạng thái (R-UX-5 của lõi): lỗi khi chưa có dữ liệu thì chỉ hiện hộp lỗi, không quay vòng tải mãi bên dưới (đóng góp)

/** Trạng thái vùng danh sách: đang tải, lỗi (chưa có dữ liệu để vẽ), hoặc đã có dữ liệu. */
export type TrangThaiVung = 'tai' | 'loi' | 'san';

/**
 * Chọn trạng thái vùng danh sách từ kết quả tải.
 * Có lỗi mà đã có dữ liệu cũ (tải lại hỏng) ⇒ vẫn vẽ dữ liệu cũ, hộp lỗi hiện phía trên.
 */
export function trangThaiVung(q: { isLoading: boolean; coDuLieu: boolean; loi: unknown }): TrangThaiVung {
  if (q.loi && !q.coDuLieu) return 'loi';
  if (q.isLoading || !q.coDuLieu) return 'tai';
  return 'san';
}
