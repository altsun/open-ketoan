---
silk: bizcity_silk_thread@1
id: sales.pos-einvoice-hold-adjustment
title: Hoá đơn chờ BH27: người mua từ quầy, chứng từ điều chỉnh khi sửa đơn (NT-BH-129, NT-BH-132)
intent: Sửa đơn đã ghi sổ ở BH27 không sửa tại chỗ: đảo chứng từ trước rồi ghi chứng từ điều chỉnh số mới -DCn có tham chiếu; người mua thu ngân điền đi thẳng vào hàng chờ.
keywords: [BH27, hoá đơn chờ, chứng từ điều chỉnh, DC, đảo bút toán, người mua, máy bán, POS]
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
related: [accounting.posting-traceability]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Hoá đơn chờ BH27: người mua từ quầy, chứng từ điều chỉnh khi sửa đơn (NT-BH-129, NT-BH-132)

## Ý định

Sửa đơn đã ghi sổ ở BH27 không sửa tại chỗ: đảo chứng từ trước rồi ghi chứng từ điều chỉnh số mới -DCn có tham chiếu; người mua thu ngân điền đi thẳng vào hàng chờ.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Sửa đơn ở BH27 (số lượng, giá, thêm / bớt dòng) lập chứng từ điều chỉnh mã <mã gốc>:dc<n>, số <số gốc>-DC<n>, cùng ngày chứng từ trước, tham chiếu chứng từ trước, chứng từ gốc và lý do; trong sổ đảo chứng từ trước rồi ghi điều chỉnh cùng giao dịch; loại chứng từ đang chờ duyệt huỷ thì chặn sửa | `modules/pos/api/domain/einvoice-hold.ts#chungTuDieuChinh` |
| R02 | Đơn trỏ tới chứng từ hiện hành (điều chỉnh cuối); trả hàng, sang bill Z, phát hành dùng chứng từ đó; phiếu thu / chi phần chênh mang số điều chỉnh; lưu lịch sử điều chỉnh: người, lúc, lý do, tiền trước → sau, chứng từ bị đảo | `modules/pos/api/einvoice-holds.ts#editHold` |
| R03 | Người mua thu ngân lưu trên đơn chờ kế toán (chờ / lỗi) chép sang hàng chờ BH27 kèm số điện thoại và các dòng bỏ khỏi hoá đơn; kế toán sửa dòng hàng thì xoá danh sách dòng bỏ, xuất mọi dòng của đơn đã sửa | `modules/pos/api/einvoice-holds.ts#buyerFromCounter` |

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan#1934@fd22e448468a3fa0964ffc2dbc585cd1d19578ed, hoanganh8389/open-ketoan#1978@1426b8a02fde640f1cc491fa6d7ae21916e66820

## Lịch sử

- 2026-12-19: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1934@fd22e448468a3fa0964ffc2dbc585cd1d19578ed, hoanganh8389/open-ketoan#1978@1426b8a02fde640f1cc491fa6d7ae21916e66820; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `modules/pos/api/domain/einvoice-hold.ts`
- `modules/pos/api/einvoice-holds.ts`
