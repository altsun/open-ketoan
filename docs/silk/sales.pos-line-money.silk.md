---
silk: bizcity_silk_thread@1
id: sales.pos-line-money
title: Tiền một dòng bán tại quầy và tiền hoàn
intent: Giá niêm yết đã gồm VAT; mỗi dòng tách chưa thuế / thuế theo đồng, tổng đơn cộng các dòng; hoàn từng phần không bao giờ lệch tổng dòng.
keywords: [POS, bán lẻ, VAT, giá gồm thuế, làm tròn, tiền hoàn, trả hàng, line money, refund rounding]
version: 0.1.1
language: vi
repo: hoanganh8389/open-ketoan
commit: 0b3716a1934f2c0b8221926ce8c47583eee31ad7
updated: 2026-12-19
origin: retrospective
spec: decided
implementation: implemented
verification: none
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
contributors: [gh:H-Joyy]
---

<!-- [2026-12-16 09:22 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — sợi trích từ mã module pos để làm mốc cho open-kiot dẫn sang (Cross-repo Composition); chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-16 09:36 AM Johnny Chu - Chu Hoàng Anh] MAT-16e — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->
<!-- [2026-12-16 03:04 PM Johnny Chu - Chu Hoàng Anh] MAT-14 — silk reconcile trên main: R02 dẫn cả tệp; dẫn hàm computeOrder -->
<!-- [2026-12-19 11:55 PM Johnny Chu - Chu Hoàng Anh] MAT-16d — ghim lại 0b3716a19: tệp nguồn đổi nhưng không chạm quy tắc nào (silk reconcile) -->

# Silk — Tiền một dòng bán tại quầy và tiền hoàn

> Bản nháp trích từ mã tại commit ghim; đợt trích này không chạy lại test.

## Ý định

Máy bán và sổ phải ra cùng một số đến từng đồng: tiền dòng, thuế dòng, tổng đơn, và mọi lần hoàn tiền cộng lại đúng bằng tiền dòng khi khách trả hết.

## Quy tắc hiện hành

| ID | Loại | Quy tắc | Nguồn |
|---|---|---|---|
| R01 | invariant | Giá bán đã gồm VAT. Tiền dòng gồm thuế = làm tròn (giá × SL − giảm); chưa thuế = làm tròn (số chưa làm tròn đó ÷ (1 + thuế suất)); thuế = gồm thuế − chưa thuế, không làm tròn riêng | `modules/pos/api/domain/order.ts#lineMoney` |
| R02 | invariant | Tổng đơn = cộng chưa thuế và thuế của các dòng đã làm tròn; không làm tròn lại tổng | `modules/pos/api/domain/order.ts#computeOrder` |
| R03 | invariant | Hoàn một phần dòng = làm tròn (tiền dòng × SL trả ÷ SL bán), tính riêng từng lần; lần trả nốt hoàn đúng phần còn lại (tiền dòng − đã hoàn), nên tổng các lần hoàn bằng tiền dòng | `modules/pos/api/domain/returns.ts#refundFor` |
| R04 | invariant | Tách tiền hoàn: lần trả nốt lấy phần chưa thuế còn lại của dòng; lần khác chưa thuế = làm tròn (tiền hoàn ÷ (1 + thuế suất)); thuế = tiền hoàn − chưa thuế | `modules/pos/api/domain/returns.ts#splitRefund` |

## Test

`modules/pos/test/order.test.ts` (khối "NT-BH-004 — tiền dòng tách thuế như máy bán") · `modules/pos/test/returns.test.ts`

## Nghiệm thu

Không thấy phiếu nghiệm thu riêng cho phần tiền.

## Dùng lại

open-kiot (hoanganh8389/open-kiot, gói retail-kernel, tệp money.ts) dùng cùng R01, R02; R03 khác cách làm tròn từng lần (xem sợi `retail.line-money` của open-kiot).

## Lịch sử

- 16/12/2026: 0.1.1, R02 dẫn đúng hàm `computeOrder` thay cả tệp (tệp đổi vì NT-BH-127 cờ Xuất VAT, không chạm R02). Ghim lại `de439d59d` (main).
- 16/12/2026: 0.1.0, trích từ mã tại `a39d30389`.
- 16/12/2026: chủ dự án đồng ý công bố cả nội dung (`docs/silk/CONSENT.md`); quy tắc không đổi.

## Ghi công

Theo lịch sử Git: Võ Hoàng viết `lineMoney`, `refundFor`, `splitRefund` (NT-BH-004, NT-BH-005, 11/2026).

## Nguồn

`modules/pos/api/domain/order.ts` · `modules/pos/api/domain/returns.ts`
