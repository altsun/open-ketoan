# PHASE-047 · 30 — Bảng điểm View Framework
<!-- [2026-12-14 11:21 AM Johnny Chu - Chu Hoàng Anh] PHASE-047 — chỉ đạo: mở phase View Framework, P0 kiểm toán + bảng điểm + VFER; Võ Hoàng soạn (R-SIG-7) -->
<!-- [2026-12-14 11:15 AM Võ Hoàng] PHASE-047 — P0: bảng điểm gốc 27/100 có bằng chứng; chỉ số dùng chung đo bằng scripts/view-framework/do-view-framework.mjs (đóng góp) -->

**Luật chấm:** điểm chỉ cho khi có bằng chứng kiểm lại được (tệp, lệnh, số đo). Thành phần chỉ tính "xong" khi có API công khai đã kiểm, hành vi có tài liệu, đủ trạng thái, test, ví dụ và tiêu chí nghiệm thu. Điểm cao **không** vượt được cổng bắt buộc: Bán hàng không được gọi là tuân thủ khi còn `DataGrid` / `Modal` bản riêng, dù tổng điểm bao nhiêu. Không đo được thì ghi UNKNOWN và cách đo.

**Đo lại:** `node scripts/view-framework/do-view-framework.mjs` (bảng khu), `--json` (ghi nhật ký), `--chi-tiet table|modal|hex|style|noibo` (danh sách tệp). Công cụ chỉ báo, không chặn, không nối selfcheck.

## 1. Điểm tổng — gốc P0 (2026-12-14, `origin/main` `9b20a897`)

| Mục | Trọng số | Gốc | Bằng chứng / vì sao chưa cao hơn |
|---|---:|---:|---|
| Kiến trúc, toàn vẹn dùng lại | 20 | 7 | + đích đã chốt (web-shell, Q-UI-1…5), module chỉ qua `@ketoan/ui-kit` (0 import nội bộ). − bản trùng chưa gỡ: `DataGrid`, `Modal`/`Field`/`NumInput`, bộ lọc, bộ chọn, khung menu / thẻ, `KpiCards` (app vẫn chạy bản riêng); ≥ 4 bộ chọn chi nhánh / kho; ba bản ngăn trượt |
| Độ phủ thành phần chung | 15 | 5 | lõi có 21 / 61 mục v0.9, một phần 14 ([20 §1](20-DOI-CHIEU-v0.9.md)); chưa kiểm từng mục có đủ test + ví dụ + tiêu chí ⇒ chỉ tính E, nhân hệ số thận trọng |
| Hợp đồng, API công khai | 15 | 4 | có `Column`, `CoreFilter`, `SavedView`, `defineScreen`; thiếu phạm vi dòng tổng, phạm vi tổ chức, vòng đời hộp thoại, sửa nhanh, thao tác giao diện ([20 §2](20-DOI-CHIEU-v0.9.md)) |
| Module tuân thủ, mức dùng | 15 | 2 | 9 tệp import web-shell; màn không bản trùng (proxy) 49,9 %; Bán hàng tuân thủ đã kiểm 0; Mua hàng chưa thành mẫu |
| Test, độ tin cậy, chống hồi quy | 15 | 3 | lõi 54 tệp test; app 6 tệp, không có script chạy test web, 0 test `packages/ui-kit`, 0 ảnh / E2E |
| Tài liệu, trải nghiệm dev | 10 | 4 | có v0.9, kế hoạch lõi, DOT-3E, `cap-nhat-ux/16`, `17`, REUSE-MAP; chưa có danh mục component một chỗ, ví dụ dùng |
| A11y, hiệu năng | 5 | 1 | lõi có kiểm aria (32 tệp), `DataGrid` vẽ ảo khi nhiều dòng; app 0 kiểm a11y |
| Quản trị, phiên bản, quan sát | 5 | 1 | có giữ chỗ R-FLOW, Core Admission, Q-UI; chưa có VFER, sổ component, cổng CI về giao diện |
| **Tổng** | **100** | **27** | **Critical (0–49)** |

PR P0 này thêm VFER, sổ component và công cụ đo — điểm "Quản trị" chỉ được nâng ở lần đo sau khi PR đã vào `main` và có VFER đầu tiên được lõi nhận / từ chối.

## 2. Chỉ số dùng chung (proxy, công cụ đo)

| Chỉ số | Gốc 14/12 | Hiện tại | Đích | Trạng thái |
|---|---:|---:|---:|---|
| Màn (mẫu số) | 401 | 401 | — | đo |
| Màn không bản trùng (proxy) | 200 (49,9 %) | 205 / 402 (51,0 %) — 14/12 sau #1697, #1710 | Bán hàng 100 % | 🔴 |
| Tệp `<table>` thô / thẻ | 215 / 427 | 215 / 427 | giảm theo màn (bảng in / mẫu nhà nước là ngoại lệ có ghi) | 🔴 |
| Tệp tự dựng hộp thoại | 11 | 11 | 0 chưa duyệt | 🔴 |
| Nợ SC-UI-4 (tệp × loại, chặn màn mới từ #1695) | 206 | 202 | chỉ giảm | 🟡 |
| Tệp import web-shell | 9 | 9 | tăng theo lượt 9b…9g | 🟡 |
| Bản trùng app ↔ lõi (thành phần) | 9 nhóm ([10 §3](10-KIEM-TOAN-NGUON.md)) | 9 | 0 chưa giải quyết | 🔴 |
| Bản trùng trong app (cùng việc, nhiều bản) | 5 nhóm (chọn chi nhánh / kho, ngăn trượt, `NutMenu`, `FormGrid`/`Field`, thanh công cụ) | 5 | 0 | 🔴 |
| Khung chung chưa có nơi dùng | 3 tệp (`khung/BangNho`, `BangO`, `TheDem` — kiennt, 08/12) | 3 | có nơi dùng hoặc gộp vào lõi | 🟡 hỏi người viết |
<!-- [2026-12-14 11:50 AM Võ Hoàng] PHASE-047 — sửa nhận định: khung/BangNho, BangO, TheDem không phải mã chết mà là khung chung mới của kiennt (NT-KHO-009, 2026-12-08) chưa có màn dùng; không xoá, hỏi người viết (đóng góp) -->
| `style={{…}}` / màu hex cứng | 4 798 / 567 | — | chỉ giảm | 🔴 |
| Ngoại lệ đã duyệt | 0 | 1 (`OrderEditor` lưới dòng, `vf-ngoai-le:` chờ VFER-005) | có hạn, có chủ | — |
| Lỗi a11y nghiêm trọng | UNKNOWN | bộ khung chung: 3 lỗi tìm ra, 3 đã sửa (S047-14 — `TheDem` thiếu `aria-selected`, `OTimNho` ô tìm không tên, `ChipTrangThai` mục chọn chỉ báo bằng màu); toàn app vẫn UNKNOWN | 0 | cần bộ đo toàn app (S047-6) |
| Test bộ khung chung (`components/khung`) | 0 | 19 ca (một cửa, BangNho, BangO, TheDem, ChipTrangThai, OTimNho / NutBieuTuong, DauPhieu) + 3 ca cầu nối token | mỗi khung ≥ 1 ca a11y | 🟡 <!-- [2026-12-14 05:45 PM Võ Hoàng] PHASE-047 — S047-14 đo lại (đóng góp) --> |
| Lỗi build / typecheck do phase này | 0 | 0 | 0 | ✅ (phase chưa sửa màn) |

## 3. Bảng theo phase

| Phase | Cổng ra | Trạng thái |
|---|---|---|
| P0 Kiểm toán nguồn | danh mục đã kiểm + báo cáo khoảng trống | 🟡 tài liệu xong, chờ PR vào `main` |
| P1 Dọn và gộp | chiến lược bản trùng được duyệt (Q047-1…3) | ☐ |
| P2 Nền / token | token `bz-*` nối đủ, không đè màu app | ✅ 14/12: lát 0 (S046-9a) + S047-14 — 47 / 47 biến lõi 0.8.0 đọc đều có ở CSS app; bốn tên trùng không đặt ở `:root`; giữ bằng test `styles/bz-cau-noi.test.ts` (thử đột biến đỏ đúng) <!-- [2026-12-14 05:45 PM Võ Hoàng] PHASE-047 — S047-14 đo lại (đóng góp) --> |
| P3 Action / Data / Filter | 9c, 9e + VFER-001/003/006 | ☐ chờ open-silk #594, claim nhả |
| P4 Form / Chứng từ / Hộp thoại | 9d + VFER-005/007/008 | ☐ |
| P5 View | `KpiStrip`, `ListScreen` khi API đổi | ☐ |
| P6 Mua hàng mẫu | ma trận [60](60-TUAN-THU-MUA-BAN.md) đạt, hồi quy đạt | ☐ chờ UXMH / TACHZ nhả |
| P7 Bán hàng 100 % | không còn bản trùng chưa duyệt | ☐ |
| P8–P9 Nhân ra, module cắm vào | báo cáo theo phân hệ, module mẫu | ☐ |

<!-- [2026-12-14 02:19 PM Võ Hoàng] PHASE-047 — đo lại sau đợt 2 + 3 (đóng góp) -->
**Đo lại 14/12 (sau #1695…#1710):** chưa chấm lại điểm tổng (cần đối chiếu đủ tiêu chí §1). Thay đổi có bằng chứng: có cổng chặn SC-UI-4 + ca tự kiểm (mục Quản trị / Test), 8 VFER đã gửi (Quản trị), danh mục chọn thành phần [80](80-BO-KHUNG-CHUNG.md) (Tài liệu), BH20 + MH01 dùng bảng chung (Tuân thủ). Chấm lại ở lần nhìn lại kế tiếp.
