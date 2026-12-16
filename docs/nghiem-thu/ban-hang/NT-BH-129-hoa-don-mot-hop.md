# NT-BH-129 · Một hộp "Khách xuất hoá đơn" — bỏ nút Hoá đơn (nháp) và ô Tiền ship ở máy bán main; BH27 nhận đủ người mua
<!-- [2026-12-16 03:35 PM Võ Hoàng] NGHIEM-THU — NT-BH-129: chốt 16/12 (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — máy bán POS (tgs_pos nhánh main), module `pos` (BH27 Hoá đơn chờ phát hành), website (plugin tgs_pos phát hành hoá đơn chờ) |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 16/12/2026 |
| Trạng thái | **Chờ thử** — code + test xong trên máy local 16/12/2026 |
| Liên quan | NT-BH-034 (màn Khách xuất hoá đơn), NT-BH-110 (hoá đơn chờ kế toán phát hành), NT-BH-118 (hoá đơn nháp), NT-BH-111 (ship thu hộ) |
| Trụ cột / tiêu chí | Không migration, không quyền mới. Hai repo: open-ketoan (module pos) + tgs_pos (máy bán React + website) — PR riêng mỗi repo |

## 1. Vấn đề

- Nút "Hoá đơn" ở chân màn bán (công tắc BH17 "Hoá đơn POS chờ kế toán phát hành") mở hộp nháp riêng, nghèo hơn màn "Khách xuất hoá đơn" của luồng phát hành ngay: thiếu SĐT, thiếu tra cứu MST, không kiểm luật người mua, không bỏ được dòng. Hai luồng thao tác khác nhau.
- Kế toán phát hành từ BH27 thì website **bỏ tên công ty** (có MST thì lấy tên người mua làm tên đơn vị), **bỏ SĐT**, **không bỏ được dòng** nào; BH27 không có ô SĐT, không tra MST.
- Ô "Tiền ship" ở chân màn bán không dùng ở TGS.

## 2. Chốt (16/12/2026)

1. Bỏ nút "Hoá đơn" (nháp). Mọi shop dùng **cùng một màn "Khách xuất hoá đơn"** sau thanh toán; điền xong bấm **In bill** — không có nút / thao tác riêng "gửi thuế" hay "lưu kế toán": phát hành ngay hay lưu cho kế toán chạy **ngầm** theo cài đặt shop.
2. Bỏ ô "Tiền ship" ở máy bán **nhánh main** (công tắc BH17 + máy chủ giữ nguyên cho nhánh Ớt Chuông; đơn cũ đọc như cũ).
3. Kế toán nhận đủ thông tin máy bán điền.

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | Chân màn bán (main) | Ô Tiền ship (công tắc), nút Hoá đơn (công tắc) | **Không còn** hai mục này |
| 2 | Sau thanh toán, shop để kế toán phát hành | Không mở màn Khách xuất hoá đơn | **Mở** cùng màn như shop phát hành ngay (MST/CCCD + tra cứu, tên, công ty, địa chỉ, SĐT, email, bỏ dòng 0đ, kiểm luật người mua) |
| 3 | Nút chính của màn | "Gửi thuế & in bill" | **"In bill"** — phát hành ngay (shop thường) hoặc lưu ngầm người mua cho kế toán (shop giữ hoá đơn) |
| 4 | Người mua thu ngân điền (đơn chờ) | Chỉ có ở hộp nháp, thiếu SĐT / dòng bỏ | Lưu vào đơn + **hàng chờ BH27** (tên, công ty, MST, địa chỉ, SĐT, email, mã dòng bỏ) |
| 5 | BH27 hộp Sửa người mua | 5 ô | Thêm **SĐT** và nút **Tra MST** (điền tên công ty, địa chỉ) |
| 6 | Website phát hành đơn chờ | Bỏ tên công ty, SĐT; phát hành mọi dòng | Giữ **tên công ty** (có MST: tên đơn vị = tên công ty, chưa điền thì tên người mua), **SĐT**; bỏ đúng các **dòng thu ngân bỏ** |
| 7 | Kế toán sửa dòng hàng ở BH27 | — | Bỏ danh sách dòng bỏ cũ (bản sao website đổi mã dòng) — phát hành mọi dòng của đơn đã sửa |

Không đổi: cách tính tiền, chứng từ, sổ; luồng phát hành ngay; đơn đã phát hành; nhánh Ớt Chuông.

## 4. Cách kiểm tra

Test tự động: `apps/api/test/nt-bh-129-hoa-don-mot-hop.test.ts` (open-ketoan); `react/src/features/einvoice/*.test.*`, `react/src/features/sale/parts/SalePaymentSummary.test.tsx` (tgs_pos).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Máy bán main: chân màn bán | Không có ô Tiền ship, không có nút Hoá đơn |
| 2 | Shop phát hành ngay: bán 1 đơn, thanh toán | Màn Khách xuất hoá đơn mở; điền rồi bấm **In bill** → in bill, hoá đơn phát hành ngầm như cũ |
| 3 | Bật BH17 "Hoá đơn POS chờ kế toán phát hành": bán 1 đơn, điền MST 0101234567, tên công ty, SĐT, bỏ tích 1 dòng quà 0đ, bấm **In bill** | In bill; không phát hành tại quầy; BH27 đơn đó có đủ tên công ty, MST, địa chỉ, SĐT |
| 4 | BH27 hộp Sửa: gõ MST, bấm **Tra MST** | Điền tên công ty, địa chỉ theo MST |
| 5 | BH27 chọn đơn bước 3 → Phát hành | Hoá đơn ra đúng tên công ty, SĐT người mua, không có dòng đã bỏ |
