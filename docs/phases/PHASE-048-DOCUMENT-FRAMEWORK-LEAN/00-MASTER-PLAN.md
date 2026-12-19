# PHASE-048 · 00 — Kế hoạch tổng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W0: quyết định D048-*, bước thắng nhỏ (R-FLOW-9), phạm vi W1, việc chờ -->
<!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — D048-8 (A1), D048-9 (phương án c) chốt; W3 / W4 tách đợt nhỏ theo 17 -->

## 1. Quyết định

Chủ dự án chốt bản phản biện ngày 2026-12-18. Chi tiết và lý do: [ADR-0040](../../adr/ADR-0040-document-framework-lean.md), [02 §5](02-LEAN-ARCHITECTURE-REVIEW.md).

| Mã | Quyết định | Trạng thái |
|---|---|---|
| D048-1 | Không "tenant theo cửa hàng"; định danh nguồn = `source_system` + site ánh xạ `branches`; đối ứng = `counter_branch_id` / `partner_ref` | ✅ chốt |
| D048-2 | Gốc hành trình suy ra, không lưu | ✅ chốt |
| D048-3 | `document_items` là dữ liệu chiếu, định danh `<ref>#<lineKey>` | ✅ chốt |
| D048-4 | Chưa tạo `document_item_links`; dùng `lineKey`, `line_key`, `original_line_ref` | ✅ chốt |
| D048-5 | `business_scope` + `accounting_relation` là kết quả phân loại, không nhập tay; căn cứ là danh mục chi nhánh (sửa 19/12, không lưu ở `meta`, không dùng `intake_inbox`) | ✅ chốt · sửa 2026-12-19 |
| D048-6 | Thêm vai `returns` | ✅ chốt |
| D048-7 | Ghim phiên bản: `source{docRef, docVersion}` trong payload; `to_version` chỉ cho `settles` / `adjusts` | ✅ chốt · làm ở W2 |
| D048-8 | Nhận chuyển kho nhiều lần, phần thiếu theo thực nhận cộng biên bản (A1) thay "nhận đủ rồi trả" (A2) | ✅ chốt 2026-12-19 |
| D048-9 | Phiếu một đầu thiếu ánh xạ: ghi lượng, giữ định khoản giá trị, khoá kỳ chặn tới khi khai ánh xạ (phương án c) | ✅ chốt 2026-12-19 |

## 2. Bước thắng nhỏ (R-FLOW-9)

| Bước | Người dùng dùng được gì sau bước | Việc | Mức K | Câu hỏi / mặc định tạm |
|---|---|---|---|---|
| W0 | Đội phát triển có chữ chốt, biết đặt mã ở đâu | S048-1, S048-2 | K0 | — |
| W1 | Mỗi dòng kho mới mang khoá dòng chứng từ; HT18 hiện phiếu bị từ chối là "Đã huỷ", phiếu trả nối về phiếu gốc; kế toán gọi được đối soát chuyển kho theo nhóm (lượng + giá trị, đang chờ) | S048-3 … S048-7 | K2 | D048-8 chưa chốt → giữ A2 |
| W2 | Bút toán chỉ đúng phiên bản phiếu; liên kết thanh toán ghim phiên bản; đối soát cặp 136 / 336 (ca B) | S048-8, S048-9, S048-10 | K2 | S048-9, S048-10 xong; S048-8 chờ open-silk #843 <!-- [2026-12-19 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W2 còn S048-8 --> |
| W2b | Kế toán gọi được đối soát cặp đơn vị hạch toán 136 / 336: khớp / còn phải thanh toán / lệch ([18](18-THIET-KE-S048-10.md)) <!-- [2026-12-19 05:48 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> | S048-10 | K2 | — |
| W3c | Giá vốn tháng không định khoản dòng chuyển chưa xác định bên kia; khoá kỳ chặn; phép kiểm liệt kê ([17 §3](17-THIET-KE-W3-W4.md)) | S048-11, S048-12a | K2 | — |
| W3b | Cửa nạp: dòng có giá trị gửi kèm cũng không mặc định cùng đơn vị | S048-12b | K2 | chờ dòng PHASE-044 trả `document.service.ts` |
| W4a | Nhận nhiều lần 60 + 38, phần thiếu ở hàng đang chuyển, bỏ nhận lần cuối ([17 §2](17-THIET-KE-W3-W4.md)) | S048-13a | K2 | — |
| W4b | Biên bản chênh lệch năm nguyên nhân | S048-13b | K2 | — |
| W4c | Màn KHO01: nhận tiếp, biên bản, cột còn chờ | S048-13c | K1 | — |
| W5 | Màn: HH01 cột giá trị / chờ xử lý, HT18 thẻ bút toán, Trung tâm kiểm soát | S048-14 | K1 | ✅ #2107 <!-- [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W5 xong -->; mượn hai tệp của dòng KHO13 + DM16 (chủ dự án duyệt), phạm vi ở [10 §2](10-UI-UX-MOCKUPS.md) <!-- [2026-12-19 11:19 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — mở W5 --> |
| W6 | Ca C: 500 chi nhánh, cây 10 cấp, đo p50 / p95 / p99 | S048-15 | — | — |

## 3. Phạm vi W1

Chỉ những tệp **không** nằm trong dòng giữ chỗ khác (kiểm ngày 2026-12-18 trên `origin/main`):

- `db/migrations/0255_*.sql` (số lấy lúc mở nhánh)
- `packages/kernel/src/modules/inventory/inventory-movement.repository.ts`
- `packages/ketoan-legacy/src/db-types.ts`
- Test mới trong `apps/api/test/` (tên dự kiến `document-framework-048.test.ts`)
- `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/**`
- `docs/adr/ADR-0040-document-framework-lean.md`
- `docs/contracts/BIZCITY-DOCUMENT-v1.md`, `docs/contracts/BIZCITY-INVENTORY-v1.md`
- `docs/phases/README.md`

## 4. Việc phải chờ tệp đang được giữ

| Việc | Tệp | Dòng đang giữ |
|---|---|---|
| D048-7 (khuôn nạp `source.docVersion`) | `docs/contracts/BIZCITY-LEDGER-INTAKE-v1.md` | PHASE-044 · B3–B11 (khanhtd) |
| Phiếu một đầu thiếu ánh xạ → `unresolved` | `packages/kernel/src/modules/documents/document.service.ts` | PHASE-044 · B3–B11 |
| Thẻ bút toán HT18, lọc nơi giao / nhận | `apps/web/src/features/documents/SoChungTuPage.tsx`, `apps/api/src/modules/doc-refs/doc-ref.routes.ts` | KHO · KHO13 + DM16 (Nguyễn Văn Thủy) |
| Cập nhật Silk `accounting.posting-traceability` | `docs/silk/index.json` | PHASE-044 · B3–B11 |

## 5. Đề xuất ra ngoài repo

- **Bậc 4 lên open-silk:** thêm `originalLineRef { docKey, lineKey }` vào dòng của khuôn nạp `@bizcity/contracts`, cho dòng trả hàng, dòng điều chỉnh và dòng nhận theo dòng xuất. Khi có, Kernel ghi `inventory_movements.original_line_ref` theo đích của `bizcity_inventory@1`.
