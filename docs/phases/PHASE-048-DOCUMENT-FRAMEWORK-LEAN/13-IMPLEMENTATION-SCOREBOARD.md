# PHASE-048 · 13 — Bảng điểm triển khai
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bảng điểm theo bằng chứng (R-ECP-SCORE: không ghi đạt khi chưa có test chạy) -->

Điểm chỉ tăng khi có dòng bằng chứng ở [14](14-EVIDENCE-LEDGER.md).

<!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm cột sau W6 -->
| Hạng mục | Trọng số | Mốc 2026-12-18 (trước W1) | Sau W1 | Sau W6 | Bằng chứng |
|---|---|---|---|---|---|
| Định danh chứng từ, phiên bản | 15 | 12 (có, chưa nối phiên bản phiếu ↔ sự việc) | 12 (nối phiên bản để W2) | 12 | 01 |
| Định danh dòng | 15 | 5 (`lineKey` ở khuôn nạp, dòng kho chưa mang) | 11 (`line_key` ở dòng kho mới, `bizcity_doc_lines` trả `<ref>#<lineKey>`; dòng cũ NULL; chưa có `original_line_ref`) | 11 | 14 · T-a, T-b, T-e |
| Quan hệ chứng từ | 10 | 8 (9 vai; phiếu trả chưa nối) | 10 (vai `returns`, phiếu trả nối về phiếu gốc) | 10 | 14 · T-c |
| Quan hệ dòng | 10 | 3 | 4 (đọc được dòng theo phiên bản; chưa có liên kết dòng ↔ dòng) | 4 | 14 · T-e |
| Phân loại phạm vi nghiệp vụ | 10 | 2 (định khoản tự chọn same / cross; thiếu ánh xạ bị coi cùng đơn vị) | 2 (W3, chờ Q8) | 2 | 01 |
| Trạng thái tách | 10 | 6 (`rejected` → `done`) | 9 (`rejected` → `cancelled`, `status_raw` giữ) | 9 | 14 · T-d |
| Đối soát nội bộ | 15 | 4 (KHO12, ACC61 một chiều) | 8 (lượng xuất / nhận / treo theo nhóm; giá trị theo phiếu chỉ khi dòng kho có `amount` — S048-17; ca B để W2) | 9 (đối soát theo kỳ không quét lịch sử; 0 trùng / 0 lệch trên 23.520 nhóm) | 14 · T-a, T-b, T-d, 15 |
| Quyền đọc từng nút | 10 | 5 | 5 (hàm SECURITY INVOKER, RLS như cũ; che cột theo quyền ở W5) | 6 (đo trái quyền: 0 dòng ở cả hai hàm) | 03 §6, 15 |
| Quy mô (ca C) | 5 | 0 (chưa đo) | 0 (chưa đo) | 4 (đã đo p50 / p95 / p99; chưa đo đường nạp, bộ đệm lạnh) | 15 |
| **Tổng** | 100 | **45** | **61** <!-- [2026-12-18 09:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W1 theo test đã chạy --> | **67** | |

Cột "Sau W1" điền khi test W1 đã chạy.

<!-- [2026-12-19 04:29 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W4a -->
**Sau W4a (2026-12-19):** Đối soát nội bộ 9 → 11 (nhận nhiều lần, đối soát gom theo `transferGroup`, phần chờ giữ trên hàng đi đường theo A1 — 14 · W4a); Trạng thái tách 9 → 10 (`receiving` → `in_progress`). Tổng **70**. Phân loại phạm vi (W3c) chưa chấm lại.

<!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W3c -->
**Sau W3c (2026-12-19):** Phân loại phạm vi nghiệp vụ 2 → 7 (giá vốn tháng phân loại bên kia theo danh mục chi nhánh; dòng chưa xác định không định khoản, chặn khoá kỳ — 14 · W3c; cửa nạp còn mặc định cùng đơn vị với dòng có giá trị gửi kèm, S048-12b). Tổng **75**.

<!-- [2026-12-19 06:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau S048-10 -->
**Sau S048-10 (2026-12-19):** Đối soát nội bộ 11 → 13 (ca B: cặp đơn vị hạch toán 136 / 336 theo khoá tài khoản mọi phiên bản chính sách, tách "khớp còn phải thanh toán" với "đã tất toán", phép kiểm cảnh báo — 14 · S048-10; chưa có màn đối soát cặp, W5). Tổng **77**.
<!-- [2026-12-19 06:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W4b + W4c -->
**Sau W4b + W4c (2026-12-19):** Trạng thái tách 10 (giữ); Đối soát nội bộ +1 (phần chênh của phiếu chuyển được khép bằng biên bản có nguyên nhân, cảnh báo hàng đi đường quá hạn — 14 · W4b). Cộng với S048-10 (nhánh riêng) khi cả hai đã vào `main`.
<!-- [2026-12-19 09:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau S048-9 -->
**Sau S048-9 (2026-12-19):** Định danh chứng từ, phiên bản 12 → 13 (liên kết `settles` / `adjusts` ghim phiên bản đích, cảnh báo đối trừ theo bản cũ — 14 · S048-9; nối phiên bản phiếu ↔ sự việc còn chờ S048-8). Tổng **79** (gồm +1 của W4b + W4c).
<!-- [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chấm sau W5 -->
**Sau W5 (2026-12-19):** Tổng giữ **79**. Đối soát nội bộ đã có màn (TC02, HH01 giá trị đang chờ) nhưng còn 14 / 15 vì đơn vị công nợ nội bộ (S048-18) chưa vào `main`; "che cột theo quyền" chưa làm nên Quyền đọc giữ 6.

## Bảng điểm hạch toán nội bộ (mười nhóm của đề bài 19/12)
<!-- [2026-12-19 11:37 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bảng điểm mười nhóm, tách khỏi bảng Document Framework ở trên -->

Bảng này khác bảng phía trên: nó chấm **khả năng hạch toán nội bộ của cả hệ thống**. Điểm do người làm tự chấm theo bằng chứng, chưa có người rà độc lập. Cột "Nhánh P0" chỉ thành điểm của `main` khi PR mã được merge.

| Nhóm | Trọng số | `main` | Nhánh P0 | Vì sao chưa đủ điểm |
|---|---|---|---|---|
| Kiến trúc và SSOT | 10 | 6 | 8 | Tài khoản và đối tượng `DV-*` chờ Q2 |
| Phân loại đơn vị | 15 | 4 | 11 | Chưa có màn khai ánh xạ; chưa có ánh xạ thật (Q1) |
| Nhất quán đường ghi | 15 | 5 | 12 | XCN và QR chưa có phía thứ hai |
| Hạch toán hai phía | 15 | 7 | 7 | Ma trận 14 nghiệp vụ: 5 có và đúng, còn lại chờ Q2–Q5 |
| Đối soát nội bộ | 15 | 6 | 11 | Chưa có màn ma trận; "chờ xác nhận" cần Q4 |
| Truy vết | 10 | 5 | 6 | Giá vốn tháng chưa truy được tới từng phiếu (S048-17) |
| Phân quyền và trách nhiệm | 5 | 2 | 2 | Tách quyền KHO01 ở S028-27; truy xuống theo quyền chưa có |
| Kiểm thử và ca vàng | 5 | 2 | 4 | T08, T09 một phần; T11, T24 bị chặn |
| Hiệu năng | 5 | 1 | 2 | Mới đo đối soát; chưa đo nạp, giá vốn tháng, khoá kỳ |
| Nghiệm thu HTsoft | 5 | 0 | 0 | Chưa có dữ liệu, ánh xạ, số dư đầu kỳ được phép |
| **Tổng** | 100 | **38** | **63** | |

<!-- [2026-12-20 12:50 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — Q1–Q6 đã chốt -->
**20/12:** Q1–Q6 đã chốt ([22 §10](22-P0-NGHIA-VU-VA-MA-TRAN.md)). Các ô "chờ Q…" ở trên nay là việc phải làm, chưa thêm điểm nào.

| Mức sẵn sàng | Trạng thái |
|---|---|
| Architecture | Đủ để làm tiếp. Phần tài khoản và chứng từ mới còn phụ thuộc Q2–Q5 |
| Implementation | Phần lõi P0 xong trên nhánh, chưa vào `main` |
| Production | **Chưa sẵn sàng.** Không bật `mapping` cho dữ liệu thật |

Blocker P0 còn lại, điểm cao không bù được:

1. Chưa duyệt Q1–Q6.
2. 0260 chưa vào `main`.
3. QR / POS về tài khoản công ty chỉ có bút toán phía shop.
4. Bán nội bộ (XCN) chỉ có bút toán bên bán.
5. Chưa đối chiếu với HTsoft trên dữ liệu thật.

<!-- [2026-12-20 08:57 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 vào main -->
**Sau #2140:** cột "Nhánh P0" (63) nay là điểm của `main`.
