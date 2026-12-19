# PHASE-048 · 16 — Hai đề xuất bậc 4 (S048-16, S048-17)
<!-- [2026-12-18 11:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-16, S048-17: đề xuất năng lực theo VERSIONING §5, dùng lại kế hoạch ADR-0033 thay vì khuôn mới -->

Theo [VERSIONING §5](../../standard/VERSIONING.md): PHASE-048 thiếu năng lực thì đề xuất, **không** tự vá Core. Cả hai nhu cầu đều đã có chỗ trong kế hoạch Inventory Engine ([ADR-0033](../../adr/ADR-0033-inventory-engine-gia-von-kho.md), [`bizcity_inventory@1`](../../contracts/BIZCITY-INVENTORY-v1.md)). Hai đề xuất dưới đây chỉ nói PHASE-048 cần gì từ kế hoạch đó và cần thêm gì cho chuyển kho; không đặt khuôn mới.

## S048-16 · `originalLineRef` cấp dòng ở khuôn nạp (gửi open-silk)

**Nơi đổi:** gói `@bizcity/contracts` của open-silk (khuôn nạp `bizcity_ledger_intake@1`), bản đang dùng 0.9.6. Hôm nay khuôn chỉ có `originalDocKey` ở **đầu phiếu** của `sale_return`, `purchase_return`.

**Khuôn đề nghị** (đúng như [`bizcity_inventory@1` §6](../../contracts/BIZCITY-INVENTORY-v1.md), minor, tuỳ chọn):

```ts
// documentLineSchema
originalLineRef?: { docKey: string /* ≤ 160 */; lineKey: string /* ≤ 64 */ }
```

| Loại chứng từ | Ý nghĩa |
|---|---|
| `sale_return`, `purchase_return` | dòng trả trỏ dòng của phiếu bán / nhập gốc (R-INV-4) |
| điều chỉnh của dòng cũ | dòng điều chỉnh trỏ dòng bị điều chỉnh |
| `transfer` (phiếu trả phần nhận thiếu) | dòng trả trỏ dòng của phiếu chuyển gốc. **Mở rộng của PHASE-048**: hôm nay nối bằng quy ước tên khoá `<khoá gốc>~n` trong `phieu-chuyen-kho.ts`, không kiểm được |

**Kiểm ở cửa nạp:** `docKey` phải là sự việc đã có của cùng đơn vị; `lineKey` phải có trong phiên bản hiện hành của sự việc đó. Sai thì từ chối với mã của nhóm `VALIDATION_ERROR` (mã cụ thể do open-silk đặt). Phiếu có `originalDocKey` mà dòng không có `originalLineRef` thì giữ hành vi cũ (khớp theo mặt hàng, như §6 đã ghi).

**Phía open-ketoan sau khi có** (việc của PHASE-032 / PHASE-048, không thuộc đề xuất): cột `inventory_movements.original_line_ref` như [`bizcity_inventory@1` §2](../../contracts/BIZCITY-INVENTORY-v1.md); `bizcity_doc_lines` trả thêm dòng gốc; hành trình đi được mức dòng.

**Không đổi:** không thêm cột tham chiếu trên `accounting_events` (nguyên văn ở `payload`); không đổi nghĩa `originalDocKey`.

## S048-17 · Giá trị theo từng phiếu chuyển (gửi PHASE-032)

**Hiện trạng (đo ở W1):** giá trị hàng chuyển ghi ở phiếu giá vốn tháng (`costing.service.ts`), gộp theo mã hàng × cặp tài khoản. Không có giá trị theo dòng kho chuyển, nên `bizcity_transfer_reconciliation` trả `value_basis = monthly_costing` ([03 §5](03-DATABASE-DESIGN.md)).

**Không cần cột mới.** Kế hoạch Engine đã có `cost_allocations.issue_line (event_id, line_key)` cho dòng "bán / trả NCC / huỷ / chuyển / điều chỉnh giảm", và `CostingResult.lines[].issueLine`. PHASE-048 cần hai điều từ đó:

1. **Dòng chuyển đi (`transfer_out`) có phân bổ riêng theo `issue_line`**, kể cả khi hai đầu cùng đơn vị hạch toán. Hôm nay `costing.service.ts` tính chuyển cùng đơn vị theo giá bình quân của nhóm gửi và không giữ kết quả theo dòng.
2. **Khoá `issue_line` dùng `line_key`** (đã có từ 0255), không dùng `line_no`.

**Phía PHASE-048 khi Engine W2 có `cost_allocations`:** hàm đối soát thêm một nguồn giá trị, không đổi chữ ký:

| `value_basis` | Nguồn | Khi |
|---|---|---|
| `movement_amount` | `inventory_movements.amount` | mọi dòng kho của nhóm có giá trị do nguồn gửi |
| `cost_allocations` (mới) | Σ `cost_allocations.value` của các `issue_line` thuộc đầu xuất, lần tính `settled`, chưa `superseded` | đã khoá giá vốn của kỳ |
| `monthly_costing` | — (giá trị NULL) | chưa có hai nguồn trên |

Giá trị đầu nhận bằng giá trị đầu xuất (đầu nhận định giá theo nhóm gửi, như `costing.service.ts` đang làm), nên `pending_value` = giá trị của phần chưa nhận.

**Điều kiện:** parity T032-P1 của Engine phải đạt trước (cùng đơn giá, cùng giá trị xuất với `costing.service.ts`), để giá trị theo phiếu cộng lại khớp phiếu giá vốn tháng.

## Trạng thái

| Mã | Gửi tới | Trạng thái |
|---|---|---|
| S048-16 | open-silk, issue "Đề xuất năng lực" | #815 đang mở; chuyển theo dõi sang PHASE-032 (S032-9, S032-17) <!-- [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — rời phase --> |
| S048-17 | PHASE-032 (Inventory Engine W2) | chuyển hẳn sang PHASE-032 (S032-17); làm khi Engine W2 có `cost_allocations` <!-- [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — rời phase --> |
