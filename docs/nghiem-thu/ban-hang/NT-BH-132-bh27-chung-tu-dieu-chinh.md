# NT-BH-132 · BH27 Sửa đơn lập chứng từ điều chỉnh (không nộp lại cùng mã)
<!-- [2026-12-17 12:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-132: theo docs/nghiep-vu/60 §3.1, chốt 17/12 (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — BH27 Hoá đơn chờ phát hành (module `pos`) |
| Bộ phận yêu cầu | Kế toán / bán hàng — chốt 17/12/2026 (luật DIEUCHINH 16/12, tài liệu nghiep-vu/60) |
| Ngày tạo | 17/12/2026 |
| Trạng thái | **Chờ thử** — code + test xong trên máy local 17/12/2026 |
| Liên quan | nghiep-vu/60 (điều chỉnh chứng từ POS), NT-BH-110 (hoá đơn chờ, sửa đơn), DIEUCHINH (phiếu bán BH10 / BH11) |
| Trụ cột / tiêu chí | Không migration (mã hiện hành ghi vào cột `orders.doc_key` có sẵn, chuỗi ở nhật ký sửa / bản chụp đơn), không quyền mới |

## 1. Vấn đề

Sửa đơn đã hoàn tất ở BH27 đang nộp lại **cùng mã chứng từ**, phiên bản + 1 — lõi đảo bản cũ rồi ghi bản mới, **số chứng từ giữ nguyên**: là sửa tại chỗ, trái luật mới (chứng từ đã ghi sổ không sửa tại chỗ — lập điều chỉnh).

## 2. Chốt (17/12/2026) — theo nghiep-vu/60 §3.1

Sửa đơn ở BH27 (đổi số lượng, giá, thêm / bớt dòng) lập **chứng từ điều chỉnh**:

- mã `<mã chứng từ gốc>:dc<n>`, số **`<số đơn>-DC<n>`**, ngày giữ ngày chứng từ trước;
- `extra.adjustOf` = { chứng từ ngay trước (mã, số), chứng từ gốc (mã, số), lý do };
- sổ: **đảo** chứng từ ngay trước (huỷ) rồi **ghi** chứng từ điều chỉnh — cùng giao dịch; loại chứng từ đặt chờ duyệt huỷ → chặn, duyệt huỷ trước;
- đơn trỏ **chứng từ hiện hành** (bản cuối): phiếu trả, chuyển bill Z, phát hành dùng mã này;
- phiếu thu thêm / chi trả phần chênh ghi tham chiếu số chứng từ điều chỉnh;
- **Lịch sử điều chỉnh** (BH27 hộp Sửa): người sửa, lúc, lý do, tiền trước → sau, số chứng từ điều chỉnh, chứng từ bị đảo; bản chụp đơn có `adjustOf` + `adjustments` (website / màn đơn đọc).

Không đổi: đơn đã phát hành hoá đơn vẫn chặn sửa (đạt §3.2); chuyển dòng 0đ sang bill Z giữ cách nộp phiên bản mới cùng mã (§3.3); đổi người mua không lập chứng từ.

## 3. Cách kiểm tra

Test tự động: `modules/pos/test/dieu-chinh-bh27.test.ts`, `apps/api/test/nt-bh-132-bh27-chung-tu-dieu-chinh.test.ts` (+ NT-BH-110 T3 cập nhật).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Bật BH17 "Hoá đơn POS chờ kế toán phát hành", bán đơn HD… 300.000; BH27 Sửa giá 270.000, lý do "Sai giá bán", trả lại TM | Sổ: chứng từ HD… **Đã huỷ** (đảo); chứng từ **HD…-DC1** đã ghi, tham chiếu HD…; doanh thu + thuế chỉ 270.000; phiếu chi 30.000 ghi "theo chứng từ điều chỉnh HD…-DC1" |
| 2 | Sửa lần hai (thêm 1 hộp) | **HD…-DC2** tham chiếu DC1 (trước) + HD… (gốc); DC1 đảo |
| 3 | Mở hộp Sửa | Mục **Lịch sử điều chỉnh** hiện từng lần: lý do, tiền trước → sau, số chứng từ điều chỉnh (đảo …) |
| 4 | Trả hàng đơn đó ở máy bán | Phiếu trả gắn chứng từ hiện hành (…-DC2) |
