# PHASE-048 · 11 — Ca vàng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ca A, B, C; trạng thái chỉ ghi khi đã chạy -->

Trạng thái chỉ ghi **ĐẠT** khi đã chạy và có dòng ở [14](14-EVIDENCE-LEDGER.md). Không có số liệu tự đặt.

## Ca A — chuyển kho cùng đơn vị hạch toán

Dữ liệu: Phú Thọ xuất 100 hộp, giá vốn 100.000 đ/hộp.

| Bước | Kỳ vọng | Có thể chạy ở | Trạng thái |
|---|---|---|---|
| A1 · xuất 100 | `qty_out 100`, `value_out 10.000.000`, `pending_value 10.000.000`; dòng kho đầu xuất có `line_key` | W1 | xem 14 |
| A2 · nhận đủ | `pending_qty 0`, `pending_value 0` | W1 | xem 14 |
| A3 · nhận thiếu 2 (luồng hiện hành A2) | phiếu gốc khớp 100 / 100; phiếu trả nháp 2 hộp có liên kết `returns` về phiếu gốc | W1 | xem 14 |
| A4 · bị từ chối | `business_documents.status = cancelled`, `status_raw = rejected`; nhóm không còn trong đối soát | W1 | xem 14 |
| A5 · gửi lại cùng phiên bản | số dòng kho và bút toán không đổi | W1 (cửa nạp đã có) | xem 14 |
| A6 · nhận 60 rồi 38, thiếu 2 | `qty_in 98`, `value_in 9.800.000`, chờ 200.000 | W4 | ⛔ D048-8 |

## Ca B — HO ↔ chi nhánh khác đơn vị hạch toán

Dữ liệu: cấp 100 triệu, hoàn trả 60 triệu.

| Bước | Kỳ vọng | Có thể chạy ở | Trạng thái |
|---|---|---|---|
| B1 · số dư hai phía | mỗi phía thuần 40.000.000 theo đối tượng phía kia | đã có test `cash-internal` | xem 14 |
| B2 · đối soát cặp | lệch 0; còn phải thanh toán 40.000.000; "khớp" ≠ "đã tất toán" | W2 | ☐ |

## Ca C — quy mô

Dữ liệu: 500 chi nhánh, cây 10 cấp. Đo p50 / p95 / p99 của:

- hàm đối soát;
- hành trình;
- `bizcity_doc_lines`.

Đo thêm: số câu SQL, trùng, liên kết mồ côi, truy cập trái quyền. Làm ở W6 trên dữ liệu mô phỏng, **không** coi là bằng chứng sản xuất. Trạng thái: ☐.
