---
silk: bizcity_silk_thread@1
id: hr.payroll
title: Tính, duyệt, chi lương và nộp các khoản trích theo lương
intent: Trả đúng người, đúng số, đúng tài khoản; 33411 theo dõi từng nhân viên về 0 sau khi chi; số phải nộp BH, KPCĐ, thuế TNCN tách đúng nơi nhận.
keywords: [lương, bảng lương, chi lương, tạm ứng lương, số tài khoản, ủy nhiệm chi, BHXH, TNCN, payroll, salary payment, salary advance]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 8739a02bb6c1faf0c79ec5f3050dd1a2c1d5c472
updated: 2026-12-16
origin: native
spec: mixed
implementation: partial
verification: none
acceptance: pending
sharing: repo
contributors: [khanhtd]
requires: [accounting.posting-traceability]
---

<!-- [2026-12-16 09:47 AM khanhtd] PHASE-044 — sợi nháp từ tài liệu nghiệp vụ lương (bản 15/12/2026) và mã module nhan-su; chưa được bộ phận nghiệp vụ duyệt (đóng góp) -->

# Silk — Tính, duyệt, chi lương và nộp các khoản trích theo lương

> Bản nháp. Quy tắc "đang có" lấy theo mã tại commit ghim; quy tắc G01–G07 là yêu cầu của phiếu nháp, chưa có mã.

## Ý định

Bảng lương đã khoá mới sinh lệnh chi; số chi từng người = thực lĩnh − tạm ứng − đã chi; chuyển khoản là mặc định, tiền mặt là ngoại lệ. Module không viết số tài khoản kế toán: Kernel định khoản theo lý do và khoá `payroll_*`.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chỉ chi / nộp từ bảng lương đã ghi sổ; chi vượt số còn phải chi thì chặn (`NS_CHI_OVERPAID`) | `modules/nhan-su/api/chi-luong.ts#chiLuong` |
| R02 | Tạm ứng ghi Nợ 334 có chiều nhân viên, không dùng 141; kỳ đã gửi duyệt bảng lương thì không tạm ứng thêm (`NS_CHI_RUN_LOCKED`) | `modules/nhan-su/api/chi-luong.ts#chiTamUng` |
| R03 | TNCN làm thêm: chỉ miễn phần trả cao hơn giờ thường (Q044-6, chốt 16/12/2026; cài đặt `bizcity.nhan_su.pit_ot_exempt`) | `modules/nhan-su/api/domain/luong.ts#buildPayParams` |
| R04 | Tạm ứng không vượt công đã làm × đơn giá ngày (lương HĐ + phụ cấp tính BH chia công chuẩn); người có hồ sơ nghỉ việc đã duyệt không được tạm ứng (G07, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |
| R05 | Chi chuyển khoản cần số tài khoản; đổi số tài khoản phải được người khác duyệt; ngày đổi nằm trong 3 ngày trước ngày chi thì chặn chi chuyển khoản (G03, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |
| R06 | Một ủy nhiệm chi gộp cho cả bảng, mỗi dòng Nợ 33411 giữ chiều nhân viên (Q4); ghi sổ lúc bấm "ngân hàng đã chuyển"; lệnh chi hai người duyệt, người lập không duyệt (G01, G02, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |
| R07 | Số phải nộp BH theo mã đơn vị BHXH của từng tỉnh × tháng; chi nhánh cùng tỉnh nộp chung (Q2) (G05, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |

## Màn và mockup

NSU01 hồ sơ nhân viên, NSU04 bảng lương, NSU05 chi lương / nộp BH, NSU09 cài đặt. Mockup trong tài liệu nghiệp vụ (bản 15/12/2026), không đưa vào repo.

## Quyết định

- Q044-6 (16/12/2026): miễn thuế làm thêm chỉ phần chênh.
- Q1–Q4 (15/12/2026): chỉ tiêu tờ khai theo mẫu mới; nhiều mã đơn vị BHXH, mỗi tỉnh một mã; ngân hàng chọn sau; chi chuyển khoản một chứng từ gộp.
- 16/12/2026: lệnh chi ghi sổ khi bấm "đã chuyển"; mẫu tờ khai / tệp làm dữ liệu trước, xuất tệp chờ mẫu; 02-LĐTL và phiếu lương in / PDF, HR gửi.

## Chưa quyết

- Q044-10: tách phiếu nộp đoàn phí.
- Chặn 3 ngày tính theo ngày duyệt đổi số tài khoản (phiếu NT-NS-001 dòng ví dụ) — chờ kế toán xác nhận.

## Test

`modules/nhan-su/test/luong.test.ts` · `apps/api/test/nhan-su-b2.test.ts` · `apps/api/test/nhan-su-b4-b5.test.ts`

## Nghiệm thu

`docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` (Nháp).

## Dùng lại

Duyệt đi Workflow lõi (`modules/nhan-su/api/documents/*.workflow.yaml`); ghi sổ qua cổng sổ `@ketoan/ledger-port`. Không dựng sổ lương song song.

## Ghi công

khanhtd (tài liệu nghiệp vụ, chỉ đạo phiên).

## Nguồn

`docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md` · `docs/huong-dan/nhan-su.md`
