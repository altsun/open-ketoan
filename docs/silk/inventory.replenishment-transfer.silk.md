---
silk: bizcity_silk_thread@1
id: inventory.replenishment-transfer
title: Phân tích chuyển kho theo tồn max (KHO13)
intent: Cho kho tổng biết mỗi cửa hàng thiếu bao nhiêu so với tồn max, để lập phiếu chuyển kho bổ sung mà không lập trùng.
keywords: [chuyển kho, tồn max, bổ sung hàng, cửa hàng, KHO13, replenishment, stock transfer]
version: 0.1.1
language: vi
repo: hoanganh8389/open-ketoan
commit: d57812d523f356d53e7281ecef0441e16b1fa6a2
updated: 2026-12-20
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
<!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — soát sau D048-8: R01, R02 còn đúng; ghi hai danh sách bỏ sót phiếu nhận một phần -->

# Silk — Phân tích chuyển kho theo tồn max (KHO13)

## Ý định

Cho kho tổng biết mỗi cửa hàng thiếu bao nhiêu so với tồn max, để lập phiếu chuyển kho bổ sung mà không lập trùng.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Cần chuyển = tồn max − tồn − đang về − phiếu chuyển nháp, làm tròn thùng theo cài đặt tồn max; trừ phiếu nháp để không lập trùng | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#phanTichChuyenKho` |
| R02 | Đang về = phần đã xuất chưa nhận (phiếu nhận một phần thì chỉ còn số chờ) + đề nghị đã chốt; kho xuất còn = tồn kho xuất − đề nghị đã chốt − phiếu nháp xuất từ kho đó | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#phanTichChuyenKho` · `apps/api/src/phan-he/mua-hang/ton-max.ts#inTransitRows` |
| R03 | Mức thiếu chỉ theo tồn và tồn max: hết hàng khi tồn ≤ 0, thiếu nhiều khi dưới nửa tồn max hoặc dưới tồn min, còn lại thiếu ít; tốc độ bán đã tính khi khai tồn max | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#mucThieu` |
| R04 | Lịch chuyển kho: mỗi cửa hàng của kho tổng chọn các thứ trong tuần; bỏ hết các thứ là bỏ lịch; cửa hàng không thuộc kho tổng bị từ chối | `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts#luuLich` |
| R05 | Phân tích chỉ đọc; phiếu lập từ đây là phiếu chuyển kho nháp ở KHO01, chưa trừ tồn cho tới khi ghi và duyệt xuất | `docs/huong-dan/kho-phan-tich-chuyen-kho.md` |

## Mâu thuẫn chưa giải

- Từ khi phiếu chuyển có trạng thái `receiving` (nhận một phần, D048-8), hai danh sách của KHO13 lọc theo trạng thái cũ nên bỏ sót phiếu đó: "cửa hàng đã lập phiếu hôm nay" và "phiếu đang mở". Số lượng cần chuyển không sai, vì số đang về tính từ sổ kho. Đọc từ mã, chưa chạy.

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-ketoan@8e8717cd0e32d8ba44c872150af2de758eab4e1b

## Lịch sử

- 2026-12-20 (0.1.1): làm rõ R02 khi nhận một phần; ghi mâu thuẫn. Quy tắc không đổi.
- 2026-12-18: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan@8e8717cd0e32d8ba44c872150af2de758eab4e1b; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts`
- `docs/huong-dan/kho-phan-tich-chuyen-kho.md`
