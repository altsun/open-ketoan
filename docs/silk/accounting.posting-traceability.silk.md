---
silk: bizcity_silk_thread@1
id: accounting.posting-traceability
title: Hạch toán một cửa và truy vết chứng từ
intent: Mọi bút toán đi qua một cửa, không sửa xoá, lần ngược được về chứng từ gốc và chuỗi liên quan.
keywords: [hạch toán, bút toán, truy vết, sổ cái, đảo, phiên bản chứng từ, ledger, posting, lineage, chứng từ]
version: 0.3.0
language: vi
repo: hoanganh8389/open-ketoan
commit: d57812d523f356d53e7281ecef0441e16b1fa6a2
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

## Việc mở

`docs/phases/PHASE-040-DOCUMENT-CONTINUITY-TIEN-DO-TRU-COT/` · `docs/phases/PHASE-029-CHUAN-HOA-CHUNG-TU-GOC-TRUY-VET/`

## Mâu thuẫn chưa giải

README PHASE-025 ghi "chưa có code" trong khi mã lineage và test đã có; đầu RULE-LEDGER trỏ đường dẫn mã cũ.

## Dùng lại

Chỉ INVOKE / ADAPT qua cổng công khai của kernel. Không REGENERATE sổ cái hay hệ ghi nhận tài chính thứ hai.

## Lịch sử

- 20/12/2026: 0.3.0, thêm R08 (#2087, D048-7) — hồi cứu (retrospective), không tính là bằng chứng native.
- 18/12/2026: 0.2.0, thêm R07 (chứng từ kiêm phiếu nhập, KHO08) — hồi cứu (retrospective) từ NT-KHO-016, hoanganh8389/open-ketoan#1939@33d16eb0f43b58c55670d994eefe51f21f3749f8; không tính là bằng chứng native (UIU-05b). Ghim lại `5700fef95`.
- 15/12/2026: 0.1.1, R01 thêm "dòng đảo giữ chiều phân tích" (PHASE-044 B5, `d0e686f09`). Ghim lại `b68e8fe61` sau `silk reconcile`.

## Ghi công

Theo tài liệu: Johnny Chu (sổ, luật, lineage); Nguyễn Văn Thủy (tra tài khoản); Võ Hoàng (ghi từ module); khanhtd (NT-QUY-002; đảo bút toán giữ chiều phân tích, PHASE-044 B5); gh:TrongKien125 (R07 chứng từ kiêm phiếu nhập, NT-KHO-016, #1939).

## Nguồn

`docs/00-CANON.md`
