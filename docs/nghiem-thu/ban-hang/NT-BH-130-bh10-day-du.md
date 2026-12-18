# NT-BH-130 · BH10 Phiếu bán hàng đủ nghiệp vụ như máy bán, giao diện theo "Mua hàng (mới)"
<!-- [2026-12-16 08:00 PM Võ Hoàng] NGHIEM-THU — NT-BH-130: chốt 16/12 "làm đủ một lượt" (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — BH10 Phiếu bán hàng (module `phieu-ban`), điểm (`loyalty`), website (cầu nối + plugin hoá đơn Viettel) |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 16/12/2026 |
| Trạng thái | **Đã làm, chờ duyệt** — P1–P4 xong 17/12 (code + test máy local); chờ Hoàng thử màn và duyệt |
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
| P3 | Hoá đơn điện tử | Nút **Phát hành hoá đơn** ở thẻ Hoá đơn của BH10 (phiếu đã ghi sổ, không phải phiếu Z, còn dòng Xuất VAT, người mua đủ luật — sửa người mua được ngay lúc bấm) → trạng thái Đang phát hành + sự kiện `phieu-ban.einvoice.requested` → website (cầu nối) phát hành Viettel từ bản sao pg:<docId> → báo kết quả: số hoá đơn ghi vào phiếu (khoá ô Xuất VAT) hoặc Lỗi (bấm Phát hành lại). Đang / đã phát hành: chặn **Huỷ** và **Lập điều chỉnh** | **Xong 17/12** — code + test máy local |
| P4 | Giao diện | Màn BH10 thêm: ô **Nhân viên bán** ở đầu phiếu (trống = người lập); ô **Lý do giảm** dưới cột Chiết khấu của dòng giảm tay; thẻ **Giao hàng – ship** (nút + Dòng phí ship theo mã BH17, ship thu hộ + hình thức, phiếu đã nộp); thẻ **Điểm thành viên** (Hỏi điểm của khách, tích phần thưởng đổi, voucher đổi điểm, điểm đã áp lúc duyệt); thẻ **Hoá đơn** có khối Người mua (tra MST) + nút Phát hành (P3). Khuyến mại & voucher giữ ở khung Trợ lý bên phải như cũ | **Xong 17/12** — code + test máy local |
| P5 | Góp ý 17/12 | (1) Một giao diện: bấm đúp dòng phiếu nào (nháp hay đã ghi sổ) cũng mở form phiếu; chứng từ kế toán (Chứng từ · Bút toán · Nhật ký định khoản, Định khoản lại) là thẻ **Bút toán** và **Nhật ký định khoản** ngay trong form phiếu (đã ghi sổ; thẻ Bút toán có Định khoản / Định khoản lại) — không còn màn chứng từ riêng — thay cách mở của NT-BH-104 (trước: phiếu đã duyệt mở thẳng chứng từ kế toán, có nút Mở phiếu). Áp cho mọi màn dùng chung khung (BH10, BH11). (2) **Nhân viên bán** của phiếu bán mới điền sẵn tài khoản đang đăng nhập (đổi được). (3) Danh sách không co còn vài dòng sau khi mở / đóng phiếu | **Xong 17/12** — code + test máy local |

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

### P3 — hoá đơn điện tử

Test tự động: `modules/phieu-ban/test/nt-bh-130-hoa-don.test.ts`, `apps/api/test/nt-bh-130-bh10-hoa-don.test.ts`. Website: cầu nối open-ketoan-bridge `TGS_Acc_Einvoice_BH10` (app tgs-wp nhận thêm sự kiện `phieu-ban.einvoice.requested`); khoá cài đặt website (phạm vi documents:write) có thêm quyền `phieu-ban:einvoice-result`.

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Phiếu nháp → thẻ Hoá đơn | Không có nút; chữ "Duyệt (ghi sổ) phiếu rồi mới phát hành hoá đơn" |
| 2 | Phiếu đã ghi sổ, người mua có MST nhưng thiếu địa chỉ | Báo "phải có địa chỉ", nút Phát hành khoá; gõ địa chỉ → nút mở |
| 3 | Bấm Phát hành hoá đơn | Nhãn "Đang phát hành…"; Huỷ / Lập điều chỉnh bị chặn "đang phát hành hoá đơn" |
| 4 | Website báo lỗi (vd sai MST) | Nhãn "Phát hành lỗi" + lý do; nút "Phát hành lại" |
| 5 | Website báo thành công | Nhãn "Đã phát hành hoá đơn <số>"; số hoá đơn hiện ở ô Số hoá đơn; ô Xuất VAT khoá; Huỷ / Lập điều chỉnh bị chặn "đã phát hành hoá đơn số …" |
| 6 | Phiếu đuôi Z / mọi dòng bỏ tích Xuất VAT / đã gõ số hoá đơn lập ngoài | Bấm Phát hành bị từ chối, nói rõ lý do |

### P4 — giao diện

Test tự động: `apps/web/src/components/phieu-hang/BanHangThem.test.tsx`.

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Mở BH10 › Thêm | Đầu phiếu có ô Nhân viên bán ("— người lập —"); thẻ dưới: Hàng hoá · Thu tiền · Giao hàng – ship · Điểm thành viên · Hoá đơn |
| 2 | Dòng có chiết khấu tay (không KM) | Dưới ô Chiết khấu có ô "Lý do giảm" |
| 3 | Thẻ Giao hàng – ship › + Dòng phí ship | Thêm dòng mã phí ship (BH17) với giá theo bảng giá; nút khoá khi đã có dòng / chưa khai mã |
| 4 | Ship thu hộ 30.000 › Tiền mặt › Ghi › Duyệt | Thẻ ship hiện phiếu thu + phiếu kế toán đã nộp |
| 5 | Chọn khách › thẻ Điểm › Hỏi điểm | Hạng, điểm dùng được, tích dự kiến, danh sách phần thưởng (thiếu điểm thì khoá); tích một quà → Ghi → phiếu thêm dòng "Quà đổi điểm" |

Chưa làm (ghi nhận): bố cục lại toàn màn theo khung "Mua hàng (mới)" (thẻ trên, đầu phiếu 3 cột) — giữ khung phiếu hiện tại, thêm khối theo thẻ; dòng bỏ tích Xuất VAT chưa tách Z chưa được loại khỏi hoá đơn ở website (máy chủ gửi `excludedLineKeys`, cầu nối chưa đổi sang mã dòng bản sao) — nên tách phiếu Z trước khi phát hành.
