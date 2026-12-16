# Lệnh nhờ ChatGPT thiết kế giao diện — Chính sách thương mại NCC

Dán nguyên khối dưới vào ChatGPT (bản có tạo ảnh / canvas). Đính kèm thêm: `59-mockup-chinh-sach-thuong-mai.html` (hoặc ảnh chụp) và 1–2 ảnh màn ERP đang có để nó bắt đúng phong cách.

---

```
Bạn là nhà thiết kế UX cho phần mềm ERP kế toán – quản trị doanh nghiệp bán lẻ Việt Nam (chuỗi cửa hàng mẹ & bé, ~120 shop, nhiều chi nhánh tỉnh). Hãy thiết kế bộ màn hình độ trung thực cao (desktop 1440px) cho phân hệ "Chính sách thương mại NCC" — theo dõi mọi khoản NCC hứa hỗ trợ trong hợp đồng, từ lúc khai đến lúc tiền về.

NGƯỜI DÙNG CHÍNH: phòng mua hàng ở trụ sở (HO). Người xem: ban điều hành, kế toán, giám đốc chi nhánh, cửa hàng (cửa hàng KHÔNG được thấy tiền).

PHONG CÁCH BẮT BUỘC
- ERP nghiêm túc, gọn, nhiều dữ liệu nhưng ít chữ. Ngôn ngữ quản trị / kế toán tiếng Việt chuẩn, không văn nói, không tiếng Anh trên giao diện.
- Màu: xanh chủ đạo #2457b3, menu trái nền #0f223d, nền trang #f4f6f9, thẻ trắng viền mảnh #e3e6ea, bo góc 6px. Trạng thái: xanh lá = đạt, vàng = chờ, đỏ = thiếu / lệch. Luôn có chữ đi kèm màu.
- Font Segoe UI / Roboto 13px, số căn phải, dùng dấu chấm phân cách nghìn (45.684.000), đơn vị "triệu đồng" ở tổng quan.
- Bảng ít cột, không cuộn ngang. Không menu "⋯", không tooltip ẩn thông tin quan trọng — nút có chữ rõ. Nút chính chữ "Ghi", "Ghi nháp", "Xác nhận", không dùng "Lưu".
- Biểu đồ đơn giản: thanh ngang, thanh xếp chồng, tiến độ. Không biểu đồ tròn 3D, không hai trục.

LUỒNG 8 BƯỚC (phải thể hiện được trọn luồng)
Danh mục (NCC · hợp đồng scan) → Chính sách → Loại chính sách (bản chất kế toán) → Thực hiện → Đối soát với NCC → Hạch toán → Thanh toán → Báo cáo.
Năm con số chạy xuyên suốt mọi chính sách: Dự kiến → NCC xác nhận → Đã ghi phải thu → Đã tất toán → Còn phải thu. Chênh lệch = Dự kiến − NCC xác nhận. Thiếu dữ liệu hiện "Chưa đủ dữ liệu", không hiện 0.

LOẠI CHÍNH SÁCH (mã cố định) và bản chất kế toán KT
CS01 CK trên hoá đơn, CS02 CK doanh số nhập, CS03 thưởng bán ra, CS04 thưởng sản lượng, CS05–08 hỗ trợ giá / bảo vệ giá / cận date / xả tồn (KT01 giảm giá mua); CS09 Trưng bày, CS10 Mặt kệ (KT03 doanh thu dịch vụ — công ty xuất hoá đơn cho NCC); CS11 Marketing (KT03/KT04); CS12 Khai trương (KT04 hỗ trợ chi phí / KT06 hiện vật / KT07 phi tiền tệ); CS13 Vận chuyển (KT01); CS14 PG; CS15 CK thanh toán (KT02 doanh thu tài chính); CS16–17 hàng thưởng / KM (KT06); CS18 listing; CS19–20 thưởng độc lập (KT05); CS21 hạn mức / gia hạn nợ (KT07). KT00 = chưa phân loại → chặn ghi sổ.

CÁC MÀN CẦN VẼ (mỗi màn 1 khung)
1. Tổng quan: bộ lọc Kỳ / Toàn hệ thống / NCC; 5 ô số (Dự kiến 104,7 · NCC xác nhận 97,5 chênh 7,2 · Đã ghi 97,5 · Đã tất toán 23,6 · Còn phải thu 73,9 — nổi bật); "Việc cần xử lý" có nút làm ngay (15 shop thiếu ảnh trưng bày hạn 20/12; 19 shop chờ chi nhánh duyệt ảnh; 7.160.000đ lệch đối soát 3A; shop Vinh 05 khai trương 05/01 chốt đơn trước 22/12; đơn KIDSCOM thiếu 2 thùng để NCC chịu cước); chuỗi giá trị dạng thanh ngang; thanh trưng bày 86 đạt / 19 chờ duyệt / 15 thiếu ảnh; bảng quyền lợi theo loại có thanh tiến độ thu.
2. Chính sách: danh sách cây NCC › hợp đồng › chính sách; cột Loại (CS), Bản chất (KT), Cách tính, Kỳ · đối soát, Phạm vi, Trạng thái (Nháp / Đang áp dụng / Ngừng).
3. Khai từ hợp đồng scan: trái là trang PDF có đoạn điều khoản tô vàng ("3.3 Bên A hỗ trợ cước vận chuyển đối với các đơn hàng từ 100 thùng trở lên (không tính hàng khuyến mãi)…"); phải là "Soát kết quả nhận diện" — các thẻ điều khoản máy đọc được, thẻ đang chọn có form: Xét theo Đơn hàng, Điều kiện Từ 100 Thùng, Không tính hàng KM (tick), Dưới ngưỡng: công ty chịu cước & phân bổ vào phiếu nhập, Mức hỗ trợ "Cần xác minh" (ô viền vàng), Bản chất KT01; nút Bỏ qua / Ghi nháp chính sách.
4. Thực hiện – Trưng bày: theo chi nhánh (Nghệ An 70/50/11/9, Hà Tĩnh 50/36/8/6) với thanh xếp chồng; danh sách shop với 3 ô ảnh Mặt tiền / Toàn cảnh / Chi tiết (ô thiếu viền đỏ đứt), điểm 0–100, trạng thái; cách chấm (tổng mặt 40đ, 5 nhãn × 10đ, đúng vị trí 10đ; 100đ→100%, ≥90→90%, ≥80→50%); nút Nhắc chi nhánh. Hạn ảnh ngày 20 hằng tháng.
5. Thực hiện – Khai trương: lịch shop mới (nguồn: cơ cấu tổ chức hoặc hợp đồng thuê mặt bằng, ngày bàn giao, ngày khai trương, còn bao nhiêu ngày); mốc T−30 báo NCC, T−14 chốt đơn khai trương, T−3 kiểm PG/POSM, T+7 nghiệm thu; bảng quyền lợi từng NCC (30 PG, quà ontop, sampling, POSM, trưng bày, đơn ≥100 thùng) với cột Đã báo NCC / Đã nhận.
6. Thực hiện – Vận chuyển: các đơn của NCC KIDSCOM, cột Tổng thùng / Hàng KM / Thùng tính / Kết quả (NCC chịu / Thiếu N) / Cước / Xử lý (phân bổ vào phiếu nhập); hộp Trợ lý trên đơn đặt gợi ý "thiếu 2 thùng để NCC chịu cước".
7. Thực hiện – Marketing / PG: tiến độ bảng kê (đến hạn → gửi NCC → NCC xác nhận → xuất hoá đơn → NCC trả trước ngày 10); bảng sản lượng bán ra × mức hỗ trợ = 8.400.000; theo dõi việc không bằng tiền (livestream 8 hứa / 6 làm, KOL 4 / 3).
8. Đối soát: tiêu đề "Đối soát tháng 11 · 3A — Chờ xác nhận"; 3 ô Dự kiến 55.684.000 / NCC báo 48.524.000 / Chênh 7.160.000 (đỏ); bảng cấu phần với Lý do và Khớp / Cần kiểm tra; chi tiết bảo vệ giá (tồn 1.000 lon, NCC chấp nhận 500, 10.000đ/lon, tệp BBĐS-04.pdf); khối Quyết định (lý do, giải trình, hạn NCC trả lời "2 ngày làm việc · im lặng = đồng ý"), nút Yêu cầu NCC kiểm tra lại / Xác nhận đối soát.
9. Hạch toán: danh sách chứng từ ghi nhận tự sinh (nháp) theo bản chất, một dòng KT00 bị chặn; xem bút toán (Nợ 131 / Có 511, 3331 cho trưng bày; Nợ 331 / Có 156 phần còn tồn, Có 632 phần đã bán cho bảo vệ giá); nút Xuất hoá đơn bán ra, Ghi sổ.
10. Thanh toán: khoản phải thu NCC, cách tất toán (cấn trừ công nợ / NCC chuyển khoản / nhận hàng), ngày dự kiến tiền về (quy tắc: hoá đơn tới NCC trước ngày 13 → cấn trừ sau ngày 16 cùng tháng); cảnh báo công ty trả NCC trễ thì NCC treo tiền trưng bày.
11. Báo cáo: còn phải thu theo NCC (thanh ngang), đã ghi theo bản chất (đối chiếu 511 / 156-632 / 515), tỷ lệ đạt trưng bày theo chi nhánh, bảng "Thất thoát — tiền đáng lẽ nhận được".
12. Một trang trình chiếu cho ban điều hành: sơ đồ 8 bước + 5 con số + ví dụ một tháng trưng bày (mốc ngày 22 tháng trước chốt danh sách → 01 bắt đầu → 20 hạn ảnh → 05–08 NCC gửi kết quả → trước 13 gửi hoá đơn → sau 16 cấn trừ).

YÊU CẦU ĐẦU RA
- Vẽ đủ 12 khung, cùng một hệ thống (menu trái, thanh thẻ: Tổng quan · Chính sách · Thực hiện · Đối soát · Hạch toán · Thanh toán · Báo cáo).
- Số liệu nhất quán giữa các màn như trên.
- Sau mỗi khung, ghi 3 dòng: người dùng làm gì ở đây, quyết định nào được đưa ra, nút chính là gì.
- Đề xuất thêm tối đa 3 cải tiến làm luồng dễ hiểu hơn cho kế toán (không thêm màn mới nếu không thật cần).
```
