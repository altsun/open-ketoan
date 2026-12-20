# Bảng điểm vận hành chuỗi
<!-- [2026-12-20 01:52 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — bảng điểm phần mềm hiện tại, tách khỏi prototype -->

**Phần mềm hiện tại: 66 / 144 điểm, khoảng 46%.** Chấm mức đáp ứng 12 tình huống vận hành chuỗi ở `117f490b9`, không phải chất lượng chung của Open-Kế toán. Prototype **không cộng vào điểm này**.

Mỗi trục 0 đến 2: 0 là chưa có, 1 là một phần, 2 là đủ cho tình huống và có bằng chứng chạy. Bên soạn tài liệu tự chấm, Nhóm Lõi cần xem lại trước khi dùng để ra quyết định.

| Màn | Số đúng, đủ nguồn | Thiếu dữ liệu, ngoại lệ | Quyền | Truy vết | Xử lý tại chỗ | Đã chạy thử | Cộng / 12 |
|---|---:|---:|---:|---:|---:|---:|---:|
| M01 Trung tâm kiểm soát | 1 | 0 | 1 | 1 | 0 | 1 | **4** |
| M02 Cơ cấu tổ chức | 1 | 1 | 2 | 0 | 1 | 2 | **7** |
| M03 Phân quyền | 1 | 0 | 1 | 1 | 1 | 2 | **6** |
| M04 Việc của tôi | 1 | 0 | 1 | 1 | 1 | 1 | **5** |
| M05 Hồ sơ ngoại lệ | 0 | 0 | 0 | 1 | 1 | 1 | **3** |
| M06 Mua giao thẳng | 2 | 1 | 1 | 2 | 1 | 1 | **8** |
| M07 Ca bán, nộp tiền | 1 | 1 | 1 | 1 | 1 | 1 | **6** |
| M08 Ghép QR, sao kê | 1 | 0 | 0 | 0 | 0 | 1 | **2** |
| M09 Truy vết chuyển kho | 1 | 1 | 1 | 2 | 2 | 2 | **9** |
| M10 Công nợ nội bộ | 1 | 0 | 1 | 1 | 0 | 2 | **5** |
| M11 Vốn, chi phí nội bộ | 1 | 1 | 1 | 1 | 1 | 1 | **6** |
| M12 Khoá kỳ, BCTC tổng hợp | 1 | 0 | 1 | 1 | 1 | 1 | **5** |
| **Cộng / 24** | **12** | **5** | **11** | **12** | **10** | **16** | **66** |

**Trục yếu nhất là thiếu dữ liệu và ngoại lệ (5 / 24):** phần mềm ít khi nói rõ con số chưa đủ. Mạnh nhất là truy vết chuyển kho và mua hàng.

## Căn cứ của các điểm thấp và cao nhất

| Màn | Căn cứ |
|---|---|
| M08: 2 | Có định khoản HO nhận hộ, chưa có sao kê; D10 cho thấy ghi trùng được |
| M05: 3 | Chỉ có biên bản thiếu hàng của KHO01 |
| M01: 4 | D2, D7, D8; không có số theo cây, không có đơn vị chưa gửi |
| M10: 5 | D7, D8 che nghĩa vụ và sai lệch, dù hàm chi tiết đã có |
| M03: 6 | HT12 có "Xem như", phạm vi tới kho, ngày hiệu lực, lịch sử gán; chưa nói được vì sao trên từng chứng từ, chưa chặn tự duyệt |
| M04: 5 | D9; lỗi 403 hiện thành hết việc |
| M06: 8 | Đối chiếu ba bên dùng được; thiếu phần thanh toán và phần chờ chốt |
| M09: 9 | Hành trình, phiên bản, bút toán, nhận thiếu đều chạy; thiếu treo đầu kỳ và che giá |

## Tình trạng bộ mockup

Tách riêng, không quy đổi sang điểm phần mềm.

| Hạng mục | Kết quả |
|---|---|
| Màn bấm thử được | 12 / 12, gồm 41 trạng thái được chụp |
| Phép kiểm tự động trên prototype | 115 / 115 |
| Yêu cầu có điều kiện nghiệm thu | 42 / 42 |
| Ca của bản rà soát 24 ca đã dựng đủ | 20 / 24; còn thiếu một phần ở ca 09, 15, 17, 21 |
| Mockup được chủ dự án duyệt | 12 / 12, ngày 20/12/2026 |
| Màn được nghiệm thu trên phần mềm thật | 0 / 12 |
| Chức năng đã triển khai từ bộ này | 0 |

Làm xong BL-01 tới BL-06 thì chấm lại, chỉ tính phần có test chạy trên phần mềm thật.
