---
silk: bizcity_silk_thread@1
id: cash.internal-transfer
title: Chuyển tiền giữa chi nhánh, xác nhận nhận tiền, thu hộ và trả hộ
intent: Tiền rời chi nhánh này và tới chi nhánh kia là hai việc; mỗi bên có bút toán của mình, bên nhận chỉ ghi khi tiền đã về.
keywords: [chuyển tiền, chuyển tiền nội bộ, xác nhận nhận tiền, tiền đang chuyển, thu hộ, trả hộ, nộp tiền, chi nhánh, 113, 136, 336, Q2, internal cash transfer, cash in transit]
version: 0.2.0
language: vi
repo: hoanganh8389/open-ketoan
commit: e29dfae0864da476fa766e851b1f68b57ebfdeac
updated: 2026-12-20
origin: retrospective
spec: mixed
implementation: partial
verification: reported
acceptance: not-recorded
sharing: repo
contributors: [gh:hoanganh8389, gh:Thuy2k]
related: [accounting.internal-unit-boundary, inventory.stock-transfer, accounting.debt-reconciliation, accounting.posting-traceability]
---

<!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — CREATE: chưa có Silk nào cho chuyển tiền nội bộ, thu hộ, trả hộ (silk dupes / find không ra); bản nháp hồi cứu -->
<!-- [2026-12-20 01:18 PM Johnny Chu - Chu Hoàng Anh] SCG-8 — EVOLVE R06: mã đã thi hành (K08, #2188); R07 dẫn thêm R08 của ranh giới đơn vị -->

# Silk — Chuyển tiền giữa chi nhánh, thu hộ, trả hộ

> Cần tài liệu nghiệp vụ, flow hay mockup cho yêu cầu mới trên Silk này? Đó là **bản tiếp theo**, viết theo khuôn 20 mục: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/KHUON.md

> Bản nháp trích lại từ mã và test đang có; chưa được người nghiệp vụ duyệt. Giữ trong repo, chưa có đồng ý công bố.

## Ý định

Chuyển hàng có `inventory.stock-transfer`; tiền đi theo luật riêng. Một phiếu chuyển tiền sinh bút toán bên gửi ngay, bút toán bên nhận chỉ có khi nguồn báo đã nhận hoặc kế toán xác nhận.

## Quy tắc hiện hành

| ID | Loại | Quy tắc | Nguồn |
|---|---|---|---|
| R01 | invariant | Bên gửi ghi Nợ tài khoản trung gian / Có tiền ngay khi gửi. Bên nhận ghi Nợ tiền / Có tài khoản trung gian **chỉ khi** phiếu đã ở trạng thái nhận hoặc có xác nhận còn hiệu lực | `packages/kernel/src/modules/posting/rules/cash.rule.ts#buildCashTransferParts` |
| R02 | policy | Tài khoản trung gian tra theo khoá cấu hình. Cùng đơn vị hạch toán: `cash_in_transit` ở cả hai bên. Khác đơn vị: bên gửi `internal_receivable`, bên nhận `internal_payable`, đối tượng là chi nhánh bên kia. Lý do thu / chi không đổi được tài khoản này. Cùng hay khác đơn vị: xem `accounting.internal-unit-boundary`; chưa xác định được thì phiếu chờ, không ghi bút toán | `packages/kernel/src/modules/posting/rules/cash.rule.ts#buildCashTransferParts` |
| R03 | policy | Cùng một chi nhánh (nộp quỹ vào ngân hàng, rút tiền): một bút toán giữa hai tài khoản tiền, không cần xác nhận | `packages/kernel/src/modules/posting/rules/cash.rule.ts#buildCashTransferParts` |
| R04 | invariant | Xác nhận đã nhận tiền là việc của người đăng nhập, không làm bằng khoá API. Xác nhận lưu kèm số tiền, chi nhánh nhận, ngân hàng nhận và người, lúc xác nhận. Nguồn gửi bản mới khác các nội dung đó thì xác nhận hết hiệu lực và bút toán bên nhận bị đảo | `packages/kernel/src/modules/documents/document.service.ts#confirmReceiptIn` |
| R05 | policy | Bỏ xác nhận thì đảo bút toán bên nhận, giữ bút toán bên gửi. Xác nhận nhiều phiếu một lần: mỗi phiếu tự thành công hoặc lỗi riêng | `packages/kernel/src/modules/documents/document.service.ts#unconfirmReceiptIn` · `packages/kernel/src/modules/documents/document.service.ts#confirmReceiptsIn` |
| R06 | decision | Khi đơn vị bật giới hạn theo chi nhánh (`bizcity.authz.branch_scope`), xác nhận và bỏ xác nhận thuộc **bên nhận** của phiếu; chi nhánh nhận đọc ở máy chủ, không theo header hay thân lệnh người gọi. Lô có một phiếu ngoài phạm vi thì **từ chối cả lô**, không phiếu nào được ghi (chủ dự án chốt 20/12/2026). Công tắc tắt: không đổi | `apps/api/src/modules/access/quyen-chi-nhanh.ts#chiNhanhNhanTien` |
| R07 | policy | Thu hộ: chi nhánh thu tiền ghi Nợ tiền / Có `internal_payable`; chi nhánh có công nợ ghi Nợ `internal_receivable` / Có công nợ khách. Trả hộ là ảnh đối xứng. Tiền QR / thẻ vào tài khoản công ty: thêm phía công ty theo `accounting.internal-unit-boundary` R08. Phần thu / trả vượt tổng phân bổ ghi vào công nợ tại chi nhánh lập phiếu | `packages/kernel/src/modules/posting/rules/cash.rule.ts#buildPaymentParts` |

## Ví dụ minh hoạ

CN01 chuyển 400.000 cho CN02, cùng đơn vị hạch toán; dữ liệu giả định, theo `apps/api/test/cash-internal.test.ts`.

| Bước | CN01 | CN02 |
|---|---|---|
| Gửi | Nợ tiền đang chuyển / Có tiền mặt 400.000 | chưa có gì |
| Kế toán xác nhận đã nhận | giữ nguyên | Nợ tiền gửi / Có tiền đang chuyển 400.000 |
| Nguồn sửa thành 450.000 | đảo, ghi lại 450.000 | bút toán 400.000 bị đảo, chờ xác nhận lại |

## Bản đồ hiện thực

- Luật định khoản: `packages/kernel/src/modules/posting/rules/cash.rule.ts`
- Xác nhận: `packages/kernel/src/modules/documents/document.routes.ts` (`core.cash-transfer.*`, AI và MCP không gọi được)
- Phạm vi theo phía của bản ghi: `apps/api/src/modules/access/quyen-chi-nhanh.ts#chiNhanhNhanTien`, đăng ký qua `dangKyChiNhanhBanGhi`

## Test

`apps/api/test/cash-internal.test.ts` · `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts`

## Bằng chứng

Chạy 20/12/2026, CSDL test mới, dữ liệu giả: cash-internal 21/21; chuyen-tien-pham-vi-theo-phia 7/7 (trước khi sửa đỏ 5/7), gồm ca lô lẫn phiếu ngoài phạm vi và ca gửi header, thân lệnh giả chi nhánh. Chưa thử trên đơn vị thật bật công tắc.

## Mâu thuẫn chưa giải

- **Trả nợ nội bộ chưa có trong phiếu chuyển tiền.** Đã chốt 20/12 (Q4b): bên trả Nợ phải trả nội bộ / Có tiền, bên nhận Nợ tiền / Có phải thu nội bộ. Mã hiện coi mọi phiếu khác đơn vị là cấp tiền (R02), nên trước mắt ghi bằng phiếu kế toán (`docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/24-THIET-KE-S048-19-20.md`).
- Thu hộ, trả hộ luôn qua phải thu / phải trả nội bộ, kể cả khi hai chi nhánh cùng đơn vị hạch toán: chờ kế toán xác nhận (mục 5 của tài liệu trên).

## Dùng lại

App khác gửi phiếu `cash_transfer` hoặc phiếu thu / chi có phân bổ chi nhánh qua cửa nạp. Không gửi số tài khoản, không tự ghi hai bút toán. Người xác nhận phải có phạm vi ở chi nhánh nhận (R06); app gửi lô nên tách lô theo chi nhánh nhận để một phiếu lạc không làm cả lô bị từ chối.

## Lịch sử

- 20/12/2026 (0.2.0): R06 có mã (PR #2188), lô lẫn phiếu ngoài phạm vi bị từ chối cả lô; R07 dẫn phía công ty của tiền QR; gỡ hai mâu thuẫn đã giải.
- 20/12/2026 (0.1.0): bản đầu, hồi cứu (retrospective) từ mã đang chạy; không tính là bằng chứng native.

## Ghi công

Theo lịch sử Git và dấu trong mã: Johnny Chu (luật định khoản, cửa nạp); Nguyễn Văn Thủy (tài khoản trung gian theo quy tắc hạch toán, lưu xác nhận trên sự việc).

## Nguồn

- `packages/kernel/src/modules/posting/rules/cash.rule.ts`
- `packages/kernel/src/modules/documents/document.service.ts`
