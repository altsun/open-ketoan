# PHASE-048 · 04 — Đổi hợp đồng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt đổi bizcity_document@1 1.6.0-draft và bizcity_inventory@1 0.3.0-draft -->

## 1. `bizcity_document@1` → 1.6.0-draft

Sửa trong [BIZCITY-DOCUMENT-v1.md](../../contracts/BIZCITY-DOCUMENT-v1.md) §3.1 mới:

| Mục | Nội dung |
|---|---|
| Năm thành phần logic | đầu chứng từ · dòng · phiên bản · quan hệ chứng từ · quan hệ dòng. **Không** phải năm bảng (ADR-0040) |
| Định danh dòng | `<docRef>#<lineKey>` hoặc `<ledger.event:docKey>#<lineKey>`. `lineKey` bất biến giữa phiên bản; `line_no` chỉ là thứ tự |
| Đọc dòng | `bizcity_doc_lines(tenant, ref, version)` (PHASE-048 W1) |
| Vai mới | `returns`: phiếu trả → phiếu gốc |
| Nhóm trạng thái | phiếu chuyển kho `rejected` thuộc nhóm `cancelled` |
| Phạm vi nghiệp vụ | `meta.scope = { businessScope, accountingRelation, basis, policyVersion, classifiedAt }`; `unresolved` không bao giờ được coi là `external` hay `same_unit` (W3) |
| Định danh nguồn | `source_system` + mã site nguồn; không có trường tenant đối ứng (ADR-0039) |

## 2. `bizcity_inventory@1` → 0.3.0-draft

Sửa trong [BIZCITY-INVENTORY-v1.md](../../contracts/BIZCITY-INVENTORY-v1.md) §2 và §9 (changelog):

- `line_key`: từ "đích" thành **có** (PHASE-048 W1, cột trên `inventory_movements`).
- `original_line_ref`: giữ là đích. Cần khuôn nạp lõi thêm `originalLineRef` cấp dòng (đề xuất bậc 4 lên open-silk).

## 3. `bizcity_ledger_intake@1` (W2, chưa sửa)

Thêm `source: { docRef, docVersion }` (tuỳ chọn) ở đầu sự việc. Đây là đổi minor, thêm trường không bắt buộc. Chờ dòng PHASE-044 trả tệp hợp đồng.
