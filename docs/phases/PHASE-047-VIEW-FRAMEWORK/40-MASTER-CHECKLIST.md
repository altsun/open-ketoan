# PHASE-047 · 40 — Checklist
<!-- [2026-12-14 11:21 AM Johnny Chu - Chu Hoàng Anh] PHASE-047 — chỉ đạo: mở phase View Framework, P0 kiểm toán + bảng điểm + VFER; Võ Hoàng soạn (R-SIG-7) -->
<!-- [2026-12-14 11:15 AM Võ Hoàng] PHASE-047 — W0: việc S047-*, câu hỏi Q047-*, nhật ký (đóng góp) -->

Ký hiệu: ☐ chưa · 🟡 đang · ✅ xong · ⛔ chờ người ngoài nhóm / phụ thuộc repo khác.

## Việc

| ID | Việc | Phase VF | Ưu tiên | Code? | Trạng thái |
|---|---|---|---|---|---|
| S047-1 | W0 + P0: README, kiểm toán nguồn, đối chiếu v0.9, bảng điểm gốc, VFER, ma trận Mua / Bán, nhìn lại; công cụ đo chỉ báo `scripts/view-framework/do-view-framework.mjs` + 4 test | P0 | P0 | công cụ đo | ✅ 2026-12-14: #1685 vào `main` (9809a64c), giữ chỗ #1683 |
| S047-2 | Gửi VFER-001…008 sang open-silk (issue / PR nhãn `rut-len-loi`), đúng mẫu [50 §2](50-VFER.md); mỗi VFER một dòng giữ chỗ ở `open-silk/docs/phases/CLAIMS.md` khi có mã | P1 | P1 | — | ✅ 2026-12-14: gửi đủ 8 VFER — open-silk #699 (002), #700 (001), #701 (007), #702 (003), #703 (004), #704 (005), #705 (006), #706 (008); theo dõi phản hồi của lõi |
| S047-3 | Đối chiếu từng thành phần lõi đã ghim (0.8.0) với tiêu chí "xong" của v0.9 §16.2: test có ca nào, a11y, ví dụ; chốt mục UNKNOWN (chọn nhiều dòng của `data-grid`) | P1 | P1 | không | ☐ |
| S047-4 | Mua hàng thành mẫu ([60 §1](60-TUAN-THU-MUA-BAN.md)): MH01 + phiếu mua sang thành phần chung, giữ hành vi | P6 | P1 | có | 🟡 lát 1 ✅ 2026-12-14 (#1710): MH01 hết bảng thô (2 bảng xem nhanh → `BangNho`, giữ tổng của chứng từ); phiếu mua 22 → 19 (phân bổ, bỏ ghi sổ, điều chỉnh → `BangNho`). Còn: bảng hạch toán / bút toán (rowSpan), lưới dòng và bảng có ô nhập — chờ VFER-005 (open-silk #704); khung cửa sổ `role="dialog"` dòng ~1626 — chờ 9f (`WindowDock`) / VFER-007 |
| S047-5 | Bán hàng: thay 8 `<table>` thô ở `phieu-ban` + `bieu-do/the.tsx`; ma trận chi tiết từng nút / hộp thoại; báo cáo tuân thủ 100 % sau 9b…9g | P7 | P1 | có | ✅ 2026-12-14: #1697 vào `main` — 5 bảng → DataGrid, lưới dòng soạn đơn ghi ngoại lệ (VFER-005); `phieu-ban` hết nợ `table` (823 → 820) |
| S047-6 | Chạy test web: script `test` cho `apps/web` (vitest đã có trong repo), đưa 6 tệp test hiện có vào lượt chạy; đề xuất cách đo ảnh / a11y | P2 | P2 | có | ⛔ `apps/web/package.json` thuộc S046-17 — giữ chỗ sau khi nhả |
| S047-7 | Đợt 2 — bộ khung chung: một cửa `@/components/khung` (13 tệp, gồm khung kiennt `BangNho`, `BangO`, `TheDem`, `BangDong`); danh mục [80](80-BO-KHUNG-CHUNG.md); `Drawer` @deprecated (màn mới dùng `NganTruot`); câu báo SC-UI-4 chỉ thành phần thay thế. **Không gộp mã** `Drawer`↔`NganTruot` (hành vi bấm nền khác có chủ ý), `Field` của `FormBlocks`↔`ui` (khác nghĩa: chỉ đọc / nhập), hai `NutMenu` (khác API) — ghi ở danh mục để màn mới chọn đúng | P1 | P2 | có | ✅ 2026-12-14: #1707 vào `main` |
| S047-8 | Phép kiểm chặn SC-UI-4 ([chữ chốt 70](70-SC-UI-4.md)) (màn mới / thư mục Bán hàng không tự dựng hộp thoại, không `<table>` thô ngoài ngoại lệ) — từ công cụ đo này | P7 | P2 | có | ✅ 2026-12-14: #1695 vào `main`; chữ chốt #1694; `tests/conformance/checks/ui/view-framework.check.mjs` (ratchet), 206 mục nợ cũ vào baseline, ca tự kiểm repo-bad (hộp thoại, bảng, ngoại lệ — thử đột biến đỏ đúng) — nhánh `fix/s047-8-12-bo-kiem-giao-dien` |
| S047-9 | Nhân ra Kho, Tài sản, Quỹ, Báo cáo: ma trận mỗi phân hệ theo khuôn [60](60-TUAN-THU-MUA-BAN.md) | P8 | P3 | không | ☐ |
| S047-10 | Thêm dòng PHASE-047 vào `docs/phases/README.md` | — | P3 | không | ⛔ tệp đang trong phạm vi dòng PHASE-044 |
| S047-11 | Sửa SC-MOD-1 chế độ module: danh sách cho phép nhận `@ketoan/ui-kit` (và xét `@ketoan/ledger-port`, `@tanstack/react-query` mà mặt tiền tái xuất) thay tên cũ `@bizcity/ui-kit`; thêm test ca `@ketoan/ui-kit` — dương tính giả tái hiện ở [10 §6](10-KIEM-TOAN-NGUON.md) | P1 | P1 | có | ✅ 2026-12-14: #1690 vào `main` (ec92359f), giữ chỗ #1689 — nhận `@ketoan/ui-kit`, `@ketoan/ledger-port`; ca tự kiểm đỏ trước / xanh sau; còn `@ketoan/contracts` ở `modules/mua-hang` (3 dòng) chờ căn cứ |
| S047-12 | SC-MOD-1 / CONF-STATIC-1 nhận `@ketoan/contracts` (Q047-7) + ca tự kiểm | P1 | P2 | có | ✅ 2026-12-14: #1695 vào `main` — `modules/mua-hang` SC-MOD-1 về 100 |
| S047-13 | SC-UI-4 (R-VF-3): ghi chú `vf-ngoai-le:` không lý do (vd `vf-ngoai-le: */}`) vẫn được nhận vì biểu thức `vf-ngoai-le:\s*\S` khớp cả ký tự đóng chú thích — đòi lý do bằng chữ; thêm ca tự kiểm và test công cụ đo | P1 | P1 | có | ✅ 2026-12-14: #1700 vào `main` — biểu thức đòi chữ / số sau `vf-ngoai-le:`; ca tự kiểm đỏ trước / xanh sau |

Không thuộc PHASE-047 (đã có chủ, chỉ theo dõi): S046-9b…9g (đổi nguồn cung sang web-shell), S046-17 (đổi tên gói `@ketoan/*`).

## Câu hỏi cho chủ dự án

| ID | Câu hỏi | Đề xuất | Chốt |
|---|---|---|---|
| Q047-1 | v0.9 là danh mục đích, PHASE-047 là lớp chuẩn + đo + quản trị **trên** S046-9 (không làm song song lượt đổi nguồn cung)? | có | ✅ 14/12 có — Võ Hoàng chốt theo đề xuất (D047-1) |
| Q047-2 | Bộ chọn chi nhánh / kho (VFER-002): lõi làm thành phần ghép có adapter dữ liệu (app cấp cây, quyền ở máy chủ), hay mỗi app giữ bản riêng? Kế hoạch lõi hiện ghi `BranchSelect` "không chuyển" | lõi làm phần trình bày + mô hình nháp / áp dụng; nguồn chi nhánh làm việc ở lại app | ✅ 14/12 lõi + adapter — Võ Hoàng chọn; gửi VFER-002 sang open-silk |
| Q047-3 | Kanban, Tracking, Calendar, BottomSheet, ViewSwitcher: chỉ làm khi ≥ 2 app cần (Core Admission)? | có — DEFER | ✅ 14/12 DEFER — Võ Hoàng chốt theo đề xuất (D047-1) |
| Q047-4 | "Bán hàng 100 %" gồm `phan-he/ban-hang` + `modules/phieu-ban`; máy bán (`modules/pos/web`) đo riêng? | có | ✅ 14/12 có — Võ Hoàng chốt theo đề xuất (D047-1) |
| Q047-5 | Khi nào công cụ đo thành phép kiểm chặn cho Bán hàng? | sau 9c + 9d + S047-5, bằng PR chốt thiết kế SC-UI-4 | ✅ 14/12 **chặn tệp mới ngay** (ratchet, nợ cũ ở baseline) — Võ Hoàng chọn; chữ chốt [70-SC-UI-4](70-SC-UI-4.md) |
| Q047-6 | Tài liệu: đề bài liệt cây `docs/architecture/`, `docs/standards/`, `docs/governance/`, `docs/progress/` — tạo mới hay gom vào thư mục phase + tài liệu lõi đã có? | gom vào thư mục phase này và `open-silk/docs/ui/`; không tạo cây thứ hai | ✅ 14/12 gom vào thư mục phase — Võ Hoàng chốt theo đề xuất (D047-1) |
| Q047-7 | `modules/mua-hang` import `@ketoan/contracts` (gói hợp đồng công khai, tái xuất `@bizcity/contracts`): cho phép trong SC-MOD-1 / CONF-STATIC-1? | cho phép | ✅ 14/12 cho phép — Võ Hoàng chọn; làm ở S047-12 |

## Nhật ký

- 2026-12-14 — Giữ chỗ W0 + P0 (`claims/phase-047-view-framework`). P0 đo trên `origin/main` `9b20a897` + web-shell 0.8.0: 401 màn, 200 không bản trùng (proxy 49,9 %), 215 tệp / 427 thẻ `<table>` thô, 11 tệp tự dựng hộp thoại, 9 tệp import web-shell; lõi có 21 / 61 mục v0.9. Bảng điểm gốc 27 / 100 (Critical). Phát hiện lớn: View Framework đã có ở lõi (Q-UI-1…5) — phase đổi hướng từ "dựng" sang "chuẩn + đo + gỡ bản trùng".
- 2026-12-14 — S047-1 xong: #1685 vào `main`; trả chỗ. Kế tiếp P1: chốt Q047-1…3, gửi VFER-001/002/007, S047-5, giữ chỗ S047-7 / S047-11.
- 2026-12-14 — S047-11: SC-MOD-1 chế độ module hết báo nhầm ở 12 module (52 dòng); còn `modules/mua-hang` import `@ketoan/contracts` 3 dòng — chưa nới, cần chủ chốt gói này có phải API công khai cho module không. <!-- [2026-12-14 11:32 AM Võ Hoàng] PHASE-047 — S047-11 (đóng góp) -->
- 2026-12-14 — Sửa nhận định P0: ba tệp `khung/BangNho`, `BangO`, `TheDem` là khung chung mới của kiennt (08/12), chưa có màn dùng — không phải mã chết; S047-7 không xoá. <!-- [2026-12-14 11:50 AM Võ Hoàng] PHASE-047 — sửa nhận định: khung/BangNho, BangO, TheDem không phải mã chết mà là khung chung mới của kiennt (NT-KHO-009, 2026-12-08) chưa có màn dùng; không xoá, hỏi người viết (đóng góp) -->
- 2026-12-14 — D047-1: Võ Hoàng được giao toàn quyền phạm vi View Framework; chốt Q047-1…7 (Q047-2 lõi + adapter, Q047-5 chặn tệp mới ngay, Q047-7 cho phép `@ketoan/contracts`; còn lại theo đề xuất). Nhả dòng NT-BH-045/046/047 (Võ Hoàng quyết). Chữ chốt SC-UI-4 ở [70](70-SC-UI-4.md). <!-- [2026-12-14 11:47 AM Võ Hoàng] PHASE-047 — D047-1, chốt P1 (đóng góp) -->
- 2026-12-14 — S047-8: SC-UI-4 chạy — 206 phát hiện có sẵn (tệp × loại) vào baseline, màn mới tự dựng hộp thoại / `<table>` thô là đỏ. S047-12: SC-MOD-1 nhận `@ketoan/contracts` (`roundMoney`, `allocate` — đúng hàm SC-STD-5 đòi). <!-- [2026-12-14 11:50 AM Võ Hoàng] PHASE-047 — S047-8, S047-12 (đóng góp) -->
- 2026-12-14 — S047-5: `modules/phieu-ban/web` thay 5 `<table>` thô bằng `DataGrid` (kho giữ hàng BH20, chọn kho xuất + SL chuyển ở hộp lập chuyển kho, chuyến giao, lịch sử); lưới dòng soạn đơn ghi `vf-ngoai-le:` chờ VFER-005. Công cụ đo dùng chung biểu thức / ngoại lệ với SC-UI-4. Màn không bản trùng (proxy) 200 → 203 / 401. <!-- [2026-12-14 12:00 PM Võ Hoàng] PHASE-047 — S047-5 (đóng góp) -->
- 2026-12-14 — S047-13 xong (#1700). S047-2: gửi open-silk #699 (VFER-002 bộ chọn chi nhánh / kho), #700 (VFER-001 phạm vi dòng tổng), #701 (VFER-007 host hộp thoại). <!-- [2026-12-14 12:04 PM Võ Hoàng] PHASE-047 (đóng góp) -->
- 2026-12-14 — Đợt 2 (S047-7): một cửa `@/components/khung`, danh mục 80, `Drawer` @deprecated; khung kiennt (`BangNho`, `BangO`, `TheDem`) vào bộ chung theo quyết định của Võ Hoàng. Môi trường test ở máy: worktree có `node_modules` riêng (`npm ci`), cổng trước khi đẩy = typecheck web + `vite build` + selfcheck --strict + --self-test. <!-- [2026-12-14 02:05 PM Võ Hoàng] PHASE-047 — đợt 2 (đóng góp) -->
- 2026-12-14 — Đợt 2 (S047-7, #1707) và đợt 3 lát 1 (S047-4, #1710) xong, trả chỗ. Gửi thêm VFER-003/004/005/006/008 (open-silk #702–#706). Đo: màn không bản trùng (proxy) 205 / 402 (51,0 %); SC-UI-4 nợ 206 → 202; baseline 818. Test ở máy mỗi PR: typecheck web, `vite build`, selfcheck --strict, --self-test; S047-4 thêm thử render tĩnh `BangNho` + dòng tổng (2/2). Test web có sẵn: 62/63, 1 đỏ có sẵn trên main (`o-ngay-goc`, ngoài phạm vi). Dừng sau hai đợt theo yêu cầu người dùng. <!-- [2026-12-14 02:19 PM Võ Hoàng] PHASE-047 — trả chỗ đợt 2 + 3 (đóng góp) -->
