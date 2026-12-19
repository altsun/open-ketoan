# PHASE-048 · 01 — Kiểm hiện trạng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0: ma trận yêu cầu v1.0 → hiện trạng trên main c1b8f205 -->

**Nền:** `origin/main` `c1b8f205e07b2ea0d4b9e619d1ffe9a1d711cde6` (2026-12-18 19:06); `@bizcity/*` 0.9.4 (tarball, `package.json`).

**Đã làm:** đọc migration, hợp đồng, mã Kernel / module, gói `@bizcity/contracts` đã cài. Bằng chứng từng dòng: [02 §2](02-LEAN-ARCHITECTURE-REVIEW.md) (E1–E17).

**Chưa làm:** chưa chạy test ở bước kiểm này.

Mức:

- **có:** mã đã có.
- **một phần:** mã có nhưng thiếu.
- **chưa:** chưa thấy.

## Ma trận

| Yêu cầu (v1.0) | Hiện trạng | Tệp / bảng | Mức | Tái dùng | Thay đổi tối thiểu | Rủi ro | Test |
|---|---|---|---|---|---|---|---|
| Đầu chứng từ, định danh ổn định | `business_documents`, `doc_ref` duy nhất theo tenant | `db/migrations/0158_so_chung_tu_chung.sql` | có | toàn bộ | — | — | `so-chung-tu` (có sẵn) |
| Phiên bản tái hiện được | `document_versions` chỉ thêm, băm; sự việc có `accounting_event_versions` | `db/migrations/0045_chung_tu_chung.sql`, `0005` | có | toàn bộ | nối hai chuỗi qua payload (W2, D048-7) | lệch phiên bản phiếu ↔ sự việc | `lich-su-chung-tu` |
| Quan hệ cấp chứng từ | `document_links`, 9 vai | `0045`, `0164`, `0179` | có | toàn bộ | thêm vai `returns` (W1) | — | test W1 |
| Dòng chứng từ, định danh dòng | `lineKey` bắt buộc ở khuôn nạp; dòng nằm ở bảng module / payload | `@bizcity/contracts` `documents.js`; `stock_transfer_docs.lines` | một phần | `lineKey` | hàm `bizcity_doc_lines` (W1) | module lưu dòng khác khuôn | test W1 |
| Dòng kho mang khoá dòng | `inventory_movements.line_no` (thứ tự), chưa có `line_key` | `0007`; `inventory-movement.repository.ts` | chưa | hợp đồng kho đã định đích | thêm cột + ghi (W1) | dòng cũ NULL | test W1 |
| Quan hệ cấp dòng | hậu tố `~` ở phiếu trả; phân bổ thanh toán `lines[]`; `originalDocKey` mức phiếu | `phieu-chuyen-kho.ts:150-156`; `BIZCITY-LEDGER-INTAKE-v1.md:84` | một phần | các khuôn trên | `originalLineRef` cấp dòng (đề xuất open-silk) | — | — |
| `business_scope` | chưa có trường; định khoản tự chọn same / cross unit | `stock.rule.ts:62-65` | chưa | `accounting_unit_id` | W3 | đổi định khoản (Q8) | — |
| Bể chờ chưa phân loại | `intake_inbox` (ADR-0014) | `0059_be_cho_dau_vao.sql` | có | toàn bộ | W3 | — | `intake-*` |
| Định danh nguồn | `accounting_events.source_system`, `branches.external_ref` | `0005`, `0174` | một phần | có sẵn | ánh xạ có hiệu lực (sau) | — | — |
| Chống trùng / idempotency | `doc_key` duy nhất; `action_requests`; `event_outbox.dedupe_key` | `0005`, `0035`, `0039` | có | toàn bộ | — | — | `idempotency` (có sẵn) |
| Trạng thái tách sáu chiều | ba chiều theo ADR-0038; `rejected` → `done` sai | `0166:156-171` | một phần | ADR-0038 | sửa trigger (W1) | — | test W1 |
| Đối soát chuyển kho | KHO12 lệch, KHO07; chưa có hàm lượng + giá trị theo nhóm | `apps/web/src/phan-he/kho/menu.ts` | một phần | `inventory_movements`, `ledger_lines.part` | hàm (W1) | nhân bản dòng khi ghép | test W1 |
| Đối soát cặp 136 / 336 | ACC61 / ACC62 một chiều | `ke-toan/routes.tsx` | một phần | TL-NOIBO 0.1 | W2 | — | — |
| Loại trừ BCTC | chưa | — | chưa | Document Framework (đợt tổng hợp là chứng từ) | phase sau | — | — |
| Quyền đọc từng nút | RLS tenant; phạm vi chi nhánh (công tắc mặc định tắt) | `quyen-chi-nhanh.ts` | một phần | UAR | [08](08-AUTHORIZATION-AND-TENANCY.md) | lộ giá trị qua dòng tổng | — |
