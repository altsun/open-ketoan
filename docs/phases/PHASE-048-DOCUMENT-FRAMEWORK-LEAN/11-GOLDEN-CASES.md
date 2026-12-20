# PHASE-048 · 11 — Ca vàng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ca A, B, C; trạng thái chỉ ghi khi đã chạy -->

Trạng thái chỉ ghi **ĐẠT** khi đã chạy và có dòng ở [14](14-EVIDENCE-LEDGER.md). Không có số liệu tự đặt.

## Ca A — chuyển kho cùng đơn vị hạch toán

Dữ liệu: Phú Thọ xuất 100 hộp, giá vốn 100.000 đ/hộp.

| Bước | Kỳ vọng | Có thể chạy ở | Trạng thái |
|---|---|---|---|
| A1 · xuất 100 | `qty_out 100`, `pending_qty 100`; dòng kho đầu xuất có `line_key`. Giá trị: `value_basis = monthly_costing` (10.000.000 nằm ở phiếu giá vốn tháng, không ở phiếu chuyển — [03 §5](03-DATABASE-DESIGN.md)) <!-- [2026-12-18 09:29 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — kỳ vọng giá trị sửa theo phát hiện W1 --> | W1 | xem 14 |
| A2 · nhận đủ | `pending_qty 0`; dòng kho đầu nhận có `line_key` theo dòng gốc | W1 | xem 14 |
| A3 · nhận thiếu 2 (luồng hiện hành A2) | phiếu gốc khớp 100 / 100; phiếu trả nháp 2 hộp có liên kết `returns` về phiếu gốc | W1 | xem 14 |
| A4 · bị từ chối | `business_documents.status = cancelled`, `status_raw = rejected`; nhóm không còn trong đối soát | W1 | xem 14 |
| A5 · gửi lại cùng phiên bản | số dòng kho và bút toán không đổi | W1 (cửa nạp đã có) | chưa có test riêng ở W1 (dựa test cửa nạp có sẵn) |
| A6 · nhận 60 rồi 38, thiếu 2 | `qty_in 98`, chờ 2; phiếu `receiving`. Giá trị theo phiếu giá vốn tháng (S048-17) <!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — D048-8 chốt A1 --> | W4a | ✅ `document-framework-048-w4.test.ts` <!-- [2026-12-19 04:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4a --> |
| A6b · biên bản 2 mất trên đường | chờ 0, phiếu `received`; bút toán ròng Nợ tài khoản của mục đích / Có hàng đang chuyển | W4b | ✅ test W4b (đối soát 100 / 0, Nợ TK mục đích 200.000) <!-- [2026-12-19 05:21 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |

## Ca B — HO ↔ chi nhánh khác đơn vị hạch toán

Dữ liệu: cấp 100 triệu, hoàn trả 60 triệu.

| Bước | Kỳ vọng | Có thể chạy ở | Trạng thái |
|---|---|---|---|
| B1 · số dư hai phía | mỗi phía thuần 40.000.000 theo đối tượng phía kia | đã có test `cash-internal` | xem 14 |
| B2 · đối soát cặp | lệch 0; còn phải thanh toán 40.000.000; "khớp" ≠ "đã tất toán" | W2 | ✅ `document-framework-048-s10` (`matched_open` 40 / −40 → `matched_settled`) <!-- [2026-12-19 06:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — B2 đạt --> ⚠ P0 ([19](19-THIET-KE-P0-DON-VI-NOI-BO.md), 0260 chưa vào main): số thuần 0 không chứng minh tất toán — sổ ghi tiền trả lại thành phải thu chiều ngược, nên ca trả nốt sẽ là `matched_open`; "đã tất toán" chờ Q4 <!-- [2026-12-19 08:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ghi chú P0 cho ca B2 --> |

## Ca C — quy mô

Dữ liệu: 500 chi nhánh, cây 10 cấp. Đo p50 / p95 / p99 của:

- hàm đối soát;
- hành trình;
- `bizcity_doc_lines`.

Đo thêm: số câu SQL, trùng, liên kết mồ côi, truy cập trái quyền. Làm ở W6 trên dữ liệu mô phỏng, **không** coi là bằng chứng sản xuất. Trạng thái: ✅ đã đo, kết quả ở [15](15-QUY-MO-CA-C.md) <!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ca C đã đo -->.

## Ca T — công nợ nội bộ giữa hai đơn vị (P0)
<!-- [2026-12-19 11:37 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — tổng hợp T01–T25 -->

Đầu vào, số mong đợi và câu truy vấn sổ nằm trong tệp test. Kết quả chạy trên nhánh mã, chưa vào `main`; dữ liệu giả lập. Bằng chứng: [14](14-EVIDENCE-LEDGER.md).

| Trạng thái | Ca |
|---|---|
| PASS (21) | T01–T07, T10, T12–T23, T25 |
| Một phần (2) | T08: 5 / 6 tình huống, "trả đủ bằng chứng từ trả nợ nội bộ" chờ Q4. T09: chặn khác tenant ở CSDL đạt; quyền shop A / B trên màn truy xuống chưa có |
| BLOCKED (1) | T11: chưa có dữ liệu thật được phép. T24 đã có test ở S048-21 |

T05 ở `document-framework-048-w4`; T01–T04, T06, T08–T10 ở `document-framework-048-p0`; T07, T12–T25 ở `document-framework-048-p0-doi-soat`.
