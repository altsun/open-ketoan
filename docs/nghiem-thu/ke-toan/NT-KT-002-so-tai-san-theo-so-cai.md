# NT-KT-002 · Sổ tài sản ACC85 theo sổ cái, cột số lượng / ĐVT, gợi ý điều chuyển CCDC, lập thẻ điền sẵn số lượng
<!-- [2026-12-17 09:45 PM kiennt] NGHIEM-THU — tạo phiếu; người dùng chốt 17/12/2026: sửa điểm 1, 2, 4 sau buổi test luồng CCDC; ACC85 "Theo sổ cái" (đóng góp) -->

| | |
|---|---|
| Phân hệ | kế toán · tài sản |
| Màn hình | ACC85 Sổ theo dõi tài sản, công cụ; ACC33 Điều chuyển tài sản; ACC28 / ACC22 Lập thẻ từ chứng từ, Chờ ghi tăng |
| Bộ phận yêu cầu | Phòng kế toán |
| Ngày tạo | 17/12/2026 |
| Trạng thái | Chờ nghiệm thu |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị
- Sổ tài sản lọc theo chi nhánh phải ra **đúng số đã ghi sổ** cho chi nhánh đó, để đối chiếu với Sổ cái và P&L chi nhánh.
- Gợi ý trên màn hình phải nói đúng quy tắc đang chạy: TSCĐ chia tháng điều chuyển theo ngày; CCDC, chi phí chờ phân bổ thì tháng điều chuyển vẫn tính cho nơi cũ, từ tháng sau mới tính cho nơi nhận (BR-08c.1).
- Lập thẻ từ chứng từ mua không phải gõ lại số lượng, đơn vị tính.

## 2. Khai báo trước
Không cần khai báo thêm.

## 3. Các bước thao tác
1. Mua TSCĐ "Chờ ghi tăng" 2 Cái × 15.000.000 tại PT, ghi sổ.
2. Tài sản cố định → **Chờ ghi tăng (n)** → **Lập thẻ**: kiểm Tên, ĐVT, Số lượng điền sẵn; khai TK, số tháng, Ghi.
3. ACC33 → Thêm: chọn thẻ TSCĐ, xem dòng gợi ý; điều chuyển sang CN01 ngày 24/12.
4. ACC31 tính tháng 12.
5. ACC85 kỳ 01/12–31/12: không lọc, lọc PT, lọc CN01. So với Sổ cái (Có 214x / 242x theo chi nhánh).
6. Lặp lại bước 3–5 với một thẻ CCDC điều chuyển giữa tháng.

## 4. Số liệu đầu vào

| Thẻ | Loại | Nguyên giá | Số tháng | Bắt đầu | Điều chuyển |
|---|---|---|---|---|---|
| TS-TEST01 | TSCĐ | 30.000.000 (2 Cái) | 10 | 17/12/2026, PT | 24/12/2026 → CN01 |
| CC-TEST02 | CCDC | 300.000 (100 Cái) | — | 12/2026, PT | 20/12/2026 → 08001 |

## 5. Kết quả mong đợi

| Mục | Mong đợi |
|---|---|
| Lập thẻ từ Chờ ghi tăng / Lập thẻ từ chứng từ | Tên "Bút bi nhiều màu" (không kèm mã), ĐVT Cái, SL 2, nguyên giá 30.000.000, mã hàng hiện ở dòng nguồn |
| Gợi ý ACC33 (form) | Thẻ TSCĐ: "số khấu hao được chia cho hai chi nhánh theo số ngày"; thẻ khác: "vẫn phân bổ cho chi nhánh cũ; từ tháng sau phân bổ cho chi nhánh nhận" |
| ACC31 tháng 12 | TS-TEST01 1.451.613 (3.000.000 × 15/31): PT 677.419 (7 ngày), CN01 774.194 (8 ngày) |
| ACC85 không lọc | TS-TEST01 Chi nhánh CN01, trích 1.451.613; CC-TEST02 Chi nhánh PT (tháng điều chuyển chưa sang 08001) |
| ACC85 lọc PT | TS-TEST01 trích 677.419, nguyên giá / luỹ kế 0, ghi chú "Đã điều chuyển sang CN01"; tổng trích = Sổ cái PT |
| ACC85 lọc CN01 | TS-TEST01 trích 774.194, nguyên giá 30.000.000, luỹ kế cuối 1.451.613, ghi chú "phần còn lại ghi sổ ở PT"; tổng trích = Sổ cái CN01 |
| ACC85 lọc 08001, tháng 12 | Không có CC-TEST02; tháng 1 mới có |
| ACC85 cột ĐVT, Số lượng | Hiện sau cột Tên (TS-TEST01: Cái · 2); dòng tổng không cộng số lượng; dòng "Đã điều chuyển sang …" số lượng 0 |
| Dòng phân bổ chỉ định chi nhánh | Lọc chi nhánh nhận: chỉ phần % của nó, nguyên giá 0 |

**Bút toán:** không đổi — chỉ đổi cách báo cáo đọc số đã ghi.

## 6. Ngoài phạm vi
- Cột Chi nhánh ở báo cáo phân bổ chi phí chung (MB / HN) — chờ chốt riêng.
- Các phát hiện CCDC khác của buổi test 17/12 (mất xác nhận khi ACC31 ghi lại, lọc khoản mục theo TK…).

## 7. Kết quả chạy
- `test/nt-kt-002-tai-san.test.ts`: 5/5 qua.
- Test tài sản liên quan (`assets-statements`, `asset-postings`, `cho-ghi-tang-2411`, `ghi-tang-tu-chung-tu-mua`, `cptt-theo-hop-dong`, `adr17-don-vi-tai-san`, `nt-kt-001`…): 199/200 qua; 1 lỗi có sẵn ở `phan-quyen-ke-toan` (tên màn đổi thành "Phiếu điều chỉnh kế toán"), không do phiếu này.
- Local otchuong 17/12: làm đủ các bước 1–5 trên trình duyệt, ACC85 khớp Sổ cái cả 3 chi nhánh (07000 11.000.000 · CN01 1.787.528 · PT 707.661).

## Lịch sử
| Ngày | Nội dung |
|---|---|
| 17/12/2026 | Tạo phiếu theo yêu cầu người dùng; làm, chạy test, test trên local |
| 17/12/2026 | Người dùng yêu cầu thêm cột ĐVT, Số lượng vào ACC85, cùng nhánh |
