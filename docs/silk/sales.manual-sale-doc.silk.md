---
silk: bizcity_silk_thread@1
id: sales.manual-sale-doc
title: Phiếu bán nhập tay BH10: nhân viên bán, người mua, ship thu hộ, phát hành hoá đơn (NT-BH-130)
intent: BH10 làm đủ nghiệp vụ như máy bán: nhân viên bán, người mua đủ luật hoá đơn, tiền ship giữ hộ 33888, phát hành hoá đơn điện tử và khoá huỷ / điều chỉnh khi đã phát hành.
keywords: [BH10, phiếu bán, nhân viên bán, người mua, MST, ship thu hộ, 33888, hoá đơn điện tử, phát hành, giảm tay]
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
related: [sales.no-invoice-lines]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Phiếu bán nhập tay BH10: nhân viên bán, người mua, ship thu hộ, phát hành hoá đơn (NT-BH-130)

## Ý định

BH10 làm đủ nghiệp vụ như máy bán: nhân viên bán, người mua đủ luật hoá đơn, tiền ship giữ hộ 33888, phát hành hoá đơn điện tử và khoá huỷ / điều chỉnh khi đã phát hành.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Không chọn nhân viên bán thì lấy người lập phiếu; khoá API / AI không phải nhân viên bán; tới lúc duyệt vẫn trống thì lấy người duyệt; nhân viên bán gửi theo sổ | `modules/phieu-ban/api/service.ts#nhanVienMacDinh` |
| R02 | Lý do giảm tay chỉ giữ ở dòng bán không có chương trình (không phải quà), vào sổ thành ghi chú dòng 'Giảm tay: …' | `modules/phieu-ban/api/domain/doc.ts#computeDoc` |
| R03 | Người mua khi phát hành: MST / số định danh 10, 12, 13 số hoặc 10-3; có mã thì phải có tên người mua hoặc công ty (không là 'Khách lẻ') và địa chỉ; mã 12 số phải có email; email đã gõ phải đúng định dạng | `modules/phieu-ban/api/domain/nguoi-mua.ts#nguoiMuaProblem` |
| R04 | Ship thu hộ không phải doanh thu, không lên hoá đơn, không vào tổng phiếu; duyệt thì lập phiếu thu (Nợ 111/112 / Có 131) và phiếu kế toán POS-SHIP-THU-HO (Nợ 1311 / Có 33888); sổ từ chối không chặn duyệt; huỷ phiếu bán thì huỷ cả hai | `modules/phieu-ban/api/ship-thu-ho.ts#nopShipThuHo` |
| R05 | Chỉ phát hành hoá đơn điện tử khi phiếu bán đã ghi sổ, chưa huỷ, không phải phiếu Z, chưa phát hành / đang phát hành, chưa có số hoá đơn nhập ngoài, có ít nhất một dòng Xuất VAT và người mua hợp lệ | `modules/phieu-ban/api/hoa-don.ts#lyDoChuaPhatHanh` |
| R06 | Kết quả phát hành chỉ nhận cho đúng phiên bản sổ đã yêu cầu; thành công ghi số hoá đơn vào phiếu và khoá Xuất VAT; lỗi thì phát hành lại được; báo lặp trả trạng thái hiện tại | `modules/phieu-ban/api/hoa-don.ts#ghiKetQuaPhatHanh` |
| R07 | Đang phát hành hoặc đã phát hành hoá đơn thì không huỷ, không điều chỉnh phiếu; sửa qua hoá đơn điều chỉnh / thay thế | `modules/phieu-ban/api/hoa-don.ts#chanHoaDon` |

## Mâu thuẫn chưa giải

<!-- [2026-12-19 03:31 PM Johnny Chu - Chu Hoàng Anh] SCG-7 — (open-silk PHASE-009 UIU-05c) phiếu nói bắt buộc, API chưa kiểm -->
- `docs/nghiem-thu/ban-hang/NT-BH-130-bh10-day-du.md` nói lý do giảm tay là bắt buộc; API chỉ giữ lý do, chưa chặn khi thiếu (R02).
- Cầu nối website chưa bỏ các dòng BH10 bỏ tích Xuất VAT mà không tách phiếu Z (phiếu NT-BH-130 ghi việc mở).

## Ghi công

- gh:H-Joyy — làm ra luật trong hoanganh8389/open-ketoan#1947@92d3d9c4b24aa1515835426ac5fd0f5a1c3aca97, hoanganh8389/open-ketoan#1988@739065b069be8fa86c6ac347fc38e4bbb176ecd5

## Lịch sử

- 2026-12-19: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1947@92d3d9c4b24aa1515835426ac5fd0f5a1c3aca97, hoanganh8389/open-ketoan#1988@739065b069be8fa86c6ac347fc38e4bbb176ecd5; không tính là bằng chứng native (UIU-05b).

## Nguồn

- `modules/phieu-ban/api/service.ts`
- `modules/phieu-ban/api/domain/doc.ts`
- `modules/phieu-ban/api/domain/nguoi-mua.ts`
- `modules/phieu-ban/api/ship-thu-ho.ts`
- `modules/phieu-ban/api/hoa-don.ts`
