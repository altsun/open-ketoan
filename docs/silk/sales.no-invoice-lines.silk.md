---
silk: bizcity_silk_thread@1
id: sales.no-invoice-lines
title: Dòng không lên hoá đơn: ô Xuất VAT, bill Z, thuế gộp doanh thu (NT-BH-127, NT-BH-128)
intent: Ô Xuất VAT ở chương trình bán quyết định dòng nào lên hoá đơn ở mọi kênh; dòng có thu tiền mà không lên hoá đơn thì cả tiền gồm thuế vào doanh thu, không 33311.
keywords: [Xuất VAT, bill Z, hoá đơn điện tử, không khai thuế, 33311, doanh thu, BH18, máy bán, POS]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: d1f40e738757ced33116383efb16f7caea370836
updated: 2026-12-19
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [sales.pos-line-money]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Dòng không lên hoá đơn: ô Xuất VAT, bill Z, thuế gộp doanh thu (NT-BH-127, NT-BH-128)

## Ý định

Ô Xuất VAT ở chương trình bán quyết định dòng nào lên hoá đơn ở mọi kênh; dòng có thu tiền mà không lên hoá đơn thì cả tiền gồm thuế vào doanh thu, không 33311.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Dòng lên hoá đơn khi đủ ba điều: mặt hàng khai thuế, dòng không ở bill Z, dòng không bị chương trình bán bỏ tích Xuất VAT; một phép thử này dùng cho đơn, sổ kho và dòng đơn | `modules/pos/api/domain/order.ts#dongLenHoaDon` |
| R02 | Quà bị bỏ tích Xuất VAT ở chương trình BH18 luôn sang bill Z ở mọi kênh, không còn công tắc; quà tay và quà đổi điểm không đổi; máy chủ chỉ thêm cờ, không gỡ | `modules/pos/api/domain/gift-check.ts#retagZ` |
| R03 | Dòng hàng (không phải quà) bị bỏ tích Xuất VAT thì không lên hoá đơn nhưng vẫn thu tiền, tính doanh thu, giá vốn, tồn; dòng có chương trình theo chương trình đó, dòng không có theo chương trình của đơn; máy chủ quyết, bỏ giá trị máy bán gửi | `modules/pos/api/domain/gift-check.ts#ganKhongVatHang` |
| R04 | Danh sách không Xuất VAT đọc từ chính sách theo ngày kinh doanh; Core không trả lời thì xuất hoá đơn như thường, không chặn bán | `modules/pos/api/order-service.ts#chinhSachKhongVatOf` |
| R05 | Dòng có thu tiền mà không lên hoá đơn: cả tiền gồm thuế vào doanh thu, thuế 0, không 33311; chiết khấu và đơn giá quy cùng tỉ lệ để đơn giá × SL − chiết khấu = tiền; tổng thanh toán không đổi; dòng quà 0đ không đổi | `modules/pos/api/domain/order.ts#gopThueVaoDoanhThu` |

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan#1906@e4d5c09af2932154ed4ebc93b7b551e71d9709fa, hoanganh8389/open-ketoan#1933@6fc2b184d1fe422ac001804bd5e89421a6b48485

## Lịch sử

- 2026-12-19: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1906@e4d5c09af2932154ed4ebc93b7b551e71d9709fa, hoanganh8389/open-ketoan#1933@6fc2b184d1fe422ac001804bd5e89421a6b48485; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `modules/pos/api/domain/order.ts`
- `modules/pos/api/domain/gift-check.ts`
- `modules/pos/api/order-service.ts`
