# NT-KHO-016 · KHO08 hiện chứng từ nghiệp vụ kiêm phiếu nhập kho
<!-- [2026-12-16 04:00 PM kiennt] NGHIEM-THU — tạo phiếu; người dùng chốt yêu cầu 16/12/2026: "phiếu mua hàng kiêm luôn phiếu nhập thì phải hiển thị ra" (đóng góp) -->

| | |
|---|---|
| Phân hệ | kho |
| Màn hình | KHO08 Phiếu nhập kho |
| Bộ phận yêu cầu | Phòng kế toán |
| Ngày tạo | 16/12/2026 |
| Trạng thái | Chờ nghiệm thu |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị
Từ 0227, chứng từ nghiệp vụ (mua hàng, nhận chuyển kho, nhập xuất khác…) **tự kiêm phiếu nhập kho**: dòng của chính nó ghi sổ kho, không sinh "Phiếu nhập kho" con.
Hệ quả: KHO08 chỉ còn phiếu lập ở Kho, kế toán / thủ kho tạo phiếu mua hàng xong không thấy lần nhập đó ở danh sách phiếu nhập kho.
Phiếu này đưa các chứng từ kiêm nhập trở lại KHO08 **dạng dòng chỉ xem**, không sinh lại phiếu ngầm trong sổ chứng từ (giữ quyết định 0227).

## 2. Khai báo trước
Không cần khai báo thêm.

## 3. Các bước thao tác
1. Lập và ghi sổ một phiếu mua hàng nhập kho (Mua hàng → Tổng hợp).
2. Vào Kho → Phiếu nhập kho (KHO08), chọn kỳ có ngày của phiếu mua.
3. Bấm một lần dòng của phiếu mua: khung Xem nhanh hiện dòng hàng, kho, lô.
4. Bấm đúp (hoặc Xem): mở thẳng phiếu mua hàng.

## 4. Số liệu đầu vào

| Chứng từ | Chi nhánh | Mặt hàng | SL | Đơn giá |
|---|---|---|---|---|
| Phiếu mua nhập kho (ngày 20/10/2026) | CN-NA | PK1 | 12 | 50.000 |

## 5. Kết quả mong đợi

**Trên chứng từ / màn hình:**

| Mục | Mong đợi |
|---|---|
| Dòng ở KHO08 | Số chứng từ = số phiếu mua, Lý do nhập "Mua hàng", Chứng từ nguồn = phiếu mua (bấm mở), Số dòng 1, Giá trị 600.000, Trạng thái Đã ghi sổ |
| Xem nhanh | Dòng hàng đọc từ sổ kho: PK1 · 12 · kho, lô |
| Bấm đúp / Xem | Mở phiếu mua hàng (không mở form phiếu kho) |
| Lọc chi nhánh / kỳ / tìm | Áp dụng như phiếu lập ở Kho; tìm theo số chứng từ, mã NCC, mã / tên hàng |
| Nhận hàng chuyển kho | Đầu nhận hiện ở KHO08, nguồn "Chuyển kho" |
| KHO09 Phiếu xuất kho | Không đổi (không hiện chứng từ kiêm xuất) |
| Sổ chứng từ (HT18) | Không đổi: không có phiếu nhập kho con của phiếu mua |

**Bút toán:** không phát sinh — chỉ đổi cách hiển thị.

## 6. Ngoài phạm vi
- KHO09 hiện chứng từ kiêm xuất (bán hàng, POS… rất nhiều dòng) — chưa làm, cần chốt riêng.
- Sửa / huỷ ở KHO08 cho dòng kiêm: làm ở chứng từ gốc.

## 7. Kết quả chạy
- `test/phieu-kho.test.ts`, `test/quyen-thu-kho.test.ts`: 15/15 qua (sửa 2 kiểm tra cũ của 0227 "KHO08 không có dòng ngoài phiếu lập ở Kho" theo yêu cầu mới).

## Lịch sử
| Ngày | Nội dung |
|---|---|
| 16/12/2026 | Tạo phiếu theo yêu cầu người dùng; làm và chạy test |
| 16/12/2026 | Người dùng yêu cầu: Lý do nhập chỉ ghi theo chứng từ nguồn, bỏ chữ "(kiêm phiếu nhập)" |
