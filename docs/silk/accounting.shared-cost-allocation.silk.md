---
silk: bizcity_silk_thread@1
id: accounting.shared-cost-allocation
title: Phân bổ chi phí chung xuống shop (ACC11)
intent: Chia chi phí chung của HO và chi nhánh xuống từng shop theo trọng số hạng, để mỗi shop có lãi lỗ sau khi gánh phần chi phí chung của mình; tổng 641 / 642 toàn công ty không đổi.
keywords: [phân bổ chi phí chung, chi phí bán hàng, chi phí quản lý, 641, 642, hạng shop, trọng số, P&L shop, ACC11, cost allocation]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 3b2028de26f520550ba42b3b54a169214c6852c2
updated: 2026-12-18
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [accounting.posting-traceability]
contributors: [gh:TrongKien125]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Phân bổ chi phí chung xuống shop (ACC11)

## Ý định

Chia chi phí chung của HO và chi nhánh xuống từng shop theo trọng số hạng, để mỗi shop có lãi lỗ sau khi gánh phần chi phí chung của mình; tổng 641 / 642 toàn công ty không đổi.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Nguồn chia = Nợ − Có 641 / 642 có khoản mục loại chi phí chung, theo đơn vị × tài khoản × khoản mục; chỉ bút toán đang ghi sổ, không lấy bút toán đảo và chính chứng từ phân bổ | `apps/api/src/phan-he/ke-toan/phan-bo-chi-phi.ts#chiPhiTheoDonVi` |
| R02 | Mỗi shop nhận = chi phí chung ÷ tổng trọng số các shop bên dưới × trọng số hạng (shop không có hạng mang trọng số 1); shop mở / đóng giữa kỳ: trọng số × số ngày hoạt động ÷ số ngày của kỳ | `apps/api/src/phan-he/ke-toan/phan-bo-tinh.ts#tinhPhanBo` |
| R03 | Làm tròn đến đồng theo từng tài khoản × khoản mục; phần chênh dồn vào shop trọng số lớn nhất, bằng nhau thì mã nhỏ nhất; tổng chia đúng bằng chi phí chung | `apps/api/src/phan-he/ke-toan/phan-bo-tinh.ts#chiaTheoTrongSo` |
| R04 | Đơn vị không còn shop nhận thì chia ở cấp trên gần nhất còn shop, kèm cảnh báo; chi phí ở chính shop, số dư âm, hoặc không có shop nào thì không chia và ghi lý do | `apps/api/src/phan-he/ke-toan/phan-bo-tinh.ts#tinhPhanBo` |
| R05 | Không chạy được khi kỳ chưa ghi sổ đủ khấu hao / phân bổ trả trước (ACC31) hoặc còn dòng chi phí chưa gắn đơn vị chưa được kế toán trưởng chấp nhận: thiếu khoản mục, khoản mục chưa phân loại, không khớp tài khoản, khoản mục trực tiếp ở đơn vị không phải cửa hàng, cửa hàng ngừng | `apps/api/src/phan-he/ke-toan/phan-bo-chi-phi.ts#chiPhiChuaGanDonVi` |
| R06 | Shop có chi phí nhận biến động so với kỳ trước vượt ngưỡng (mặc định 20%, 0 là tắt) phải có giải trình trước khi gửi duyệt | `apps/api/src/phan-he/ke-toan/phan-bo-tinh.ts#bienDongVuotNguong` |
| R07 | Người chạy không tự duyệt lần chạy của mình, trừ chủ sở hữu; chi phí chung đổi sau khi chạy thì không gửi duyệt, duyệt, ghi sổ được — phải chạy thử lại | `apps/api/src/phan-he/ke-toan/phan-bo-chi-phi.ts#duyet` |
| R08 | Ghi sổ: mỗi đơn vị nguồn một chứng từ, Nợ từng shop (chiều đơn vị chịu chi phí) / Có đơn vị nguồn, giữ tài khoản và khoản mục; muốn đổi thì huỷ lần chạy (đảo bút toán cùng kỳ) rồi chạy lại, không sửa tay số phân bổ | `apps/api/src/phan-he/ke-toan/phan-bo-chi-phi.ts#ghiSo` |

## Ghi công

- gh:TrongKien125 — làm ra luật trong hoanganh8389/open-ketoan#1888@55fcb80a59fbdc1f0570678e61935e210d12b180, hoanganh8389/open-ketoan#1905@83bbb40a23f1b38cca793b5ee679da0e1a8800fa, hoanganh8389/open-ketoan#1915@174205f74e11b3965fa9811ad97fefd3578f16d4, hoanganh8389/open-ketoan#1930@d64bb1c4105c53771a405efa7fa3c947c0090355

## Lịch sử

- 2026-12-18: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1888@55fcb80a59fbdc1f0570678e61935e210d12b180, hoanganh8389/open-ketoan#1905@83bbb40a23f1b38cca793b5ee679da0e1a8800fa, hoanganh8389/open-ketoan#1915@174205f74e11b3965fa9811ad97fefd3578f16d4, hoanganh8389/open-ketoan#1930@d64bb1c4105c53771a405efa7fa3c947c0090355; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `apps/api/src/phan-he/ke-toan/phan-bo-chi-phi.ts`
- `apps/api/src/phan-he/ke-toan/phan-bo-tinh.ts`
