---
silk: bizcity_silk_thread@1
id: hr.payroll
title: Tính, duyệt, chi lương và nộp các khoản trích theo lương
intent: Trả đúng người, đúng số, đúng tài khoản; 33411 theo dõi từng nhân viên về 0 sau khi chi; số phải nộp BH, KPCĐ, thuế TNCN tách đúng nơi nhận.
keywords: [lương, bảng lương, chi lương, tạm ứng lương, số tài khoản, ủy nhiệm chi, BHXH, TNCN, payroll, salary payment, salary advance]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 793b63343457e24439c82461cf2c5f09b88d6842
updated: 2026-12-16
origin: native
spec: mixed
implementation: partial
verification: run
runs: [20261216T024717152Z-78454db062690d2c, 20261216T024725317Z-595bafb8abbceb86]
acceptance: pending
sharing: repo
contributors: [khanhtd]
requires: [accounting.posting-traceability]
---

<!-- [2026-12-16 09:31 AM khanhtd] PHASE-044 — sợi nháp từ tài liệu nghiệp vụ lương (bản 15/12/2026) và mã module nhan-su; chưa được bộ phận nghiệp vụ duyệt (đóng góp) -->

# Silk — Tính, duyệt, chi lương và nộp các khoản trích theo lương

> Bản nháp. Quy tắc lấy theo mã tại commit ghim; R06, R07 (G01, G02, G05) là yêu cầu của phiếu nháp, chưa có mã.

## Ý định

Bảng lương đã khoá mới sinh lệnh chi; số chi từng người = thực lĩnh − tạm ứng − đã chi; chuyển khoản là mặc định, tiền mặt là ngoại lệ. Module không viết số tài khoản kế toán: Kernel định khoản theo lý do và khoá `payroll_*`.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chỉ chi / nộp từ bảng lương đã ghi sổ; chi vượt số còn phải chi thì chặn (`NS_CHI_OVERPAID`) | `modules/nhan-su/api/chi-luong.ts#chiLuong` |
| R02 | Tạm ứng ghi Nợ 334 có chiều nhân viên, không dùng 141; kỳ đã gửi duyệt bảng lương thì không tạm ứng thêm (`NS_CHI_RUN_LOCKED`) | `modules/nhan-su/api/chi-luong.ts#chiTamUng` |
| R03 | TNCN làm thêm: chỉ miễn phần trả cao hơn giờ thường (Q044-6, chốt 16/12/2026; cài đặt `bizcity.nhan_su.pit_ot_exempt`) | `modules/nhan-su/api/domain/luong.ts#buildPayParams` |
| R04 | Tạm ứng không vượt công đã làm tới ngày chi × đơn giá ngày (lương HĐ + phụ cấp tính BH chia công chuẩn của bảng công kỳ đó); kỳ chưa có bảng công thì không tạm ứng; người có hồ sơ nghỉ việc đã duyệt không được tạm ứng; tạm ứng nhiều người một dòng sai thì không lập phiếu nào (G07) | `modules/nhan-su/api/chi-luong.ts#advance` · `modules/nhan-su/api/domain/tam-ung.ts#advanceCap` |
| R05 | Chi chuyển khoản cần số tài khoản; đổi số tài khoản ở hồ sơ đã có phải được người khác duyệt (hồ sơ giữ số cũ tới khi duyệt); ngày đổi nằm trong N ngày trước ngày chi (mặc định 3) thì chặn chi chuyển khoản; tiền mặt không kiểm (G03) | `modules/nhan-su/api/so-tai-khoan.ts#duyetDoiStk` · `modules/nhan-su/api/domain/tam-ung.ts#bankHoldBlocks` · `modules/nhan-su/api/documents/doi-stk.workflow.yaml` |
| R06 | Một ủy nhiệm chi gộp cho cả bảng, mỗi dòng Nợ 33411 giữ chiều nhân viên (Q4); ghi sổ lúc bấm "ngân hàng đã chuyển"; lệnh chi hai người duyệt, người lập không duyệt (G01, G02, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |
| R07 | Số phải nộp BH theo mã đơn vị BHXH của từng tỉnh × tháng; chi nhánh cùng tỉnh nộp chung (Q2) (G05, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |

## Màn và mockup

NSU02 hồ sơ nhân viên (sửa số tài khoản = gửi yêu cầu), NSU14 đổi số tài khoản nhận lương (duyệt / từ chối / huỷ, lịch sử — `modules/nhan-su/web/screens/DoiStkPage.tsx`), NSU15 tạm ứng lương (danh sách, huỷ phiếu — `TamUngPage.tsx`; tạm ứng nhiều người — `ChiLuongForm.tsx`), NSU04 bảng lương, NSU05 chi lương / nộp BH (cách chi — `ChiLuongForm.tsx`), NSU09 cài đặt (số ngày chặn). Mockup trong tài liệu nghiệp vụ (bản 15/12/2026), không đưa vào repo; phần lệnh chi gộp, duyệt lệnh chi, nộp BH theo tỉnh chưa có mã.

## Quyết định

- Q044-6 (16/12/2026): miễn thuế làm thêm chỉ phần chênh.
- Q1–Q4 (15/12/2026): chỉ tiêu tờ khai theo mẫu mới; nhiều mã đơn vị BHXH, mỗi tỉnh một mã; ngân hàng chọn sau; chi chuyển khoản một chứng từ gộp.
- 16/12/2026 (G02, khanhtd): lệnh chi duyệt hai cấp — kế toán trưởng rồi chủ đơn vị; bỏ chi lương trực tiếp, chi lương còn lại chỉ qua lệnh chi; tiền mặt là dòng trong lệnh chi, bắt buộc lý do; trong lúc chờ lõi (G01) ghi mỗi người một chứng từ.
- 16/12/2026: lệnh chi ghi sổ khi bấm "đã chuyển"; mẫu tờ khai / tệp làm dữ liệu trước, xuất tệp chờ mẫu; 02-LĐTL và phiếu lương in / PDF, HR gửi.

## Chưa quyết

- Q044-10: tách phiếu nộp đoàn phí.
- Chặn 3 ngày tính theo ngày duyệt đổi số tài khoản (phiếu NT-NS-001 dòng ví dụ) — chờ kế toán xác nhận.
- Kỳ không lập bảng công (nhập công tay ở bảng lương) thì không tạm ứng qua phần mềm được — chờ kế toán xác nhận, hoặc chọn cách tính công khác cho trường hợp này.

## Test

`modules/nhan-su/test/luong.test.ts` · `modules/nhan-su/test/tam-ung.test.ts` · `apps/api/test/nhan-su-b2.test.ts` · `apps/api/test/nhan-su-b4-b5.test.ts` · `apps/api/test/nhan-su-g03-g07.test.ts` — run_id `20261216T024717152Z-78454db062690d2c` (module 114/114), `20261216T024725317Z-595bafb8abbceb86` (API 159/159), LOCAL_ONLY

## Nghiệm thu

`docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` (Nháp).

## Dùng lại

Duyệt đi Workflow lõi (`modules/nhan-su/api/documents/*.workflow.yaml`); ghi sổ qua cổng sổ `@ketoan/ledger-port`. Không dựng sổ lương song song.

## Ghi công

khanhtd (tài liệu nghiệp vụ, chỉ đạo phiên).

## Nguồn

`docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md` · `docs/huong-dan/nhan-su.md`
