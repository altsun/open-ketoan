# NT-BH-130 · BH10 Phiếu bán hàng đủ nghiệp vụ như máy bán, giao diện theo "Mua hàng (mới)"
<!-- [2026-12-16 08:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-130: chốt 16/12 "làm đủ một lượt" (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — BH10 Phiếu bán hàng (module `phieu-ban`), điểm (`loyalty`), website (cầu nối + plugin hoá đơn Viettel) |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 16/12/2026 |
| Trạng thái | **Đang làm** — chia 4 bước (P1–P4), mỗi bước một PR; cập nhật cột Trạng thái từng bước bên dưới |
| Liên quan | NT-BH-015 (phiếu bán nhập tay), NT-BH-026 (voucher), NT-BH-079 (bán buôn), NT-BH-105 (nhân viên lập), NT-BH-111 (ship thu hộ), NT-BH-124 / 125 (Xuất VAT, phiếu Z), NT-BH-110 / 129 (hoá đơn chờ, một hộp người mua) |

## 1. Vấn đề

BH10 đơn giản hơn máy bán: khuyến mại / voucher nằm ở cột Trợ lý dễ bị thu gọn; thiếu nhân viên bán, lý do giảm tay, người mua đầy đủ để làm hoá đơn điện tử (chỉ có MST qua đối tượng), tiền ship (chỉ có khi giao từ BH20), tích / đổi điểm, phát hành hoá đơn điện tử (chỉ gõ tay số hoá đơn); giao diện khác khuôn "Mua hàng (mới)".

## 2. Chốt (16/12/2026)

1. Làm đủ một lượt, giao diện theo khuôn "Mua hàng (mới)".
2. Hoá đơn điện tử: **nút Phát hành ở BH10** — website phát hành bản sao phiếu (đã có) bằng plugin Viettel, báo số hoá đơn về phiếu.
3. Tiền ship: **dòng phí ship** (dịch vụ, doanh thu, có thuế, lên hoá đơn) **và ship thu hộ** (tiền giữ hộ bên vận chuyển: không doanh thu, không hoá đơn — Nợ 111/112 / Có 33888 như máy bán).
4. Điểm: **khớp theo mã khách** (đối tượng của phiếu); khách lẻ không tích. Bỏ duyệt đảo điểm; phiếu trả hoàn điểm.

## 3. Thay đổi theo bước

| Bước | Phần | Nội dung | Trạng thái |
|---|---|---|---|
| P1 | Chứng từ (API) | **Nhân viên bán** (mặc định người lập; gửi sổ → DM04, báo cáo theo nhân viên); **lý do giảm tay** trên dòng (bắt buộc khi giảm tay dòng không mang chương trình); **người mua hoá đơn** (tên, công ty, MST, địa chỉ, SĐT, email) lưu trên phiếu; **ship thu hộ** (số tiền + hình thức thu) → duyệt nộp phiếu thu + phiếu kế toán Nợ 1311 / Có 33888, bỏ duyệt huỷ theo | **Xong 16/12** — code + test máy local |
| P2 | Điểm | Duyệt phiếu bán có khách → tích điểm (bỏ quà, dòng phí ship); đổi điểm trên phiếu (quà / voucher đổi điểm như máy bán, voucher đổi điểm ghi Nợ 5211 / Có 511); bỏ duyệt đảo; phiếu trả BH11 hoàn điểm | **Xong 16/12** — code + test máy local |
| P3 | Hoá đơn điện tử | Nút **Phát hành** ở BH10 (phiếu đã duyệt, có dòng Xuất VAT) → website phát hành bản sao → trạng thái / số / mã tra cứu về phiếu; phiếu đã phát hành không bỏ duyệt / sửa Xuất VAT (đã có khoá) | Chưa |
| P4 | Giao diện | Màn BH10 mới theo khuôn "Mua hàng (mới)": thẻ trên (Phiếu bán · Thu tiền · Hoá đơn · Giao hàng), đầu phiếu 3 cột, thẻ dưới (Hàng tiền · Khuyến mại & voucher · Điểm), Trợ lý (Kiểm tra, Tồn, Công nợ), chân Ghi · Ghi sổ · Bỏ ghi sổ | Chưa |

Không đổi: cách tính tiền dòng (NT-BH-125), Xuất VAT / tách phiếu Z (NT-BH-124), khuyến mại / voucher / hạn mức, bán buôn, phiếu trả theo dòng gốc, chặn bán quá tồn.

## 4. Cách kiểm tra

### P1 — chứng từ

Test tự động: `modules/phieu-ban/test/nt-bh-130-chung-tu.test.ts`, `apps/api/test/nt-bh-130-bh10-chung-tu.test.ts`.

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Lập phiếu bán (API / màn mới ở P4), không chọn nhân viên | Phiếu mang nhân viên bán = người lập; duyệt → sổ ghi nhân viên (báo cáo bán hàng theo nhân viên, DM04 tự thêm) |
| 2 | Dòng giảm tay 10.000 có lý do "Khách quen" | Lý do lưu ở dòng; sổ ghi ở ghi chú dòng "Giảm tay: Khách quen" |
| 3 | Người mua: MST, tên công ty, địa chỉ, SĐT, email | Lưu trên phiếu (dùng khi phát hành hoá đơn ở P3) |
| 4 | Ship thu hộ 30.000 tiền mặt, phiếu 637.200 | Tổng phiếu vẫn 637.200; duyệt: phiếu thu `…-SH` Nợ 111 30.000 / Có 131, phiếu kế toán `…-SHK` Nợ 1311 / Có 33888 30.000 |
| 5 | Bỏ duyệt rồi duyệt lại | Hai phiếu ship bị huỷ (33888 về như trước); duyệt lại nộp lại phiếu mới |

### P2 — điểm

Test tự động: `modules/phieu-ban/test/nt-bh-130-diem.test.ts`, `modules/loyalty/test/phieu-ban-diem.test.ts`, `apps/api/test/nt-bh-130-bh10-diem.test.ts`.
Chính sách mẫu: 1 điểm / 10.000đ, thưởng 20 điểm đơn từ 1.000.000đ, voucher 50.000đ = 100 điểm, quà = 50 điểm. Lý do POS-VOUCHER-DIEM / POS-VOUCHER-DIEM-TRA khai ở ACC41 (như máy bán).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Phiếu bán 1.300.000 có khách (mã đối tượng) → Ghi | Phiếu báo trước "+150 điểm" (hạng, số dư sau phiếu) |
| 2 | Duyệt | Khách +150 điểm (ref phiếu, theo phiên bản sổ) |
| 3 | Bỏ duyệt; duyệt lại | Bỏ duyệt đảo 150; duyệt lại tích lại 150 |
| 4 | Phiếu 325.000 đổi "Voucher 50.000đ" (100 điểm) | Duyệt: trừ 100, +32; voucher TGS50-… phát cho khách |
| 5 | Phiếu 325.000 dùng voucher đó | Khách trả 275.000 (chiết khấu dòng 46.296 + thuế giảm 3.704); phiếu kế toán `…-VD` Nợ 5211 / Có 511 46.296; voucher đã dùng |
| 6 | Bỏ duyệt phiếu bước 5 | Phiếu 5211 huỷ; voucher dùng lại được; phiếu về 325.000 |
| 7 | Phiếu đổi quà (50 điểm) → Ghi | Tự thêm dòng quà 0đ (mã quà của phần thưởng); duyệt trừ 50 |
| 8 | Phiếu trả BH11 trả 2/4 lon phiếu bước 1 | Hoàn điểm theo tỉ lệ tiền trả (không để số dư âm); bỏ duyệt phiếu trả trả lại số đã hoàn |
| 9 | Khách lẻ chọn đổi điểm | Chặn "Đổi điểm phải chọn khách thành viên" |
| 10 | Lý do POS-VOUCHER-DIEM chưa khai | Phiếu bán vẫn duyệt; phiếu 5211 "chưa lập" kèm lý do, ghi trên phiếu |
