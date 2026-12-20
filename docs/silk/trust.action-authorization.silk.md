---
silk: bizcity_silk_thread@1
kind: trust
property_refs: [SI-02]
id: trust.action-authorization
title: Action của open-ketoan thiếu quyền thì bị từ chối, không đổi dữ liệu
intent: Mọi action có quyền của open-ketoan từ chối người gọi thiếu quyền hoặc gọi qua trợ lý tới action không mở, và không để lại hiệu ứng.
keywords: [SI-02, phân quyền, quyền, từ chối, FORBIDDEN, trợ lý, authorization, permission, inherit]
version: 0.2.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 08ce6714f7f9c00a0401006b814df609d9685fb7
updated: 2026-12-20
origin: retrospective
spec: proposed
implementation: partial
verification: reported
acceptance: not-recorded
sharing: repo
derived_from: [hoanganh8389/open-silk:trust.authorization]
contributors: [gh:hoanganh8389]
neuralese:
  schema: open_neuralese@1
  asset_type: trust-silk
  concepts: [authorization, permission-check, least-privilege, inherited-invariant]
  aliases: [thiếu quyền vẫn làm được, trợ lý gọi lách quyền]
---

<!-- [2026-12-17 12:01 AM Johnny Chu - Chu Hoàng Anh] STAB-P3 — sợi trust của app kế thừa gốc lõi trust.authorization (CR2); pilot kỹ thuật, không phải sợi native -->
<!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — kiểm lại trên lõi 0.9.7; ghi rõ phạm vi chi nhánh nằm ngoài SI-02 và lỗ hổng K08 đang mở -->

# Silk — Action của open-ketoan thiếu quyền thì bị từ chối

## Ý định

open-ketoan kế thừa bất biến SI-02 của lõi: action không được cấp quyền thì bị từ chối và không có hiệu ứng. Bất biến được chạy trên chính các action app đăng ký, qua lõi ghim, với oracle và fixture của app.

## Quy tắc hiện hành

| ID | Quy tắc | Loại | Nguồn |
|---|---|---|---|
| R01 | Người gọi thiếu quyền khai báo của một action có quyền nhận FORBIDDEN, và CSDL không đổi | invariant | `apps/api/test/stab-inherit-si02.test.ts#rowCounts` |
| R02 | Gọi qua trợ lý tới action không mở cho MCP thì bị FORBIDDEN, kể cả khi đủ quyền | invariant | `apps/api/test/stab-inherit-si02.test.ts#hidden` |
| R03 | App được chặn chặt hơn lõi (tính năng tắt, chế độ Vận hành, chỉ người dùng, phạm vi cửa hàng), nhưng chỉ ở các action đã liệt kê kèm lý do | invariant | `apps/api/test/stab-inherit-si02.test.ts#APP_EXTRA_GATES` |
| R04 | Cổng của app chạy trên lõi ghim, và bỏ kiểm quyền trong lõi thì cổng phải đỏ | invariant | `tools/stab-inherit.mjs#fake-regression` |

## Phạm vi áp dụng

- Mọi action có quyền ≠ `public` mà open-ketoan đăng ký khi dựng app thử, trên đơn vị thử mới tạo, CSDL thử cách ly.
- Lõi: @bizcity/platform 0.9.7 (ghim trong package.json). Bản 0.1.0 của sợi đo trên 0.9.4.
- **Không** gồm phạm vi theo chi nhánh hay theo phía của bản ghi. SI-02 chỉ nói "có quyền hay không", không nói "quyền đó ở chi nhánh nào". Luật phạm vi nằm ở `inventory.stock-transfer` R07 và `cash.internal-transfer` R06. Sợi này xanh không chứng minh phạm vi chi nhánh đúng.

## Cảnh báo

- Danh sách cổng thêm của app đo trên đơn vị mới tạo. Bật tính năng thì action tương ứng phải chạy được: danh sách đổi theo cấu hình.
- Phạm vi chi nhánh của lệnh xác nhận nhận tiền đang hở khi bật công tắc chi nhánh (xem `cash.internal-transfer`, test `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts`). Cửa quyền SI-02 vẫn chạy đúng ở lệnh đó.
- Bằng chứng ở mức LOCAL_REPORTED, chưa ký. Dùng lại đã kiểm chứng (CR4) còn chờ thư viện ký kèm đồng ý (Q-SILK-3).

## Tests

- `apps/api/test/stab-inherit-si02.test.ts`: positive/control và systematic, seed qua `STAB_SEED`.
- `tools/stab-inherit.mjs --fake-regression`: ca âm (hồi quy lõi giả).

Chạy lại 20/12/2026 trên lõi 0.9.7 đã ghim, CSDL test mới: 2/2. Ca âm (bỏ kiểm quyền trong lõi): cổng bắt được, 1/2 đỏ, lõi trả về nguyên.

## Lịch sử

- 20/12/2026: 0.2.0, đo lại trên lõi 0.9.7, thêm phần ngoài phạm vi. Quy tắc R01–R04 không đổi.
- 17/12/2026: 0.1.0, bản đầu trên lõi 0.9.4.

## Nguồn

`docs/trust/STAB-INHERIT.md`
