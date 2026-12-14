---
silk: bizcity_silk_thread@1
id: inventory.fefo-picking
title: Chọn lô hết hạn trước (FEFO)
intent: Ưu tiên xuất lô hết hạn sớm trước.
keywords: [FEFO, hạn dùng, cận date, xuất lô, expiry]
version: 0.1.1
language: vi
repo: hoanganh8389/open-ketoan
commit: c35dc26c87e333c37efbfa86e7e1d707cfd52567
updated: 2026-12-13
origin: retrospective
spec: mixed
implementation: partial
verification: none
acceptance: not-recorded
sharing: library
consent_ref: [docs/silk/CONSENT.md]
related: [inventory.fifo-picking]
---

<!-- [2026-12-13 05:05 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — Silk nháp trích từ tài liệu và mã hiện hữu (Golden Case 1); chưa được người nghiệp vụ duyệt. -->
<!-- [2026-12-13 07:44 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — ghim lại: engine.ts chỉ thêm trường phân bổ chi phí, không đổi việc chọn lô -->
<!-- [2026-12-13 10:01 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — chia sẻ vào Open Library theo docs/silk/CONSENT.md -->

# Silk — Chọn lô hết hạn trước (FEFO)

> Bản nháp. Trạng thái lấy theo tài liệu tại commit ghim; đợt trích này không chạy lại test.

## Ý định

Thứ tự FEFO đã chạy. **Cảnh báo: lô đã hết hạn chưa bị loại khỏi việc tự chọn.** Chế độ ép buộc và chính sách chưa có.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Tự chọn: hạn sớm nhất trước, cùng hạn thì nhập trước | `docs/nghiep-vu/16-lo-hang.md` · `packages/kernel/src/modules/inventory/lot.service.ts#availableLots` |
| R02 | Lô ghi trên dòng được ưu tiên hơn thứ tự tự chọn | `packages/kernel/src/modules/inventory/lot.service.ts#allocateLots` |
| R03 | Cảnh báo khi trả nhà cung cấp / xuất quà chọn lô hạn muộn hơn | `modules/mua-hang/domain/src/engine.ts#fefoCheck` |
| R04 | Khuyến mại hàng cận hạn chỉ giảm phần lấy từ lô cận hạn (đợt trích này chưa mở mã) | `docs/nghiem-thu/ban-hang/NT-BH-064-khuyen-mai-theo-lo-han-dung.md` |
| R05 | Loại lô hết hạn / cách ly, ngưỡng cận hạn 30 ngày — chưa có mã | `docs/phases/PHASE-032-INVENTORY-ENGINE-GIA-VON-KHO/30-FIFO-FEFO-VAN-HANH-KHO.md` |

## Test

`apps/api/test/lo-hang.test.ts` · `apps/api/test/mua-hang-loi-30-10.test.ts`

## Nghiệm thu

NT-BH-064 "Đã chốt"; `docs/nghiem-thu/ban-hang/NT-BH-115-han-dung-cho-bot.md` "Đang làm". Không thấy phiếu cho riêng việc chọn lô FEFO.

## Dùng lại

Với ngành hạn dùng (dược, thực phẩm) phải thêm việc loại lô hết hạn trước khi coi là đạt.

## Ghi công

Theo tài liệu: Thủy (engine lô); Võ Hoàng (NT-BH-064, 115).

## Nguồn

`docs/nghiep-vu/16-lo-hang.md`
