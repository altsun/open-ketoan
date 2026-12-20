---
silk: bizcity_silk_thread@1
id: accounting.debt-reconciliation
title: Đối trừ, đối chiếu và khớp công nợ
intent: Biết từng khoản nợ còn bao nhiêu, ghép tiền trả với chứng từ, in biên bản đối chiếu, sổ công nợ khớp sổ cái.
keywords: [công nợ, đối trừ, đối chiếu, CN07, trả trước, thu vượt, trả vượt, đối soát nội bộ, cặp đơn vị, 136, 336, debt, receivable, payable, intercompany reconciliation]
version: 0.2.2
language: vi
repo: hoanganh8389/open-ketoan
commit: bd7aabe23533a77c37f22fc8498e46720745b898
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
<!-- [2026-12-20 10:49 AM Johnny Chu - Chu Hoàng Anh] UIU-10 — nối từng quy tắc với ca kiểm chứng (mục Kiểm chứng); câu quy tắc không đổi -->
<!-- [2026-12-20 08:20 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — M3: nối từng quy tắc với phép kiểm phát hiện vi phạm và ca dựng vi phạm; câu quy tắc không đổi -->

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
| R07 | Công nợ nội bộ giữa hai đơn vị đối soát theo **cặp và theo chiều**: phải thu của bên này so với phải trả của bên kia. **Khớp không có nghĩa là hết nợ:** `matched_open` là hai bên khớp nhưng còn phải trả; `matched_settled` chỉ khi không còn nghĩa vụ mở ở cả hai phía, cả hai chiều, dù số thuần bằng 0. Lệch từng chiều vẫn là `mismatch`. Chi nhánh chưa rõ đơn vị hiện `unresolved`, không bị bỏ | `db/migrations/0260_don_vi_cong_no_noi_bo.sql#bizcity_internal_pair_detail` · `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` |

## Bản đồ hiện thực

- `packages/kernel/src/modules/debts/debt.routes.ts` (AI bị chặn ở đường ghi)
- `apps/web/src/phan-he/ke-toan/debts/`

## Test

`apps/api/test/debt-items.test.ts` · `apps/api/test/debt-vouchers.test.ts` · `apps/api/test/debt-confirmation.test.ts` · `apps/api/test/document-framework-048-s10.test.ts` · `apps/api/test/document-framework-048-p0-doi-soat.test.ts`

Chạy lại 20/12/2026, CSDL test mới: debt-confirmation 2/2, debt-items 10/10, document-framework-048-s10 5/5, document-framework-048-p0-doi-soat 17/17 (một ca để dành). Trước đó debt-items chỉ đạt 2/7 vì còn đòi thu vượt bị từ chối; nay đã theo R03 và có thêm ca hạn cũ trước (R04), dựng lại từ sổ (R02), chứng từ sau kỳ (R05).

## Nghiệm thu

Không thấy phiếu cho CN07. Phần bán lẻ liên quan: `docs/nghiem-thu/ban-hang/NT-BH-108-cong-no-may-ban.md` "Chờ chốt", `docs/nghiem-thu/ban-hang/NT-BH-119-thu-no-tung-don.md` "Chờ thử".

## Lịch sử

`docs/nghiem-thu/ban-hang/NT-BH-072-go-ghi-no-may-ban-loi-vao-cong-no.md` gỡ bán nợ ở máy bán; NT-BH-108 cho bật lại bằng công tắc, mặc định tắt.

20/12/2026 (0.2.0): R03 theo `9cac856b3` (15/12, Nguyễn Văn Thủy), R07 theo #2061 và #2140 — hồi cứu (retrospective), không tính là bằng chứng native. Câu cũ bị thay: "không vượt số còn" cho mọi đường đối trừ.

20/12/2026 (0.2.1): nối R01–R07 với ca kiểm chứng; gỡ mâu thuẫn "debt-items chưa theo R03" (#2180). Câu quy tắc không đổi.

20/12/2026 (0.2.2): nối R01–R05 với phép kiểm tự phát hiện vi phạm (#2212). Câu quy tắc không đổi. Giới hạn: `DEBT_AUTO_ORDER` chỉ xét lượt tự đối trừ theo hạn, không xét phiếu chi nêu đích danh chứng từ; R05 kiểm qua số dư ngày `LEDGER_BALANCES_DAILY` là nguồn của biên bản, không kiểm từng tờ biên bản đã in.

## Mâu thuẫn chưa giải

- Đối soát nội bộ chưa truy được tới từng phiếu với dòng giá vốn tháng và dòng tất toán (chỉ gộp theo cặp).
- Bút toán trả nợ nội bộ đã chốt (Q4b) nhưng phiếu chuyển tiền chưa có; xem `cash.internal-transfer`.

## Dùng lại

Đối trừ và khớp sổ đi qua kernel. Không dựng sổ công nợ song song.

## Ghi công

Theo tài liệu: Johnny Chu (kernel công nợ); Nguyễn Văn Thủy (biên bản, công nợ theo hợp đồng); Võ Hoàng (phiếu công nợ máy bán).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/debt-items.test.ts` | mỗi chứng từ ghi nợ là một khoản; hạn = ngày chứng từ + hạn của đối tượng, hoặc hạn ghi trên phiếu |
| R01 | negative | `apps/api/test/accounts.test.ts` | tài khoản "Có ghi nhận công nợ" bắt buộc chọn đối tượng khi lập phiếu |
| R02 | positive | `apps/api/test/debt-items.test.ts` | khoản nợ dựng lại từ sổ: số bị sửa sai (giả lập hỏng dữ liệu) được thay bằng số trên sổ khi chứng từ định khoản lại |
| R02 | negative | `apps/api/test/debt-items.test.ts` | bán lẻ thu đủ ngay không sinh khoản công nợ |
| R03 | positive | `apps/api/test/debt-items.test.ts` | thu vượt: không chặn, chỉ trừ tới hết nợ của chứng từ, phần dư nằm lại trên phiếu thành trả trước |
| R03 | negative | `apps/api/test/debt-items.test.ts` | đối trừ tay: phải cùng tài khoản, không vượt phần còn lại |
| R04 | positive | `apps/api/test/debt-items.test.ts` | tự đối trừ: khoản đến hạn trước được trừ trước, không theo ngày chứng từ |
| R04 | negative | `apps/api/test/debt-items.test.ts` | tự đối trừ: khoản đến hạn trước được trừ trước, không theo ngày chứng từ |
| R05 | positive | `apps/api/test/debt-confirmation.test.ts` | từng tài khoản và số còn nợ cuối kỳ; chọn đối tác; chi tiết chứng từ |
| R05 | negative | `apps/api/test/debt-confirmation.test.ts` | chứng từ sau ngày cuối kỳ không vào biên bản của kỳ; sang kỳ sau thành phát sinh, số đầu kỳ bằng cuối kỳ trước |
| R06 | positive | `apps/api/test/phase022-checks.test.ts` | DEBT_MATCH_LEDGER: sổ công nợ khớp sổ cái; khoản công nợ bị lệch (giả lập hỏng dữ liệu) ⇒ báo đối tượng:tài khoản |
| R06 | negative | `apps/api/test/phase022-checks.test.ts` | DEBT_MATCH_LEDGER: sổ công nợ khớp sổ cái; khoản công nợ bị lệch (giả lập hỏng dữ liệu) ⇒ báo đối tượng:tài khoản |
| R06 | detects | `apps/api/test/phase022-checks.test.ts` | DEBT_MATCH_LEDGER: sổ công nợ khớp sổ cái; khoản công nợ bị lệch (giả lập hỏng dữ liệu) ⇒ báo đối tượng:tài khoản |
| R06 | check | `packages/kernel/src/modules/ledger/balance.diagnostics.ts` | DEBT_MATCH_LEDGER |
| R07 | positive | `apps/api/test/document-framework-048-s10.test.ts` | B2: cấp 100 triệu, trả lại 60 triệu → còn phải thanh toán, hai phía khớp |
| R07 | negative | `apps/api/test/document-framework-048-s10.test.ts` | lệch: nơi chuyển đã ghi, nơi nhận chưa nhận → lệch đúng số tiền; nhận xong khớp lại |
| R07 | detects | `apps/api/test/document-framework-048-s10.test.ts` | lệch: nơi chuyển đã ghi, nơi nhận chưa nhận → lệch đúng số tiền; nhận xong khớp lại |
| R07 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | INTERNAL_PAIR_MISMATCH |
| R01 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | dòng phải thu mất đối tượng ⇒ DEBT_LINE_NO_PARTNER báo số bút toán và tài khoản |
| R01 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | tài khoản bật theo dõi công nợ sau khi đã ghi sổ ⇒ báo các dòng cũ chưa có đối tượng |
| R01 | check | `packages/kernel/src/modules/debts/debt.diagnostics.ts` | DEBT_LINE_NO_PARTNER |
| R02 | detects | `apps/api/test/phase022-checks.test.ts` | DEBT_MATCH_LEDGER: sổ công nợ khớp sổ cái; khoản công nợ bị lệch (giả lập hỏng dữ liệu) ⇒ báo đối tượng:tài khoản |
| R02 | check | `packages/kernel/src/modules/ledger/balance.diagnostics.ts` | DEBT_MATCH_LEDGER |
| R03 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | số đã đối trừ khác tổng các lần đối trừ ⇒ DEBT_ALLOCATION_MISMATCH báo lech-tong |
| R03 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | tiền của khách này trừ nợ khách khác; ghép hai khoản cùng một bên ⇒ báo đúng loại sai |
| R03 | check | `packages/kernel/src/modules/debts/debt.diagnostics.ts` | DEBT_ALLOCATION_MISMATCH |
| R04 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | lượt tự đối trừ bỏ qua khoản đến hạn trước, trừ khoản đến hạn sau ⇒ DEBT_AUTO_ORDER báo cặp chứng từ |
| R04 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | phiếu chi nêu đích danh chứng từ đến hạn sau ⇒ không báo nhầm: người lập đã chọn, không phải lượt tự đối trừ |
| R04 | check | `packages/kernel/src/modules/debts/debt.diagnostics.ts` | DEBT_AUTO_ORDER |
| R05 | detects | `apps/api/test/phep-kiem-cong-no.test.ts` | số dư ngày lệch dòng sổ làm biên bản sai số cuối kỳ ⇒ LEDGER_BALANCES_DAILY báo đúng tài khoản và ngày |
| R05 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | LEDGER_BALANCES_DAILY |

## Nguồn

`docs/huong-dan/doi-chieu-cong-no.md`
