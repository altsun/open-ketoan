# Lane 2 · H-Joyy: giao diện, bán hàng, không gian làm việc
<!-- [2026-12-20 07:12 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — chia 29 việc thành bốn lane, scoreboard cho từng lane -->

## Bắt đầu

**Trợ lý AI nhận trang này:** đọc [cách làm một việc](CACH-LAM.md) trước, chạy `node docs/dac-ta-nghiep-vu/chia-viec/scoreboard.mjs --lane 2` để lấy việc đầu tiên, rồi báo kế hoạch cho người dùng trước khi sửa mã.

**Đọc thêm:** [Nghiệp vụ không gian làm việc](../khong-gian-lam-viec/khong-gian-lam-viec.md), [hiện trạng và hai lỗi cần sửa trước](../khong-gian-lam-viec/HIEN-TRANG.md), [mockup W01 tới W06](../khong-gian-lam-viec/man-hinh-ban-ba.pdf), [nghiệp vụ M04, M07, M08](../van-hanh-chuoi/van-hanh-chuoi.md), [View Framework](../../phases/PHASE-047-VIEW-FRAMEWORK/40-MASTER-CHECKLIST.md), [đối soát QR §3](../../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/26-THIET-KE-S048-21.md).

**Phạm vi:** `apps/web/src/layout/**`, `apps/web/src/components/**`, `modules/pos/**`, phần bán hàng và tiền gửi. Không sửa `TongQuanPage.tsx`: lane 3 giữ. Phần VFER nằm trong open-silk thì hoanganh8389 duyệt và phát hành (L1-15).

**Làm trước:** BL-20, BL-21, BL-01. Ba việc nhỏ, không chờ ai, đang làm lộ hoặc mất phiếu nhập dở và báo nhầm hết việc.

## A. VFER, UIF/View: trạng thái dữ liệu, che trường

| Mã | Việc | Chờ | Ca nghiệm thu | Trạng thái |
|---|---|---|---|---|
| BL-01 | Phân biệt hết việc, thiếu quyền, thiếu dữ liệu. Dùng `State` có sẵn của lõi | — | UAT34 | ☐ |
| BL-13 | Thấy số lượng mà không thấy giá: báo cáo kho, HT18, tệp xuất | L1-06 | L2-C01 | ☐ |
| S047-45 | Bảng dữ liệu dùng lưới của lõi | — | — | theo PHASE-047 |
| S047-46 | Thanh danh sách dùng bộ thao tác của lõi | S047-45 | — | theo PHASE-047 |
| S047-48 | Hộp thoại và ô nhập dùng bộ của lõi | S047-45 | — | theo PHASE-047 |
| S047-49 | Một phiếu thử dùng khung chứng từ của lõi | S047-48 | — | theo PHASE-047 |
| S047-50 | Khung menu, thẻ, cửa sổ dùng bộ của lõi | BL-20, BL-21 | — | theo PHASE-047 |

## B. Bán hàng, dòng tiền, QR

| Mã | Việc | Chờ | Ca nghiệm thu | Trạng thái |
|---|---|---|---|---|
| BL-08 | Độ đủ dữ liệu của từng cửa hàng | — | UAT21 | ☐ |
| BL-07 | Nối ca bán với phiếu nộp, ghi số thực nhận | L1-13 | UAT41, UAT42 | ☐ |
| BL-18 | Sao kê, ghép và bỏ ghép bill QR. Chính là S048-23 | L1-13, BL-03 | UAT43, UAT44, UAT45 | theo PHASE-048 · S048-23 |

## C. Không gian làm việc: khung thẻ, ghế, phiếu dở

Bàn làm việc theo vai (BL-25) và khung chứng từ chung (BL-27) do lane 3 làm. Lane 3 chờ BL-01, BL-23 và S047-49 của lane này.

| Mã | Việc | Chờ | Ca nghiệm thu | Trạng thái |
|---|---|---|---|---|
| BL-20 | Thẻ và phiếu dở tách theo bộ sổ và người dùng; đăng xuất thì dọn khỏi máy | — | UAT81 | ☐ |
| BL-21 | Quá 20 thẻ thì hỏi, không tự đóng thẻ có phiếu dở | — | UAT72 | ☐ |
| BL-22 | Thẻ, mục ghim, bộ lọc của tôi lưu trên máy chủ | L1-12 | L2-C02 | ☐ |
| BL-23 | Dải ghế đang ngồi, đổi ghế, xem trước ảnh hưởng. Phần giờ hết uỷ quyền làm sau L1-02 | — | UAT63, UAT66, UAT67 | ☐ |
| BL-24 | Phiếu dở trên máy chủ, nhận ra chứng từ gốc đã đổi, bàn giao | BL-20, L1-12 | UAT68, UAT70, UAT71, UAT82 | ☐ |
| BL-26 | Thẻ xét lại quyền khi đổi ghế | BL-23 | UAT69 | ☐ |
| BL-28 | Bộ lọc dùng chung theo vai | BL-22 | UAT80 | ☐ |
| BL-29 | Nhật ký ghế, máy, phiếu dở gốc | L1-05, BL-24 | UAT83 | ☐ |

## Ca nghiệm thu riêng của lane

| Ca | Kết quả mong đợi | Nguồn kết quả |
|---|---|---|
| L2-C01 | Thủ kho thấy số lượng ở báo cáo kho và HT18; API, dòng tổng, tệp xuất không có giá | test |
| L2-C02 | Đăng nhập ở máy khác vẫn thấy thẻ và bộ lọc của mình; người khác không thấy | test |
