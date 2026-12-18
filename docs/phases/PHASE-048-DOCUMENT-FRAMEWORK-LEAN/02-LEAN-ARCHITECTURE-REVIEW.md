# PHASE-048 · 02 — Phản biện Document Framework v1.0 theo hướng lean
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bản phản biện chủ dự án chốt 18/12 (D048-1..7; D048-8 chờ Kế toán trưởng) -->

> **Trạng thái:** Đã chốt 2026-12-18 (chủ dự án). Quyết định ghi thành [ADR-0040](../../adr/ADR-0040-document-framework-lean.md).

| | |
|---|---|
| Tài liệu được phản biện | "Open Kế Toán × OpenSilk · Document Framework", bản 1.0 ngày 18/12/2026 |
| Đối chiếu với | open-ketoan `origin/main` `c1b8f205e07b2ea0d4b9e619d1ffe9a1d711cde6` (18/12/2026 19:06). Lõi `@bizcity/*` 0.9.4 |
| Cách làm | Đọc migration, hợp đồng, mã Kernel và module. **Không chạy test, không sửa mã, không tạo migration** |
| Người đọc | Chủ dự án, Kế toán trưởng, BA, đội phát triển |

## 1. Kết luận ngắn

**Giữ hướng đi.** Năm thành phần logic, sổ nội bộ dựng bằng view, không gắn `is_eliminated`, Kernel là nơi duy nhất ghi sổ: cả bốn điểm này khớp với mã hiện có.

**Nhưng không nên làm thành năm bảng vật lý.** Repo đã có bốn trên năm thành phần dưới tên khác. Nếu dựng bảng mới theo tài liệu sẽ sinh nguồn sự thật thứ hai ở ba chỗ:

| Thành phần logic | Đã có ở đâu | Phương án lean |
|---|---|---|
| `business_documents` | Bảng `business_documents` (0158). Đây là **sổ đăng ký chiếu**: trigger của từng module gọi `bizcity_doc_put` | Giữ. Không thêm cột định danh nguồn (mục 3.1) |
| `document_versions` | Bảng `document_versions` (0045): chỉ thêm, có `content_hash`. Ảnh chụp đã chứa các dòng | Giữ nguyên |
| `document_links` | Bảng `document_links` (0045), 9 vai, khoá `(tenant, from_ref, to_ref, role)` | Giữ. Chỉ thêm cách ghim phiên bản (mục 3.6) |
| `document_items` | Dòng nằm ở bảng nghiệp vụ (`lines jsonb` hoặc `supplier_invoice_lines`) và ở `accounting_events.payload.lines[]`. Mỗi dòng có **`lineKey`**, theo hợp đồng `BIZCITY-LEDGER-INTAKE-v1` | **Không tạo bảng sở hữu dữ liệu.** Định danh dòng là `(doc_ref hoặc doc_key, lineKey)`; đọc qua hàm hoặc view |
| `document_item_links` | `originalLineRef {docKey, lineKey}` (`BIZCITY-INVENTORY-v1` R-INV-4); hậu tố `~` của dòng phiếu trả; phân bổ thanh toán `lines[{lineKey, amount, invoiceDocKey}]` | **Chưa tạo bảng ở đợt này.** Bổ sung `line_key` vào `inventory_movements` (hợp đồng đã ghi là đích) rồi tính phần đã thực hiện từ sổ kho |

**Tám quyết định cần chủ dự án chốt** nằm ở mục 5. Hai quyết định ảnh hưởng nhiều nhất:

- **D1.** Bỏ khái niệm "tenant theo cửa hàng" trong tài liệu v1.0, vì nó trái ADR-0036 và ADR-0039.
- **D3.** `document_items` là dữ liệu chiếu, không phải bảng sở hữu.

## 2. Bằng chứng từ mã

| # | Sự thật trong repo | Nguồn |
|---|---|---|
| E1 | Một chuỗi (vd 500 cửa hàng) là **một site, một database**; nhiều site dùng chung một bản mã | `docs/adr/ADR-0036-mot-ban-ma-moi-site-mot-database.md`, sơ đồ mô hình triển khai |
| E2 | `tenant_id` chỉ là khoá kỹ thuật; sổ là một dòng `tenants`; cấm suy pháp nhân từ mã tenant; "hôm nay một tenant đúng một sổ" | `docs/adr/ADR-0039-moi-so-la-mot-phap-nhan.md`, quyết định 1, 2, 5 |
| E3 | Cửa hàng là nút trên cây `branches`; site POS ánh xạ qua `branches.external_ref`; mã lạ bị chặn với `IN-MD-001` | `0173`, `0174`; `packages/kernel/src/modules/documents/document.service.ts:152-168` |
| E4 | `business_documents` có `doc_ref` duy nhất theo tenant, `status` 5 giá trị, `meta jsonb`, và được điền bởi trigger module | `db/migrations/0158_so_chung_tu_chung.sql:20-43, 122-155` |
| E5 | Ảnh chụp phiên bản lấy `to_jsonb(NEW)` của bảng module, nên chứa cả `lines` | `0158:130, 153` |
| E6 | Dòng phiếu chuyển kho có `lineKey` (tối đa 64 ký tự); dòng phiếu trả trỏ dòng gốc bằng hậu tố `~` | `apps/api/src/phan-he/kho/phieu-chuyen-kho.ts:56, 150-156` |
| E7 | `lineKey` là trường bắt buộc của dòng hàng, dòng kho, dòng phân bổ thanh toán, dòng phiếu kế toán, dòng lương | `docs/contracts/BIZCITY-LEDGER-INTAKE-v1.md:84-99` |
| E8 | Hợp đồng kho đã định `inventory_movements.line_key` là "khoá dòng ổn định giữa phiên bản (thay line_no…)" nhưng **chưa có migration**; hiện vẫn dùng `line_no` | `docs/contracts/BIZCITY-INVENTORY-v1.md:40`; `0007:95`; không có `ADD COLUMN line_key` |
| E9 | Dòng trả hoặc điều chỉnh trỏ dòng cũ qua `originalLineRef {docKey, lineKey}` | `BIZCITY-INVENTORY-v1.md:122` |
| E10 | `ledger_lines.source_line_key` = "khoá của dòng chứng từ sinh ra dòng bút toán" (hiện dùng cho cặp giá vốn) | `0237:29`; `posting/entry-builder.ts:88, 101` |
| E11 | Lineage đã có làn `policy` và nhận `lineKey` | `BIZCITY-LINEAGE-v1.md:32, 58` |
| E12 | `accounting_events`: `source_system`, `doc_key` duy nhất theo tenant (khoá chống trùng), `version`, `payload` nguyên văn | `0005_goc_chung_tu.sql:45-75, 546` |
| E13 | `event_outbox` có `dedupe_key` duy nhất, `correlation_id`, `causation_id` | `0039_su_kien_mien.sql:12-30` |
| E14 | `intake_inbox` là bể chờ chứng từ bị cửa nạp từ chối, kèm phát hiện và điểm; "không phải sổ" | `0059_be_cho_dau_vao.sql:15-47` (ADR-0014) |
| E15 | Nghĩa từng vai: `applies` = áp chính sách / chương trình; `uses` = dùng lô; `adjusts` = hoá đơn điều chỉnh → hoá đơn gốc | `0179:16-18` |
| E16 | Phiếu chuyển kho chỉ có một `in_doc_key`; trả thiếu dùng `return_of_id` (0228), không sinh liên kết | `0099`; `0228` |
| E17 | POS bán lẻ không vào `business_documents`; chứng từ POS chỉ nằm ở `accounting_events` | không có trigger `bizcity_doc_put` cho POS; `modules/pos` không gọi |

## 3. Phản biện từng điểm

### 3.1. "Tenant theo cửa hàng": trái hai ADR đã chốt

Tài liệu v1.0 §2 viết: "mỗi cửa hàng/site có một tenant nguồn… mỗi site có thể ở database độc lập". Ở open-ketoan thì:

- **Site là một chuỗi**, ở một database (E1).
- **Cửa hàng là một chi nhánh** trong cây `branches` (E3).
- "Tenant theo cửa hàng" là khái niệm **của open-pos** (ADR-0037: mỗi blog một tenant).

Thêm `source_tenant_id` / `partner_tenant_id` vào `business_documents` gây ba hệ quả:

1. Cột trùng tên với `tenant_id` (khoá RLS) nhưng mang nghĩa khác. Người viết module sau sẽ nhầm.
2. Mở đường cho suy luận "khác tenant ⇒ khác đơn vị hạch toán / 136-336". ADR-0039 cấm suy luận này, và chính tài liệu v1.0 cũng không muốn.
3. Trong một chuỗi, cửa hàng đối ứng đã có `counter_branch_id` (`inventory_movements`) và `to_branch_code` (`stock_transfer_docs`). Thêm cột là lưu cùng một sự thật hai lần.

**Đề xuất:**

| Tài liệu v1.0 | Thay bằng | Đã có |
|---|---|---|
| `source_system_id` | `source_system` | `accounting_events.source_system`, `intake_inbox.source_system` |
| `source_tenant_id` (site POS) | `source_site`: mã site bên nguồn, ánh xạ sang `branch_id` qua bảng ánh xạ nguồn có hiệu lực | `branches.external_ref` (một mã, không hiệu lực) |
| `partner_tenant_id` (cửa hàng đối ứng cùng chuỗi) | `counter_branch_id` | `inventory_movements`; `stock_transfer_docs.to_branch_*` |
| `partner_tenant_id` (công ty khác, site khác) | `partner_ref` (đối tác) cộng tham chiếu ngoài `{system, site, doc_ref}` trong `meta` | `business_documents.partner_ref` |

Liên kết **giữa hai site** (hai database) là giao dịch với đối tác. Nó đi qua connector, outbox và cửa nạp, không phải "nội bộ" theo nghĩa cùng sổ. Đúng như v1.0 §6.3: không có khoá ngoại giữa hai database.

### 3.2. `root_document_id`: không lưu, suy ra

- Một hành trình nhận hàng nhiều lần, hoặc một phiếu gộp nhiều nguồn, không có gốc duy nhất. Chính v1.0 §6.4 cũng thừa nhận điều này.
- Nếu lưu, cột này là bản sao của chuỗi `source`. Khi gặp `replaces` hoặc tách / gộp phiếu thì phải sửa lại, tức là thành nguồn sự thật thứ hai.
- Hiện đã có:
  - `extra.transferGroup` cho chuyển kho.
  - Đường đi hành trình theo liên kết, 8 tầng, 2000 nút (`doc-ref.routes.ts:348-445`).

**Đề xuất:**

- Gốc điều hướng được tính bằng hàm đi ngược theo vai `source`.
- Chỉ lưu một cột đệm khi đo thấy p95 của truy vấn hành trình vượt ngưỡng. Khi đó cột phải do trigger dựng lại, không cho người hay module ghi tay.

### 3.3. `document_items`: chiếu, không sở hữu

Chính v1.0 §7 P0 đã nêu: "Nếu module tiếp tục sở hữu dòng thì document_items chỉ là dữ liệu chiếu tái tạo được." Mã hiện tại cho thấy module **đang sở hữu dòng** (E5, E6, E7). Chuyển quyền sở hữu về một bảng chung nghĩa là viết lại luồng ghi của mọi module và cửa nạp. Như vậy trái "Less Rewriting" và trái ADR-0024 (phân hệ ở `modules/<key>/` tự giữ dữ liệu của mình).

**Đề xuất:**

- **Định danh dòng logic:**
  - `document_item_id` = `<doc_ref>#<lineKey>` cho chứng từ trong sổ đăng ký.
  - `<doc_key>#<lineKey>` cho sự việc kế toán.
  - Thứ tự dòng (`line_no`) không phải định danh. Hợp đồng đã chốt điều này (E8).
- **Đọc dòng:** hàm `bizcity_doc_lines(tenant, doc_ref, version)` đọc từ ảnh chụp phiên bản, trả `lineKey`, `itemId`, `qty`, `unit`, `unitRatio`, `amount`. Không ghi gì.
- **Bảng vật lý `document_items`** chỉ dựng khi đo thấy cần, và phải là read model dựng lại được, ví dụ `REFRESH` theo `content_hash`. Không cho phép sửa trực tiếp.
- **Ở 100.000 đơn/ngày:** nếu đưa mọi dòng POS vào một bảng dòng chung thì mỗi ngày thêm vài trăm nghìn dòng, chép lại cái `accounting_events.payload` đã giữ. POS tiếp tục chỉ nằm ở `accounting_events`, giữ như E17; hành trình dùng nút `ledger.event:<docKey>` như hiện nay.

### 3.4. `document_item_links`: dùng `lineKey` trước khi thêm bảng

Ba loại quan hệ dòng mà v1.0 nêu đều đã có chỗ biểu diễn:

| Quan hệ dòng | Đã có | Còn thiếu |
|---|---|---|
| Trả hàng / điều chỉnh dòng cũ | `originalLineRef {docKey, lineKey}` (E9), hậu tố `~` (E6) | Phiếu chuyển trả chưa dùng `originalLineRef` |
| Thanh toán phân bổ cho hoá đơn | `lines[{lineKey, amount, invoiceDocKey}]` (E7) | — |
| Nhận theo dòng xuất (nhận từng phần) | — | Mỗi phiếu chỉ có một `in_doc_key` (E16); `inventory_movements` thiếu `line_key` (E8) |

**Đề xuất cho ca nhận 60 + 38:**

1. Thêm `inventory_movements.line_key` (đã có trong hợp đồng, E8) và `origin_line_ref` (nullable). Đây là việc của Kernel, bậc 5, cần chữ chốt.
2. Mỗi lần nhận là một sự việc riêng, `doc_key` = `erp:ck:<id>:in:<n>`. Dòng mang `originalLineRef` → dòng xuất.
3. Phần đã nhận = Σ `qty` của dòng `transfer_in` còn hiệu lực có `origin_line_ref` trỏ tới dòng xuất. Đảo lần nhận thì Σ tự giảm, nên không có số dư nào phải sửa (khớp T06).
4. Chống vượt khi hai người cùng nhận (T07): khoá dòng `stock_transfer_docs` (`SELECT … FOR UPDATE`) trong giao dịch xác nhận nhận, rồi kiểm tra Σ + lần này ≤ số xuất.

Không cần bảng mới cho việc này.

**Khi nào mới tạo bảng `document_item_links`:** khi có phân bổ **chưa ghi sổ** mà vẫn phải giữ ràng buộc số lượng. Ví dụ đơn đặt hàng → phiếu giao trước khi xuất kho, hoặc đề nghị KHO04 → nhiều phiếu. Lúc đó qua Lean Gate (mục 6) và đặt tên theo v1.0.

### 3.5. `business_scope`: là kết quả phân loại, cần tách hai trục

Bốn giá trị `internal`, `external`, `intercompany`, `unresolved` đúng, nhưng chưa đủ để định khoản. Trong `internal` còn hai trường hợp, và mã **đã** phân biệt hai trường hợp này:

| Trục | Giá trị | Ai quyết | Đã có |
|---|---|---|---|
| Quan hệ pháp nhân (`business_scope`) | internal · intercompany · external · unresolved | Hồ sơ sổ (ADR-0039) và danh mục đối tác | Chưa có trường |
| Quan hệ đơn vị hạch toán (chỉ khi internal) | same_unit · cross_unit | `branches.accounting_unit_id` tại ngày chứng từ | `stock.rule.ts:62-65`, `cash.rule.ts:61-65` |

**Đề xuất:**

- Không lưu `business_scope` như dữ liệu nhập tay. Đây là **kết quả phân loại có phiên bản**: mỗi lần phân loại ghi `(scope, accounting_relation, căn cứ, policy_version)` vào `business_documents.meta`. Phân loại lại là phiên bản mới (theo ADR-0017 hạng 3), không ghi đè.
- `unresolved` dùng **bể chờ sẵn có** `intake_inbox` (E14), không tạo buffer mới.
- **Việc phải sửa ngay**, cùng câu hỏi Q8 của đặc tả 18/12: `document.service.ts:211-219` đang coi phiếu một đầu có mã bên kia chưa khai báo là cùng đơn vị. Đây đúng là điều v1.0 cấm ("thiếu mapping không phải cùng đơn vị hạch toán"). Hướng sửa: trả về `unresolved`, đưa vào `intake_inbox` với mã IN-MD-001.
- **Hai sổ khác pháp nhân trong một database** (hai dòng `tenants`) là intercompany. Vẫn không có khoá ngoại xuyên tenant, vì RLS chặn. Liên kết chỉ đi qua đối tác, cửa nạp và tham chiếu ngoài.

### 3.6. Phiên bản trên liên kết: ghim ở sự việc, không thêm cột ở mọi liên kết

- `document_links` không có cột phiên bản. Liên kết `ledger` trỏ `doc_key` (E12).
- Thêm `from_version` / `to_version` cho **mọi** liên kết sẽ buộc mọi trigger phải điền, trong khi phần lớn quan hệ (`attachesTo`, `uses`) không phụ thuộc nội dung.

**Đề xuất:**

- Module ghi `source: { docRef, docVersion }` vào payload sự việc. Cửa nạp lưu nguyên văn, Kernel không cần đổi lược đồ.
- HT18 và màn bút toán đọc từ payload. Như vậy đóng được khoảng hở "hai chuỗi phiên bản không nối nhau" đã nêu trong đặc tả 18/12, mục 4.
- Chỉ thêm `to_version` (nullable) cho vai `settles` và `adjusts`, là hai vai phụ thuộc nội dung.
- Thứ tự đi: đổi hợp đồng `BIZCITY-LEDGER-INTAKE-v1` (minor) trước, rồi `BIZCITY-DOCUMENT-v1`.

### 3.7. Vai liên kết: v1.0 nêu 9 quan hệ, chỉ thiếu một vai

| v1.0 §8 | Vai hiện có | Ghi chú |
|---|---|---|
| Source | `source` | |
| Fulfillment | `source` cộng `originalLineRef` ở cấp dòng | Đủ cho chuyển kho. Đơn hàng → phiếu giao chưa ghi sổ thì cần mục 3.4 |
| Allocation | phân bổ trong `lines[]` | |
| Settlement | `settles` | |
| Adjustment | `adjusts` (chỉ hoá đơn) | Biên bản chênh lệch dùng `attachesTo`, đúng như ví dụ của v1.0 |
| Reversal | `reverses` | |
| Replacement | `replaces` | |
| Reference | `attachesTo` | |
| Accounting event | `ledger` | |
| (thiếu) Phiếu trả theo phiếu gốc | `return_of_id` không sinh liên kết (E16) | Thêm **một** vai `returns` hoặc dùng `source` kèm `meta.kind = return`. Cần chốt (D6) |

Tài liệu v1.0 không cần thêm vai mới ngoài điểm này.

### 3.8. Sáu trạng thái: tính ra, không thêm cột

Đồng ý với v1.0 §6.5. Nguồn của từng trạng thái:

| Trạng thái | Nguồn |
|---|---|
| Chứng từ | `business_documents.status` |
| Giao nhận | Σ `inventory_movements` theo `origin_line_ref` (mục 3.4) |
| Đồng bộ | `event_outbox` / `intake_inbox` |
| Ghi sổ | `accounting_events.status` |
| Đối soát | view đối soát |
| Thanh toán | liên kết `settles` và sổ công nợ |

Lưu ý thêm: trigger 0166 đang đưa `rejected` vào `done` (Q11 của đặc tả 18/12). Cần sửa trước khi dùng `status` cho giao diện.

### 3.9. Bốn view nội bộ: dùng hàm có tham số thay vì view không giới hạn

Ở quy mô 500 cửa hàng, view không có tham số trên `ledger_lines` sẽ quét theo kỳ không giới hạn.

**Đề xuất:**

- Dùng hàm `SETOF` có tham số `(tenant, period_from, period_to, branch_subtree)`.
- Bên trong cộng riêng phần lượng (sổ kho) và phần giá trị (dòng sổ còn hiệu lực) rồi mới ghép, như R11 của đặc tả 18/12.
- `v_internal_ledger` cho trường hợp B **chỉ chạy được trong một site**. Đối chiếu giữa hai site là báo cáo xuất / nhập, không phải view (E1).

### 3.10. Bút toán loại trừ: đây là chỗ đáng tái dùng Document Framework

Đồng ý không ghi loại trừ vào sổ gốc. Phương án lean, đề xuất cho đợt sau:

- **Đợt tổng hợp** là một chứng từ `consolidation.run` trong `business_documents`. Có phiên bản (`document_versions`), có duyệt. Mỗi lần chạy lại là phiên bản mới, nên đáp ứng T12.
- **Dòng điều chỉnh loại trừ** là dữ liệu độc lập (số loại trừ không suy được từ sổ gốc khi chính sách đổi). Vì vậy đây là **trường hợp hợp lệ để thêm bảng**: `consolidation_adjustment_lines (run_ref, run_version, ledger_line_id, amount, rule_ref)`.
- Phần này thuộc Silk ứng viên `accounting.intercompany-elimination` của tài liệu 17/12, làm sau Q4 và Q7 của tài liệu đó.

## 4. Mười câu phản biện của nhiệm vụ

| # | Câu hỏi | Theo v1.0 nguyên văn | Theo phương án lean |
|---|---|---|---|
| 1 | Có nguồn sự thật thứ hai? | **Có** ba chỗ: `document_items` sở hữu, `root_document_id` lưu, `source/partner_tenant_id` | Không: dòng chiếu từ ảnh chụp; gốc suy ra; định danh nguồn dùng cột sẵn có |
| 2 | Trùng trách nhiệm giữa bảng? | `document_item_links` trùng `originalLineRef` và phân bổ thanh toán | Một nơi: payload sự việc cộng `inventory_movements.line_key` |
| 3 | Phức tạp quá mức? | 5 bảng, 3 ID tenant, 2 ID hệ thống | 0 bảng mới ở đợt 1; 2 cột Kernel; 1 hàm đọc dòng; 4 hàm đối soát |
| 4 | Dùng được framework hiện có? | Một phần | Có: `bizcity_doc_put`, `document_versions`, `document_links`, `intake_inbox`, `event_outbox`, lineage |
| 5 | View thay bảng được không? | Đã nêu cho sổ nội bộ | Mở rộng cho cả `document_items` |
| 6 | Bảo toàn lịch sử? | Có | Có. Dòng đọc theo phiên bản ảnh chụp |
| 7 | Hiệu năng, cô lập tenant? | Bảng dòng chung cho POS tăng tải ghi; cột tenant đối ứng làm mờ RLS | POS giữ ở `accounting_events`; không có khoá xuyên tenant |
| 8 | Ảnh hưởng số liệu kế toán? | Không trực tiếp | Không. Trừ Q8, việc sửa này **đổi** cách định khoản phiếu thiếu ánh xạ, cần Kế toán trưởng chốt |
| 9 | Chi phí cho module tương lai? | Module mới phải ghi thêm `document_items` và `document_item_links` | Module chỉ cần `lineKey` và `originalLineRef`, đã có trong hợp đồng |
| 10 | Hợp một cửa hàng lẫn chuỗi lớn? | Cửa hàng nhỏ cũng phải mang 5 bảng | Cửa hàng nhỏ không đổi gì; chuỗi lớn dùng hàm đối soát theo cây |

## 5. Quyết định cần chủ dự án chốt

| Mã | Câu hỏi | Đề xuất | Hệ quả nếu theo v1.0 nguyên văn |
|---|---|---|---|
| D048-1 | Thay `source_tenant_id` / `partner_tenant_id` bằng `source_system` + `source_site` + `counter_branch_id` + `partner_ref`? | Có | Trái ADR-0036 / ADR-0039; cột trùng tên khoá RLS |
| D048-2 | `root_document_id`: suy ra, không lưu? | Suy ra; chỉ lưu cột đệm khi có số đo | Thêm một nguồn sự thật phải sửa khi `replaces` / gộp |
| D048-3 | `document_items` là dữ liệu chiếu từ ảnh chụp, không sở hữu? | Có | Phải chuyển luồng ghi mọi module (trái ADR-0024) |
| D048-4 | Hoãn bảng `document_item_links`; làm `inventory_movements.line_key` + `origin_line_ref` trước? | Có (Kernel bậc 5, cần chữ chốt) | Thêm bảng trùng `originalLineRef` |
| D048-5 | `business_scope` là kết quả phân loại có phiên bản trong `meta`, tách trục `accounting_relation`; `unresolved` dùng `intake_inbox`? | Có | Thiếu trục same / cross unit; cần buffer mới |
| D048-6 | Phiếu trả theo phiếu gốc: thêm vai `returns` hay dùng `source` + `meta.kind`? | Thêm `returns` (một vai, có nghĩa riêng cho đối soát) | — |
| D048-7 | Ghim phiên bản: `source{docRef, docVersion}` trong payload, cộng `to_version` chỉ cho `settles` / `adjusts`? | Có | Cột phiên bản trên mọi liên kết |
| D048-8 | Nhận hàng nhiều lần (60 + 38): mỗi lần một sự việc `:in:<n>`. Đổi luồng 0228 (nhận đủ rồi trả) thành nhận theo thực tế cộng biên bản? | Cùng câu Q1 của đặc tả 18/12; Kế toán trưởng chốt | v1.0 §4 đã nêu đây là kịch bản đích |

D8 và Q8 đổi cách định khoản nên phải có Kế toán trưởng quyết. Các câu còn lại thuộc quyết định kiến trúc của chủ dự án.

## 6. Lean Gate: khi nào được thêm bảng

Một bảng mới chỉ được đề xuất khi trả lời **có** cho cả năm câu dưới đây, và có số đo hoặc ví dụ cụ thể:

1. Dữ liệu không suy ra được từ bảng nghiệp vụ, `accounting_events`, sổ kho hay sổ cái.
2. Có ràng buộc mà JSON trong ảnh chụp không giữ được, ví dụ khoá duy nhất hay kiểm tra tổng dưới tải đồng thời.
3. View hoặc hàm có tham số không đạt p95 mục tiêu, có số đo trên dữ liệu mô phỏng.
4. Chỉ một nơi được ghi; các nơi khác đọc.
5. Có cách dựng lại hoặc đối chiếu được với nguồn.

Theo năm câu này:

| Bảng | Đạt Gate? | Lý do |
|---|---|---|
| `document_items` | Không | Trượt câu 1 |
| `document_item_links` | Chưa | Trượt câu 1 và 2, cho tới khi có phân bổ chưa ghi sổ |
| `consolidation_adjustment_lines` | Có | Đạt cả năm câu |

## 7. Lộ trình theo luật repo

Nhiệm vụ yêu cầu triển khai và kiểm thử. Theo AGENTS.md (R-FLOW), phần chạm hợp đồng, migration và Kernel phải có **dòng giữ chỗ ở CLAIMS.md trên `main`** và **PR chốt thiết kế** trước PR code. Phiên này mới làm phần P0 (kiểm hiện trạng) và phần phản biện.

| Bước | Việc | Loại thay đổi | Cần trước |
|---|---|---|---|
| 0 | Chốt D1–D8 | Tài liệu | Chủ dự án, Kế toán trưởng |
| 1 | PR tài liệu: CLAIMS.md + phase mới (00-MASTER-PLAN … 14-EVIDENCE-LEDGER theo nhiệm vụ) + sửa `BIZCITY-DOCUMENT-v1`, `BIZCITY-LEDGER-INTAKE-v1` (`source.docVersion`), `BIZCITY-INVENTORY-v1` (`origin_line_ref`) | Thứ dùng chung (RULE-FLOW §3) | Bước 0 |
| 2 | Migration: `inventory_movements.line_key`, `origin_line_ref`; vai `returns`; `to_version` cho `settles` / `adjusts`; sửa 0166 rejected | Kernel K2–K3, bậc 5 | Bước 1 merge |
| 3 | Hàm `bizcity_doc_lines`; bốn hàm đối soát nội bộ | Đọc, không đổi số liệu | Bước 2 |
| 4 | Sửa Q8 (một đầu thiếu ánh xạ → `unresolved` / `intake_inbox`) | Đổi định khoản, R2 | Kế toán trưởng chốt |
| 5 | Nhận nhiều lần cho KHO01 (D8) | Phân hệ kho, R2 | Kế toán trưởng chốt Q1 / D8 |
| 6 | Golden case A, B; T01–T15; mô phỏng ca C (500 chi nhánh, cây 10 cấp) cho p50 / p95 / p99 | Test, benchmark | Bước 3–5 |

Không có con số hiệu năng nào trong tài liệu này. Mọi số đo phải chờ bước 6 chạy thật.

