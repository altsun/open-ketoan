# NT-DM-026 · Ô "Khai thuế" trên mặt hàng (Khai thuế / Không khai thuế)
<!-- [2026-12-14 10:53 PM Võ Hoàng] NGHIEM-THU — tạo phiếu theo yêu cầu "Tùy chọn khai thuế trên sản phẩm" (đóng góp) -->

| | |
|---|---|
| Phân hệ | Danh mục (mặt hàng) |
| Màn hình | DM10 Danh mục hàng hoá, dịch vụ (form mặt hàng, lưới, Xuất / Nhập Excel) |
| Bộ phận yêu cầu | Phòng kế toán |
| Ngày tạo | 14/12/2026 |
| Trạng thái | **Chờ chốt** (người chốt: Hoàng). Code bước 1 đã làm ở nhánh `feat/khai-thue-san-pham`, chưa đẩy |

## 1. Yêu cầu

> **Tùy chọn khai thuế trên sản phẩm** — Bổ sung trường / checkbox tích chọn sản phẩm thuộc diện **Khai thuế** hoặc **Không khai thuế**.

Bối cảnh: đặc tả `yeu-cau-cot-xuat-vat-1.3.docx` (cột "Xuất VAT" trên dòng mặt hàng của Đơn mua, Chính sách mua, Đơn bán, Chính sách bán). Quy tắc của đặc tả:

- BR-02: mặc định có tích, nghĩa là mặt hàng có hoá đơn và phải kê khai thuế GTGT.
- BR-03: bỏ tích thì không xuất hoá đơn và không đưa mặt hàng vào kê khai thuế GTGT.
- BR-04: hàng không xuất VAT vẫn ghi doanh thu, giá vốn, tồn kho như thường.

Phiếu này **chỉ** làm ô trên mặt hàng (danh mục). Cột "Xuất VAT" trên dòng chứng từ, kế thừa từ chính sách, quyền "Bỏ tích Xuất VAT", báo cáo hàng không xuất VAT (US-HANG0-01…06) **không** thuộc phiếu này.

## 2. Thay đổi (bước 1, đã code)

| # | Chỗ | Hiện tại | Sau khi sửa |
|---|---|---|---|
| 1 | **CSDL** (migration `0246_khai_thue_mat_hang.sql`) | Không có | Cột `products.declare_tax boolean NOT NULL DEFAULT true`. Mọi mặt hàng đang có = **Khai thuế**, trừ mã đuôi Z (Nội bộ, `send_to_tax = false`) = **Không khai thuế**. Trigger `products_zzz_declare_tax`: mã đuôi Z luôn `false`; đổi mã Z → mã thường thì trở lại `true` |
| 2 | **DM10 form**, thẻ Thông tin, ngay dưới Thuế suất GTGT | Không có | Ô tích **Khai thuế**: tích (mặc định) = Khai thuế, bỏ tích = Không khai thuế. Mã đuôi Z: ô khoá, hiện "Mã đuôi Z là hàng Nội bộ: luôn Không khai thuế". Bước Xem lại khi thêm mới có dòng Khai thuế |
| 3 | **DM10 lưới** | Không có | Cột **Khai thuế** (Có / Không), ẩn sẵn, bật ở nút Cột; bật thì tệp Xuất có cột này |
| 4 | **DM10 Nhập Excel** | Không có | Cột **Khai thuế**: Có / Không (nhận cả "Khai thuế" / "Không khai thuế"); trống = giữ nguyên, mặt hàng mới = Có; chữ lạ báo lỗi; mã đuôi Z ghi Có báo lỗi "mã đuôi Z là hàng Nội bộ, luôn Không khai thuế" |
| 5 | **API** | | `PUT /api/v1/catalog/products/:sku` nhận `declareTax` (không gửi = giữ nguyên); `GET /api/v1/catalog/products/:sku`, `GET /api/v1/products` (lưới), `GET /api/v1/catalog/feed/products` (luồng kéo danh mục) trả `declareTax`. Nhật ký sửa mặt hàng ghi ô này |
| 6 | **Hướng dẫn** `docs/huong-dan/mat-hang.md` | | Thêm dòng Khai thuế ở mục Kế toán |

**Không đổi ở bước 1**: `send_to_tax` (Gửi lên thuế), khung nhìn `bizcity_read.products`, máy bán POS, hoá đơn điện tử, bảng kê / tờ khai 01/GTGT, định khoản, phiếu mua (`autoLineType` vẫn xét `sendToTax`). Bỏ tích Khai thuế lúc này **chỉ lưu và hiện** trên danh mục.

Migration `0246` là tệp framework: selfcheck `SC-SIG-1` còn đỏ tới khi có dấu duyệt của chủ repo (giao quyền: Hoàng đóng dấu thay lúc chốt phiếu, ghi ở mô tả PR).

## 3. Cách kiểm tra

1. DM10 → thêm mặt hàng mới: ô Khai thuế đã tích sẵn. Ghi → mở lại thấy Khai thuế.
2. Sửa mặt hàng, bỏ tích Khai thuế → Ghi → mở lại thấy "Không khai thuế". Sửa ô khác rồi Ghi: vẫn Không khai thuế.
3. Mặt hàng mã đuôi Z: ô khoá, bỏ tích sẵn.
4. Lưới DM10 → nút Cột → bật Khai thuế → thấy Có / Không, lọc được. Xuất Excel có cột Khai thuế.
5. Nhập Excel cột Khai thuế = Không cho một mã → bước kiểm tra hiện "Có → Không"; ghi xong mở form thấy bỏ tích.
6. Máy bán, hoá đơn, bảng kê của mặt hàng vừa bỏ tích: **không đổi** so với trước (bước 1).

## 4. Kiểm thử tự động

`apps/api/test/nt-dm-026-khai-thue-mat-hang.test.ts` (5 test): cột mặc định true, NOT NULL, mặt hàng ghi thẳng CSDL = Khai thuế; bỏ tích / giữ nguyên khi không gửi / tích lại, `send_to_tax` không đổi, lưới và luồng kéo danh mục mang `declareTax`, sai kiểu → 400; nhật ký ghi ô; mã Z luôn Không khai thuế (kể cả ghi thẳng CSDL), đổi mã Z ↔ mã thường; Nhập Excel Có / Không / trống / chữ lạ / mã Z ghi Có.

## 5. Cần chốt

Mỗi câu ghi phương án đã chọn tạm (đã code theo phương án này, đổi được khi chốt khác).

**C1. Ô Khai thuế của mặt hàng dùng vào đâu?**
Ví dụ: mặt hàng "Sữa bột A 800g" bỏ tích Khai thuế. Khi lập Đơn bán có dòng Sữa bột A thì cột "Xuất VAT" của dòng (khi làm US-HANG0-01) tự **bỏ tích** theo mặt hàng; hay mặt hàng chỉ là thông tin tham khảo?
- *Tạm chọn*: bước 1 chỉ lưu và hiện. Đề xuất khi làm cột "Xuất VAT": thứ tự mặc định của dòng = Chính sách (nếu đơn áp chính sách, BR-05) → ô Khai thuế của mặt hàng → Có tích.

**C2. Có tác động ngay tới máy bán POS / hoá đơn điện tử / bảng kê không?**
Ví dụ: shop bán 2 hộp Sữa bột A (đã bỏ tích Khai thuế) cùng 1 hộp Sữa B. Hoá đơn điện tử phát hành tại quầy chỉ có Sữa B, hay vẫn đủ 2 dòng như hiện nay?
- *Tạm chọn*: **chưa tác động** (an toàn nhất, không đổi luồng bán đang chạy). Máy bán / hoá đơn hiện vẫn xét ô **Gửi lên thuế** (`send_to_tax`, suy từ mã đuôi Z). Muốn tác động thì cần chốt thêm: mở cột ở khung nhìn `bizcity_read.products` (đề xuất Core K2, cập nhật BIZCITY-DATA-v1) và sửa module `pos` / hoá đơn.

**C3. Quan hệ với "Gửi lên thuế" (mã đuôi Z) và Thuế suất GTGT (NT-DM-021)?**
Ví dụ: mã 110154016Z (quà Nội bộ) — có cho tích Khai thuế không? Mặt hàng thuế KCT (không chịu thuế) — Khai thuế hay không?
- *Tạm chọn*: mã đuôi Z **luôn Không khai thuế** (CSDL ép, ô khoá). Hai ô độc lập với Thuế suất GTGT: mặt hàng KCT vẫn có thể "Khai thuế" (có hoá đơn, kê dòng KCT); thuế suất vẫn không bắt buộc như NT-DM-021. Không dùng chung cột `send_to_tax` vì phiếu mua đang coi `sendToTax = false` là hàng tặng (`gift_consumer`) — dùng chung sẽ làm hàng thường bỏ tích bị tính thành quà.

**C4. Mặc định của mặt hàng mới?**
Ví dụ: kế toán thêm mã mới 170521005, không đụng ô Khai thuế.
- *Tạm chọn*: **Khai thuế** (đúng BR-02 "mặc định có tích"). Không lấy mặc định theo nhóm hàng / loại hàng.

**C5. Có khoá ô khi mặt hàng đã có nhập xuất / đã lên hoá đơn không?**
Ví dụ: Sữa bột A đã bán 100 hộp có hoá đơn tháng 11; tháng 12 kế toán bỏ tích Khai thuế.
- *Tạm chọn*: **không khoá**; đổi chỉ áp cho chứng từ lập sau, chứng từ / hoá đơn đã có giữ nguyên (khi C1 / C2 được làm, dòng chứng từ lưu ảnh chụp của ô). Mọi lần đổi có nhật ký. BR-07 (khoá khi đã xuất hoá đơn / kê khai) áp ở dòng chứng từ, không áp ở danh mục.

**C6. Ai được tích / bỏ tích?**
Ví dụ: nhân viên có quyền sửa danh mục mặt hàng nhưng không phải kế toán thuế.
- *Tạm chọn*: theo quyền sửa mặt hàng hiện có (DM10), chưa thêm quyền riêng. Quyền "Bỏ tích Xuất VAT" (US-HANG0-04) là quyền trên dòng chứng từ, làm cùng cột "Xuất VAT".

**C7. Nhập Excel mặt hàng có cột này không?**
- *Tạm chọn*: **có** (Có / Không, trống = giữ nguyên, mới = Có). Lưới DM10 có cột **ẩn sẵn** để không làm dài lưới mặc định.

## 6. Kết quả nghiệm thu

| Người kiểm | Ngày | Kết quả | Ghi chú |
|---|---|---|---|
| | | | |
