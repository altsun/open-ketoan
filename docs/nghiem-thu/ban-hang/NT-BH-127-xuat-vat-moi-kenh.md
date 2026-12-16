# NT-BH-127 · Bỏ công tắc "Tách quà Z theo chương trình" — ô Xuất VAT ở BH18 quyết định ở mọi kênh
<!-- [2026-12-16 12:20 PM Võ Hoàng] NGHIEM-THU — NT-BH-127: chốt 16/12 "bỏ công tắc, ô Xuất VAT quyết định ở mọi kênh" (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — BH17 Cài đặt bán hàng, BH18 chương trình bán, máy bán POS (module `pos`) |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 16/12/2026 |
| Trạng thái | **Chờ thử** — code + test xong trên máy local 16/12/2026 |
| Liên quan | NT-BH-121 (công tắc cũ), NT-BH-124 (ô Xuất VAT thay cột Mã Z), NT-DM-026 (Khai thuế DM10), NT-BH-125 (bill Z không thuế 33311) |
| Trụ cột / tiêu chí | Không migration, không quyền mới, không đổi khuôn chương trình. Bỏ một khoá cài đặt module `pos` (`bizcity.pos.feature_gift_z`) |

## 1. Vấn đề

Sau NT-BH-124, cột "Mã Z" ở BH18 đã thành ô **Xuất VAT** (bỏ tích = không lên hoá đơn), luôn hiện, có trên dòng quà và dòng hàng. Công tắc BH17 "Tách quà Z theo chương trình" (NT-BH-121) còn lại thì:

- mô tả sai ("BH18 có cột Mã Z", "quà mã đã tích");
- chỉ máy bán đọc nó: tắt thì máy bán bỏ qua ô Xuất VAT của quà, còn phiếu bán BH10 / đơn BH20 luôn theo ô — cùng chương trình, quà ở quầy lên hoá đơn, ở BH10 không;
- máy bán bỏ qua ô Xuất VAT của **dòng hàng** (`noVatItems`), BH10 / BH20 thì theo.

## 2. Chốt (16/12/2026)

**Bỏ công tắc. Ô Xuất VAT ở BH18 quyết định ở mọi kênh** — máy bán làm như BH10 / BH20.

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | BH17 khối Tính năng máy bán | Có công tắc "Tách quà Z theo chương trình" | **Không còn** công tắc |
| 2 | Quà bỏ tích Xuất VAT ở chương trình, bán ở máy bán | Chỉ tách sang bill Z khi công tắc bật | **Luôn** tách sang bill Z (mã đơn + Z), không lên hoá đơn, sổ kho cờ không hoá đơn |
| 3 | Hàng (hàng mua / được giảm) bỏ tích Xuất VAT ở chương trình, bán ở máy bán | Vẫn lên hoá đơn | **Không lên hoá đơn** (dòng `sendTax = false`, sổ kho cờ không hoá đơn), vẫn thu tiền, doanh thu, giá vốn, tồn — như mặt hàng Không khai thuế (NT-DM-026). Dòng mang chương trình theo chương trình đó; dòng không mang chương trình (vd hàng mua của Mua X tặng Y) theo các chương trình của đơn — cùng luật BH10 |
| 4 | Ô `xuatVat` máy bán tự gửi | — | Máy chủ bỏ, tự quyết theo chương trình (không tin máy bán) |
| 5 | Máy bán React đang chạy | Đọc `features.giftZ` để giữ cờ quà Z của Core | Máy chủ luôn gửi `giftZ: true` → máy bán cũ chạy đúng, không cần cập nhật |
| 6 | Chữ giải thích ô Xuất VAT dòng quà ở BH18 | "…khi bật công tắc BH17" | "Quà bỏ tích: tách sang bill Z, không lên hoá đơn ở mọi kênh (máy bán, phiếu bán, đơn đặt hàng)" |

Không đổi: BH10 / BH20 (đã theo ô Xuất VAT), cách tính tiền, khuyến mại, cài đặt "bill Z nhận gì", quà tay / quà đổi điểm, "Chuyển sang bill Z" sau bán. Giá trị cũ của công tắc trong cài đặt không ai đọc nữa.

Lưu ý: đơn có cả dòng hàng thu tiền bỏ tích và quà bỏ tích thì cả hai dòng không lên hoá đơn nhưng **không tách bill Z riêng** (luật bill Z có sẵn: chỉ tách khi các dòng không lên hoá đơn cộng lại 0đ — phiếu thu khớp phiếu bán).

## 4. Cách kiểm tra

Test tự động: `modules/pos/test/xuat-vat-moi-kenh.test.ts`, `apps/api/test/nt-bh-120-qua-z-may-chu.test.ts` (§1, §2, §2b), `apps/api/test/nt-bh-106-tinh-nang-may-ban.test.ts`.

Ví dụ: chương trình "Mua 1 Biomil tặng 1 Bình nước" ở BH18.

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Mở BH17 khối Tính năng máy bán | Không còn công tắc "Tách quà Z theo chương trình" |
| 2 | BH18: dòng quà Bình nước bỏ tích Xuất VAT. Bán ở máy bán 1 Biomil | Bill chính có Biomil (lên hoá đơn); bill Z `<mã đơn>Z` có Bình nước 0đ; hoá đơn điện tử chỉ có Biomil |
| 3 | BH18: dòng hàng mua Biomil bỏ tích Xuất VAT, quà để tích. Bán ở máy bán | Đơn vẫn thu đủ tiền; Biomil không lên hoá đơn; Bình nước lên hoá đơn như thường |
| 4 | Cùng chương trình bước 2 / 3, lập phiếu bán BH10 | Kết quả hoá đơn giống máy bán |
| 5 | Chương trình để tích hết | Mọi dòng lên hoá đơn như trước |
