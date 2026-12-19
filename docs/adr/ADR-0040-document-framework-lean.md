# ADR-0040 · Document Framework lean: năm thành phần logic, không năm bảng mới
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ADR-0040: chốt bản phản biện Document Framework v1.0 (D048-1..7); D048-8 chờ Kế toán trưởng -->
<!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chốt D048-8 (A1) và D048-9 (phiếu một đầu thiếu ánh xạ: phương án c); sửa D048-5 (nơi lưu phân loại) -->

> © 2026 Johnny Chu (Chu Hoàng Anh) / BizCity — kiến trúc Bizcity Core Framework.

- **Trạng thái:** Chấp nhận. Chủ dự án chốt bản phản biện ngày 2026-12-18 ("chốt tài liệu phản biện này, tiến hành làm nhé"). D048-8 và D048-9 chốt ngày 2026-12-19 ("chốt chọn A1 và C"); D048-5 sửa cùng ngày.
- **Ngày:** 2026-12-18 · **Người quyết:** Johnny Chu – Chu Hoàng Anh · **Mức Kernel:** K0 (nguyên tắc). Phần thi hành K2 làm theo [PHASE-048](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/README.md).
- **Đầu vào:**
  - Tài liệu "Open Kế Toán × OpenSilk · Document Framework" bản 1.0 (18/12/2026).
  - Bản phản biện: [PHASE-048 · 02](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/02-LEAN-ARCHITECTURE-REVIEW.md).
- **Nền:**
  - [ADR-0036](ADR-0036-mot-ban-ma-moi-site-mot-database.md): mỗi site một database.
  - [ADR-0038](ADR-0038-document-continuity-lien-tuc-chung-tu.md): trụ cột X.
  - [ADR-0039](ADR-0039-moi-so-la-mot-phap-nhan.md): mỗi sổ là một pháp nhân.
  - [`bizcity_document@1`](../contracts/BIZCITY-DOCUMENT-v1.md), [`bizcity_inventory@1`](../contracts/BIZCITY-INVENTORY-v1.md).

## Bối cảnh

Tài liệu v1.0 đề nghị năm bảng lõi: `business_documents`, `document_items`, `document_versions`, `document_links`, `document_item_links`. Kèm theo đó là các trường `source_tenant_id`, `partner_tenant_id`, `root_document_id`, `business_scope`.

Đối chiếu với `main` `c1b8f205` cho thấy:

- **Bốn trên năm thành phần đã có:**
  - `business_documents` là sổ đăng ký chiếu, do trigger module gọi `bizcity_doc_put` (0158).
  - `document_versions` chỉ thêm; ảnh chụp đã chứa các dòng (0045, 0158).
  - `document_links` có 9 vai (0045, 0164, 0179).
  - Dòng chứng từ có `lineKey` bắt buộc ở khuôn nạp `@bizcity/contracts`. Hợp đồng kho đã định `line_key`, `original_line_ref` làm đích.
- Làm đúng như v1.0 sẽ sinh **ba nguồn sự thật thứ hai**: bảng dòng sở hữu dữ liệu, cột gốc hành trình lưu sẵn, và cột tenant đối ứng trùng nghĩa với khoá RLS.

## Quyết định

1. **(D048-1) Không có "tenant theo cửa hàng" ở open-ketoan.**
   - Site là một chuỗi, ở một database (ADR-0036). Cửa hàng là nút `branches`.
   - Định danh nguồn dùng `source_system` (đã có ở `accounting_events`, `intake_inbox`) và mã site ánh xạ qua `branches`.
   - Đối ứng trong chuỗi dùng `counter_branch_id` / `to_branch_*`. Đối tác ngoài site dùng `partner_ref` cộng tham chiếu ngoài trong `meta`.
   - Không thêm `source_tenant_id`, `partner_tenant_id`, `partner_system_id`.
2. **(D048-2) Gốc hành trình suy ra, không lưu.**
   - Tính bằng cách đi ngược vai `source`. Với chuyển kho dùng `transferGroup`.
   - Chỉ được thêm cột đệm khi có số đo p95 vượt ngưỡng. Cột đó phải do trigger dựng lại, không ai ghi tay.
3. **(D048-3) `document_items` là dữ liệu chiếu.**
   - Định danh dòng logic: `<doc_ref>#<lineKey>` cho chứng từ trong sổ đăng ký, `<doc_key>#<lineKey>` cho sự việc kế toán.
   - Đọc bằng hàm từ ảnh chụp phiên bản. Module vẫn sở hữu dòng (ADR-0024).
   - Không chép POS vào bảng dòng chung.
4. **(D048-4) Chưa tạo bảng `document_item_links`.**
   - Liên kết cấp dòng đi qua `lineKey` của khuôn nạp, `inventory_movements.line_key` (làm ở PHASE-048 W1), và `original_line_ref` (đích của `bizcity_inventory@1`; cần khuôn nạp lõi thêm `originalLineRef` ở cấp dòng, đề xuất bậc 4 lên open-silk).
   - Bảng chỉ được đề xuất khi có phân bổ **chưa ghi sổ** mà vẫn phải giữ ràng buộc số lượng, và phải qua Lean Gate ([PHASE-048 · 02 §6](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/02-LEAN-ARCHITECTURE-REVIEW.md)).
5. **(D048-5) `business_scope` là kết quả phân loại có phiên bản.**
   - Bốn giá trị: `internal` · `intercompany` · `external` · `unresolved`.
   - Kèm trục `accounting_relation`: `same_unit` · `cross_unit`, chỉ khi `internal`.
   - ~~Lưu ở `business_documents.meta.scope`~~ **Sửa 2026-12-19:** `meta` do trigger dựng lại mỗi lần đồng bộ nên không giữ được phân loại. Căn cứ phân loại là danh mục chi nhánh (`branches.code`, `branches.external_ref`, `accounting_unit_id`) tại lúc tính; phân loại lại = khai ánh xạ rồi tính lại giá vốn tháng của kỳ chưa khoá.
   - ~~`unresolved` dùng bể chờ `intake_inbox`~~ **Sửa 2026-12-19:** bể chờ chỉ giữ chứng từ bị cửa nạp từ chối (R-INTAKE-2). Phiếu `unresolved` đã vào sổ kho được xử lý theo D048-9. Không suy từ `tenant_id`, không mặc định "cùng đơn vị".
6. **(D048-6) Thêm vai `returns`**: phiếu trả → phiếu gốc. Trigger phiếu chuyển kho tự nối khi có `return_of_id`.
7. **(D048-7) Ghim phiên bản ở sự việc.**
   - Module ghi `source: { docRef, docVersion }` vào payload sự việc. Đổi khuôn `bizcity_ledger_intake@1` (minor) **sau** khi dòng PHASE-044 trả `BIZCITY-LEDGER-INTAKE-v1.md`.
   - `document_links.to_version` (nullable) chỉ dùng cho `settles` và `adjusts`.
8. **(D048-8, chốt 2026-12-19: A1) Nhận chuyển kho nhiều lần, phần thiếu theo thực nhận.**
   - Mỗi lần nhận là một sự việc: lần 1 `erp:ck:<id>:in` (khoá cũ), lần n ≥ 2 `erp:ck:<id>:in:<n>`.
   - Nhập kho đúng số thực nhận. Phần chưa nhận nằm ở tài khoản hàng đang chuyển (hoặc phải thu nội bộ khi khác đơn vị hạch toán) tới khi có **biên bản chênh lệch** ghi nguyên nhân: bên xuất giao thiếu, hàng quay về kho xuất, mất trên đường, quy trách nhiệm, hao hụt định mức.
   - Luồng "nhận đủ rồi tự lập phiếu trả" (NT-KHO-014, A2) dừng cho lần nhận từ nay. Phiếu trả chỉ dùng khi có hàng thật gửi về. Phiếu cũ giữ nguyên (ECP-13).
   - Lý do: phiếu nhập phải khớp hàng thực nhận; cắt kỳ đúng khi nhận qua hai tháng; số dư hàng đang chuyển cho thấy phần chưa xử lý; mỗi nguyên nhân thiếu có cách hạch toán riêng.
   - Chi tiết: [PHASE-048 · 17 §2](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/17-THIET-KE-W3-W4.md).
9. **(D048-9, chốt 2026-12-19: phương án c) Phiếu một đầu có mã chi nhánh bên kia chưa khai báo.**
   - Ghi lượng tồn kho như thường (tồn của chi nhánh mình phải đúng thực tế).
   - Không định khoản giá trị dòng đó ở phiếu giá vốn tháng tới khi tìm được bên kia qua `branches.code` hoặc `branches.external_ref`. Không mặc định "cùng đơn vị hạch toán".
   - Khoá kỳ bị chặn khi tháng còn dòng chưa xác định. Gỡ bằng cách khai ánh xạ rồi tính lại giá vốn, hoặc nguồn gửi lại phiếu với mã đúng.
   - Đã loại: giữ như cũ (sổ có thể sai mà không ai thấy); từ chối cả phiếu (tồn kho sai, POS bị kẹt).
   - Chi tiết: [PHASE-048 · 17 §3](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/17-THIET-KE-W3-W4.md).

Những điểm khác của v1.0 được giữ nguyên:

- Accounting Kernel là nơi duy nhất ghi sổ.
- Sổ nội bộ dựng bằng hàm / view dựng lại được.
- Không gắn `is_eliminated` vào bút toán.
- Sáu trạng thái suy ra từ nguồn chịu trách nhiệm (ADR-0038 §3).
- Không có khoá ngoại xuyên database.

## Hệ quả

- **Không có bảng mới ở PHASE-048 W1.** Migration chỉ thêm:
  - một cột (`inventory_movements.line_key`);
  - một cột và một vai ở `document_links`;
  - sửa trigger của phiếu chuyển kho (`rejected` → `cancelled`, nối `returns`);
  - hai hàm chỉ đọc.
- **Hai việc phải chờ tệp đang được giữ chỗ:**
  - D048-7 cần `BIZCITY-LEDGER-INTAKE-v1.md`.
  - Sửa "phiếu một đầu thiếu ánh xạ bị coi là cùng đơn vị" cần `document.service.ts`, và cần Kế toán trưởng chốt vì đổi cách định khoản.
  - Cả hai tệp đang thuộc dòng PHASE-044.
- **Bút toán loại trừ** là nơi đầu tiên đáng thêm bảng (`consolidation_adjustment_lines`). Làm ở phase sau, cùng Silk ứng viên `accounting.intercompany-elimination`.

## Phương án đã loại

| Phương án | Vì sao loại |
|---|---|
| Năm bảng vật lý đúng như v1.0 | Ba nguồn sự thật thứ hai; buộc mọi module chuyển luồng ghi; tăng tải ghi ở POS |
| Thêm `source_tenant_id` / `partner_tenant_id` | Trái ADR-0036 / ADR-0039; trùng tên khoá RLS; mở đường suy "khác tenant ⇒ 136/336" |
| Lưu `root_document_id` | Không có gốc duy nhất khi nhận nhiều lần hoặc gộp nguồn; phải sửa khi `replaces` |
| Cột phiên bản trên mọi liên kết | Phần lớn vai không phụ thuộc nội dung; mọi trigger phải điền |
