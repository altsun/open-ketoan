---
silk: bizcity_silk_thread@1
id: accounting.debt-reconciliation
title: Đối trừ, đối chiếu và khớp công nợ
intent: Biết từng khoản nợ còn bao nhiêu, ghép tiền trả với chứng từ, in biên bản đối chiếu, sổ công nợ khớp sổ cái.
keywords: [công nợ, đối trừ, đối chiếu, CN07, trả trước, thu vượt, trả vượt, đối soát nội bộ, cặp đơn vị, 136, 336, debt, receivable, payable, intercompany reconciliation]
version: 0.2.0
language: vi
repo: hoanganh8389/open-ketoan
commit: d57812d523f356d53e7281ecef0441e16b1fa6a2
updated: 2026-12-20
origin: retrospective
spec: mixed
implementation: implemented
verification: none
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
contributors: [gh:hoanganh8389, gh:Thuy2k, gh:H-Joyy]
requires: [accounting.posting-traceability]
---

<!-- [2026-12-13 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — Silk nháp trích từ tài liệu và mã hiện hữu (Golden Case 1); chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-13 10:01 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->
<!-- [2026-12-15 11:09 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại b68e8fe61: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->
<!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — EVOLVE: R03 tách đối trừ tay và phiếu thu / chi trả vượt (TIEN, 9cac856b3); thêm R07 đối soát cặp đơn vị nội bộ (S048-10) -->

# Silk — Đối trừ, đối chiếu và khớp công nợ

> Cần tài liệu nghiệp vụ, flow hay mockup cho yêu cầu mới trên Silk này? Đó là **bản tiếp theo**, viết theo khuôn 20 mục: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/KHUON.md

> Bản nháp. Trạng thái lấy theo tài liệu tại commit ghim; đợt trích này không chạy lại test.

## Ý định

Ba việc khác nhau: đối trừ khoản trả với khoản nợ; biên bản đối chiếu hai bên ký; phép kiểm sổ chi tiết khớp sổ cái. Chữ ký đối chiếu của bên kia chưa được lưu trong phần mềm.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tài khoản công nợ bắt buộc có đối tượng trên dòng | `docs/rules/RULE-LEDGER.md` · `packages/kernel/src/modules/ledger/ledger.service.ts#validateLines` |
| R02 | Khoản nợ là dữ liệu dẫn xuất, cập nhật trong giao dịch ghi sổ, dựng lại được | `docs/rules/RULE-LEDGER.md` · `packages/kernel/src/modules/debts/debt.service.ts#syncDebtItems` |
| R03 | Đối trừ ghép một khoản Nợ với một khoản Có cùng đối tượng, cùng tài khoản; khác tài khoản phải lập bút toán. Ghép tay vượt số còn thì từ chối. Phiếu thu / chi trả vượt thì **không** chặn: chỉ trừ tới hết nợ của chứng từ, phần dư nằm lại trên phiếu thành trả trước | `packages/kernel/src/modules/debts/debt.service.ts#allocate` · `packages/kernel/src/modules/debts/debt.service.ts#settleFromEvent` |
| R04 | Tự đối trừ: khoản đến hạn cũ nhất trước | `packages/kernel/src/modules/debts/debt.service.ts#autoAllocate` |
| R05 | Biên bản: đầu kỳ, phát sinh, cuối kỳ theo tài khoản; số dương là đối tượng còn nợ | `docs/huong-dan/doi-chieu-cong-no.md` · `apps/api/src/phan-he/ke-toan/reports/debt-confirmation.ts#debtConfirmation` |
| R06 | Số còn lại của sổ chi tiết bằng số dư sổ cái theo đối tượng và tài khoản (cảnh báo) | `packages/kernel/src/modules/ledger/balance.diagnostics.ts` |
| R07 | Công nợ nội bộ giữa hai đơn vị hạch toán đối soát theo **cặp**: số ở sổ bên này theo đối tượng bên kia cộng số ở sổ bên kia theo đối tượng bên này phải bằng 0; lệch hoặc một phía thì cảnh báo `INTERNAL_PAIR_MISMATCH`. Tài khoản tra theo khoá cấu hình | `db/migrations/0257_doi_soat_cap_don_vi.sql#bizcity_internal_pair_reconciliation` · `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` |

## Bản đồ hiện thực

- `packages/kernel/src/modules/debts/debt.routes.ts` (AI bị chặn ở đường ghi)
- `apps/web/src/phan-he/ke-toan/debts/`

## Test

`apps/api/test/debt-items.test.ts` · `apps/api/test/debt-vouchers.test.ts` · `apps/api/test/debt-confirmation.test.ts` · `apps/api/test/document-framework-048-s10.test.ts`

Chạy lại 20/12/2026, CSDL test mới: debt-confirmation 1/1, document-framework-048-s10 5/5. **debt-items 2/7**: test còn đòi thu vượt bị từ chối (400), trong khi mã đã đổi theo R03 từ 15/12; năm ca sau đỏ theo ca đó.

## Nghiệm thu

Không thấy phiếu cho CN07. Phần bán lẻ liên quan: `docs/nghiem-thu/ban-hang/NT-BH-108-cong-no-may-ban.md` "Chờ chốt", `docs/nghiem-thu/ban-hang/NT-BH-119-thu-no-tung-don.md` "Chờ thử".

## Lịch sử

`docs/nghiem-thu/ban-hang/NT-BH-072-go-ghi-no-may-ban-loi-vao-cong-no.md` gỡ bán nợ ở máy bán; NT-BH-108 cho bật lại bằng công tắc, mặc định tắt.

20/12/2026 (0.2.0): R03 theo `9cac856b3` (15/12, Nguyễn Văn Thủy), R07 theo #2061 — hồi cứu (retrospective), không tính là bằng chứng native. Câu cũ bị thay: "không vượt số còn" cho mọi đường đối trừ.

## Mâu thuẫn chưa giải

- **Khớp không có nghĩa là đã tất toán.** Hàm hiện hành lấy số thuần: hai khoản 100 ngược chiều, chưa ai trả, vẫn ra `matched_settled`. Đã tái hiện 19/12 trên CSDL thử (DV-1 ↔ DV-3, số dư 0). Bản tách hai chiều theo nghĩa vụ đã thiết kế ở `docs/phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/22-P0-NGHIA-VU-VA-MA-TRAN.md`, mã chưa vào `main`.
- Cách ghi trả nợ nội bộ (Q4) chưa chốt đủ. Không suy số thuần 0 thành hết nợ, không tự bù trừ.
- `apps/api/test/debt-items.test.ts` chưa theo R03.

## Dùng lại

Đối trừ và khớp sổ đi qua kernel. Không dựng sổ công nợ song song.

## Ghi công

Theo tài liệu: Johnny Chu (kernel công nợ); Nguyễn Văn Thủy (biên bản, công nợ theo hợp đồng); Võ Hoàng (phiếu công nợ máy bán).

## Nguồn

`docs/huong-dan/doi-chieu-cong-no.md`
