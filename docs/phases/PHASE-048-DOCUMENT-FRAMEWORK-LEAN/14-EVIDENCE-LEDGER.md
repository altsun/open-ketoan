# PHASE-048 · 14 — Sổ bằng chứng
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — sổ lệnh đã chạy và kết quả -->

Mỗi dòng ghi: lúc chạy, commit, lệnh, kết quả. Không ghi dòng cho lệnh chưa chạy.

| Lúc | Commit | Lệnh | Kết quả |
|---|---|---|---|
<!-- [2026-12-18 09:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bằng chứng W0, W1 -->
| 2026-12-18 | `c1b8f205` | đọc mã, migration, hợp đồng, gói `@bizcity/contracts` 0.9.4 | ma trận [01](01-CURRENT-STATE-AUDIT.md); không chạy test |
| 2026-12-18 | `c1b8f205` | `node scripts/nhan-viec.mjs` | 25 dòng đang làm; chồng phạm vi ở `BIZCITY-LEDGER-INTAKE-v1.md`, `document.service.ts`, `docs/silk/index.json` (PHASE-044), `document.repository.ts` (DIEUCHINH), `doc-ref.routes.ts` / `SoChungTuPage.tsx` (KHO13 + DM16) → không đưa vào phạm vi W1 |
| 2026-12-18 | `b9f21c5d` | `node scripts/nhan-viec.mjs kiem`, `node scripts/so-tiep-theo.mjs kiem`, `selfcheck --strict` (nhánh W0) | kiem ĐẠT; số ĐẠT; selfcheck: 7 phép đỏ, giống hệt `main` sạch chạy cùng lúc (SC-DOC-4, SC-ERR-1/2, SC-FIND-1, SC-LIB-1, SC-SIG-1, SC-UI-5) — nhánh không thêm lỗi. Merge PR #2022 |
| 2026-12-18 | `adc90a28` + W1 | `vitest run apps/api/test/document-framework-048.test.ts` trên CSDL mới `ketoan_test_p048`, không `DB_SET_ROLE` | 6/6 ĐẠT (T-a … T-f) |
| 2026-12-18 | `adc90a28` + W1 (bản M6 đầu) | như trên | 5/6: T-a đỏ `value_out` = 0 — bút toán chuyển kho không có dòng giá trị (luật bỏ dòng 0 đồng; giá trị ở phiếu giá vốn tháng). Sửa M6 ([03 §5](03-DATABASE-DESIGN.md)), thêm S048-17 |
| 2026-12-18 | `adc90a28` + W1 | `vitest run --no-file-parallelism` 25 tệp chuyển kho / sổ chứng từ / kho / giá vốn / lineage | 18 tệp ĐẠT, 7 đỏ. Đối chứng trên mã `main` (cất W1, CSDL mới): `nt-bh-033`, `nt-bh-116`, `nt-bh-123`, `phieu-kho` cũng đỏ trên `main` (quyền view `stock_on_hand_z`, công tắc nạp dữ liệu tắt…). Chạy lại riêng trên nhánh: `phase-031-policy-lineage`, `nt-bh-093` ĐẠT; `nt-bh-041` ĐẠT với `--hookTimeout=120000` (beforeAll chạy migration module pos / phieu-ban, hết 10 s khi là tệp đầu) |
| 2026-12-18 | `adc90a28` + W1 | `npm run typecheck` | 1 lỗi `apps/api/test/nhan-su-b9.test.ts(209)` — tệp không đổi ở nhánh, có sẵn trên `main` |
| 2026-12-18 | `810e69a1` + W6 | `psql -v nhom_thang=4 -f do-quy-mo/ca-c-nap.sql` trên `ketoan_test_p048c` (sao từ CSDL test đã chạy 0255) <!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bằng chứng W6 --> | 500 chi nhánh, 45.600 sự việc, 225.600 dòng kho, 24.000 ảnh chụp, 20.000 liên kết; 11 phút 01 giây |
| 2026-12-18 | `810e69a1` + W6 | `node do-quy-mo/ca-c-do.mjs 12 50` (bản đối soát đầu) | đối soát tháng p50 594 / p95 722 / p99 739 ms; năm 832 / 1.475 / 1.699 ms; doc_lines ~2 ms; hành trình ~1,4 ms; 0 trùng, 0 lệch, 0 mồ côi; trái quyền 0 dòng |
| 2026-12-18 | `810e69a1` + W6 | thay hàm đối soát bằng bản tra đầu nhóm theo `doc_key`; `EXCEPT` hai chiều với kết quả bản đầu (tháng 6, cả năm) | 0 dòng khác |
| 2026-12-18 | `810e69a1` + W6 | `node do-quy-mo/ca-c-do.mjs 12 50` (bản sửa) | đối soát tháng p50 194 / p95 235 / p99 241 ms; năm 782 / 1.592 / 1.648 ms; các kiểm như trên |
| 2026-12-18 | `810e69a1` + W6 | `vitest run --no-file-parallelism --hookTimeout=120000` document-framework-048, nt-kho-014, chuyen-kho-so-chung-tu, phieu-chuyen-kho trên CSDL mới `ketoan_test_p048` | 4 tệp, 19/19 ĐẠT |
| 2026-12-18 | `3d6f9712` | đọc `@bizcity/contracts` 0.9.6 (`documents.js`), `BIZCITY-INVENTORY-v1` §2, §4, §6 <!-- [2026-12-18 11:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bằng chứng S048-16/17 --> | 0.9.6 vẫn chỉ có `originalDocKey` ở đầu phiếu; kế hoạch Engine đã có `originalLineRef` và `cost_allocations.issue_line` → hai đề xuất dùng lại, mở open-silk issue #815 |
