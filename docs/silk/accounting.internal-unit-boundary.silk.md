---
silk: bizcity_silk_thread@1
id: accounting.internal-unit-boundary
title: Ranh giới đơn vị công nợ nội bộ
intent: Biết hai chi nhánh giao dịch với nhau có phát sinh công nợ nội bộ hay không, theo đơn vị công nợ tại ngày nghiệp vụ, tách khỏi nhóm tính giá vốn.
keywords: [đơn vị công nợ, công nợ nội bộ, khác đơn vị, cùng đơn vị, chi nhánh phụ thuộc, nhóm giá vốn, ánh xạ đơn vị, 136, 336, internal_unit, internal unit, intercompany]
version: 0.2.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 08ce6714f7f9c00a0401006b814df609d9685fb7
updated: 2026-12-20
origin: retrospective
spec: decided
implementation: partial
verification: reported
acceptance: not-recorded
sharing: repo
contributors: [gh:hoanganh8389]
related: [inventory.stock-transfer, cash.internal-transfer, accounting.debt-reconciliation, inventory.fifo-costing]
---

<!-- [2026-12-20 09:12 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — CREATE: ranh giới đơn vị công nợ nội bộ (S048-18, #2140) và phần chốt Q1–Q6; bản nháp hồi cứu -->

<!-- [2026-12-20 12:22 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-21: thêm R08, phía công ty của tiền QR -->

# Silk — Ranh giới đơn vị công nợ nội bộ

> Cần tài liệu nghiệp vụ, flow hay mockup cho yêu cầu mới trên Silk này? Đó là **bản tiếp theo**, viết theo khuôn 20 mục: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/KHUON.md

> Bản nháp trích lại từ mã, test và phần chốt của chủ dự án. **Chưa bật cho dữ liệu thật:** còn thiếu ngày bắt đầu, danh sách ngoại lệ và xác nhận của kế toán trưởng.

## Ý định

"Cùng nhóm tính giá vốn" và "cùng đơn vị công nợ" là hai câu hỏi khác nhau. Hai cửa hàng chung nhóm giá vốn vẫn có thể nợ nhau, và ngược lại. Sợi này giữ luật trả lời câu thứ hai.

## Quy tắc hiện hành

| ID | Loại | Quy tắc | Nguồn |
|---|---|---|---|
| R01 | policy | Chính sách có ngày hiệu lực `bizcity.ke_toan.internal_unit_boundary`: `cost_group` (mặc định) so nhóm giá vốn như trước; `mapping` dùng ánh xạ đơn vị công nợ. Chưa bật thì không bút toán nào đổi | `packages/kernel/src/modules/posting/internal-unit.ts#internalUnitPolicy` · `packages/kernel/src/modules/posting/internal-unit.ts#legacyDecision` |
| R02 | invariant | Ánh xạ có ngày hiệu lực, thừa kế từ đơn vị cha **tại ngày đó**. Thiếu ánh xạ, thiếu bên kia hoặc vòng lặp là `unresolved`; hai bên cùng trống **không** được coi là cùng đơn vị | `db/migrations/0260_don_vi_cong_no_noi_bo.sql#bizcity_internal_pair_classify` |
| R03 | invariant | Ngày quyết định là ngày xuất đầu tiên của nhóm chuyển. Đổi cơ cấu sau đó không đổi các lần nhận của phiếu cũ | `packages/kernel/src/modules/posting/internal-unit.ts#transferUnitDecision` |
| R04 | invariant | `unresolved` thì không ghi bút toán suy đoán và khoá kỳ bị chặn. Phiếu không có giá trị vẫn ghi lượng kho; phiếu có giá trị hoặc chuyển tiền nằm ở trạng thái lỗi, khai xong thì định khoản lại | `packages/kernel/src/modules/posting/internal-unit.ts#assertUnitResolved` · `packages/kernel/src/modules/inventory/inventory.diagnostics.ts` |
| R05 | invariant | Cửa nạp và giá vốn tháng dùng chung một bộ phân loại. Căn cứ được lưu cùng sự việc; khai báo đổi làm kết quả khác đi thì báo `INTERNAL_UNIT_DECISION_DRIFT` và chặn khoá kỳ tới khi định khoản lại | `packages/kernel/src/modules/posting/internal-unit.ts#classifyInternalPairs` · `packages/kernel/src/modules/inventory/inventory.diagnostics.ts` |
| R06 | decision | Đơn vị công nợ là chi nhánh phụ thuộc có kế toán, gồm cửa hàng và kho của nó; trụ sở là một đơn vị. Vùng, tỉnh chỉ là địa lý (Q1, chốt 20/12/2026) | `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/22-P0-NGHIA-VU-VA-MA-TRAN.md` |
| R07 | decision | Số dư cũ ở lại đơn vị cũ tới khi trả xong, giao dịch mới theo đơn vị mới (Q6). Trụ sở giao thẳng shop là chuyển kho theo giá vốn, không doanh thu (Q3) | `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/22-P0-NGHIA-VU-VA-MA-TRAN.md` |
| R08 | decision | Khi `mapping`, tiền khách trả QR / thẻ vào tài khoản công ty được ghi hai phía theo từng bill: cửa hàng Nợ 13681 (nơi nhận) / Có 1311, nơi nhận Nợ 11319 / Có 33681 (cửa hàng); hoàn tiền ngược lại. Nơi nhận = Đối tượng nhận hộ `CN-<chi nhánh>` ở DM05; chưa rõ thì phiếu chờ, không ghi một phía (Q4a) | `packages/kernel/src/modules/posting/company-receipt.ts#loadMoneyHolders` |

## Luồng

1. Cùng một chi nhánh → không có công nợ nội bộ.
2. Không rõ chi nhánh bên kia → `unresolved` ở mọi chính sách.
3. `cost_group` → so nhóm giá vốn. `mapping` → tra ánh xạ hai bên tại ngày xuất gốc.
4. Cùng đơn vị → hàng hoặc tiền đang chuyển. Khác đơn vị → phải thu / phải trả nội bộ.

## Test

`apps/api/test/document-framework-048-p0.test.ts` · `apps/api/test/document-framework-048-p0-doi-soat.test.ts` · `apps/api/test/document-framework-048-s21.test.ts`

## Bằng chứng

Chạy 20/12/2026 trên CSDL test mới, dữ liệu giả lập: 9/9 và 17/17, T24 (tiền QR) ở tệp test s21, 9/9. Chưa thử với mã số thuế và cơ cấu thật.

## Mâu thuẫn chưa giải

- **Q2 đã chốt, mã chưa theo:** từ ngày bật `mapping`, bên nhận hàng khác đơn vị ghi Có phải trả nội bộ. Tại commit ghim mã vẫn ghi Có phải thu nội bộ; đang làm ở S048-19 (`docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/24-THIET-KE-S048-19-20.md`).
- Chưa có màn khai ánh xạ. Không tự khai ánh xạ hay bật `mapping` cho dữ liệu thật theo sợi này.

## Dùng lại

Module khác gửi chứng từ có hai chi nhánh qua cửa nạp; Kernel phân loại. Không tự so nhóm giá vốn để đoán có công nợ nội bộ hay không.

## Lịch sử

- 20/12/2026 (0.1.0): bản đầu, hồi cứu (retrospective) từ P0 (#2140) và phần chốt Q1–Q6; không tính là bằng chứng native.

## Ghi công

Johnny Chu chốt Q1–Q6 và thiết kế P0.

## Nguồn

- `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/19-THIET-KE-P0-DON-VI-NOI-BO.md`
- `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/22-P0-NGHIA-VU-VA-MA-TRAN.md`
