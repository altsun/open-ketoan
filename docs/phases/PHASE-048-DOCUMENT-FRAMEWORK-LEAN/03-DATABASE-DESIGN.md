# PHASE-048 · 03 — Thiết kế CSDL (chữ chốt W1)
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt R-FLOW-2 cho migration W1: line_key, vai returns, trigger chuyển kho, hai hàm chỉ đọc -->

Chữ chốt cho migration W1 (R-FLOW-2). Số migration lấy bằng `node scripts/so-tiep-theo.mjs migration` lúc mở nhánh code; số dự kiến là 0255. Đây là migration **cộng thêm**: không xoá cột, không đổi kiểu, không sửa số liệu đã ghi.

## 1. Danh sách thay đổi

| # | Thay đổi | Loại | Ai ghi | Ai đọc |
|---|---|---|---|---|
| M1 | `inventory_movements.line_key text NULL` + `COMMENT ON` | thêm cột | Kernel `inventory-movement.repository.ts` (lấy `lineKey` của dòng khuôn nạp) | lineage, `bizcity_doc_lines`, đối soát cấp dòng |
| M2 | Chỉ mục `inventory_movements (tenant_id, event_id, line_key) WHERE line_key IS NOT NULL` | thêm chỉ mục | — | truy dòng theo sự việc |
| M3 | Ràng buộc `document_links_role_check` thêm `returns` | đổi CHECK (mở rộng) | trigger chuyển kho (M4) | HT18, hành trình |
| M4 | `bizcity_doc_sync_transfer()` (bản 0166) viết lại: `rejected` → nhóm `cancelled` (giữ `status_raw = rejected`); có `return_of_id` thì nối `kho.transfer:<id>` —`returns`→ `kho.transfer:<return_of_id>` | thay hàm trigger | trigger | sổ chứng từ |
| M5 | Hàm `bizcity_doc_lines(p_tenant bigint, p_ref text, p_version integer DEFAULT NULL)` | hàm mới, chỉ đọc | — | API / màn dòng chứng từ |
| M6 | Hàm `bizcity_transfer_reconciliation(p_tenant bigint, p_from date, p_to date)` | hàm mới, chỉ đọc | — | HH01, Trung tâm kiểm soát, test |

Không có bảng mới (ADR-0040, D048-3, D048-4).

## 2. M1–M2 · `line_key`

```sql
ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS line_key text;
COMMENT ON COLUMN inventory_movements.line_key IS
  'Khoá dòng của chứng từ nguồn (lineKey của khuôn nạp) — định danh dòng ổn định giữa phiên bản; line_no chỉ là thứ tự. NULL = dòng ghi trước PHASE-048 (đọc qua payload theo line_no).';
CREATE INDEX IF NOT EXISTS inventory_movements_line_key
  ON inventory_movements (tenant_id, event_id, line_key) WHERE line_key IS NOT NULL;
```

**Không điền ngược trong migration.** Bảng có thể lớn (chuỗi 500 cửa hàng). Dòng cũ đọc khoá qua `accounting_events.payload->'lines'->(line_no - 1)->>'lineKey'`; `bizcity_doc_lines` đã làm việc này. Chứng từ được ghi lại (phiên bản mới) thì tự có `line_key`, vì `saveForDocument` xoá rồi ghi lại dòng kho của sự việc.

## 3. M3–M4 · vai `returns` và trigger chuyển kho

```sql
ALTER TABLE document_links DROP CONSTRAINT IF EXISTS document_links_role_check;
ALTER TABLE document_links ADD CONSTRAINT document_links_role_check
  CHECK (role IN ('source','reverses','replaces','settles','attachesTo','ledger','applies','uses','adjusts','returns'));
```

Trong `bizcity_doc_sync_transfer()`, nhóm trạng thái đổi thành:

```text
draft → draft · shipped → in_progress · cancelled, rejected → cancelled · received → done
```

Sau `bizcity_doc_link(... 'ledger' ...)` thêm:

```text
IF NEW.return_of_id IS NOT NULL → bizcity_doc_link(tenant, 'kho.transfer:'||NEW.id, 'kho.transfer:'||NEW.return_of_id, 'returns', actor)
```

**Dữ liệu cũ:** trigger chỉ chạy khi có ghi. Migration chạy thêm một lệnh đồng bộ lại cho đúng những dòng `stock_transfer_docs` có `status = 'rejected'` hoặc có `return_of_id`, bằng `UPDATE … SET updated_at = updated_at`. Không đổi giá trị nào, chỉ kích trigger. Số dòng nhỏ: chỉ phiếu bị từ chối hoặc phiếu trả.

## 4. M5 · `bizcity_doc_lines`

```text
bizcity_doc_lines(p_tenant bigint, p_ref text, p_version integer DEFAULT NULL)
RETURNS TABLE(document_item_id text, line_no integer, line_key text, item_id text, sku text,
              qty numeric, unit text, amount numeric, line jsonb)
LANGUAGE sql STABLE  -- SECURITY INVOKER: RLS của bảng nguồn áp như bình thường
```

| `p_ref` | Nguồn | Phiên bản |
|---|---|---|
| `ledger.event:<docKey>` | `accounting_events.payload` (bản hiện hành) hoặc `accounting_event_versions.payload` | `p_version` NULL = hiện hành |
| docRef khác (`kho.transfer:128`) | `document_versions.snapshot` | `p_version` NULL = bản mới nhất |

- Mảng dòng: `lines`, không có thì `items`.
- `line_key` = `lineKey` (hoặc `line_key`).
- `document_item_id` = `p_ref || '#' || line_key`; NULL khi dòng không có khoá.
- `qty`, `amount` chỉ ép số khi giá trị JSON là số (`jsonb_typeof = 'number'`), còn lại NULL; hàm không bao giờ lỗi vì dữ liệu module lạ.
- `amount` = `amount`, không có thì `amountBeforeTax`.

## 5. M6 · `bizcity_transfer_reconciliation`

```text
bizcity_transfer_reconciliation(p_tenant bigint, p_from date, p_to date)
RETURNS TABLE(transfer_group text, out_doc_key text, in_doc_key text,
              qty_out numeric, qty_in numeric, value_out numeric, value_in numeric,
              pending_qty numeric, pending_value numeric, value_basis text)
LANGUAGE sql STABLE
```

1. **Nhóm:** sự việc `doc_type = 'transfer'`, `status <> 'cancelled'`, nhóm theo `COALESCE(payload#>>'{extra,transferGroup}', doc_key)`. Lấy nhóm có **ít nhất một** đầu có `doc_date` trong `[p_from, p_to]`, rồi lấy **mọi** đầu của nhóm đó, kể cả đầu ngoài kỳ.
2. **Lượng** (nguồn: `inventory_movements`): `qty_out = Σ −qty` của `transfer_out`, `qty_in = Σ qty` của `transfer_in`. Cộng theo nhóm **trước khi** ghép (R11 của đặc tả 18/12, chống nhân bản dòng).
<!-- [2026-12-18 09:29 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — sửa M6 khi làm W1: giá trị hàng chuyển nằm ở phiếu giá vốn tháng, không ở bút toán từng phiếu -->
3. **Giá trị — sửa khi làm W1 (2026-12-18).** Bản chốt đầu lấy giá trị từ `ledger_lines` (`part = 'goods'`) của bút toán từng đầu. Chạy test trên CSDL thật cho thấy cách này sai: luật chuyển kho (`stock.rule.ts`, hàm `valued`) **bỏ dòng 0 đồng**, và giá trị hàng chuyển ghi ở **phiếu giá vốn tháng** (`costing.service.ts`), gộp theo mã hàng × cặp tài khoản. Không bút toán nào gắn với từng phiếu chuyển, nên không thể lấy giá trị theo nhóm từ sổ cái. Bản đã làm:
   - Giá trị lấy từ `inventory_movements.amount` của `transfer_out` (đổi dấu) và `transfer_in`. Chỉ trả khi **mọi** dòng kho của nhóm đã có `amount` (nguồn gửi kèm giá trị); khi đó `value_basis = 'movement_amount'`.
   - Còn lại `value_out`, `value_in`, `pending_value` = NULL, `value_basis = 'monthly_costing'`. Giá trị đối chiếu ở cấp tháng × mã hàng (`GET /api/v1/inventory/reconcile`, chẩn đoán `INVENTORY_LEDGER_MISMATCH`).
   - Hàm **không chép** công thức đơn giá (nhóm giá vốn theo đơn vị hạch toán, loại kho, bên gửi) của `costing.service.ts`: chép là thêm một nguồn sự thật thứ hai cho giá vốn. Giá trị theo từng phiếu chuyển thuộc Inventory Engine (PHASE-032), ghi ở mục S048-17.
   - Bỏ `value_basis = 'legacy_one_event'`: lượng và giá trị đều đọc từ dòng kho, nên sự việc hai đầu trong một (khuôn cũ) không cần nhánh riêng.
   - Vẫn không dùng số hiệu tài khoản.
4. `pending_qty = qty_out − qty_in`; `pending_value = value_out − value_in` khi có giá trị.

<!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — hiệu năng đo ở W6, bản sửa tra đầu nhóm theo doc_key -->
**Hiệu năng (đo ở W6, [15](15-QUY-MO-CA-C.md)):** lấy sự việc trong kỳ bằng chỉ mục `accounting_events (tenant_id, doc_type, doc_date)`, rồi tra các đầu còn lại của nhóm theo `doc_key` = `<nhóm>`, `<nhóm>:out`, `<nhóm>:in` (chỉ mục duy nhất), không quét lịch sử. Nối `inventory_movements` theo `event_id`. Không đọc `ledger_lines`. Ca C một tháng: p50 194 ms (bản đầu quét lịch sử: 594 ms).

## 6. Quyền

Hai hàm là `SECURITY INVOKER`, nên RLS theo `bizcity.tenant_id` của phiên áp lên mọi bảng nguồn. `p_tenant` chỉ thu hẹp thêm, không mở rộng. `GRANT EXECUTE … TO ketoan_app` theo mẫu 0212 (khối `DO` kiểm vai tồn tại). Màn / API gọi hàm phải kiểm quyền đọc:

- `kho:chuyen-kho-xem` cho phần lượng;
- `ledger:read` hoặc `ke-toan:gia-von-xem` cho phần giá trị (che trường: [08](08-AUTHORIZATION-AND-TENANCY.md)).

## 7. Không làm ở W1

| Việc | Vì sao | Khi nào |
|---|---|---|
| `inventory_movements.origin_line_ref` | Khuôn nạp lõi `@bizcity/contracts` 0.9.4 chưa có `originalLineRef` ở cấp dòng, nên không có nơi ghi | Sau đề xuất bậc 4 lên open-silk |
| `document_links.to_version` | Chưa có nơi ghi; đi cùng D048-7 → **nơi ghi chốt ở [20](20-THIET-KE-S048-9.md)**: trigger của `document_links` ghim phiên bản hiện hành của đích <!-- [2026-12-19 08:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> | W2 (S048-9) |
| `source{docRef, docVersion}` trong payload | `BIZCITY-LEDGER-INTAKE-v1.md` đang thuộc dòng PHASE-044 | W2, sau khi dòng đó trả |
| Hàm đối soát cặp 136 / 336 (ca B) | Cần tra khoá tài khoản theo phiên bản chính sách bằng SQL | W2 |
| Nhận nhiều lần (`:in:<n>`) | D048-8, chờ Kế toán trưởng | Sau khi có quyết định |
