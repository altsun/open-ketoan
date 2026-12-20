-- [2026-12-20 09:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-30: mã người ổn định trên phiếu chuyển kho (82 §3 Δ5)
-- =============================================================================
-- 0261 chỉ THÊM CỘT vào stock_transfer_docs: ba mã người (user:<id> hoặc apikey:<id>). Cột *_by cũ giữ TÊN hiển thị, tên đổi được
--      và trùng được nên không dùng để so "người duyệt khác người lập".
--      Phiếu có trước 0261 để NULL (không đoán mã từ tên). Không đổi quyền, không đổi sổ. Quay lui: DROP ba cột.
-- =============================================================================

ALTER TABLE stock_transfer_docs
  ADD COLUMN IF NOT EXISTS created_actor text,
  ADD COLUMN IF NOT EXISTS edited_actor  text,
  ADD COLUMN IF NOT EXISTS shipped_actor text;

COMMENT ON COLUMN stock_transfer_docs.created_actor IS 'Mã người lập phiếu: user:<id> hoặc apikey:<id>; NULL = phiếu có trước 0261.';
COMMENT ON COLUMN stock_transfer_docs.edited_actor IS 'Mã người ghi nội dung phiếu gần nhất (lập, sửa, tách Z, sửa khi điều chỉnh); NULL = chưa ghi lại từ 0261.';
COMMENT ON COLUMN stock_transfer_docs.shipped_actor IS 'Mã người duyệt xuất; NULL = chưa duyệt xuất hoặc duyệt trước 0261.';
