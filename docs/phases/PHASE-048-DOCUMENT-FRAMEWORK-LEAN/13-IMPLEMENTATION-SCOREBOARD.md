# PHASE-048 · 13 — Bảng điểm triển khai
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bảng điểm theo bằng chứng (R-ECP-SCORE: không ghi đạt khi chưa có test chạy) -->

Điểm chỉ tăng khi có dòng bằng chứng ở [14](14-EVIDENCE-LEDGER.md).

| Hạng mục | Trọng số | Mốc 2026-12-18 (trước W1) | Sau W1 | Bằng chứng |
|---|---|---|---|---|
| Định danh chứng từ, phiên bản | 15 | 12 (có, chưa nối phiên bản phiếu ↔ sự việc) | 12 (nối phiên bản để W2) | 01 |
| Định danh dòng | 15 | 5 (`lineKey` ở khuôn nạp, dòng kho chưa mang) | 11 (`line_key` ở dòng kho mới, `bizcity_doc_lines` trả `<ref>#<lineKey>`; dòng cũ NULL; chưa có `original_line_ref`) | 14 · T-a, T-b, T-e |
| Quan hệ chứng từ | 10 | 8 (9 vai; phiếu trả chưa nối) | 10 (vai `returns`, phiếu trả nối về phiếu gốc) | 14 · T-c |
| Quan hệ dòng | 10 | 3 | 4 (đọc được dòng theo phiên bản; chưa có liên kết dòng ↔ dòng) | 14 · T-e |
| Phân loại phạm vi nghiệp vụ | 10 | 2 (định khoản tự chọn same / cross; thiếu ánh xạ bị coi cùng đơn vị) | 2 (W3, chờ Q8) | 01 |
| Trạng thái tách | 10 | 6 (`rejected` → `done`) | 9 (`rejected` → `cancelled`, `status_raw` giữ) | 14 · T-d |
| Đối soát nội bộ | 15 | 4 (KHO12, ACC61 một chiều) | 8 (lượng xuất / nhận / treo theo nhóm; giá trị theo phiếu chỉ khi dòng kho có `amount` — S048-17; ca B để W2) | 14 · T-a, T-b, T-d |
| Quyền đọc từng nút | 10 | 5 | 5 (hàm SECURITY INVOKER, RLS như cũ; che cột theo quyền ở W5) | 03 §6 |
| Quy mô (ca C) | 5 | 0 (chưa đo) | 0 (chưa đo) | — |
| **Tổng** | 100 | **45** | **61** <!-- [2026-12-18 09:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W1 theo test đã chạy --> | |

Cột "Sau W1" điền khi test W1 đã chạy.
