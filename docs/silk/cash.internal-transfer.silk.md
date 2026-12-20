---
silk: bizcity_silk_thread@1
id: cash.internal-transfer
title: Chuyển tiền giữa chi nhánh, xác nhận nhận tiền, thu hộ và trả hộ
intent: Tiền rời chi nhánh này và tới chi nhánh kia là hai việc; mỗi bên có bút toán của mình, bên nhận chỉ ghi khi tiền đã về.
keywords: [chuyển tiền, chuyển tiền nội bộ, xác nhận nhận tiền, tiền đang chuyển, thu hộ, trả hộ, nộp tiền, chi nhánh, 113, 136, 336, Q2, internal cash transfer, cash in transit]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 08ce6714f7f9c00a0401006b814df609d9685fb7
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
| R06 | decision | Khi đơn vị bật giới hạn theo chi nhánh, xác nhận và bỏ xác nhận thuộc **bên nhận** của phiếu. Đây là luật cần có, theo cách KHO01 đã làm; **mã chưa làm**, xem Mâu thuẫn | `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts` |
| R07 | policy | Thu hộ: chi nhánh thu tiền ghi Nợ tiền / Có `internal_payable`; chi nhánh có công nợ ghi Nợ `internal_receivable` / Có công nợ khách. Trả hộ là ảnh đối xứng. Phần thu / trả vượt tổng phân bổ ghi vào công nợ tại chi nhánh lập phiếu | `packages/kernel/src/modules/posting/rules/cash.rule.ts#buildPaymentParts` |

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
- Phạm vi theo phía của bản ghi: `apps/api/src/modules/access/quyen-chi-nhanh.ts#dangKyChiNhanhBanGhi`

## Test

`apps/api/test/cash-internal.test.ts` · `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts`

## Bằng chứng

Chạy 20/12/2026, CSDL test mới: cash-internal 21/21; chuyen-tien-pham-vi-theo-phia 5/5, trong đó **bốn ca là `it.fails`: hành vi còn sai**. Không đọc 5/5 thành đã đạt R06.

## Mâu thuẫn chưa giải

- **R06 chưa có mã.** Khi bật công tắc phạm vi chi nhánh, người ở chi nhánh gửi hoặc chi nhánh không liên quan vẫn xác nhận và bỏ xác nhận thay bên nhận được; xác nhận theo lô nhận cả phiếu ngoài phạm vi. Nguyên nhân: các lệnh này chưa đăng ký chi nhánh của bản ghi. Công tắc mặc định tắt. Với lô lẫn phiếu ngoài phạm vi, từ chối cả lô hay từng phiếu là việc chủ dự án chốt.
- **Trả nợ nội bộ chưa có trong phiếu chuyển tiền.** Đã chốt 20/12 (Q4b): bên trả Nợ phải trả nội bộ / Có tiền, bên nhận Nợ tiền / Có phải thu nội bộ. Mã hiện coi mọi phiếu khác đơn vị là cấp tiền (R02), nên trước mắt ghi bằng phiếu kế toán (`docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/24-THIET-KE-S048-19-20.md`).
- Tiền QR về công ty: đã chốt phía công ty ghi tiền đang chuyển theo từng bill, chuyển sang ngân hàng khi đối soát thấy tiền về (Q4a). Mã chưa có phía công ty.
- Thu hộ, trả hộ luôn qua phải thu / phải trả nội bộ, kể cả khi hai chi nhánh cùng đơn vị hạch toán: chờ kế toán xác nhận (mục 5 của tài liệu trên).

## Dùng lại

App khác gửi phiếu `cash_transfer` hoặc phiếu thu / chi có phân bổ chi nhánh qua cửa nạp. Không gửi số tài khoản, không tự ghi hai bút toán. Trước khi dùng phải chốt: ai được xác nhận nhận tiền.

## Lịch sử

- 20/12/2026 (0.1.0): bản đầu, hồi cứu (retrospective) từ mã đang chạy; không tính là bằng chứng native.

## Ghi công

Theo lịch sử Git và dấu trong mã: Johnny Chu (luật định khoản, cửa nạp); Nguyễn Văn Thủy (tài khoản trung gian theo quy tắc hạch toán, lưu xác nhận trên sự việc).

## Nguồn

- `packages/kernel/src/modules/posting/rules/cash.rule.ts`
- `packages/kernel/src/modules/documents/document.service.ts`
