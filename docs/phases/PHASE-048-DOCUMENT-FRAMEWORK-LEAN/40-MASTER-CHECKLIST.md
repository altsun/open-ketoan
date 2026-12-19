# PHASE-048 · 40 — Checklist
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — việc con S048-*, nhật ký -->

Ký hiệu: ☐ chưa · 🟡 đang · ✅ xong · ⛔ chờ người ngoài nhóm.

## Việc

<!-- [2026-12-18 09:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W1 xong: S048-1..7 -->
| ID | Việc | Đợt | Ưu tiên | Code? | Trạng thái |
|---|---|---|---|---|---|
| S048-1 | Phản biện Document Framework v1.0, ADR-0040, bộ tài liệu phase 00–14 | W0 | P0 | không | ✅ PR #2022 |
| S048-2 | Đổi hợp đồng `bizcity_document@1` 1.6.0-draft, `bizcity_inventory@1` 0.3.0-draft | W0 | P0 | không | ✅ PR #2022 |
| S048-3 | Migration: `inventory_movements.line_key` + chỉ mục | W1 | P0 | có | ✅ W1 (0255) |
| S048-4 | Kernel ghi `line_key` từ `lineKey` của dòng nạp {kho} | W1 | P0 | có | ✅ W1 (0255) |
| S048-5 | Vai `returns`; trigger chuyển kho: `rejected` → `cancelled`, nối phiếu trả {kho} | W1 | P0 | có | ✅ W1 (0255) |
| S048-6 | Hàm `bizcity_doc_lines` | W1 | P0 | có | ✅ W1 (0255) |
| S048-7 | Hàm `bizcity_transfer_reconciliation` + test ca A1–A5 {kho} | W1 | P0 | có | ✅ W1 — test A1–A4 + đọc dòng; A5 dựa test cửa nạp có sẵn; giá trị theo phiếu chuyển → S048-17 |
| S048-8 | Sự việc chỉ đúng phiên bản phiếu: `sourceRef.version` ở khuôn nạp (D048-7, D048-10 = A, [21](21-THIET-KE-S048-8.md)) <!-- [2026-12-19 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chốt nơi ghi --> | W2 | P1 | có | ⛔ chờ open-silk #843 ra bản gói lõi |
| S048-9 | `document_links.to_version` cho `settles` / `adjusts`: ghim ở trigger của bảng, phép kiểm `DOC_LINK_VERSION_STALE` ([20](20-THIET-KE-S048-9.md)) <!-- [2026-12-19 08:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — tách khỏi S048-8: nơi ghi ở CSDL, không chờ PHASE-044 --> | W2 | P1 | có | ✅ #2087; 14 · S048-9 <!-- [2026-12-19 09:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-9 xong --> |
| S048-10 | Hàm đối soát cặp đơn vị hạch toán (ca B2) {tong-hop} <!-- [2026-12-19 05:48 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — tách khỏi W2: chỉ đọc sổ, không chờ S048-8; chữ chốt 18 --> | W2 | P1 | có | ✅ <!-- [2026-12-19 06:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-10 xong: 0257 + INTERNAL_PAIR_MISMATCH, test s10 --> |
| S048-11 | Phân loại bên kia của dòng chuyển theo danh mục chi nhánh (`code`, `external_ref`) lúc tính giá vốn (D048-5 sửa 19/12) <!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — đổi nội dung theo D048-5 sửa --> | W3c | P1 | có | ✅ <!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W3c: test W3-1, W3-2 --> |
| S048-12a | Phiếu một đầu thiếu ánh xạ: giá vốn tháng không định khoản, khoá kỳ chặn, phép kiểm `TRANSFER_COUNTER_UNRESOLVED` (D048-9) | W3c | P0 | có | ✅ |
| S048-12b | Cửa nạp: dòng có giá trị gửi kèm không mặc định cùng đơn vị (D048-9) | W3b | P1 | có | ⛔ chờ PHASE-044 trả `document.service.ts` |
| S048-13a | Nhận chuyển kho nhiều lần, phần thiếu ở hàng đang chuyển, bỏ nhận lần cuối, migration 0256 (D048-8) {kho} | W4a | P1 | có | ✅ W4a (0256): nhận nhiều lần, bỏ lần cuối, phiếu trả lập tay, KHO01 nhận tiếp / còn chờ; test A6, T06, T07 <!-- [2026-12-19 04:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4a xong --> |
| S048-13b | Biên bản chênh lệch năm nguyên nhân; cảnh báo `TRANSFER_IN_TRANSIT_STALE` {kho} | W4b | P1 | có | ✅ biên bản (test A6b, T04); `TRANSFER_IN_TRANSIT_STALE` + khoá `bizcity.kho.transit_stale_days` (test W4b) <!-- [2026-12-19 05:21 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> <!-- [2026-12-19 06:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4b xong --> |
| S048-13c | Màn KHO01: nhận tiếp, biên bản, cột còn chờ {kho} | W4c | P1 | có | ✅ nhận tiếp + cột còn chờ (W4a), nút / hộp Biên bản (`BienBanModal`, bản đồ lỗi KHO01-BB-*) <!-- [2026-12-19 06:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4c xong --> |
| S048-14 | Màn HT18 / HH01 / Trung tâm kiểm soát {kho, tong-hop} | W5 | P1 | có | ☐ |
| S048-15 | Ca C quy mô, đo p50 / p95 / p99 <!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W6 xong --> | W6 | P2 | có | ✅ [15](15-QUY-MO-CA-C.md); hàm đối soát sửa theo số đo (0255) |
| S048-16 | Đề xuất bậc 4 lên open-silk: `originalLineRef` cấp dòng ở khuôn nạp | — | P1 | không | 🟡 đã gửi: open-silk issue #815 ([16](16-DE-XUAT-BAC-4.md)); chờ open-silk phát hành <!-- [2026-12-18 11:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-16 đã gửi --> |
| S048-17 | Giá trị theo từng phiếu chuyển: đề xuất cho Inventory Engine (PHASE-032) ghi giá vốn vào `inventory_movements.amount` của dòng chuyển khi tính giá vốn tháng, để hàm đối soát trả giá trị theo nhóm (phát hiện W1, [03 §5](03-DATABASE-DESIGN.md)) <!-- [2026-12-18 09:29 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm việc theo phát hiện W1 --> {kho} | — | P1 | không | 🟡 đã ghép vào kế hoạch Engine (cost_allocations.issue_line) ở [16](16-DE-XUAT-BAC-4.md); làm khi PHASE-032 W2 có phân bổ <!-- [2026-12-18 11:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-17 đã gửi --> |
| S048-18 | P0 đơn vị công nợ nội bộ tách khỏi nhóm giá vốn: ánh xạ `internal_unit` có ngày hiệu lực, bộ phân loại same / different / unresolved, chính sách `bizcity.ke_toan.internal_unit_boundary`, giá vốn tháng + `INTERNAL_UNIT_UNRESOLVED`, đối soát có chiều (0260, [19](19-THIET-KE-P0-DON-VI-NOI-BO.md)) <!-- [2026-12-19 08:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm việc P0 --> {kho, tong-hop} | P0 | P0 | có | 🟡 mã ở nhánh `feat/phase-048-p0-don-vi-noi-bo`; cửa nạp (T07) ⛔ chờ PHASE-044 trả `document.service.ts`; Q1–Q6 chờ duyệt |

## Nhật ký

- 2026-12-18 — chủ dự án chốt bản phản biện; mở phase; W0 giữ chỗ cùng chữ chốt.
- 2026-12-19 — chủ dự án chốt D048-8 = A1, D048-9 = phương án c; chữ chốt W3 / W4 ở [17](17-THIET-KE-W3-W4.md); S048-12, S048-13 tách đợt nhỏ.
- 2026-12-19 — W4a: migration 0256, nhận nhiều lần, phiếu trả lập tay; màn KHO01 nhận tiếp. Test cũ của NT-KHO-014 / NT-KHO-015 / KHO01 đổi kỳ vọng theo A1.
- 2026-12-19 — W3c: giá vốn tháng tra chi nhánh bên kia theo mã / `external_ref` / đầu kia cùng `transferGroup`; dòng chưa xác định không định khoản, trả `unresolvedTransfers`; `TRANSFER_COUNTER_UNRESOLVED` (L3 error) chặn khoá kỳ; `periodCloseGaps` thêm `chuyen-chua-xac-dinh`. <!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký W3c -->
- 2026-12-19 — S048-10: hàm `bizcity_internal_pair_reconciliation` (0257, chỉ đọc) đối soát cặp đơn vị hạch toán theo khoá tài khoản nội bộ của mọi phiên bản chính sách; phép kiểm `INTERNAL_PAIR_MISMATCH` (L3 cảnh báo, PC-013) + lane DG-REC-3; test B2, tất toán, lệch, đổi tài khoản. <!-- [2026-12-19 06:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký S048-10 -->
- 2026-12-19 — W4b + W4c: biên bản chênh lệch năm nguyên nhân (`kho.transfer.settle`: bên xuất giao thiếu / trả về → phiên bản mới đầu xuất; mất trên đường / bồi thường / hao hụt định mức → nhận vào kho nhận rồi phiếu điều chỉnh giảm theo Mục đích xuất), bỏ biên bản cuối; cảnh báo `TRANSFER_IN_TRANSIT_STALE` (L3, PC-008, N ngày ở `bizcity.kho.transit_stale_days`, mặc định 30); màn KHO01 nút Biên bản. <!-- [2026-12-19 06:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký W4b -->
<<<<<<< HEAD
- 2026-12-19 — P0 (S048-18, nhánh cục bộ): 0260 ánh xạ `internal_unit`, `bizcity_internal_unit_at` / `_pair_classify` / `_unit_audit` / `_pair_detail` / `_pair_exceptions`; 0257 không còn báo `matched_settled` từ số thuần 0 (test s10 đổi kỳ vọng ca trả nốt); giá vốn tháng phân loại theo đơn vị công nợ khi chính sách = mapping; test p0 T01–T04, T06, T08–T10. <!-- [2026-12-19 07:31 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký P0 -->
- 2026-12-19 — chủ dự án chốt D048-10 = A: phiên bản phiếu ghi ở `sourceRef.version`, không thêm trường `source`; đề xuất open-silk #843.
- 2026-12-19 — P0 đợt 2 (S048-18, nhánh `feat/phase-048-p0-cua-nap`): chữ chốt [21](21-P0-NGHIA-VU-VA-MA-TRAN.md). Nối cửa nạp và đối soát theo nghĩa vụ đã viết, T07 đạt trên nhánh; PR mã chờ #2009 (PHASE-044 trả `document.service.ts`) và S028-27 (0259). <!-- [2026-12-19 11:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký P0 đợt 2 -->
=======
- 2026-12-19 — P0 đợt 2 (S048-18, nhánh `feat/phase-048-p0-cua-nap`): chữ chốt [22](22-P0-NGHIA-VU-VA-MA-TRAN.md). Nối cửa nạp và đối soát theo nghĩa vụ đã viết, T07 đạt trên nhánh; PR mã chờ S028-27 (0259, `migrations.meta.json`). <!-- [2026-12-19 11:40 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — nhật ký P0 đợt 2 -->
- 2026-12-19 — chủ dự án chốt D048-10 = A: phiên bản phiếu ghi ở `sourceRef.version`, không thêm trường `source`; đề xuất open-silk #843.
>>>>>>> docs/phase-048-p0-nghia-vu
