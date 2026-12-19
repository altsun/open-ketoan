---
silk: bizcity_silk_thread@1
id: loyalty.sale-doc-points
title: Điểm thành viên trên phiếu bán BH10 / phiếu trả BH11 (NT-BH-130)
intent: Khớp điểm theo mã đối tượng của phiếu như máy bán: tích, đổi quà / voucher; voucher đổi điểm là chiết khấu thương mại 5211; bỏ duyệt thì đảo; phiếu trả hoàn theo tỉ lệ.
keywords: [tích điểm, đổi điểm, voucher đổi điểm, 5211, POS-VOUCHER-DIEM, loyalty, BH10, BH11, hoàn điểm]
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
related: [sales.manual-sale-doc]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Điểm thành viên trên phiếu bán BH10 / phiếu trả BH11 (NT-BH-130)

## Ý định

Khớp điểm theo mã đối tượng của phiếu như máy bán: tích, đổi quà / voucher; voucher đổi điểm là chiết khấu thương mại 5211; bỏ duyệt thì đảo; phiếu trả hoàn theo tỉ lệ.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Khách là mã đối tượng của phiếu; khách lẻ không tích điểm, đổi điểm phải là khách thành viên; điểm khoá theo phiên bản sổ; không tích cho quà và dòng phí ship; mỗi việc chỉ làm một lần | `modules/loyalty/api/subscribers/phieu-ban-doc.ts#onRecorded` |
| R02 | Lưu phiếu thì thêm / bớt dòng quà đổi điểm cho khớp; duyệt thì hỏi lại báo giá điểm, đổi không được hoặc thiếu dòng quà thì chặn duyệt | `modules/phieu-ban/api/diem.ts#quaDiemThieu` |
| R03 | Voucher đổi điểm áp sau khuyến mại và voucher hãng: chia theo tiền gồm thuế của dòng bán thành chiết khấu trước thuế từng dòng; phần trước thuế vào phiếu kế toán POS-VOUCHER-DIEM (Nợ 5211 / Có 511) để doanh thu đủ giá; phiếu không còn gì để giảm thì chặn duyệt; sổ từ chối phiếu kế toán không chặn duyệt | `modules/phieu-ban/api/diem.ts#apVoucherDiem` |
| R04 | Huỷ / đảo phiếu bán đã duyệt: đảo điểm tích còn lại, trả điểm đã đổi, khoá voucher phát chưa dùng, voucher khách đã dùng được dùng lại; huỷ phiếu kế toán 5211, phiếu về dòng trước voucher | `modules/phieu-ban/api/diem.ts#goVoucherDiem` |
| R05 | Phiếu trả hàng hoàn điểm theo tỉ lệ tiền trả trên lượt tích của phiếu gốc; đảo phần voucher trước thuế theo tỉ lệ số lượng trả (POS-VOUCHER-DIEM-TRA); huỷ phiếu trả thì trả lại điểm đã hoàn | `modules/phieu-ban/api/diem.ts#diemNetTra` |
| R06 | Phiếu điều chỉnh chép từ phiếu đã ghi sổ dùng chiết khấu trước voucher điểm, để không trừ voucher hai lần | `modules/phieu-ban/api/domain/doc.ts#computeDoc` |

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan#1972@6f15481e9b09c9ad2c3956457b2a30beb3aaac32

## Lịch sử

- 2026-12-19: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1972@6f15481e9b09c9ad2c3956457b2a30beb3aaac32; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `modules/loyalty/api/subscribers/phieu-ban-doc.ts`
- `modules/phieu-ban/api/diem.ts`
- `modules/phieu-ban/api/domain/doc.ts`
