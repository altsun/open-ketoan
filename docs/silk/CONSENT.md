# Đồng ý đưa Silk Thread vào Bizcity Open Library

<!-- [2026-12-13 10:01 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — ghi theo lời chủ dự án -->

Ngày 13/12/2026, chủ dự án (Johnny Chu) xác nhận: **các contributor được ghi công đã đồng ý** đưa sợi vào Bizcity Open Library. Đây là lời chủ dự án ghi lại, không phải chữ ký riêng của từng người.

<!-- [2026-12-14 12:46 AM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 — mở rộng phạm vi từ thẻ sang nội dung -->
Ngày 14/12/2026, chủ dự án xác nhận các contributor được ghi công đã đồng ý đăng **cả nội dung** của các sợi trong bảng dưới lên trang công khai của Open Library. Đây cũng là lời chủ dự án ghi lại, không phải chữ ký riêng của từng người.

<!-- [2026-12-14 09:29 PM Johnny Chu - Chu Hoàng Anh] MAT-13 — thêm ba sợi -->
Cũng ngày 14/12/2026, chủ dự án xác nhận công bố thêm ba sợi `catalog.combo-identity`, `inventory.fifo-costing`, `pricing.fixed-selling-price`, cả thẻ lẫn nội dung. Cả ba mới ở mức đặc tả, chưa có mã. Đây là lời chủ dự án ghi lại; người soạn đặc tả giá bán cố định chưa rõ, nhận ra mình thì rút lại được theo mục dưới.

Phạm vi: thẻ của sợi (ý định, trạng thái, ghi công, link tới tệp ở commit cố định) và nội dung có cấu trúc (ý định, cảnh báo, quy tắc kèm link nguồn, luồng, ví dụ, test, ghi chú nghiệm thu và dùng lại). Sợi phải khai `sharing: library` và trỏ `consent_ref` về tệp này.

silk-scope: content

| Silk ID |
|---|
| `accounting.debt-reconciliation` |
| `accounting.posting-traceability` |
| `catalog.combo-identity` |
| `catalog.item-identity` |
| `inventory.fefo-picking` |
| `inventory.fifo-costing` |
| `inventory.fifo-picking` |
| `inventory.short-receipt-return` |
| `inventory.stock-transfer` |
| `inventory.transfer-request` |
| `pricing.fixed-selling-price` |
| `sales.pos-line-money` |

<!-- [2026-12-16 09:36 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — thêm một sợi -->
Ngày 16/12/2026, chủ dự án xác nhận công bố thêm sợi `sales.pos-line-money`, cả thẻ lẫn nội dung. Đây là lời chủ dự án ghi lại, không phải chữ ký riêng của người được ghi công (Võ Hoàng); rút lại được theo mục dưới.

<!-- [2026-12-14 04:57 PM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 — tài khoản GitHub của người được ghi công -->
Tài khoản GitHub (chủ dự án xác nhận 14/12/2026), để sợi có `contributors: [gh:…]` hiện ở portfolio: Johnny Chu `hoanganh8389`, Nguyễn Văn Thủy `Thuy2k`, Võ Hoàng `H-Joyy`. Người chưa được xác nhận tài khoản chỉ hiện tên trong mục "Ghi công".

<!-- [2026-12-16 08:15 PM Johnny Chu - Chu Hoàng Anh] MAT-14/ON-11 — chủ dự án đồng ý công bố tri thức lỗi -->
## Tri thức lỗi (bản đồ lỗi)

Ngày 16/12/2026, chủ dự án (Johnny Chu) đồng ý đưa **tri thức lỗi** của open-ketoan vào Bizcity Open Library: các tệp `*.failure-map.json` (bản đồ lỗi của từng màn: trường, thao tác, lỗi có thể gặp, câu hỏi còn mở), loại `failure-knowledge` của Open Neuralese. Đây là lời chủ dự án ghi lại, không phải chữ ký riêng của từng người viết bản đồ lỗi.

Phạm vi: mọi `*.failure-map.json` ở commit được công bố, trừ dữ liệu thử dưới `fixtures/` và `test/`. Chỉ tệp qua khuôn `failure-map` của bizcity-platform mới được đưa vào; tệp sai khuôn bị bỏ và báo lại, không sửa hộ. Thư viện chỉ chép lời khai của repo, không chứng nhận bản đồ lỗi là đúng; ngữ cảnh đầy đủ trỏ tệp ở commit ghim.

Chưa gồm: hợp đồng (`*.schema.json`) và bằng chứng chạy của open-ketoan — cần đồng ý riêng.

**Rút lại:** người được ghi công mở PR hoặc issue nêu Silk ID; sợi đó trở về `sharing: repo` và bị gỡ ở lần dựng index kế tiếp; muốn chỉ rút nội dung mà giữ thẻ thì bỏ Silk ID khỏi phạm vi nội dung. Bản đã nằm trong lịch sử Git vẫn còn.

Đồng ý công bố không phải là duyệt nghiệp vụ: trạng thái kiểm chứng và nghiệm thu của sợi giữ nguyên.
