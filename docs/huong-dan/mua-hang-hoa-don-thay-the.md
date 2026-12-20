# Hoá đơn thay thế, điều chỉnh (MH40)

<!-- [2026-12-12 Nguyễn Văn Thủy] HDTT — hướng dẫn MH40 (đóng góp) -->
<!-- [2026-12-20 01:07 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — bước 3, 4 theo luật 16/12: lập phiếu điều chỉnh thay cho Bỏ ghi sổ -->

NCC xuất **hoá đơn thay thế** (thay cả hoá đơn cũ) hoặc **hoá đơn điều chỉnh** (chỉ phần tăng / giảm) cho hoá đơn đã vào phiếu nhập. Màn này nối: **hoá đơn gốc → phiếu nhập → hoá đơn mới**.

**Nhãn**
- <span style="color:#7c3aed">**Thay thế**</span> (tím): phiếu bỏ hoá đơn gốc, ghi hoá đơn mới.
- <span style="color:#ea580c">**Điều chỉnh**</span> (cam): phiếu giữ hoá đơn gốc, thêm hoá đơn điều chỉnh.
- Trạng thái: **Chưa xử lý** (đỏ) · **Đã xử lý** · **HĐ gốc chưa lập phiếu** (lập thẳng từ hoá đơn mới ở MH22) · **Không thấy HĐ gốc** (lấy hoá đơn gốc về trước).

**Xử lý**
1. MH22 có băng vàng *N hoá đơn thay thế / điều chỉnh chưa xử lý* — bấm một hoá đơn (hoặc mở MH40, bấm một dòng).
2. Hộp xử lý hiện chuỗi hoá đơn, phiếu nhập đang giữ hoá đơn gốc và **gợi ý thay đổi** (mặt hàng lệch số lượng / đơn giá / thuế so với hoá đơn mới). Phần mềm **không tự sửa dòng**.
3. Bấm **Xử lý và mở phiếu**:
   - Phiếu nhập **đã ghi sổ**: phần mềm lập một **phiếu điều chỉnh** (nháp, số mới) mang hoá đơn mới và mở ra. Phiếu cũ vẫn ghi sổ.
   - Phiếu nhập **còn nháp**: hoá đơn được thay / thêm ngay trên phiếu đó.
4. Sửa dòng theo gợi ý rồi bấm **Ghi sổ điều chỉnh** (phiếu nháp thì **Ghi sổ**). Lúc này phiếu cũ mới bị đảo bút toán, kho và thành *Đã được điều chỉnh*.

**Lưu ý**
- Ngày hạch toán giữ ngày cũ của phiếu; ngày hoá đơn = ngày hoá đơn mới.
- Phiếu nhập đã có phiếu điều chỉnh thì xử lý hoá đơn trên **phiếu điều chỉnh cuối**; chọn phiếu cũ sẽ bị từ chối và được chỉ sang phiếu đó.
- Phiếu cũ, bút toán đảo, lịch sử điều chỉnh và nhật ký đều được giữ.
