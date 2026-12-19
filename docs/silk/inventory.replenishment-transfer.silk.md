---
silk: bizcity_silk_thread@1
id: inventory.replenishment-transfer
title: Phân tích chuyển kho theo tồn max (KHO13)
intent: Cho kho tổng biết mỗi cửa hàng thiếu bao nhiêu so với tồn max, để lập phiếu chuyển kho bổ sung mà không lập trùng.
keywords: [chuyển kho, tồn max, bổ sung hàng, cửa hàng, KHO13, replenishment, stock transfer]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 5700fef955d219c059ef05e8970a8ec0563ae848
updated: 2026-12-18
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [inventory.transfer-request, inventory.stock-transfer]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Phân tích chuyển kho theo tồn max (KHO13)

## Ý định

Cho kho tổng biết mỗi cửa hàng thiếu bao nhiêu so với tồn max, để lập phiếu chuyển kho bổ sung mà không lập trùng.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Cần chuyển = tồn max − tồn − đang về − phiếu chuyển nháp, làm tròn thùng theo cài đặt tồn max; trừ phiếu nháp để không lập trùng | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#phanTichChuyenKho` |
| R02 | Đang về = đã xuất chưa nhận + đề nghị đã chốt; kho xuất còn = tồn kho xuất − đề nghị đã chốt − phiếu nháp xuất từ kho đó | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#phanTichChuyenKho` |
| R03 | Mức thiếu chỉ theo tồn và tồn max: hết hàng khi tồn ≤ 0, thiếu nhiều khi dưới nửa tồn max hoặc dưới tồn min, còn lại thiếu ít; tốc độ bán đã tính khi khai tồn max | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#mucThieu` |
| R04 | Lịch chuyển kho: mỗi cửa hàng của kho tổng chọn các thứ trong tuần; bỏ hết các thứ là bỏ lịch; cửa hàng không thuộc kho tổng bị từ chối | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#luuLich` |
| R05 | Phân tích chỉ đọc; phiếu lập từ đây là phiếu chuyển kho nháp ở KHO01, chưa trừ tồn cho tới khi ghi và duyệt xuất | `docs/huong-dan/kho-phan-tich-chuyen-kho.md` |

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-ketoan@8e8717cd0e32d8ba44c872150af2de758eab4e1b

## Lịch sử

- 2026-12-18: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@8e8717cd0e32d8ba44c872150af2de758eab4e1b; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts`
- `docs/huong-dan/kho-phan-tich-chuyen-kho.md`
