# NT-BH-128 · Máy bán: dòng có thu tiền không lên hoá đơn hạch toán như phiếu Z của BH10
<!-- [2026-12-16 02:15 PM Võ Hoàng] NGHIEM-THU — NT-BH-128: chốt 16/12 "như BH10" (đóng góp) -->

| | |
|---|---|
| Phân hệ | Bán hàng — máy bán POS (module `pos`), chứng từ bán gửi sổ |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 16/12/2026 |
| Trạng thái | **Chờ thử** — code + test xong trên máy local 16/12/2026 |
| Liên quan | NT-BH-125 (phiếu số đuôi Z không 33311), NT-DM-026 (Khai thuế DM10), NT-BH-127 (ô Xuất VAT ở mọi kênh) |
| Trụ cột / tiêu chí | Không migration, không đổi Kernel, không quyền mới. Chỉ đổi chứng từ bán máy bán gửi sổ |

## 1. Vấn đề

Dòng **có thu tiền** mà không lên hoá đơn ở máy bán (mặt hàng Không khai thuế ở DM10, hoặc hàng bỏ tích Xuất VAT ở BH18) vẫn ghi thuế đầu ra 33311, trong khi hoá đơn không có khoản thuế đó. Phiếu bán BH10 thì tách các dòng này sang phiếu số đuôi Z: cả tiền gồm thuế vào doanh thu, không 33311 (NT-BH-125). Cùng nghiệp vụ, hai kênh hạch toán khác nhau.

## 2. Chốt (16/12/2026)

**Như BH10:** dòng không lên hoá đơn không kê khai thuế — cả tiền gồm thuế vào doanh thu, không ghi 33311.

Quà 0đ không đổi: không doanh thu, không thuế; giá trị quà (giá mua) vào giá vốn / chi phí khuyến mại ở phiếu giá vốn cuối tháng.

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | Chứng từ bán máy bán gửi sổ — dòng có thu tiền không lên hoá đơn | Doanh thu = tiền chưa thuế; Có 33311 = tiền thuế | Doanh thu = **cả tiền gồm thuế**; **không** 33311 (chiết khấu, đơn giá quy cùng tỉ lệ) |
| 2 | Tổng chứng từ | Chưa thuế / thuế theo đơn | Chuyển phần thuế các dòng trên sang chưa thuế; **tổng tiền không đổi** |

Không đổi: tiền khách trả, bill in, tổng đơn, phiếu thu, sổ kho (cờ không hoá đơn như cũ), hoá đơn điện tử (dòng này vốn không lên hoá đơn), dòng lên hoá đơn bình thường.

## 4. Cách kiểm tra

Test tự động: `modules/pos/test/thue-dong-khong-hoa-don.test.ts`, `apps/api/test/nt-bh-120-qua-z-may-chu.test.ts` §2 (Biomil 325.000 thuế 8%, bỏ tích Xuất VAT → Có 51111 325.000, không 33311).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Mặt hàng thuế 8% để **Không khai thuế** ở DM10; bán ở máy bán 108.000đ tiền mặt | Bill thu 108.000; sổ cái: Nợ 1311 / Có 51111 **108.000**, không dòng 33311; Nợ 1111 / Có 1311 108.000 |
| 2 | Cùng mặt hàng, lập phiếu bán BH10 rồi tách Z | Bút toán giống bước 1 |
| 3 | Mặt hàng bình thường bán ở máy bán | Như cũ: Có 51111 100.000 + Có 33311 8.000 |
