# NT-BH-126 · Khối Kết nối bot ở Cài đặt bán hàng
<!-- [2026-12-16 12:20 AM Võ Hoàng] NGHIEM-THU — NT-BH-126: tạo phiếu (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng (module `pos`) |
| Màn hình | BH17 Cài đặt bán hàng, khối ⑦ |
| Bộ phận yêu cầu | Bán hàng |
| Ngày tạo | 16/12/2026 |
| Trạng thái | Chờ nghiệm thu (yêu cầu chốt 16/12/2026) |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị

Cổng API cho bot (NT-BH-109) đã có nhưng màn Khoá API (HT02) không có phạm vi `pos:online`, nên không lập được khoá cho bot trên giao diện. Người quản trị cần một chỗ lấy đủ thông tin gửi bên triển khai bot: địa chỉ, khoá, tài liệu.

## 2. Khai báo trước

Công tắc BH17 "Đơn online (bot / lập tay) chờ ở máy bán". Người tạo khoá có quyền `users:write` (mặc định chủ đơn vị).

## 3. Các bước thao tác

1. Vào BH17, khối ⑦, bật Đơn online → hiện khối Kết nối bot. Bấm Ghi.
2. Đặt tên khoá, bấm Tạo khoá.
3. Bấm Chép thông tin gửi bên bot, Tải tài liệu API; gửi bên bot.
4. Không dùng nữa: bấm Thu hồi.

## 4. Cách làm

- Dùng lại action khoá API của lõi (`core.api-key.list` / `create` / `delete`). Không thêm bảng, migration, quyền hay API.
- Khoá tạo ở đây luôn chỉ có phạm vi `pos:online`. Khoá hiện đầy đủ một lần, không lưu ở trình duyệt; lõi chỉ giữ bản băm và ghi nhật ký tạo / thu hồi.
- Tài liệu gửi đi: `modules/pos/docs/api-don-online.md`, lúc tải thì điền địa chỉ đang mở. Test giữ tài liệu nhắc đủ mọi cổng bot.

## 5. Kết quả mong đợi

| Mục | Mong đợi |
|---|---|
| Tắt Đơn online | Không có khối Kết nối bot |
| Bật nhưng chưa Ghi | Có khối, nhắc chưa ghi |
| Tạo khoá | Hiện khoá một lần; bảng có thêm dòng, chỉ hiện tiền tố |
| Bot gọi `shops` bằng khoá | 200, danh sách cửa hàng |
| Thu hồi | Dòng mất khỏi bảng; bot gọi lại nhận 401 |

Không có bút toán.

## 6. Trường hợp lệch chuẩn

| # | Làm thế này | Phần mềm phải |
|---|---|---|
| 1 | Người không có `users:write` mở BH17 | Không hiện khoá, không có nút tạo; gọi thẳng API nhận 403 |
| 2 | Công tắc tắt, bot gọi bằng khoá còn hiệu lực | 403 |
| 3 | Bot dùng khoá này gọi danh sách khoá API | 403 |
| 4 | Mở bằng `localhost` / địa chỉ mạng nội bộ / http | Nhắc mở bằng tên miền https trước khi gửi |

## 7. Kết quả chạy

| | |
|---|---|
| Ngày chạy | 16/12/2026, máy local |
| Test tự động | `apps/api/test/nt-bh-126-khoa-ket-noi-bot.test.ts` 2/2; `modules/pos/test/nt-bh-126-ket-noi-bot.test.ts` 5/5; `apps/api/test/nt-bh-109-don-online.test.ts` 7/7 |
| Tiêu chí lên mức | không đổi mức |

## 8. Biên bản nghiệm thu

| Ngày | Bộ phận | Kết quả | Ghi chú |
|---|---|---|---|

## 9. Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 16/12/2026 | Tạo phiếu |
