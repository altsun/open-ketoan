---
silk: bizcity_silk_thread@1
id: accounting.posting-traceability
title: Hạch toán một cửa và truy vết chứng từ
intent: Mọi bút toán đi qua một cửa, không sửa xoá, lần ngược được về chứng từ gốc và chuỗi liên quan.
keywords: [hạch toán, bút toán, truy vết, sổ cái, đảo, phiên bản chứng từ, ledger, posting, lineage, chứng từ]
version: 0.3.2
language: vi
repo: hoanganh8389/open-ketoan
commit: bd7aabe23533a77c37f22fc8498e46720745b898
updated: 2026-12-20
origin: retrospective
spec: decided
implementation: partial
verification: reported
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
contributors: [gh:hoanganh8389, gh:Thuy2k, gh:H-Joyy, gh:TrongKien125]
---

<!-- [2026-12-13 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — Silk nháp trích từ tài liệu và mã hiện hữu (Golden Case 1); chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-13 10:01 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->
<!-- [2026-12-15 11:08 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — silk reconcile báo quy tắc bị chạm; đọc diff, cập nhật quy tắc, ghim lại b68e8fe61 -->
<!-- [2026-12-18 10:06 PM Johnny Chu - Chu Hoàng Anh] SCG-7 — (open-silk PHASE-009 UIU-05c) hồi cứu R07 từ NT-KHO-016 (#1939), ghi công TrongKien125; không tính bằng chứng native (UIU-05b) -->
<!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — EVOLVE: thêm R08 ghim phiên bản chứng từ đích của liên kết thanh toán / điều chỉnh (S048-9, D048-7) -->

<!-- [2026-12-20 01:08 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — nối quy tắc với ca kiểm chứng; gỡ mâu thuẫn tài liệu đã sửa; câu quy tắc không đổi -->
<!-- [2026-12-20 08:20 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — M3: nối từng quy tắc với phép kiểm phát hiện vi phạm và ca dựng vi phạm; câu quy tắc không đổi -->

# Silk — Hạch toán một cửa và truy vết chứng từ

> Cần tài liệu nghiệp vụ, flow hay mockup cho yêu cầu mới trên Silk này? Đó là **bản tiếp theo**, viết theo khuôn 20 mục: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/KHUON.md

> Bản nháp. Trạng thái lấy theo tài liệu tại commit ghim; đợt trích này không chạy lại test.

## Ý định

Lõi ghi sổ đã có; liên tục chứng từ và chuẩn nguồn gốc còn đang làm. Đây là vùng có thẩm quyền: chỉ gọi, không viết lại.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Sổ cái chỉ thêm; sửa = bút toán đảo số âm, tối đa một lần; dòng đảo giữ chiều phân tích (nhân viên, phòng ban…) của dòng gốc | `docs/rules/RULE-LEDGER.md` · `packages/kernel/src/modules/ledger/ledger.service.ts#reverse` |
| R02 | Một cửa ghi: chứng từ ngoài qua postDocumentIn, việc kernel tự lập qua eventStore | `docs/rules/RULE-LEDGER.md` · `packages/kernel/src/modules/documents/document.service.ts#postDocumentIn` |
| R03 | Cân Nợ Có, mỗi dòng một bên; mỗi bút toán có sự việc nguồn; khoá kỳ thì từ chối | `packages/kernel/src/modules/ledger/ledger.service.ts#validateLines` |
| R04 | Không viết số tài khoản trong code; thiếu cấu hình thì báo đủ danh sách | `packages/kernel/src/modules/posting/account-resolver.ts` |
| R05 | Chứng từ vào sổ đăng ký chung kèm liên kết (một số phép kiểm còn ghi "sẽ có") | `docs/rules/RULE-DOCUMENT-CONTINUITY.md` · `db/migrations/0158_so_chung_tu_chung.sql#bizcity_doc_put` |
| R06 | Lineage mặt hàng chỉ đọc, dựng từ khoá thật, báo chỗ đứt | `docs/contracts/BIZCITY-LINEAGE-v1.md` · `packages/kernel/src/modules/lineage/` |
| R07 | Chứng từ nghiệp vụ tự ghi sổ kho (mua hàng, chuyển kho, nhập xuất khác…) kiêm luôn phiếu nhập, không sinh phiếu con; danh sách phiếu nhập kho hiện chúng thành dòng chỉ xem, đọc thẳng dòng sổ kho vào, chứng từ nguồn là chính chứng từ gốc; không ghi dòng phái sinh vào sổ chứng từ | `db/migrations/0227_chung_tu_kiem_nhap_xuat.sql` · `apps/api/src/phan-he/kho/phieu-kho.ts#chungTuKiemNhap` |
| R08 | Liên kết thanh toán (`settles`) và điều chỉnh (`adjusts`) ghim phiên bản của chứng từ đích lúc nối. Đích ra phiên bản mới thì bản ghim không đổi theo, khoản đối trừ vẫn đứng và có cảnh báo `DOC_LINK_VERSION_STALE`: so lại số, cần thì gỡ rồi đối trừ lại. Liên kết trước 0258 để trống, không suy ngược | `db/migrations/0258_ghim_phien_ban_lien_ket.sql#bizcity_doc_link_pin_version` · `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` |

## Test

`apps/api/test/ledger-flow.test.ts` · `apps/api/test/event-id-bat-buoc.test.ts` · `apps/api/test/lineage.test.ts` · `apps/api/test/document-framework-048-s9.test.ts`

## Bằng chứng

PHASE-004 ghi sổ cái khớp trước và sau khi đưa về một cửa; phần đó chưa chạy lại. Chạy lại 20/12/2026, CSDL test mới: event-id-bat-buoc 4/4, lineage 8/8, document-framework-048-s9 5/5.

20/12/2026 (0.3.1): nối R01–R08 với ca kiểm chứng; sửa README PHASE-025 (đã có phần truy vết chỉ đọc) và đường dẫn mã ở đầu RULE-LEDGER.

## Việc mở

`docs/phases/PHASE-040-DOCUMENT-CONTINUITY-TIEN-DO-TRU-COT/` · `docs/phases/PHASE-029-CHUAN-HOA-CHUNG-TU-GOC-TRUY-VET/`

## Dùng lại

Chỉ INVOKE / ADAPT qua cổng công khai của kernel. Không REGENERATE sổ cái hay hệ ghi nhận tài chính thứ hai.

## Lịch sử

- 20/12/2026: 0.3.2, nối R01–R07 với phép kiểm tự phát hiện vi phạm (#2212); câu quy tắc không đổi. Giới hạn: `EVENT_NOT_IN_REGISTRY` xét chứng từ lập trên sổ kế toán, chưa xét chứng từ từ nguồn ngoài; `SC-KERNEL-5` xét các tệp luật định khoản (kernel và `posting*.ts` của phân hệ), không xét mã khác.
- 20/12/2026: 0.3.0, thêm R08 (#2087, D048-7) — hồi cứu (retrospective), không tính là bằng chứng native.
- 18/12/2026: 0.2.0, thêm R07 (chứng từ kiêm phiếu nhập, KHO08) — hồi cứu (retrospective) từ NT-KHO-016, hoanganh8389/open-ketoan#1939@33d16eb0f43b58c55670d994eefe51f21f3749f8; không tính là bằng chứng native (UIU-05b). Ghim lại `5700fef95`.
- 15/12/2026: 0.1.1, R01 thêm "dòng đảo giữ chiều phân tích" (PHASE-044 B5, `d0e686f09`). Ghim lại `b68e8fe61` sau `silk reconcile`.

## Ghi công

Theo tài liệu: Johnny Chu (sổ, luật, lineage); Nguyễn Văn Thủy (tra tài khoản); Võ Hoàng (ghi từ module); khanhtd (NT-QUY-002; đảo bút toán giữ chiều phân tích, PHASE-044 B5); gh:TrongKien125 (R07 chứng từ kiêm phiếu nhập, NT-KHO-016, #1939).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/ledger-flow.test.ts` | phiên bản mới: đảo bút toán cũ, ghi bút toán mới |
| R01 | negative | `apps/api/test/db-rules.test.ts` | một bút toán chỉ bị đảo (ghi số âm) một lần |
| R02 | positive | `apps/api/test/event-id-bat-buoc.test.ts` | T030-EVT-4 bán hàng, phiếu tay, huỷ từ nguồn: bút toán nào cũng có sự việc có thật; bút toán đảo cùng sự việc với bút toán gốc |
| R02 | negative | `apps/api/test/event-id-bat-buoc.test.ts` | T030-EVT-2 INSERT thẳng bút toán không có event_id bị CSDL từ chối |
| R03 | positive | `apps/api/test/ledger-flow.test.ts` | ghi sổ nhật ký chung, định khoản đúng |
| R03 | negative | `apps/api/test/db-error-mapping.test.ts` | T029-ERR-1 bút toán không cân (23514) → UNBALANCED_ENTRY 422 |
| R03 | negative | `apps/api/test/ledger-flow.test.ts` | không ghi được chứng từ vào kỳ đã khoá |
| R03 | negative | `apps/api/test/event-id-bat-buoc.test.ts` | T030-EVT-3 ledgerService.post() thiếu sourceDocumentId bị từ chối ngay đầu hàm, chưa chạm CSDL |
| R04 | positive | `apps/api/test/ledger-flow.test.ts` | loại thuế chưa khai báo → chứng từ lỗi; khai báo xong ghi sổ lại được |
| R04 | negative | `apps/api/test/payroll-kernel.test.ts` | thiếu khoá payroll_expense_production → lỗi định khoản nêu khoá, không đoán tài khoản |
| R05 | positive | `apps/api/test/so-chung-tu.test.ts` | phiếu nhập lập từ đơn đặt: liên kết source; liên kết sổ khi có sự việc kế toán |
| R05 | negative | `apps/api/test/so-chung-tu.test.ts` | mod_pos_rw ghi chứng từ của đơn vị khác phiên → lỗi 42501 (hàm và liên kết) |
| R06 | positive | `apps/api/test/lineage.test.ts` | sự kiện kho đủ loại, chuyển kho cùng nhóm là VẬN HÀNH, còn lại là KẾ TOÁN; mỗi sự kiện nối về chứng từ |
| R06 | negative | `apps/api/test/lineage.test.ts` | hàng trả: phiếu có chứng từ gốc nối được; phiếu không có chứng từ gốc được nói rõ ở coverage |
| R07 | positive | `apps/api/test/phieu-kho.test.ts` | ghi sổ phiếu mua: tồn tăng, không có kho.nhap ở sổ chứng từ / KHO08; HT18 tra theo mặt hàng ra chứng từ mua; thẻ kho ghi "Mua hàng (kiêm nhập kho)" |
| R07 | negative | `apps/api/test/phieu-kho.test.ts` | ghi sổ phiếu mua: tồn tăng, không có kho.nhap ở sổ chứng từ / KHO08; HT18 tra theo mặt hàng ra chứng từ mua; thẻ kho ghi "Mua hàng (kiêm nhập kho)" |
| R08 | positive | `apps/api/test/document-framework-048-s9.test.ts` | 1: thu tiền đối trừ phiếu bán nợ → settles ghim phiên bản 1; phép kiểm sạch |
| R08 | negative | `apps/api/test/document-framework-048-s9.test.ts` | 3: chỉ settles / adjusts mang phiên bản; không tra được đích → NULL |
| R08 | detects | `apps/api/test/document-framework-048-s9.test.ts` | 2: sửa phiếu bán lên phiên bản 2 → bản ghim giữ 1, báo một mẫu; gỡ rồi đối trừ lại → hết báo |
| R08 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | DOC_LINK_VERSION_STALE |
| R01 | positive | `apps/api/test/dieu-chinh-dao-so-truy-vet.test.ts` | dòng đảo giữ nguyên chiều phân tích (khoản mục, bộ phận, nhân viên) của dòng gốc, số âm đúng bằng |
| R01 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | bút toán đánh dấu đã đảo mà mất bút toán đảo ⇒ LEDGER_REVERSED_ONCE báo số bút toán |
| R01 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | bút toán còn hiệu lực lại có bút toán đảo trỏ vào ⇒ LEDGER_REVERSED_ONCE báo bút toán đảo |
| R01 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | LEDGER_REVERSED_ONCE |
| R02 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | bút toán ghi vòng, không có sự việc nguồn ⇒ LEDGER_ORPHAN báo số bút toán |
| R02 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | LEDGER_ORPHAN |
| R03 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | một dòng sổ bị sửa số tiền ⇒ LEDGER_BALANCED báo số bút toán |
| R03 | check | `packages/kernel/src/modules/ledger/ledger.diagnostics.ts` | LEDGER_BALANCED |
| R04 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | luật định khoản viết cứng số tài khoản ⇒ SC-KERNEL-5 báo đúng tệp và số tài khoản; luật định khoản thật không có |
| R04 | check | `tests/conformance/checks/kernel/kernel.check.mjs` | SC-KERNEL-5 |
| R05 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | sự việc đã ghi sổ mất dòng ở sổ chứng từ ⇒ EVENT_NOT_IN_REGISTRY báo khoá chứng từ |
| R05 | check | `packages/kernel/src/modules/ledger/registry.diagnostics.ts` | EVENT_NOT_IN_REGISTRY |
| R06 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | phiếu trả không có chứng từ bán gốc, hoặc gốc không có thật ⇒ RETURN_ORIGIN_UNLINKED báo khoá phiếu trả |
| R06 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | không phải giả lập: nguồn gửi phiếu trả không kèm chứng từ gốc ⇒ báo ngay khi ghi sổ |
| R06 | check | `packages/kernel/src/modules/ledger/registry.diagnostics.ts` | RETURN_ORIGIN_UNLINKED |
| R07 | detects | `apps/api/test/phep-kiem-so-cai.test.ts` | phiếu nhập sinh từ chứng từ mua ⇒ STOCK_DOC_DERIVED báo; phiếu lập ở Kho thì không |
| R07 | check | `packages/kernel/src/modules/ledger/registry.diagnostics.ts` | STOCK_DOC_DERIVED |

## Nguồn

`docs/00-CANON.md`
