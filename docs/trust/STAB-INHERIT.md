# Kế thừa bất biến lõi — STAB-P3 INHERIT

<!-- [2026-12-17 12:01 AM Johnny Chu - Chu Hoàng Anh] STAB-P3 — open-ketoan là app thật đầu tiên chạy bất biến lõi trên cấu hình của mình, lõi ghim -->

open-ketoan chạy bất biến **SI-02** của lõi trên chính các action mà app đăng ký, qua lõi ghim trong `package.json`. SI-02 phát biểu: "action không được cấp quyền bị từ chối và không có hiệu ứng". Trust Silk gốc của bất biến này là `hoanganh8389/open-silk:trust.authorization` (catalog [stability-properties.json](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/stability-properties.json) của open-silk).

App không chép test của lõi: bất biến là của lõi, còn oracle và fixture là của app.

| Phần | Ở đâu |
|---|---|
| Test kế thừa | `apps/api/test/stab-inherit-si02.test.ts` |
| Cổng của app (lõi ghim + hồi quy giả) | `tools/stab-inherit.mjs` |
| Sợi trust của app (`derived_from` gốc lõi) | `docs/silk/trust.action-authorization.silk.md` |

## Oracle

Oracle do app nắm, độc lập với mã lõi:

- **deny**: mọi action có quyền. Người gọi mang tập quyền sinh từ seed nhưng thiếu quyền khai báo của action, và phải nhận `FORBIDDEN`. Lõi kiểm quyền trước khi đọc input, nên phép thử dùng input rỗng và không chạm handler.
- **via**: người gọi đủ mọi quyền nhưng gọi qua trợ lý tới action không mở cho MCP, và phải nhận `FORBIDDEN`.
- **effect**: tổng số dòng của mọi bảng trong CSDL thử không đổi qua cả đợt.
- **control**: action đọc được cấp đúng quyền thì không bị `FORBIDDEN`. Ngoại lệ là các cổng thêm của app, ghi kèm lý do trong `APP_EXTRA_GATES`: tính năng đang tắt, chế độ Vận hành, chỉ người dùng, phạm vi cửa hàng. App chặn chặt hơn lõi vẫn đúng SI-02. Action nào bị chặn ngoài danh sách đó thì test đỏ.

## Chạy

CSDL thử phải cách ly, tên chứa `test`:

```bash
DATABASE_URL=postgres://…/ketoan_<tên>_test node tools/stab-inherit.mjs                    # cổng: ghi lượt vào .bizcity/evidence
DATABASE_URL=postgres://…/ketoan_<tên>_test node tools/stab-inherit.mjs --fake-regression  # bỏ kiểm quyền TẠM trong lõi đã cài ⇒ cổng phải đỏ
```

`--fake-regression` vá `node_modules/@bizcity/platform/dist/core/actions.js` rồi trả về nguyên bản và kiểm lại băm. Chỉ dùng trên máy và CSDL thử. Không chạy trên sản xuất.

## Kết quả (2026-12-16, lõi `@bizcity/platform@0.9.4`, artifact `dist/core/actions.js` sha256 `49c56c18abdf9e47…`)

| Lượt | Kết quả |
|---|---|
| `20261216T165414129Z-a5eb259d1d5b9b2f` | cổng PASS (2/2 ca), seed 20261216 |
| `20261216T165444733Z-4c1d9b08076b94ae` | hồi quy giả: cổng FAIL đúng lý do (ca deny có phản ví dụ `accounting.balance.get`); lõi trả về nguyên |

Test đạt ở seed 20261216, 7 và 99. Bằng chứng ở mức LOCAL_REPORTED, trong sổ cục bộ, không ký. CI của kho đang khoá nên không có lượt CI.

## Mức dùng lại (CR1–CR4)

| Mức | Trạng thái |
|---|---|
| CR1 Discovery | `silk find` tìm thấy gốc `trust.authorization` ở open-silk |
| CR2 Inheritance | sợi của app khai `derived_from` gốc. Đây là dùng lại về cấu trúc, chưa phải kiểm chứng |
| CR3 Execution | hai lượt ở trên, chạy trên lõi ghim và CSDL thử riêng |
| CR4 Verified reuse | **BLOCKED**: cần thư viện đã ký kèm đồng ý chia sẻ (Q-SILK-3) cho gốc trust và cho sợi này, cùng review của chủ |

Đây là pilot kỹ thuật của chủ và agent. Nó không phải bằng chứng của contributor native.
