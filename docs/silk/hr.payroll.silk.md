---
silk: bizcity_silk_thread@1
id: hr.payroll
title: Tính, duyệt, chi lương và nộp các khoản trích theo lương
intent: Trả đúng người, đúng số, đúng tài khoản; 33411 theo dõi từng nhân viên về 0 sau khi chi; số phải nộp BH, KPCĐ, thuế TNCN tách đúng nơi nhận.
keywords: [lương, bảng lương, chi lương, tạm ứng lương, số tài khoản, ủy nhiệm chi, BHXH, TNCN, payroll, salary payment, salary advance]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: d02750b51b82886ad6be2e487c178c65acc8473b
updated: 2026-12-16
origin: native
spec: mixed
implementation: partial
verification: run
runs: [20261216T074007851Z-02428b6465d70635, 20261216T074358045Z-0b14a8adde517757]
acceptance: pending
sharing: repo
contributors: [khanhtd]
requires: [accounting.posting-traceability]
---

<!-- [2026-12-16 09:31 AM khanhtd] PHASE-044 — sợi nháp từ tài liệu nghiệp vụ lương (bản 15/12/2026) và mã module nhan-su; chưa được bộ phận nghiệp vụ duyệt (đóng góp) -->
<!-- [2026-12-16 02:46 PM khanhtd] PHASE-044 — G02 có mã: lệnh chi duyệt hai cấp (R01, R06), màn NSU16; ghim lại commit (đóng góp) -->

# Silk — Tính, duyệt, chi lương và nộp các khoản trích theo lương

> Bản nháp. Quy tắc lấy theo mã tại commit ghim; phần G01 của R06 và R07 (G05) là yêu cầu của phiếu nháp, chưa có mã.

## Ý định

Bảng lương đã khoá mới sinh lệnh chi; số chi từng người = thực lĩnh − tạm ứng − đã chi; chuyển khoản là mặc định, tiền mặt là ngoại lệ. Module không viết số tài khoản kế toán: Kernel định khoản theo lý do và khoá `payroll_*`.

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chỉ chi / nộp từ bảng lương đã ghi sổ; chi vượt số còn phải chi thì chặn (`NS_CHI_OVERPAID`); chi lương chỉ qua lệnh chi, không chi trực tiếp (G02) | `modules/nhan-su/api/lenh-chi.ts#checkLines` · `modules/nhan-su/api/chi-luong.ts#dueOf` |
| R02 | Tạm ứng ghi Nợ 334 có chiều nhân viên, không dùng 141; kỳ đã gửi duyệt bảng lương thì không tạm ứng thêm (`NS_CHI_RUN_LOCKED`) | `modules/nhan-su/api/chi-luong.ts#chiTamUng` |
| R03 | TNCN làm thêm: chỉ miễn phần trả cao hơn giờ thường (Q044-6, chốt 16/12/2026; cài đặt `bizcity.nhan_su.pit_ot_exempt`) | `modules/nhan-su/api/domain/luong.ts#buildPayParams` |
| R04 | Tạm ứng không vượt công đã làm tới ngày chi × đơn giá ngày (lương HĐ + phụ cấp tính BH chia công chuẩn của bảng công kỳ đó); kỳ chưa có bảng công thì không tạm ứng; người có hồ sơ nghỉ việc đã duyệt không được tạm ứng; tạm ứng nhiều người một dòng sai thì không lập phiếu nào (G07) | `modules/nhan-su/api/chi-luong.ts#advance` · `modules/nhan-su/api/domain/tam-ung.ts#advanceCap` |
| R05 | Chi chuyển khoản cần số tài khoản; đổi số tài khoản ở hồ sơ đã có phải được người khác duyệt (hồ sơ giữ số cũ tới khi duyệt); ngày đổi nằm trong N ngày trước ngày chi (mặc định 3) thì chặn chi chuyển khoản; tiền mặt không kiểm (G03) | `modules/nhan-su/api/so-tai-khoan.ts#duyetDoiStk` · `modules/nhan-su/api/domain/tam-ung.ts#bankHoldBlocks` · `modules/nhan-su/api/documents/doi-stk.workflow.yaml` |
| R06 | Lệnh chi duyệt hai cấp: kế toán trưởng rồi chủ đơn vị; người lập không duyệt, một người không duyệt cả hai cấp (`NS_LC_SOD`); dòng tiền mặt bắt buộc lý do; ghi sổ lúc bấm "đã chuyển", kiểm lại số tài khoản (`NS_LC_BANK_CHANGED`) (G02). Một ủy nhiệm chi gộp cả bảng, mỗi dòng Nợ 33411 giữ chiều nhân viên (Q4, G01) chưa có mã — tạm mỗi người một chứng từ | `modules/nhan-su/api/lenh-chi.ts#duyetLenhChi` · `modules/nhan-su/api/lenh-chi.ts#daChuyenLenhChi` · `modules/nhan-su/api/documents/lenh-chi.workflow.yaml` |
| R07 | Số phải nộp BH theo mã đơn vị BHXH của từng tỉnh × tháng; chi nhánh cùng tỉnh nộp chung (Q2) (G05, chưa có mã) | `docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` |

## Màn và mockup

NSU02 hồ sơ nhân viên (sửa số tài khoản = gửi yêu cầu), NSU14 đổi số tài khoản nhận lương (duyệt / từ chối / huỷ, lịch sử — `modules/nhan-su/web/screens/DoiStkPage.tsx`), NSU15 tạm ứng lương (danh sách, huỷ phiếu — `TamUngPage.tsx`; tạm ứng nhiều người — `ChiLuongForm.tsx`), NSU04 bảng lương, NSU05 chi lương / nộp BH (Lập lệnh chi — `LenhChiForm.tsx` theo mockup "Lập lệnh chi lương"; nộp — `ChiLuongForm.tsx`), NSU16 duyệt lệnh chi lương (tiến trình bốn bước, duyệt / trả lại / ghi đã chuyển — `LenhChiPage.tsx` theo mockup "Duyệt lệnh chi lương"), NSU09 cài đặt (số ngày chặn). Màn danh sách theo khuôn MH11. Mockup trong tài liệu nghiệp vụ (bản 15/12/2026), không đưa vào repo; xuất file ngân hàng (Q3), chứng từ gộp (G01), nộp BH theo tỉnh chưa có mã.

## Quyết định

- Q044-6 (16/12/2026): miễn thuế làm thêm chỉ phần chênh.
- Q1–Q4 (15/12/2026): chỉ tiêu tờ khai theo mẫu mới; nhiều mã đơn vị BHXH, mỗi tỉnh một mã; ngân hàng chọn sau; chi chuyển khoản một chứng từ gộp.
- 16/12/2026 (G02, khanhtd): lệnh chi duyệt hai cấp — kế toán trưởng rồi chủ đơn vị; bỏ chi lương trực tiếp, chi lương còn lại chỉ qua lệnh chi; tiền mặt là dòng trong lệnh chi, bắt buộc lý do; trong lúc chờ lõi (G01) ghi mỗi người một chứng từ.
- 16/12/2026 (G04, G05, khanhtd): đơn vị BHXH khai ở NSU09 (mã đơn vị, tỉnh, cơ quan nhận, các chi nhánh; một chi nhánh một đơn vị); một phiếu nộp gộp các quỹ mỗi đơn vị × tháng (ghi sổ mỗi chi nhánh một chứng từ trong lúc lõi chưa có chi nhánh theo dòng); hạn nộp = cuối tháng của kỳ lương, nhắc trước 5 ngày; D02-LT: tăng = HĐ có đóng BH bắt đầu trong tháng, giảm = nghỉ việc / hết HĐ / nghỉ RO-Ô-TS ≥ 14 ngày làm việc, điều chỉnh = mức đóng đổi; tệp đúng mẫu QĐ 366 làm khi có mẫu.
- 16/12/2026: lệnh chi ghi sổ khi bấm "đã chuyển"; mẫu tờ khai / tệp làm dữ liệu trước, xuất tệp chờ mẫu; 02-LĐTL và phiếu lương in / PDF, HR gửi.

## Chưa quyết

- Q044-10: tách phiếu nộp đoàn phí.
- Chặn 3 ngày tính theo ngày duyệt đổi số tài khoản (phiếu NT-NS-001 dòng ví dụ) — chờ kế toán xác nhận.
- Kỳ không lập bảng công (nhập công tay ở bảng lương) thì không tạm ứng qua phần mềm được — chờ kế toán xác nhận, hoặc chọn cách tính công khác cho trường hợp này.

## Test

`modules/nhan-su/test/luong.test.ts` · `modules/nhan-su/test/tam-ung.test.ts` · `apps/api/test/nhan-su-b2.test.ts` · `apps/api/test/nhan-su-b4-b5.test.ts` · `apps/api/test/nhan-su-g03-g07.test.ts` — run_id `20261216T074007851Z-02428b6465d70635` (module 114/114), `20261216T074358045Z-0b14a8adde517757` (API 163/163, gồm ca lệnh chi ở `nhan-su-b4-b5.test.ts`), LOCAL_ONLY

## Nghiệm thu

`docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` (Nháp).

## Dùng lại

Duyệt đi Workflow lõi (`modules/nhan-su/api/documents/*.workflow.yaml`); ghi sổ qua cổng sổ `@ketoan/ledger-port`. Không dựng sổ lương song song.

## Ghi công

khanhtd (tài liệu nghiệp vụ, chỉ đạo phiên).

## Nguồn

`docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md` · `docs/huong-dan/nhan-su.md`
