# PHASE-048 · 08 — Phân quyền và phạm vi dữ liệu
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — tenant / site / chi nhánh; quyền đọc từng nút -->

## 1. Ba tầng phạm vi

| Tầng | Là gì | Cô lập bằng |
|---|---|---|
| Site | một database (ADR-0036); một chuỗi | database + vai PostgreSQL riêng |
| Sổ (`tenant_id`) | một đơn vị kế toán / pháp nhân (ADR-0039) | RLS `bizcity.tenant_id` |
| Chi nhánh / phân kho | nút `branches`, `warehouses` | UAR `scope_type` branch / warehouse / org_unit; công tắc `bizcity.authz.branch_scope` |

Không có khoá ngoại giữa hai site. Liên kết giữa hai site đi qua đối tác, cửa nạp và tham chiếu ngoài trong `meta`.

## 2. Quyền đọc trên đường truy vết

| Nút | Quyền |
|---|---|
| chứng từ trong sổ | `documents:read` cộng quyền module (0167) |
| lượng chuyển kho | `kho:chuyen-kho-xem` |
| giá trị, bút toán | `ledger:read`; giá vốn: `ke-toan:gia-von-xem` |
| đối soát (hàm W1) | API gọi hàm kiểm hai quyền trên. Thiếu quyền giá trị thì bỏ cột giá trị **ở cả dòng tổng và tệp xuất** |

Hai hàm W1 là `SECURITY INVOKER`, nên RLS áp như truy vấn thường. Che trường (`maskFields`) là việc của lõi quyền (PHASE-028 80 §6), chưa làm ở đây.
