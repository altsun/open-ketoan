# PHASE-028 · 50 — Scoreboard

<!-- [2026-12-19 07:33 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — tệp sinh (R-FLOW-11): node scripts/scoreboard-phase.mjs --write; không sửa tay -->
<!-- Tệp SINH TỰ ĐỘNG: node scripts/scoreboard-phase.mjs --phase PHASE-028 --write (R-FLOW-11). Không sửa tay: sửa scoreboard.json / checklist rồi chạy lại. -->

Điểm = 40% bước (checklist: ✅ = 1 · 🟡 = 0,5 · ☐ / ⛔ = 0 · ⏸ không tính) + 60% ca nghiệm thu (CHƯA CHẠY tính 0).

## Tổng quan

| Chỉ số | Giá trị |
|---|---|
| Điểm | **89 / 100** |
| Bước | 21 ✅ · 11 🟡 · 1 chưa / 33 |
| Ca nghiệm thu | 17 đạt · 1 đỏ · 0 chưa chạy / 18 |
| Lỗ đã chứng minh, chưa vá | BL-H4 |
| Ca nền hồi quy | không |
| Việc tiếp | S028-8 W3 đợt 2: khoá danh sách 17 route ghi thô (SC-AUTH-03), shadow `core/authz`, `requireScope()` — chữ chốt [A… |

## Bước (theo checklist)

| Việc | Nội dung | Trạng thái |
|---|---|---|
| S028-1 | W0: AS-IS audit có `file:line` ([10](10-AS-IS-AUDIT.md)) | ✅ |
| S028-2 | W0: Master plan, 10 quyết định D-AUTH-01..10 có phương án đề xuất ([00](00-MASTER-PLAN.md)) | ✅ |
| S028-3 | W0: ADR-0027 (Đề xuất) | ✅ |
| S028-4 | Chủ dự án duyệt D-AUTH-01..10 | ✅ |
| S028-5 | PR tài liệu W0 merge vào `main` (R-FLOW) | ✅ |
| S028-6 | W1: `user_role_assignments` (0073) , quyền hiệu lực = vai trò chính ∪ vai trò bổ sung, `ADMIN_ROLES`, actio… | ✅ |
| S028-7 | W2: ~~`module_grants`~~ vai trò của đơn vị (`tenant_roles`, `tenant_role_rules`, 0075) + lớp đọc `loadAuthz… | ✅ |
| S028-8 | W3 đợt 2: khoá danh sách 17 route ghi thô (SC-AUTH-03), shadow `core/authz`, `requireScope()` — chữ chốt [A… | 🟡 |
| S028-9 | W4: Role Editor UI — module `modules/phan-quyen/`, mã màn `HT12` (Q028-1 chốt), ma trận quyền × vai trò — c… | 🟡 |
| S028-10 | W5: đợt 1 — quyền theo chi nhánh ở cửa nạp + luồng mẫu chuyển kho hai chiều (chữ chốt [ADR-0027 Phụ lục A, … | 🟡 |
| S028-11 | W6: S-5..S-n vào pillar VII `tru-cot.json`, SC-AUTH-01..12 | ☐ |
| S028-12 | Vá F1: tạo / sửa người dùng phải có đủ quyền của vai trò đích và quyền hiện tại của người bị sửa; không tự … | ✅ |
| S028-13 | Vá F2: khoá API không mang quyền người tạo không có (`scopePermissions` ở `core/auth.ts`) | 🟡 |
| S028-14 | Vá F3 + F9: ký / huỷ chữ ký gác `documents:write`; 12 route nợ SC-API-3 khai bảo vệ, `/system/schema` không… | ✅ |
| S028-15 | Vá F4 (phần ký): ô kế toán trưởng / giám đốc và huỷ chữ ký người khác kiểm theo quyền (`periods:lock`, `pay… | 🟡 |
| S028-16 | Thu hồi có hiệu lực ngay ở mọi bản API: kiểm phiên không đệm (`checkSession`, một truy vấn khoá chính `user… | 🟡 |
| S028-17 | Vá F8: vé SSO dùng một lần; phiên mở từ vé sống `WP_SSO_TTL_HOURS` (mặc định 2) — chờ dòng Module POS · W1 … | 🟡 |
| S028-18 | Rút gọn bộ tính (K2, PR bộ tính riêng theo [ADR-0027](../../adr/ADR-0027-core-authorization-plugin-role-edi… | ✅ |
| S028-19 | Phạm vi **kho** ở lần gán và ở cửa nạp (D-AUTH-25, chữ chốt đề xuất [80 §3.3](80-DE-XUAT-SAU-W5.md)); `GET … | 🟡 |
| S028-20 | HT12 giao diện theo khuôn đã có (chỉ gọi API sẵn có): nút "Dùng mẫu" dựng vai trò Công việc từ thư viện TGS… | 🟡 |
| S028-21 | SC-AUTH-11 phần "quyền mồ côi" ([70](70-CONFORMANCE-SECURITY.md), AUTHZ-16): quyền khai trong manifest phải… | ✅ |
| S028-22 | Quyền theo loại chứng từ (D-AUTH-19) + quyền kéo theo (D-AUTH-24): sổ đăng ký `registerDocumentType`, 5 phâ… | 🟡 |
| S028-23 | HT12 màn "Sửa vai trò" dạng bảng chức năng × thao tác (Xem / Thêm–sửa / Huỷ / Xuất Excel / Khác), thẻ Danh … | 🟡 |
| S028-24 | P0 phân quyền chuỗi ([82 §4](82-B-LITE-CHUOI-PHAN-QUYEN.md)): sáu ca H0–H5 KHO01 phạm vi theo phía vào `app… | ✅ |
| S028-25 | P1 phân quyền chuỗi ([82 §4](82-B-LITE-CHUOI-PHAN-QUYEN.md)): mọi lệnh `/api/v1/kho/transfers/:id…` đăng ký… | ✅ |
| S028-26 | Lệnh `return` (PHASE-048 W4a) theo phía bên nhận: thêm vào `LENH_BEN_NHAN`, ca H8 trong `kho01-pham-vi-theo… | ✅ |
| S028-27 | P3 phân quyền chuỗi, phương án A ([82 §5](82-B-LITE-CHUOI-PHAN-QUYEN.md)): 4 quyền KHO01 mới (`duyet-xuat`,… | ✅ |
| S028-28 | Lệnh `settle` (PHASE-048 W4b) theo phía bên nhận: thêm vào `LENH_BEN_NHAN`, ca H9 trong `kho01-pham-vi-theo… | ✅ |
| S028-29 | Đọc phiếu KHO01 theo mã: làm việc ở một trong hai phía (xuất, nhận) là đọc được ([82 §4](82-B-LITE-CHUOI-PH… | ✅ |
| S028-30 | Δ5: phiếu chuyển kho giữ mã người ổn định `created_actor`, `edited_actor`, `shipped_actor` (0261, [82 §3](8… | ✅ |
| S028-31 | Đăng ký chi nhánh của bản ghi (`dangKyChiNhanhBanGhi`) cho các lệnh theo mã còn lại của Quỹ, Kế toán, Mua hàng | ✅ |
| S028-32 | Đăng ký chi nhánh của bản ghi (`dangKyChiNhanhBanGhi`) cho lệnh theo mã của Tài sản, Chứng từ nguồn, Tài kh… | ✅ |
| S028-33 | Tệp đính kèm: lệnh gắn tệp và xem danh sách theo `docRef` tính theo chi nhánh của chứng từ; bên nhận phiếu … | ✅ |

## Ca nghiệm thu

| Ca | Nội dung | Nhóm | Việc | Kết quả | Bằng chứng | Lúc chạy |
|---|---|---|---|---|---|---|
| BL-H0 | Thủ kho chỉ ở SD lập phiếu xuất từ PT bị chặn | an-toan | S028-24 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-DC1 | Thủ kho bên xuất duyệt xuất phiếu nháp ở chi nhánh mình | nen | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H1 | Bên nhận duyệt xuất phiếu của bên xuất bị chặn (ship) | an-toan | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H2a | Bên nhận từ chối được (reject) | nghiep-vu | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H2b | Bên xuất từ chối thay bên nhận bị chặn | an-toan | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H3 | Bên xuất nhận hàng thay bên nhận bị chặn (receive) | an-toan | S028-24 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H4 | Người lập phiếu không tự duyệt xuất (SoD, chờ P4) | an-toan | — | **ĐỎ** | kho01-2026-12-20.json: 1 test (it.fails: lỗ còn) | 2026-12-20 12:43 AM |
| BL-H5 | Bên nhận mở / duyệt điều chỉnh phiếu xuất bị chặn | an-toan | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H6 | Bên xuất xác nhận điều chỉnh thay bên nhận bị chặn | an-toan | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H7 | Bên nhận sửa hoá đơn điện tử / huỷ điều chỉnh của bên xuất bị chặn | an-toan | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H8 | Bên nhận lập phiếu trả được, bên xuất lập thay bị chặn (return) | an-toan | S028-26 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H9 | Bên nhận lập biên bản chênh lệch được, bên xuất lập thay bị chặn (settle) | an-toan | S028-28 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-H10 | Bên nhận và bên xuất đều mở được phiếu theo mã, chi nhánh thứ ba bị chặn | nghiep-vu | S028-29 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| BL-DC2 | Bên xuất ghi hoá đơn điện tử, mở / huỷ / duyệt điều chỉnh phiếu của mình | nen | S028-25 | ĐẠT | kho01-2026-12-20.json: 1 test | 2026-12-20 12:43 AM |
| P3-1 | Vai trò mặc định: quyền trước / sau bằng nhau, trừ staff thêm duyệt xuất | nen | S028-27 | ĐẠT | kho01-2026-12-19d.json: 1 test | 2026-12-19 11:21 PM |
| P3-2 | Migration chép Cho và Cấm: Cho Sửa vẫn duyệt xuất, Cấm Sửa vẫn không | an-toan | S028-27 | ĐẠT | kho01-2026-12-19d.json: 1 test | 2026-12-19 11:21 PM |
| P3-3 | Bỏ duyệt xuất của kế toán: sửa nháp được, cả ba cửa duyệt xuất đều 403 | an-toan | S028-27 | ĐẠT | kho01-2026-12-19d.json: 1 test | 2026-12-19 11:21 PM |
| P3-4 | Cửa hàng chỉ có Từ chối + Nhận: từ chối được, huỷ phiếu 403 | nghiep-vu | S028-27 | ĐẠT | kho01-2026-12-19d.json: 1 test | 2026-12-19 11:21 PM |

## Lịch sử

| Lúc sinh | Test chạy lúc | Điểm | Ca đạt / đỏ / chưa |
|---|---|---|---|
| 2026-12-19 09:03 PM | 2026-12-19 07:36 PM | 82 | 11 / 1 / 0 |
| 2026-12-19 09:18 PM | 2026-12-19 09:07 PM | 84 | 12 / 1 / 0 |
| 2026-12-20 12:06 AM | 2026-12-19 11:21 PM | 85 | 16 / 1 / 0 |
| 2026-12-20 08:57 AM | 2026-12-20 12:43 AM | 87 | 17 / 1 / 0 |
| 2026-12-20 11:58 AM | 2026-12-20 12:43 AM | 88 | 17 / 1 / 0 |
| 2026-12-20 12:10 PM | 2026-12-20 12:43 AM | 87 | 17 / 1 / 0 |
| 2026-12-20 12:50 PM | 2026-12-20 12:43 AM | 88 | 17 / 1 / 0 |
| 2026-12-20 01:02 PM | 2026-12-20 12:43 AM | 87 | 17 / 1 / 0 |
| 2026-12-20 02:38 PM | 2026-12-20 12:43 AM | 88 | 17 / 1 / 0 |
| 2026-12-20 03:20 PM | 2026-12-20 12:43 AM | 89 | 17 / 1 / 0 |
