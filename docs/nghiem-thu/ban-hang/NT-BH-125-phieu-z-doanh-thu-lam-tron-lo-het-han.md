# NT-BH-125 · Phiếu Z không ghi thuế 33311 · hết lệch 1 đồng ở phiếu bán · bán không lấy lô quá hạn
<!-- [2026-12-15 11:40 AM Võ Hoàng] NGHIEM-THU — tạo phiếu từ góp ý Hoàng 15/12 (ảnh BH2612000002Z), chốt 3 câu cùng ngày (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng (phiếu bán BH10, phiếu Z) · Kho (lô, hạn dùng) · Máy bán POS (chọn lô) |
| Màn hình | BH10 Phiếu bán / phiếu Z; MH bút toán của phiếu; KHO lô hàng |
| Bộ phận yêu cầu | Phòng kế toán (Hoàng) |
| Ngày tạo | 15/12/2026 |
| Trạng thái | Chờ nghiệm thu (chốt 15/12/2026) |

## 1. Hiện trạng (bill BH2612000002Z, VNM Dielac Mama Gold, giá 250.000 gồm thuế 8%)

| # | Vấn đề | Nguyên nhân |
|---|---|---|
| 1 | Bill Z (không hoá đơn) vẫn ghi **Nợ 1311 / Có 33311 18.518** | Phiếu Z vẫn tách thuế trên dòng; luật định khoản ghi đúng số thuế chứng từ gửi |
| 2 | Tổng phiếu **249.999** thay vì 250.000 | Màn quy giá gồm thuế ra đơn giá chưa thuế 231.481,48; máy chủ làm tròn đơn giá về **231.481** rồi thuế = làm tròn(231.481 × 8%) = 18.518 |
| 3 | FIFO / FEFO theo lô | Đã có: bán (POS, BH10) không ghi lô thì tự lấy lô hạn dùng sớm trước, cùng hạn thì nhập trước, thiếu thì tách sang lô kế. **Thiếu:** lô đã quá hạn vẫn bị lấy trước (vì hạn sớm nhất) |

## 2. Chốt (Hoàng, 15/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Không ghi 33311 ở đâu | **Chỉ phiếu số đuôi Z** (và dòng tích Z trước khi tách). Hoá đơn POS thường không đổi; bill Z của POS chỉ có quà 0đ nên không ảnh hưởng |
| 2 | Cách hết lệch 1 đồng | **Neo giá gồm thuế như máy bán**: gồm thuế = làm tròn(SL × đơn giá chưa thuế − chiết khấu) × (1 + thuế suất); chưa thuế = làm tròn(gồm thuế ÷ (1 + thuế suất)); thuế = gồm thuế − chưa thuế. Áp mọi phiếu bán / trả BH10 |
| 3 | Thiếu sót chọn lô cần sửa | **Bỏ qua lô đã quá hạn dùng** khi tự chọn lô cho hàng bán. Chưa chặn bán khi thiếu tồn lô; chưa sửa kiểm tồn lô ghi sẵn trên dòng |

> Lưu ý thuế: luật GTGT vẫn tính thuế đầu ra cho hàng bán không xuất hoá đơn; phần mềm ghi theo chốt #1, kế toán tự theo dõi phần này khi kê khai.

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | Phiếu số đuôi Z, dòng tích Z (BH10) | Tách thuế theo mã thuế → bút toán 33311 | Thuế 0, cả tiền (gồm thuế) vào tiền hàng → **Có 511 = 250.000**, không có dòng 33311. Đơn giá / chiết khấu dòng lưu **gồm thuế** (cờ `giaGomThue`) để bill in "1 Hộp × 250.000 = 250.000"; bỏ Z thì tự quy lại chưa thuế. Mã thuế trên dòng giữ nguyên (báo cáo THUE05 vẫn biết thuế suất) |
| 2 | Tiền dòng phiếu bán / trả BH10 (máy chủ `computeDoc`, màn `recompute`) | Làm tròn đơn giá về đồng; thuế = làm tròn(chưa thuế × thuế suất) | Đơn giá chưa thuế giữ 4 số lẻ; tiền dòng theo công thức chốt #2 → 231.481 + 18.519 = **250.000**. Giá chưa thuế chẵn (bán buôn) ra số như cũ |
| 3 | Voucher trên phiếu bán | Thuế sau voucher = làm tròn(chưa thuế × thuế suất) | Thuế = gồm thuế sau voucher − chưa thuế (tổng giảm đúng tiền voucher); phiếu Z chia voucher trên cả tiền, không tách thuế |
| 4 | Tự chọn lô cho hàng bán (kernel `allocateLots`, POS + BH10) | Lô quá hạn vẫn lấy trước | Bỏ lô có hạn dùng **trước ngày chứng từ**; chỉ còn lô quá hạn → phần thiếu vào lô không số (như thiếu tồn lô). Xuất chuyển kho / điều chỉnh / huỷ vẫn lấy lô quá hạn |

Không đổi: hoá đơn POS, bill Z POS, luật định khoản lõi, giá vốn (bình quân tháng), phiếu đã ghi sổ (chỉ phiếu lưu / duyệt sau bản này tính theo cách mới; "Phân lô lại" chạy lại theo luật mới), migration.

## 4. Cách kiểm tra

Test tự động: `modules/phieu-ban/test/nt-bh-125-phieu-z-lam-tron.test.ts` (T1–T5), `apps/web/src/lib/tradeDocs.test.ts`, `apps/api/test/lo-hang.test.ts` (khối NT-BH-125).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | BH10 lập phiếu bán 1 hộp VNM giá 250.000 (gồm thuế 8%) | Tổng **250.000** (chưa thuế 231.481, thuế 18.519) |
| 2 | Tích Z dòng đó → Tách hàng không xuất VAT → duyệt phiếu Z → tab Bút toán | Nợ 1311 / Có 51111 **250.000**; không có dòng 33311; thu tiền TM 250.000 |
| 3 | Phiếu bán thường 250.000 → Bút toán | Có 51111 231.481, Có 33311 18.519, tổng 250.000 |
| 4 | Mã có lô A hạn 10/12/2026 và lô B hạn 30/06/2027; bán ngày 15/12 không ghi lô | Lấy lô **B**; lô A giữ nguyên tồn |
| 5 | Bán trước ngày 10/12 | Lấy lô A trước (FEFO như cũ) |
