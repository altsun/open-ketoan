# PHASE-048 · 06 — Chuyển kho nội bộ
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — hai đầu, trả thiếu, trạng thái, 1579 / 13681 -->

## 1. Hiện trạng (giữ)

- **Một phiếu, hai đầu sổ.** Một dòng `stock_transfer_docs` (0099) có hai sự việc một đầu `erp:ck:<id>:out` / `:in`, nhóm bằng `extra.transferGroup = erp:ck:<id>`.
- **Định khoản** (`stock.rule.ts`):
  - cùng đơn vị hạch toán: hàng đang chuyển (khoá `goods_in_transit`) ở hai đầu;
  - khác đơn vị: khoá nội bộ (13681 theo gói hiện tại) ở hai đầu.
  - Mã không viết số tài khoản.
- **Trả phần thiếu (NT-KHO-014, 0228):** bên nhận ghi đủ số xuất; phần thiếu thành phiếu chuyển ngược (nháp) có `return_of_id`.

## 2. Đổi ở W1

| Việc | Trước | Sau |
|---|---|---|
| Phiếu bị bên nhận từ chối | nhóm `done` (sai: đầu xuất đã huỷ) | nhóm `cancelled`, `status_raw = rejected` |
| Phiếu trả → phiếu gốc | chỉ cột `return_of_id` | thêm liên kết `returns` trong `document_links` |
| Dòng kho | `line_no` | thêm `line_key` |
| Đối soát | KHO12 (lệch) | `bizcity_transfer_reconciliation`: lượng theo nhóm; giá trị khi dòng kho có `amount`, còn lại theo phiếu giá vốn tháng ([03 §5](03-DATABASE-DESIGN.md)) |

## 3. Câu hỏi về 13681 ở hai đầu

Chuyển kho khác đơn vị hạch toán đang ghi 13681 ở **cả hai** đầu. Nhờ vậy số dư 13681 của mỗi đơn vị theo đối tượng đơn vị kia là số thuần (BR05 của TL-NOIBO 0.1). **W1 không đổi định khoản.** Việc tách 136 / 336 theo phía (TL-NOIBO Q1) là chính sách kế toán, cần Kế toán trưởng chốt. Phải đổi đồng bộ các nơi sau:

- luật định khoản;
- cấu hình định khoản;
- phép kiểm PC-008;
- ACC61 / ACC62;
- dữ liệu mẫu và test.

## 4. Trạng thái tách

| Chiều | Nguồn |
|---|---|
| Chứng từ | `business_documents.status` (sau sửa W1) |
| Giao nhận | `pending_qty` của hàm đối soát |
| Đồng bộ | `event_outbox`, `intake_inbox` |
| Ghi sổ | `accounting_events.status` của hai đầu |
| Đối soát | `pending_qty` (khác 0 = còn chờ); `pending_value` khi có giá trị |
| Thanh toán | không áp dụng cho chuyển kho cùng đơn vị; khác đơn vị theo `settles` (W2) |
