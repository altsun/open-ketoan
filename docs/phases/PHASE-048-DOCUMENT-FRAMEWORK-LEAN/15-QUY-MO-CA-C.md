# PHASE-048 · 15 — Quy mô ca C (W6, S048-15)
<!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-15: kết quả đo ca C trên dữ liệu mô phỏng; sửa hàm đối soát theo số đo -->

> Số đo trên **dữ liệu mô phỏng, máy dev, CSDL test**. Không phải bằng chứng sản xuất, không dùng làm số tiếp thị. Muốn so sánh thì chạy lại hai tệp ở [do-quy-mo/](do-quy-mo/) trên cùng máy.

## 1. Dữ liệu

Nạp bằng [do-quy-mo/ca-c-nap.sql](do-quy-mo/ca-c-nap.sql) (tham số `nhom_thang=4`) vào CSDL test đã chạy đủ migration tới 0255.

| Thứ | Số |
|---|---|
| Chi nhánh | 500, cây 10 cấp (mỗi cấp 50, `unit_parent_id`) |
| Kỳ | 12 tháng 2026, mỗi chi nhánh 4 phiếu chuyển / tháng, 5 dòng / phiếu |
| Nhóm chuyển kho còn hiệu lực | 23.520 (2 % bị huỷ; 1.920 nhóm còn treo, chưa nhận) |
| Sự việc `transfer` | 45.600 |
| Dòng `inventory_movements` | 225.600 (mỗi dòng có `line_key`) |
| Ảnh chụp `document_versions` | 24.000 |
| Liên kết `document_links` | 20.000 (2.000 chuỗi sâu 10, vai `source`) |
| Cỡ CSDL | 181 MB |

Nạp mất 11 phút 01 giây. Phần lớn là trigger chạy từng dòng trên `accounting_events` / `inventory_movements` (sổ chứng từ, định danh đơn vị, mặt hàng). Ghi để biết; W6 không đo đường nạp.

Máy: Intel i9-11950H (16 luồng), 64 GB RAM, Windows 11; PostgreSQL 16.15 trong Docker, `shared_buffers` 128 MB (mặc định). Đo bằng [do-quy-mo/ca-c-do.mjs](do-quy-mo/ca-c-do.mjs): mỗi phép 50 lần sau một lần làm nóng, tham số ngẫu nhiên có hạt giống cố định, tính thời gian từ phía client (gồm truyền dòng về).

## 2. Kết quả

| Phép | Dòng trả về (TB) | p50 | p95 | p99 |
|---|---|---|---|---|
| `bizcity_transfer_reconciliation` một tháng — bản đầu | 2.000 | 594 ms | 722 ms | 739 ms |
| `bizcity_transfer_reconciliation` một tháng — **bản sửa** | 2.000 | **194 ms** | **235 ms** | **241 ms** |
| `bizcity_transfer_reconciliation` cả năm — bản đầu | 23.520 | 832 ms | 1.475 ms | 1.699 ms |
| `bizcity_transfer_reconciliation` cả năm — bản sửa | 23.520 | 782 ms | 1.592 ms | 1.648 ms |
| `bizcity_doc_lines` theo `kho.transfer:<id>` | 5 | 2,1 ms | 2,6 ms | 3,1 ms |
| `bizcity_doc_lines` theo `ledger.event:<docKey>` | 5 | 2,3 ms | 3,0 ms | 3,2 ms |
| Hành trình ngược (đệ quy `document_links`, sâu 10) | 11 | 1,5 ms | 2,1 ms | 2,6 ms |

**Phát hiện và sửa.** Bản đầu tìm các đầu của nhóm bằng cách quét **mọi** sự việc chuyển kho của tenant rồi nhóm theo khoá trong `payload`. Thời gian của kỳ một tháng vì thế tăng theo độ dài lịch sử. Bản sửa trong 0255 (migration chưa phát hành nên sửa tại chỗ):

1. lấy sự việc **trong kỳ** (chỉ mục `accounting_events_type_date`);
2. tra các đầu còn lại theo `doc_key` = `<nhóm>`, `<nhóm>:out`, `<nhóm>:in` (chỉ mục duy nhất `(tenant_id, doc_key)`). Đây là khuôn khoá của phiếu chuyển kho hai chân (`phieu-chuyen-kho.ts`).

Đầu của nguồn khác khuôn khoá vẫn được lấy khi nằm trong kỳ; chỉ đầu **ngoài kỳ và khác khuôn** mới bị sót. Muốn bỏ giới hạn này thì cần chỉ mục biểu thức trên `payload #>> '{extra,transferGroup}'`; để sau, khi có nguồn thứ hai.

Kiểm tương đương: chạy hai bản trên cùng dữ liệu, tháng 6 và cả năm, `EXCEPT` hai chiều = **0 dòng khác**. Test `document-framework-048`, `nt-kho-014`, `chuyen-kho-so-chung-tu`, `phieu-chuyen-kho` đạt 19/19 với bản sửa.

Cả năm vẫn khoảng 0,8–1,6 s cho 23.520 nhóm. Phần này do khối lượng thật (225.600 dòng kho được cộng), không phải do quét thừa. Màn HH01 (W5) nên mặc định xem theo tháng và phân trang phía máy chủ.

## 3. Kiểm đúng

| Kiểm | Kết quả |
|---|---|
| Trùng nhóm trong kết quả đối soát (cả năm) | 0 |
| Nhóm đã nhận mà lượng lệch | 0 |
| Nhóm còn treo (không có đầu nhận) | 1.920, đúng số đã nạp |
| Liên kết mồ côi (trỏ tới nút không có cấp trên, trừ gốc) | 0 |
| Hành trình từ lá `c1-10` | 11 nút (lá → gốc), đúng độ sâu |
| Trái quyền: role `ketoan_app`, `bizcity.tenant_id` = tenant khác, gọi với tenant ca C | đối soát 0 dòng, `doc_lines` (ảnh chụp) 0, `doc_lines` (sự việc) 0 |
| Đối chứng: cùng role, đúng tenant | `doc_lines` 5 dòng (phép trái quyền ra 0 là do RLS, không do lỗi khác) |

Lưu ý quyền: khi `bizcity.tenant_id` **trống**, `bizcity_tenant_visible` cho xem mọi tenant (mặc định Platform). Hai hàm là `SECURITY INVOKER` nên đi theo đúng luật đó. API gọi hàm phải đặt tenant của phiên như mọi truy vấn khác.

## 4. Chưa đo

- Đường nạp (ghi chứng từ qua cửa nạp) ở quy mô này.
- Số câu SQL mỗi màn: thuộc W5 (chưa có màn).
- Bộ đệm lạnh: số trên là bộ đệm nóng sau lần làm nóng.
