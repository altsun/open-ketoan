# Lane 3 · Thuy2k: mua hàng, chuyển kho, công nợ nội bộ
<!-- [2026-12-20 07:12 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — chia 29 việc thành bốn lane, scoreboard cho từng lane -->

**Phạm vi:** phân hệ kho, mua hàng, quỹ; thẻ công nợ trong TC02. Đổi luật định khoản hoặc cửa nạp thì chuyển lane 1.

**Làm trước:** phần đọc của BL-02, rồi BL-06. Lane 4 chờ hai việc này cho trung tâm kiểm soát và khoá kỳ.

## A. Mua hàng và chuyển kho

| Mã | Việc | Chờ | Ca nghiệm thu | Trạng thái |
|---|---|---|---|---|
| BL-06 | Hàng treo đầu kỳ, theo lô; tách hàng nhận và hàng mất | — | UAT46, UAT48 | ☐ |
| BL-19 | Hành trình phân biệt "sinh ra nhau" và "cùng giao dịch"; nhận tiếp ngay trên phiếu | — | UAT47, UAT49 | ☐ |
| BL-09 | So đặt, nhận, hoá đơn, trả tiền khi mua giao thẳng. Cước chia theo thực nhận là đề xuất, Q-03 chưa chốt | — | UAT38, UAT39, UAT40 | ☐ |

## B. Công nợ, vốn, chi phí nội bộ

| Mã | Việc | Chờ | Ca nghiệm thu | Trạng thái |
|---|---|---|---|---|
| BL-02 | Công nợ nội bộ từng chiều, từng chứng từ. Làm phần đọc trước; trả nợ, bù trừ làm sau S048-20 | — | UAT50, UAT51, UAT52 | ☐ |
| S048-20 | Trả nợ nội bộ ở phiếu chuyển tiền. Phần chạm luật định khoản cần lane 1 duyệt | L1-11 | L3-C01 | theo PHASE-048 |
| BL-10 | Mục đích chuyển tiền; bảng vốn, giá vốn, chi phí, nghĩa vụ | S048-20 | UAT53, UAT54, UAT55 | ☐ |

## Ca nghiệm thu riêng của lane

| Ca | Kết quả mong đợi | Nguồn kết quả |
|---|---|---|
| L3-C01 | Nợ 100 triệu, trả 40 triệu: chiều đó còn 60 triệu, chiều ngược lại không đổi, sổ hai bên cân | test |
