# Hiện trạng không gian làm việc
<!-- [2026-12-20 04:37 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — bộ mockup, nghiệp vụ, hiện trạng không gian làm việc -->

**Phần mềm hiện tại: 25 / 72 điểm, khoảng 35%.** Chấm mức đáp ứng sáu tình huống W01 tới W06 ở `e92391bde`, không phải chất lượng chung. Bên soạn tài liệu tự chấm; Nhóm Lõi cần xem lại trước khi dùng để ra quyết định. Prototype không cộng vào điểm này.

## Hai lỗi nên sửa trước

Đo ngày 20/12/2026 trên hai thành phần thật `TabWorkspace` và `WindowDock`, trong Chromium. Các màn nghiệp vụ được thay bằng màn thử, không gọi API. Chạy lại: [do-phieu-do.mjs](bang-chung/do-phieu-do.mjs).

| Lỗi | Đo được | Nguyên nhân trong mã | Việc |
|---|---|---|---|
| Phiếu dở của người trước hiện cho người sau | Ô "Phiếu của người A" hiện ở thanh dưới của người B | [WindowDock.tsx:31](../../../apps/web/src/layout/WindowDock.tsx#L31) dùng một khoá `ketoan.hop-thoai.v1` cho mọi người; [auth.tsx:121](../../../apps/web/src/lib/auth.tsx#L121) đăng xuất không xoá | BL-20 |
| Mở thẻ thứ 21 làm mất phiếu dở | Trước: 20 thẻ, 1 phiếu dở. Sau: 20 thẻ, 0 phiếu dở | [TabWorkspace.tsx:123](../../../apps/web/src/layout/TabWorkspace.tsx#L123) bỏ thẻ cũ nhất mà không gọi `baoDongThe`, nên thanh phiếu dở hiểu là người dùng đã đóng hẳn | BL-21 |

Khi người dùng tự đóng thẻ thì phiếu dở **được giữ**, vì [TabWorkspace.tsx:149](../../../apps/web/src/layout/TabWorkspace.tsx#L149) có gọi `baoDongThe`. Lỗi thứ hai chỉ ở đường tự đóng.

**Chưa đo:** hai lỗi này trên bản cài có máy chủ và tài khoản thật.

## Ma trận

| Màn | Đang có | Còn thiếu | Cách làm |
|---|---|---|---|
| W01 Bàn làm việc | Tổng quan `apps/web/src/features/launcher/TongQuanPage.tsx`, giống nhau cho mọi vai; HT08; bàn làm việc mua hàng; thanh "Nghiệp vụ cần xử lý" gom theo nhóm menu | Việc theo ghế, số theo phạm vi, khối theo vai | Mở rộng Tổng quan; HT08 và bàn phân hệ giữ nguyên (Q035-3 của PHASE-035) |
| W02 Đổi nơi làm việc | `ChiNhanhLamViec.tsx`, Alt+B, HT04. Máy chủ chỉ dùng chi nhánh đang chọn khi chứng từ chưa có chi nhánh: điểm tốt, giữ | Khái niệm ghế, giờ hết, xem trước ảnh hưởng. Chi nhánh bị thu hồi thì tự về chi nhánh đầu, không báo | Mở rộng nút có sẵn |
| W03 Thẻ, phiếu làm dở | Nhớ 20 thẻ, thu nhỏ phiếu, mở lại đúng nội dung trên cùng máy | Theo người, sang máy khác, so chứng từ gốc, xét lại quyền | Giữ giao diện, thêm phần máy chủ |
| W04 Khung chứng từ | Chi tiết và hành trình chứng từ, API đã có; View Framework §8.2 mô tả Document Workspace | Khung chung, bước tiếp theo và ai làm được, trao đổi gắn chứng từ | Làm theo PHASE-047, không mở khung mới |
| W05 Mẫu bàn, bộ lọc | "Bộ lọc của tôi" theo người, lưu trên trình duyệt; lõi có `core.me.meta` | App chưa gắn phần lõi đó; chưa có mẫu theo vai, chưa chia sẻ được bộ lọc | Gắn cái lõi đã có trước |
| W06 Máy dùng chung | Đăng xuất; kết ca bán ở BH15 | Dọn máy, bàn giao, tự khoá màn, nhật ký ghế và máy | Bổ sung vào Đăng xuất; BH15 giữ nguyên |

## Bảng điểm

Mỗi trục 0 đến 2: 0 là chưa có, 1 là một phần, 2 là đủ cho tình huống và có bằng chứng chạy.

| Màn | Đúng nguồn | Thiếu dữ liệu, ngoại lệ | Quyền, riêng tư | Truy vết | Xử lý tại chỗ | Đã chạy thử | Cộng / 12 |
|---|---:|---:|---:|---:|---:|---:|---:|
| W01 Bàn làm việc | 1 | 0 | 1 | 1 | 1 | 0 | **4** |
| W02 Đổi nơi làm việc | 1 | 0 | 2 | 0 | 1 | 0 | **4** |
| W03 Thẻ, phiếu làm dở | 1 | 0 | 0 | 0 | 1 | 1 | **3** |
| W04 Khung chứng từ | 2 | 1 | 1 | 2 | 1 | 1 | **8** |
| W05 Mẫu bàn, bộ lọc | 1 | 0 | 1 | 0 | 1 | 0 | **3** |
| W06 Máy dùng chung | 0 | 0 | 0 | 1 | 1 | 1 | **3** |
| **Cộng / 12** | **6** | **1** | **5** | **4** | **6** | **3** | **25** |

## Nguồn thiếu

`Open-Ketoan-Workspace.pdf` không có trong repo và trên máy, nên chưa đối chiếu.
