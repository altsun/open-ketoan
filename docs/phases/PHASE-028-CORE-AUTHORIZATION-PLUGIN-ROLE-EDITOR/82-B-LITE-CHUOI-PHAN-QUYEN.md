# PHASE-028 · 82 — Phân quyền chuỗi: chốt B-lite, P0 + P1 vá phạm vi KHO01
<!-- [2026-12-19 03:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-24/25: ghi chốt B-lite của chủ (18/12) vào main theo R-FLOW-7; chữ chốt P0 + P1 -->

> **Trạng thái:** chủ dự án duyệt **B-lite** ngày 2026-12-18. Tài liệu này là chữ chốt trên `main` (R-FLOW-7). Bản khảo sát đầy đủ (audit, nghiên cứu, 16 mockup, phản biện ba phương án, 28 ca nghiệm thu) nằm ngoài repo và chỉ là bản làm việc. Bản đó khác tài liệu này thì tài liệu này thắng.
> **Việc:** S028-24 (P0), S028-25 (P1). Các pha sau chưa có mã việc. Mỗi pha thêm mã khi giữ chỗ.

## 1. Vấn đề

Bộ tính quyền của lõi (`bizcity_authorization@1`: `authorize`, `explain`, `scopeOf`, `authorizeScoped`, shadow) tính đúng trên tài nguyên. KHO01 thì đi đường riêng: hook `apps/api/src/modules/access/quyen-chi-nhanh.ts` tìm **chi nhánh của yêu cầu** theo thứ tự bản ghi → thân → header `X-Chi-Nhanh`. Bản ghi chỉ được tra cho lệnh đã đăng ký bằng `dangKyChiNhanhBanGhi`.

Ngày 2026-12-18 có 6 test thăm dò chạy trên dữ liệu giả: công tắc `bizcity.authz.branch_scope` bật, kho tổng PT và cửa hàng SD, mỗi thủ kho chỉ có quyền ở chi nhánh của mình. Bốn test đỏ:

| Ca | Thao tác | Kết quả đo | Phải là |
|---|---|---|---|
| H0 | Lan (chỉ SD) lập phiếu xuất từ PT | 403 | 403 (đối chứng, đúng) |
| **H1** | Lan + header `X-Chi-Nhanh: SD` duyệt xuất (`ship`) phiếu nháp xuất từ PT | **200**, trừ tồn PT | 403 |
| **H2b** | Bình (chỉ PT) từ chối (`reject`) thay bên nhận | **200** | 403 |
| H2a | Lan (bên nhận SD) từ chối | 403 | được |
| H3 | Bình nhận (`receive`) thay ở SD | 403 | 403 (đúng) |
| **H4** | Bình lập nháp rồi tự duyệt xuất | **200** | bị chặn (SoD) |
| **H5** | Lan + header SD mở và duyệt điều chỉnh (`adjust`, `adjust-approve`) phiếu xuất ở PT | **200** | 403 |

Nguyên nhân H1, H2, H5:
- Bảy lệnh theo mã (`ship`, `split-z`, `adjust`, `adjust-confirm`, `adjust-approve`, `adjust-cancel`, `einvoice`) không đăng ký chi nhánh của bản ghi. Vì vậy chúng lấy chi nhánh từ header.
- `reject` lại đăng ký **chi nhánh xuất**, trong khi đây là việc của bên nhận.

Nguyên nhân H4: chưa có tách nhiệm (SoD), và `created_by` lưu tên hiển thị chứ không lưu mã người.

## 2. Lựa chọn (chủ duyệt 2026-12-18)

| | Nội dung | Ca nghiệm thu đạt được | Chọn |
|---|---|---|---|
| A | KHO01 đi bộ tính của lõi theo tài nguyên; 9 quyền theo action; SoD | 25 / 28 | phần nền của B-lite |
| **B-lite** | A + việc giao tới **chỗ ngồi** (vai trò @ phạm vi, không thêm bảng), uỷ quyền theo giờ, leo thang theo cây | 28 / 28 | **chọn** |
| B đầy đủ | B-lite + đội nhóm, quyền xem theo thời điểm | 28 / 28 | không, quá tầm |
| C | thêm bảng vị trí (position) làm đơn vị giao việc | 28 / 28 | **bỏ** |

Ba ca A không đạt: việc tới chỗ ngồi, chuyển việc tồn khi đổi người, leo thang.

**Điều kiện mở lại C:** pilot P5 đo tỉ lệ việc rơi vào chỗ ngồi có từ 2 người trở lên cùng ca. Tỉ lệ trên 20% thì mới cân nhắc bảng vị trí.

**Hình dạng B-lite** (không thêm module, không thêm bảng):

| Mã | Thay đổi | Repo | Cần |
|---|---|---|---|
| Δ1 | `valid_until` (giờ phút) cho lần gán vai trò: uỷ quyền theo giờ | open-silk | ADR |
| Δ2 | mở `conditions` của luật, khoá điều kiện `sod` | open-silk | ADR |
| Δ3 | action runtime ghi bằng chứng thẩm quyền vào `audit_logs.after.authz` | open-silk | ADR |
| Δ4 | `entity_tasks` giao tới chỗ ngồi (vai trò @ phạm vi) + `due_at` | open-silk | ADR |
| Δ5 | cột `*_actor` (mã người ổn định) trên `stock_transfer_docs` | open-ketoan | migration ở P4 |

## 3. Lộ trình

| Pha | Mục tiêu | Repo | Nghiệm thu |
|---|---|---|---|
| **P0** | giữ hiện trạng bằng test đỏ trong CI | open-ketoan | 6 ca H0–H5 có trong `apps/api/test/` |
| **P1** | hết vượt phạm vi KHO01 | open-ketoan | H1, H2, H5 đạt; không test cũ nào đỏ |
| P2 | tách đơn vị hạch toán khỏi phạm vi giá vốn | open-ketoan | theo PHASE-048 |
| P3 | 9 quyền KHO01 theo action, `impliedBy` từ quyền cũ, bảng trước / sau | open-ketoan | không ai mất quyền ngoài dự kiến |
| P4 | SoD, hiệu lực giờ phút, KHO01 đi `authorizeScoped`, shadow 7 ngày | open-silk (Δ1, Δ2) + open-ketoan (Δ5) | H4 đạt; shadow `only_engine = 0` |
| P5 | việc tới chỗ ngồi, chuyển việc tồn, leo thang | open-silk (Δ4) + open-ketoan | đo tỉ lệ chỗ ngồi ≥ 2 người cùng ca |
| P6 | KHO01 sang `stock-transfer.workflow.yaml` | open-ketoan | test KHO01 hiện có vẫn đạt |
| P7 | bằng chứng thẩm quyền ở sổ, nút "Vì sao" | open-silk (Δ3) + open-ketoan | — |
| P8 | đồng bộ quyền HO → site, đo tải 500 site / 10 cấp / 20.000 người | open-silk benchmarks | công bố số kèm cấu hình |

Mỗi pha có scoreboard khi luật scoreboard của phase (PR #2029) vào `main`.

## 4. Chữ chốt P0 + P1

**P0 (S028-24).** Thêm `apps/api/test/kho01-pham-vi-theo-phia.test.ts` gồm sáu ca H0–H5 ở §1, dữ liệu giả, công tắc phạm vi bật.
- Ca đang sai viết bằng `it.fails` kèm ghi chú lỗ, nên CI xanh mà vẫn giữ bằng chứng.
- Khi lỗ được vá, `it.fails` tự đỏ và buộc người vá đổi sang `it`.
- H4 giữ `it.fails` tới P4.

**P1 (S028-25).** Mỗi lệnh `/api/v1/kho/transfers/:id…` tính phạm vi theo **phía của bản ghi**, đọc ở máy chủ:

| Lệnh | Phía |
|---|---|
| `GET /:id`, `PUT /:id`, `cancel`, `ship`, `split-z`, `adjust`, `adjust-approve`, `adjust-cancel`, `einvoice` | nguồn (`from_branch_code`) |
| `receive`, `unreceive`, `reject`, `adjust-confirm`, `return` | đích (`to_branch_code`) |

- Header `X-Chi-Nhanh` không bao giờ quyết định phạm vi của lệnh theo mã. Đây đã là luật của hook (bản ghi đứng trước header); P1 chỉ đăng ký đủ lệnh.
- `adjust-approve` gác theo nguồn ở P1. Thiết kế đích là "đơn vị hạch toán của nguồn" và chuyển sang ở P2–P4.
- Khi P1 merge, ba ca H1, H2b, H5 đổi từ `it.fails` sang `it`. H2a (bên nhận từ chối được) cũng đổi sang `it`.

**S028-26 · lệnh mới của bên nhận** <!-- [2026-12-19 05:36 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-26: return (PHASE-048 W4a) theo đích; luật cho lệnh mới dưới /:id -->

- `POST /:id/return` (PHASE-048 W4a, #2050) lập phiếu trả nháp cho hàng **đã nằm ở kho nhận**, nên gác theo **đích**. #2050 và #2051 merge cùng ngày; theo luật mặc định của P1 (lệnh mới theo nguồn), `return` đang gác theo chi nhánh xuất: bên nhận bị 403, bên xuất lập được phiếu trả cho hàng ở kho người khác. S028-26 thêm `return` vào danh sách lệnh bên nhận.
- `POST /:id/settle` (PHASE-048 · 17 §2.4, đề xuất, chưa có mã): biên bản chênh lệch do bên nhận lập ⇒ cũng thêm vào danh sách lệnh bên nhận **trong PR thêm route đó**.
- **Luật cho lệnh mới dưới `/api/v1/kho/transfers/:id/…`:** người thêm lệnh tự quyết phía. Lệnh của bên nhận phải thêm vào `LENH_BEN_NHAN` ở `apps/api/src/modules/access/quyen-chi-nhanh.ts` cùng PR, kèm một ca trong `apps/api/test/kho01-pham-vi-theo-phia.test.ts`. Không thêm thì lệnh gác theo nguồn (an toàn với bên xuất, nhưng bên nhận bị chặn).

**Ngoài P1, ghi để không quên:**
- `GET /:id` chỉ gác theo nguồn, nên thủ kho bên nhận không mở được phiếu theo mã, chỉ thấy phiếu ở danh sách. Muốn cho cả hai phía đọc thì hook phải nhận luật "một trong các chi nhánh", là việc của P4 khi KHO01 đi `authorizeScoped`.
- Ma trận trường logic → cột thật (Document Framework) thuộc PHASE-048, không làm ở đây.

**Kiểm bằng:** `npx vitest run apps/api/test/kho01-pham-vi-theo-phia.test.ts` và các test KHO01 hiện có (`phieu-chuyen-kho`, `phan-quyen-chi-nhanh`, `phan-quyen-pham-vi-chi-nhanh`, `nt-bh-107-duyet-de-nghi-shop-nhan`, `nt-kho-014-tra-phan-nhan-thieu`).
