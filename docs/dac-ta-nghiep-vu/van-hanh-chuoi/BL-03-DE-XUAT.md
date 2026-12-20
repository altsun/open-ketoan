<!-- [2026-12-20 09:40 PM Johnny Chu - Chu Hoàng Anh] BL-03 — đề xuất chờ chữ chốt: một lần thu chỉ ghi tiền một lần khi đến từ hai cửa -->
# BL-03 · Một lần thu, một lần ghi tiền (đề xuất, chờ chữ chốt)

<!-- [2026-12-20 10:16 PM Johnny Chu - Chu Hoàng Anh] BL-03 — chủ chốt Q1 ngày 20/12: nhận collectionId vào hợp đồng cửa nạp -->
**Trạng thái: Q1 đã chốt (chủ dự án, 20/12/2026): nhận `collectionId` tuỳ chọn vào hợp đồng cửa nạp. Q2, Q3 đã chốt theo đề xuất (chủ dự án, 20/12/2026). Chưa code.** <!-- [2026-12-20 10:31 PM Johnny Chu - Chu Hoàng Anh] BL-03 — chủ chốt Q2, Q3 theo đề xuất --> Sửa sẽ chạm [hợp đồng cửa nạp](../../contracts/BIZCITY-LEDGER-INTAKE-v1.md) và Kernel.

## 1. Hiện trạng đã đo

apps/api/test/bl-03-mot-lan-thu-mot-but-toan.test.ts (tệp vào bằng PR sau, khi dòng giữ chỗ đã ở `main`; 6/6 trên `2fafe1db5`), số liệu giả lập: phiếu bán có `payments` 400.000 và phiếu `customer_payment` 400.000 cho cùng bill, cùng mã giao dịch ⇒ tiền mặt trên sổ **800.000**. Đúng như vậy cả khi phiếu thu đến trước và khi hai cửa gửi đồng thời.

Đối chứng cùng tệp: hai lần trả **thật** cùng 400.000 trên một bill 1.000.000 đều được nhận. Vì vậy **mã bill + số tiền + hình thức không phân biệt được** lần thu trùng với lần trả tiếp; không dùng chúng làm khoá.

## 2. Đề xuất

| Điểm | Nội dung |
|---|---|
| Định danh | Trường tuỳ chọn **`collectionId`**, do bên gửi cấp **tại lúc nhận tiền**: `payments[].collectionId` (phiếu bán, trả hàng) và `collectionId` đầu phiếu `customer_payment`. Lên bản phụ của hợp đồng cửa nạp |
| Vì sao không dùng `reference` | `reference` là chữ tự do, đang dùng làm số phiếu thu; không có cam kết duy nhất |
| Phạm vi duy nhất | (đơn vị, `collectionId`, chiều thu / chi). Giữ bằng chỉ mục duy nhất, ghi **trong cùng giao dịch** định khoản |
| Đến sau là phiếu thu | Cả phiếu thu trùng: giữ chờ, chỉ tới chứng từ đã ghi tiền |
| Đến sau là phiếu bán | **Không** từ chối phiếu bán (sẽ mất doanh thu, giá vốn). Ghi phần hàng như thường, **không** sinh dòng tiền của lần thu đã ghi; bằng chứng ghi rõ chứng từ nào đã giữ tiền |
| Đồng thời | Chỉ mục duy nhất quyết định một bên thắng; bên kia chạy lại theo hai dòng trên |
| Hết giờ / gửi lại | Cùng `docKey` + `version` đã chống trùng như hiện nay. Phiên bản mới của cùng `docKey` giữ quyền với `collectionId` của nó |
| Huỷ | Huỷ / đảo chứng từ đang giữ thì nhả mã, để cửa kia ghi lại được |
| Hoàn một phần | Mỗi lần hoàn có `collectionId` riêng, chiều chi; không nhả mã của lần thu gốc; số hoàn không vượt số đã thu |
| Lệch số | Cùng mã nhưng khác số tiền, hình thức hoặc chi nhánh ⇒ giữ chờ, không chọn bên |
| Thiếu mã | Không đoán. Cùng bill, cùng hình thức, cùng số tiền ⇒ phát hiện "cần xác minh" (xem Q2) |

Không cộng trùng hai phía hạch toán của một lần thu: khi bỏ dòng tiền thì bỏ cả phần công ty (`companySide`) đi kèm.

## 3. Dữ liệu cũ

Quét **chỉ đọc**: cặp (phiếu bán có `payments`, phiếu `customer_payment` còn hiệu lực có `lines[].invoiceDocKey` trỏ phiếu bán đó), cùng hình thức và số tiền. Xếp hai nhóm: (a) số phiếu thu trùng `reference` của phiếu bán: nghi mạnh; (b) còn lại: chỉ là ứng viên. In danh sách cho kế toán xác nhận; **không tự đảo, không tự xoá**. Sửa bằng điều chỉnh / bút toán đảo có người duyệt.

## 4. Câu hỏi cần chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Nhận `collectionId` vào hợp đồng cửa nạp? | **Đã chốt 20/12:** có, tuỳ chọn |
| Q2 | Thiếu mã mà nghi trùng: nhắc hay giữ chờ? Bàn giao 20/12 ghi "chuyển xác minh"; R-GATE-9 mặc định cho qua và cảnh báo | **Đã chốt 20/12:** mặc định cảnh báo, ghi sổ bình thường; đơn vị bật nghiêm thì giữ chờ |
| Q3 | Bên gửi nào phải cấp mã trước (open-pos, máy bán, BH10)? | **Đã chốt 20/12:** chốt cùng L1-13. **Chưa kiểm** bên gửi nào đang gửi cả hai cửa |

## 5. Nghiệm thu khi làm

Ba ca `it.fails` đổi thành `it`; ba ca đối chứng vẫn xanh; thêm: hết giờ rồi gửi lại, hoàn một phần, huỷ rồi ghi lại, lệch số cùng mã, số dư cuối, chạy bản quét trên dữ liệu giả có cả hai nhóm. L1-C12 lấy kết quả từ các ca này.
