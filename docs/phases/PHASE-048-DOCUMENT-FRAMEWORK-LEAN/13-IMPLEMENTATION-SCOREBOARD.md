# PHASE-048 · 13 — Bảng điểm triển khai
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bảng điểm theo bằng chứng (R-ECP-SCORE: không ghi đạt khi chưa có test chạy) -->

Điểm chỉ tăng khi có dòng bằng chứng ở [14](14-EVIDENCE-LEDGER.md).

| Hạng mục | Trọng số | Mốc 2026-12-18 (trước W1) | Sau W1 | Bằng chứng |
|---|---|---|---|---|
| Định danh chứng từ, phiên bản | 15 | 12 (có, chưa nối phiên bản phiếu ↔ sự việc) | — | 01 |
| Định danh dòng | 15 | 5 (`lineKey` ở khuôn nạp, dòng kho chưa mang) | — | 01 |
| Quan hệ chứng từ | 10 | 8 (9 vai; phiếu trả chưa nối) | — | 01 |
| Quan hệ dòng | 10 | 3 | — | 01 |
| Phân loại phạm vi nghiệp vụ | 10 | 2 (định khoản tự chọn same / cross; thiếu ánh xạ bị coi cùng đơn vị) | — | 01 |
| Trạng thái tách | 10 | 6 (`rejected` → `done`) | — | 01 |
| Đối soát nội bộ | 15 | 4 (KHO12, ACC61 một chiều) | — | 01 |
| Quyền đọc từng nút | 10 | 5 | — | 01 |
| Quy mô (ca C) | 5 | 0 (chưa đo) | — | — |
| **Tổng** | 100 | **45** | — | |

Cột "Sau W1" điền khi test W1 đã chạy.
