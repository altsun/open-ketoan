# PHASE-048 · 05 — Liên tục dòng chứng từ
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — định danh dòng, quan hệ dòng, đồng thời -->

## 1. Ba định danh

| Định danh | Là gì | Ở đâu |
|---|---|---|
| `item_id` | mặt hàng, bất biến qua đổi mã (ADR-0017) | `items`, `inventory_movements.item_id` |
| `doc_ref` / `doc_key` | chứng từ / sự việc | `business_documents`, `accounting_events` |
| `document_item_id` | dòng = `<ref>#<lineKey>` | `lineKey` trong dòng; `inventory_movements.line_key` (W1) |

`line_no` không phải định danh. Một mặt hàng xuất hiện hai lần trên phiếu thì có hai `lineKey`.

## 2. Ca nhiều dòng, nhiều lô, đơn vị tính

| Ca | Cách biểu diễn hôm nay |
|---|---|
| Một dòng, nhiều lô | `inventory_lot_moves` theo `event_id` + `line_no` (0098); W1 thêm `line_key` ở dòng kho cha |
| Quy đổi ĐVT | dòng nạp có `unitQty`, `unitRatio`; `qty` ở ĐVT nhỏ nhất |
| Combo / quà / dịch vụ | `isGift`, `excludeFromCost`; mặt hàng dịch vụ không sinh dòng kho (NT-BH-035) |
| Dòng phí, thanh toán, lương | có `lineKey`, không có hàng (`BIZCITY-LEDGER-INTAKE-v1` §§) |
| Trả, điều chỉnh | mức phiếu: `originalDocKey`. Mức dòng: đích `originalLineRef` (đề xuất lõi) |
| Phiếu trả phần nhận thiếu | `lineKey` = `<dòng gốc>~<n>` (NT-KHO-014) |

## 3. Không vượt số lượng khi thao tác đồng thời

Ràng buộc "Σ phần đã thực hiện ≤ số được phép" (vd nhận ≤ xuất) do module kiểm trong cùng giao dịch:

- `SELECT … FOR UPDATE` dòng đầu phiếu, ví dụ `stock_transfer_docs`;
- cộng phần đã thực hiện từ nguồn (dòng kho còn hiệu lực);
- so với giới hạn, ghi hoặc từ chối.

Hai yêu cầu cùng lúc sẽ xếp hàng ở khoá dòng. Hôm nay phiếu chuyển kho chỉ có một đầu nhận (`load(..., true)` khoá dòng). Nhận nhiều lần làm ở W4 (D048-8).
