---
silk: bizcity_silk_thread@1
id: hr.payroll
title: Tính, duyệt, chi lương và nộp các khoản trích theo lương
intent: Trả đúng người, đúng số, đúng tài khoản; 33411 theo dõi từng nhân viên về 0 sau khi chi; số phải nộp BH, KPCĐ, thuế TNCN tách đúng nơi nhận.
keywords: [lương, bảng lương, chi lương, tạm ứng lương, số tài khoản, ủy nhiệm chi, BHXH, TNCN, payroll, salary payment, salary advance, 02-LĐTL, phiếu lương, payslip, 05/KK-TNCN, tờ khai thuế, PIT return, danh mục nhân viên, DM04, employee master, nhập Excel, excel import, bảng trích bảo hiểm, insurance contribution report, người phụ thuộc, dependents report, nhắc hạn, deadline reminder, đợt trả lương, pay round, trả lương chậm, late salary, vùng lương, wage zone, truy lĩnh, truy thu, back pay, salary clawback, truy đóng BH, lương treo, bị trả về, bounced salary transfer, unpaid salary, C12-TS, ốm đau, thai sản, trợ cấp BHXH, sickness benefit, maternity benefit]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: 779a81b3a99067d58a168cbc2d81195b93c7eacf
updated: 2026-12-17
origin: native
spec: mixed
implementation: partial
verification: run
runs: [20261217T041452769Z-a134cc9697ce1067, 20261217T041458021Z-293a6297d3459998, 20261217T071022960Z-99720d1edff2de3f, 20261217T071304226Z-b7e470ebb5500c56, 20261217T074613314Z-bd51c40d95461220, 20261217T074619527Z-625d3c8e276a82d6]
acceptance: pending
sharing: repo
contributors: [khanhtd]
requires: [accounting.posting-traceability]
---

<!-- [2026-12-16 09:31 AM khanhtd] PHASE-044 — sợi nháp từ tài liệu nghiệp vụ lương (bản 15/12/2026) và mã module nhan-su; chưa được bộ phận nghiệp vụ duyệt (đóng góp) -->
<!-- [2026-12-16 02:46 PM khanhtd] PHASE-044 — G02 có mã: lệnh chi duyệt hai cấp (R01, R06), màn NSU16; ghim lại commit (đóng góp) -->
<!-- [2026-12-16 03:45 PM khanhtd] PHASE-044 — G04 / G05 có mã: R07 nộp BH theo đơn vị BHXH, R08 D02-LT, màn NSU17; ghim lại commit (đóng góp) -->
<!-- [2026-12-16 04:07 PM khanhtd] PHASE-044 — G06 có mã: R09 in 02-LĐTL / phiếu lương; ghim lại commit (đóng góp) -->
<!-- [2026-12-16 04:17 PM khanhtd] PHASE-044 — G08 có mã: R10 tờ khai 05/KK-TNCN, lần nộp, khoá bỏ ghi sổ quý đã nộp; ghim lại commit (đóng góp) -->
<!-- [2026-12-16 09:23 PM khanhtd] PHASE-044 — R11: hồ sơ NSU02 là gốc của Danh mục nhân viên DM04; ghim lại commit (đóng góp) -->
<!-- [2026-12-16 11:06 PM khanhtd] PHASE-044 — R12: nhập Excel hồ sơ, người phụ thuộc, hợp đồng, ngày công; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 09:12 AM khanhtd] PHASE-044 — R13 (G15): bảng trích bảo hiểm, danh sách người phụ thuộc, màn NSU18; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 10:34 AM khanhtd] PHASE-044 — G14 + danh mục vùng: quyết định 17/12 (đợt trả lương, số ngày nhắc, thông báo hằng ngày, vùng gắn vùng pháp lý) theo NT-NS-002; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 01:20 PM khanhtd] PHASE-044 — G14 có mã: R14 nhắc hạn / thông báo hằng ngày, R15 danh mục vùng lương; màn NSU09, khối Việc cần làm; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 11:06 AM khanhtd] PHASE-044 — G17: quyết định 17/12 (truy lĩnh / truy thu nhập tay có kỳ gốc, thuế kỳ chi, BH theo kỳ gốc, chặn âm / cảnh báo 30%) theo NT-NS-003; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 11:27 AM khanhtd] PHASE-044 — G17 có mã: R16 truy lĩnh / truy thu, truy đóng BH theo bảng gốc, D02-LT; màn NSU04; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 01:56 PM khanhtd] PHASE-044 — G13: quyết định 17/12 (ngân hàng trả về thì huỷ cả lệnh chi, lương treo vào Việc cần làm không ngưỡng) theo NT-NS-004; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 02:20 PM khanhtd] PHASE-044 — G13 có mã: R17 ngân hàng trả về → huỷ cả lệnh chi, lương treo; màn NSU16 (nút Ngân hàng trả về, khối Lương treo), NSU05 chặn huỷ lẻ; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 02:38 PM khanhtd] PHASE-044 — G11: quyết định 17/12 (nhập tay C12-TS theo quỹ, còn lệch chưa chấp nhận thì chặn nộp BH) theo NT-NS-005; ghim lại commit (đóng góp) -->
<!-- [2026-12-17 02:53 PM khanhtd] PHASE-044 — G11 có mã: R18 đối chiếu C12-TS, chặn nộp BH khi lệch chưa chấp nhận; màn NSU17 (cột C12-TS, form Đối chiếu C12); ghim lại commit (đóng góp) -->
<!-- [2026-12-17 02:59 PM khanhtd] PHASE-044 — G12: quyết định 17/12 (trợ cấp ốm đau / thai sản BHXH trả thay lương: trả và ghi sổ cùng bảng lương tháng kỳ trả, Nợ 3383 / Có 334 theo lý do; tiền BHXH về lập phiếu thu ở Quỹ) theo NT-NS-006; ghim lại commit (đóng góp) -->

# Silk — Tính, duyệt, chi lương và nộp các khoản trích theo lương

> Bản nháp. Quy tắc lấy theo mã tại commit ghim; phần G01 của R06 (một chứng từ gộp có chiều nhân viên / chi nhánh theo dòng) là yêu cầu của phiếu nháp, chưa có mã.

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
| R07 | Số phải nộp BH theo mã đơn vị BHXH của từng tỉnh × tháng; chi nhánh cùng tỉnh nộp chung (Q2); một chi nhánh một đơn vị (`NS_BH_BRANCH_TAKEN`); một phiếu gộp các quỹ, ghi sổ mỗi chi nhánh một chứng từ; hạn = cuối tháng của kỳ; chi nhánh đã thuộc đơn vị không nộp BH lẻ (`NS_BH_USE_UNIT`); huỷ cả phiếu, không huỷ lẻ (`NS_BH_GROUPED`) (G05) | `modules/nhan-su/api/bao-hiem.ts#nopBhDonVi` · `modules/nhan-su/api/bao-hiem.ts#luuDonVi` · `modules/nhan-su/api/domain/bao-hiem.ts#deadlineState` |
| R08 | D02-LT: tăng = HĐ có đóng BH bắt đầu trong tháng mà tháng trước chưa đóng; giảm = nghỉ việc, hết HĐ không nối tiếp, RO / Ô / TS ≥ 14 ngày; điều chỉnh = mức đóng (lương HĐ + phụ cấp tính BH) đổi (G04) | `modules/nhan-su/api/domain/bao-hiem.ts#d02Changes` |
| R09 | In 02-LĐTL có cột ký nhận và phiếu lương từng người theo số đã lưu của bảng; bảng chưa duyệt in kèm "BẢN TÍNH THỬ"; dòng nhóm lương bảo mật người in không xem được thì không in; phiếu lương lưu PDF, nhân sự gửi riêng từng người (G06) | `modules/nhan-su/web/in-luong.ts#bang02LDTL` · `modules/nhan-su/web/in-luong.ts#phieuLuong` |
| R10 | Tờ khai 05/KK-TNCN theo quý của cả đơn vị từ bảng lương / đợt thưởng đã ghi sổ: [16] = mọi người cư trú, [24] = phần làm thêm được miễn; [16] ≤ [15], [23] ≤ [20], [42] < [29] / [32] sai thì không ghi nhận nộp, 3335 thiếu chỉ cảnh báo; hạn = cuối tháng đầu quý sau; mỗi lần nộp lưu bản chụp (lần đầu / bổ sung lần n), số không đổi thì không bổ sung (`NS_TK_NO_CHANGE`); quý đã nộp thì bảng trong quý không bỏ ghi sổ (`NS_TK_DA_NOP`); chỉ huỷ ghi nhận lần mới nhất (G08) | `modules/nhan-su/api/domain/to-khai.ts#declare05KK` · `modules/nhan-su/api/domain/to-khai.ts#check05KK` · `modules/nhan-su/api/to-khai.ts#nopToKhai` · `modules/nhan-su/api/to-khai.ts#assertNotDeclared` |
| R11 | Hồ sơ nhân viên NSU02 là gốc của Danh mục nhân viên DM04: mã hồ sơ = mã DM04; lưu / ngừng dùng / dùng lại hồ sơ thì tên và trạng thái dùng ở DM04 theo hồ sơ, ghi chú / cấp cha / thông tin thêm ở DM04 giữ nguyên; người lưu không có quyền danh mục thì hồ sơ vẫn lưu, báo DM04 chưa cập nhật; nhân viên đang dùng ở DM04 chưa có hồ sơ được liệt kê để lập hồ sơ. Ô chọn nhân viên ở phân hệ khác đọc DM04 | `modules/nhan-su/web/dm04.ts#dm04Body` · `modules/nhan-su/web/dm04.ts#chuaCoHoSo` · `modules/nhan-su/web/screens/NhanVienForm.tsx#syncDm04` |
| R12 | Nhập Excel (hồ sơ, người phụ thuộc, hợp đồng, ngày công) đi đúng hàm lưu của form, mỗi dòng một savepoint: dòng sai không chặn dòng đúng, chạy thử không ghi gì; trùng khoá trong tệp chặn dòng sau. Hồ sơ: mã đã có → chỉ ô có giá trị đè lên, giữ người phụ thuộc; mã mới → thêm vào DM04 trước (quyền danh mục) rồi lập hồ sơ. Người phụ thuộc: trùng CCCD / MST / họ tên (không giấy tờ) → thay, không thì thêm. Hợp đồng: chỉ lập Nháp. Ngày công: chỉ ghi đè ngày có trong bảng công đang chấm | `modules/nhan-su/api/nhap-excel.ts#nhapNhanVien` · `modules/nhan-su/api/nhap-excel.ts#nhapNguoiPhuThuoc` · `modules/nhan-su/api/nhap-excel.ts#nhapHopDong` · `modules/nhan-su/api/nhap-excel.ts#nhapNgayCong` · `modules/nhan-su/web/nhap-excel.ts#nhapHoSo` |
| R13 | Báo cáo chỉ đọc (G15): bảng trích bảo hiểm lấy dòng của bảng lương tháng đã ghi sổ / đã chi trong kỳ, số đúng như lúc ghi sổ (không tính lại), nhóm lương bảo mật che số với người không có quyền nhưng tổng vẫn gồm; người phụ thuộc theo tháng xem: đang giảm trừ, sắp hết hạn (tháng kết thúc trong N tháng tính cả tháng đang xem), đã hết, chưa tới tháng; cờ chưa có MST và MST trùng giữa hai nhân viên cùng đang giảm trừ | `modules/nhan-su/api/bao-cao.ts#bangTrichBh` · `modules/nhan-su/api/domain/bao-cao.ts#classifyDependents` |
| R14 | Nhắc hạn (G14): việc chưa xong — nộp BH của đơn vị × kỳ (hạn cuối tháng của kỳ), tờ khai 05/KK-TNCN của quý có bảng đã ghi sổ mà chưa nộp (hạn cuối tháng đầu quý sau, chỉ người xem mọi chi nhánh), đợt trả lương khai ở NSU09 (ngày trả của kỳ T = ngày đã khai ở tháng T hoặc T+1, tháng thiếu ngày lấy ngày cuối; tạm ứng xong khi mọi người có hợp đồng trong kỳ có phiếu tạm ứng, chi lương xong khi bảng lương mọi chi nhánh có nhân viên ở "đã chi") — sắp hạn khi còn ≤ N ngày (cài đặt, mặc định 5), quá hạn khi qua hạn, đợt trả lương chậm từ 15 ngày → phải trả lãi (BLLĐ Điều 97.4). Khối "Việc cần làm" theo phạm vi chi nhánh người xem; mỗi ngày gửi chuông theo quyền, mỗi việc × mức một lần, không số tiền, không tên nhân viên | `modules/nhan-su/api/domain/nhac-han.ts#payDateOf` · `modules/nhan-su/api/domain/nhac-han.ts#remindLevel` · `modules/nhan-su/api/viec-can-lam.ts#collectTodo` · `modules/nhan-su/api/subscribers/nhac-han-daily.ts` |
| R15 | Danh mục vùng lương doanh nghiệp tự khai (mã không đổi, không trùng, ngừng dùng thay xoá), mỗi mục một vùng pháp lý I–IV; hồ sơ chọn mục → vùng lương của hồ sơ = vùng của mục (không gửi ô vùng = giữ mục đang gắn; rỗng = chọn I–IV trực tiếp); mục ngừng dùng không gắn được cho hồ sơ khác; sửa vùng pháp lý của mục → hồ sơ gắn mục đổi theo, bảng đã tính giữ số cũ; mức tiền từng vùng vẫn ở thư viện | `modules/nhan-su/api/viec-can-lam.ts#luuVung` · `modules/nhan-su/api/vung-luong.ts#resolveZone` |
| R16 | Truy lĩnh / truy thu (G17): bảng lương tháng đã ghi sổ / đã chi không sửa; điều chỉnh ở bảng nháp kỳ sau bằng dòng nhập tay (kỳ gốc, số tiền + / −, lý do) — kỳ gốc phải trước kỳ này và người đó có dòng trong bảng tháng đã ghi sổ / đã chi (`NS_TL_ORIGIN_PERIOD`, `NS_TL_ORIGIN_OPEN`); khoản TRUY_LINH / TRUY_THU chịu thuế kỳ chi trả; dòng "lương đóng BH" truy đóng trên phần tăng theo tỷ lệ, trần của bảng gốc, cộng vào BH kỳ này, D02-LT kỳ này dòng điều chỉnh từ kỳ gốc; truy thu không giảm lương đóng BH (`NS_TL_INS_NEGATIVE`); thực lĩnh âm chặn, truy thu vượt trần thu hồi chỉ cảnh báo (`NS_LUONG_TRUY_THU_CAP`); bảng gốc giữ nguyên | `modules/nhan-su/api/domain/truy-linh.ts#checkAdjustments` · `modules/nhan-su/api/domain/truy-linh.ts#backInsurance` · `modules/nhan-su/api/truy-linh.ts#prepareAdjustments` · `modules/nhan-su/api/truy-linh.ts#backInsD02` |
| R17 | Ngân hàng trả về (G13): chỉ lệnh chi đã chuyển; người có quyền huỷ chi lương ghi ngày trả về (không trước ngày chi của lệnh — `NS_LC_BOUNCE_DATE`) và lý do; huỷ **cả lệnh**: mọi phiếu chi lương của lệnh đảo bút toán qua cổng sổ (mỗi phiếu ghi nhận ngay, gọi lại chỉ đảo phần còn lại), lệnh giữ lại ở trạng thái "Ngân hàng trả về", bảng lương về "đã ghi sổ", số còn phải chi trở lại; phiếu của lệnh đã chuyển không huỷ lẻ (`NS_LC_USE_BOUNCE`); lương treo = người của lệnh bị trả về mà bảng chưa chi lại đủ, hiện ở khối Lương treo và Việc cần làm mức quá hạn (không ngưỡng), tự rời khi lệnh mới chuyển đủ | `modules/nhan-su/api/lenh-chi.ts#traVeLenhChi` · `modules/nhan-su/api/chi-luong.ts#huyPhieuChi` · `modules/nhan-su/api/luong-treo.ts#dsLuongTreo` · `modules/nhan-su/api/viec-can-lam.ts#collectTodo` |
| R18 | Đối chiếu C12-TS (G11): số phải đóng phát sinh trong kỳ trên C12-TS nhập tay theo đơn vị BHXH × kỳ, từng quỹ BHXH (gồm TNLĐ-BNN) / BHYT / BHTN, phần DN + NLĐ; so với số trích trên bảng lương = tổng phải nộp của đơn vị × kỳ (cùng số NSU17 nộp), khớp = bằng tới đồng; lệch mà chưa có lý do chấp nhận thì chặn nộp BH đơn vị × kỳ (`NS_C12_MISMATCH`); chấp nhận lệch chỉ người có quyền huỷ chi lương, bắt buộc lý do, chỉ khi đang lệch (`NS_C12_NOT_MISMATCH`); sửa số bỏ chấp nhận cũ; chưa nhập C12 không chặn; số dư sổ theo tài khoản người xem nhập chỉ tham khảo | `modules/nhan-su/api/domain/c12.ts#compareC12` · `modules/nhan-su/api/c12.ts#assertC12` · `modules/nhan-su/api/c12.ts#chapNhanC12` · `modules/nhan-su/api/bao-hiem.ts#nopBhDonVi` |

## Màn và mockup

NSU02 hồ sơ nhân viên (sửa số tài khoản = gửi yêu cầu; đồng bộ DM04, lọc "Có ở DM04, chưa có hồ sơ" → Lập hồ sơ — `NhanVienPage.tsx`), NSU14 đổi số tài khoản nhận lương (duyệt / từ chối / huỷ, lịch sử — `modules/nhan-su/web/screens/DoiStkPage.tsx`), NSU15 tạm ứng lương (danh sách, huỷ phiếu — `TamUngPage.tsx`; tạm ứng nhiều người — `ChiLuongForm.tsx`), NSU04 bảng lương (In 02-LĐTL, In phiếu lương — `in-luong.ts`), NSU05 chi lương / nộp BH (Lập lệnh chi — `LenhChiForm.tsx` theo mockup "Lập lệnh chi lương"; nộp — `ChiLuongForm.tsx`), NSU16 duyệt lệnh chi lương (tiến trình bốn bước, duyệt / trả lại / ghi đã chuyển — `LenhChiPage.tsx` theo mockup "Duyệt lệnh chi lương"), NSU09 cài đặt (số ngày chặn; khối Đơn vị BHXH — `DonViBhxhForm.tsx`), NSU11 thẻ Tờ khai 05/KK (bảng chỉ tiêu tách cư trú / không cư trú, kiểm, hạn nộp, các lần nộp — `ToKhaiTab.tsx`, `ToKhaiNopForm.tsx` theo mockup "Tờ khai 05/KK-TNCN"; chưa có nút Xuất XML, [14] phân bổ), NSU17 nộp BH theo đơn vị BHXH (thẻ Phải nộp có hạn nộp tô màu, Phiếu nộp, D02-LT xuất Excel — `NopBhPage.tsx`, `NopBhForm.tsx`). Nút Nhập từ Excel ở NSU02 (hồ sơ; Thêm ▾ → người phụ thuộc), NSU03 (hợp đồng), NSU06 (ngày công của bảng đang chấm, tệp mẫu điền sẵn) — trình nhập 4 bước qua `@ketoan/ui-kit` (`modules/nhan-su/web/nhap-excel.ts`). Màn danh sách theo khuôn MH11. Mockup trong tài liệu nghiệp vụ (bản 15/12/2026), không đưa vào repo; xuất file ngân hàng (Q3), chứng từ gộp (G01), tệp D02-LT đúng mẫu QĐ 366 chưa có mã. NSU18 báo cáo nhân sự – lương: thẻ bảng trích bảo hiểm, thẻ người phụ thuộc (`modules/nhan-su/web/screens/BaoCaoPage.tsx`). NSU09 thêm nhóm Nhắc hạn, khối Đợt trả lương (`DotTraLuongForm.tsx`), khối Danh mục vùng lương (`VungLuongForm.tsx`); NSU02 ô Nơi làm việc (danh mục vùng); khối Việc cần làm ở NSU05, NSU11, NSU15, NSU16, NSU17 (`ViecCanLam.tsx`); chuông hằng ngày qua thông báo của lõi. NSU04 khối Truy lĩnh / truy thu cho bảng lương đã khoá (`BangLuongForm.tsx`); D02-LT ở NSU17 có dòng điều chỉnh truy đóng. NSU16: nút **Ngân hàng trả về** trên lệnh đã chuyển (hộp ngày + lý do — `LenhChiTraVeForm.tsx`), khối **Lương treo** (`LenhChiPage.tsx`); NSU05: phiếu của lệnh đã chuyển báo "không huỷ lẻ" trước khi gửi (`ChiLuongPage.tsx`). NSU17: cột **C12-TS** ở thẻ Phải nộp, nút **Đối chiếu C12** (form nhập số theo quỹ, chênh, chấp nhận lệch, số dư sổ — `C12Form.tsx`); Nộp BH báo trước khi C12 lệch (`NopBhForm.tsx`).

## Quyết định

- Q044-6 (16/12/2026): miễn thuế làm thêm chỉ phần chênh.
- Q1–Q4 (15/12/2026): chỉ tiêu tờ khai theo mẫu mới; nhiều mã đơn vị BHXH, mỗi tỉnh một mã; ngân hàng chọn sau; chi chuyển khoản một chứng từ gộp.
- 16/12/2026 (G02, khanhtd): lệnh chi duyệt hai cấp — kế toán trưởng rồi chủ đơn vị; bỏ chi lương trực tiếp, chi lương còn lại chỉ qua lệnh chi; tiền mặt là dòng trong lệnh chi, bắt buộc lý do; trong lúc chờ lõi (G01) ghi mỗi người một chứng từ.
- 16/12/2026 (G04, G05, khanhtd): đơn vị BHXH khai ở NSU09 (mã đơn vị, tỉnh, cơ quan nhận, các chi nhánh; một chi nhánh một đơn vị); một phiếu nộp gộp các quỹ mỗi đơn vị × tháng (ghi sổ mỗi chi nhánh một chứng từ trong lúc lõi chưa có chi nhánh theo dòng); hạn nộp = cuối tháng của kỳ lương, nhắc trước 5 ngày; D02-LT: tăng = HĐ có đóng BH bắt đầu trong tháng, giảm = nghỉ việc / hết HĐ / nghỉ RO-Ô-TS ≥ 14 ngày làm việc, điều chỉnh = mức đóng đổi; tệp đúng mẫu QĐ 366 làm khi có mẫu.
- 16/12/2026 (G08, khanhtd): tờ khai 05/KK-TNCN — [16] mọi người cư trú (gồm HĐ dưới 3 tháng); [24] = phần làm thêm / làm đêm cao hơn giờ thường đã miễn, chưa chia [25]–[28]; nộp 3335 thiếu chỉ cảnh báo; ghi nhận đã nộp thì chặn bỏ ghi sổ bảng trong quý, sửa bằng khai bổ sung.
- 16/12/2026 (đồng bộ nhân viên, khanhtd): hồ sơ nhân sự là gốc của Danh mục nhân viên DM04 — lưu hồ sơ thì thêm / sửa tên / ngừng dùng ở DM04; NSU02 liệt kê nhân viên DM04 chưa có hồ sơ để lập; ô chọn nhân viên ở phân hệ khác giữ đọc DM04.
- 16/12/2026 (nhập Excel, khanhtd — giao tự chọn mẫu hợp lý): nhập ở NSU02 hồ sơ, người phụ thuộc, NSU03 hợp đồng, NSU06 chấm công; dùng trình nhập 4 bước như DM04 qua ô ui-kit; hợp đồng nhập vào Nháp; cập nhật hồ sơ không xoá ô bằng ô trống.
- 17/12/2026 (G14, khanhtd): đợt trả lương khai ở NSU09 (ngày, cùng tháng / tháng sau, loại tạm ứng / chi lương); doanh nghiệp đang trả 2 đợt: ngày 30 cùng tháng tạm ứng lương cứng, ngày 15 tháng sau chi phần còn lại; tạm ứng giữ cách tính G07. Nhắc trước N ngày (cài đặt, mặc định 5) chung cho BH, thuế, lương; quá hạn cảnh báo, trả lương chậm từ 15 ngày → "phải trả lãi" (BLLĐ Điều 97.4). Có cả khối "Việc cần làm" trên màn lẫn thông báo tự động hằng ngày, mỗi việc × mức một lần.
- 17/12/2026 (vùng lương, khanhtd): danh mục vùng doanh nghiệp tự khai ở NSU09 (mã, tên, vùng pháp lý I–IV); mức tối thiểu vẫn từ thư viện; hồ sơ chọn mục danh mục thì vùng pháp lý theo mục, sửa vùng pháp lý của mục thì hồ sơ gắn mục đổi theo.
- 17/12/2026 (G17, khanhtd): bảng lương đã khoá điều chỉnh ở bảng kỳ sau bằng dòng truy lĩnh / truy thu nhập tay (kỳ gốc, số tiền, lý do), không tự tính lại kỳ gốc; thuế TNCN tính vào kỳ chi trả; phần thuộc lương đóng BH truy đóng theo tỷ lệ, trần của bảng gốc, nộp cùng kỳ này, lên D02-LT là điều chỉnh từ kỳ gốc; truy thu làm thực lĩnh âm thì chặn (chia sang kỳ sau), vượt 30% thu nhập kỳ thì cảnh báo.
- 17/12/2026 (G13, khanhtd): lệnh chi đã chuyển mà ngân hàng trả về thì ghi "bị trả về" (ngày, lý do) và huỷ cả lệnh — đảo mọi phiếu chi của lệnh, bảng lương về còn phải chi, chi lại bằng lệnh mới; phiếu chi sinh từ lệnh không huỷ lẻ; lương treo (lệnh trả về mà bảng chưa chi lại xong) hiện ở Việc cần làm và chuông hằng ngày, không ngưỡng ngày.
- 17/12/2026 (G11, khanhtd): số trên thông báo C12-TS nhập tay theo đơn vị BHXH × kỳ, từng quỹ BHXH / BHYT / BHTN; lệch với số trích trên bảng lương mà chưa có lý do chấp nhận (kế toán trưởng / chủ đơn vị ghi) thì chặn nộp BH của đơn vị × kỳ đó.
- 17/12/2026 (G12, khanhtd): trợ cấp ốm đau / thai sản / dưỡng sức do BHXH duyệt nhập theo từng người (loại, số quyết định, ngày, số ngày, số tiền, kỳ trả); trả cùng bảng lương tháng của kỳ trả — số còn phải chi cộng thêm, lệnh chi trả luôn; ghi sổ cùng lúc ghi sổ bảng lương đó, mỗi dòng một phiếu Nợ 3383 / Có 334 theo lý do khai ở NSU09 (không vào chi phí); tiền BHXH chuyển về lập phiếu thu ở Quỹ như thường, module không ghi.
- 16/12/2026: lệnh chi ghi sổ khi bấm "đã chuyển"; mẫu tờ khai / tệp làm dữ liệu trước, xuất tệp chờ mẫu; 02-LĐTL và phiếu lương in / PDF, HR gửi.

## Chưa quyết

- G15: mặc định "sắp hết hạn" của người phụ thuộc = 3 tháng (đề xuất, người xem đổi được) — chờ kế toán xác nhận.
- G15: báo cáo tổng hợp quỹ lương (nhóm theo gì, "cố định / biến động" gồm khoản nào) và biến động lương kỳ này – kỳ trước (ngưỡng chênh lệch lớn) — chờ kế toán định nghĩa, chưa có mã.
- G14: số ngày nhắc chung hay tách từng loại BH / thuế / lương (NT-NS-002 §5).
- Vùng lương: đổi vùng pháp lý của mục đang dùng khi có hợp đồng thấp hơn mức tối thiểu vùng mới — chặn hay chỉ cảnh báo (NT-NS-002 §5).
- G17: giảm lương đóng BH hồi tố (thoái thu) qua truy thu chưa hỗ trợ; lãi chậm đóng khi truy đóng chưa tính; trần BHTN khi truy đóng theo vùng hiện tại của hồ sơ (NT-NS-003 §5).
- G13: ngân hàng chỉ trả về vài dòng — có cần trả về từng dòng thay vì huỷ cả lệnh; phí ngân hàng của giao dịch trả về (NT-NS-004 §5).
- G11: chưa nhập C12 thì không chặn nộp (đề xuất); số dư sổ tài khoản BH chỉ tham khảo, không chặn (đề xuất); nhập file C12 từ cổng BHXH; sai số làm tròn của C12 (NT-NS-005 §5).
- G12: trợ cấp không vào thu nhập chịu thuế / BH (đề xuất theo luật); chặn trùng số quyết định cùng người cùng loại (đề xuất); hiện trên phiếu lương, nhập file C70a-HD, đối chiếu tiền BHXH chuyển về — để sau (NT-NS-006 §5).
- Q044-10: tách phiếu nộp đoàn phí.
- Chia [24] vào [25]–[28] theo loại thu nhập miễn (G08) — chờ kế toán.
- Chặn 3 ngày tính theo ngày duyệt đổi số tài khoản (phiếu NT-NS-001 dòng ví dụ) — chờ kế toán xác nhận.
- Kỳ không lập bảng công (nhập công tay ở bảng lương) thì không tạm ứng qua phần mềm được — chờ kế toán xác nhận, hoặc chọn cách tính công khác cho trường hợp này.

## Test

`modules/nhan-su/test/luong.test.ts` · `modules/nhan-su/test/tam-ung.test.ts` · `apps/api/test/nhan-su-b2.test.ts` · `apps/api/test/nhan-su-b4-b5.test.ts` · `apps/api/test/nhan-su-g03-g07.test.ts` · `modules/nhan-su/test/bao-hiem.test.ts` · `apps/api/test/nhan-su-g04-g05.test.ts` · `modules/nhan-su/test/in-luong.test.ts` · `modules/nhan-su/test/to-khai.test.ts` · `apps/api/test/nhan-su-g08.test.ts` · `modules/nhan-su/test/dm04.test.ts` · `modules/nhan-su/test/nhap-excel.test.ts` · `modules/nhan-su/test/nhap-excel-web.test.ts` · `apps/api/test/nhan-su-nhap-excel.test.ts` — run_id `20261216T154608836Z-4141698478ae20f3` (module 158/158), `20261216T154617920Z-4c7c549f3552e4a0` (API 180/180, gồm ca lệnh chi ở `nhan-su-b4-b5.test.ts`, nộp BH theo đơn vị ở `nhan-su-g04-g05.test.ts`), LOCAL_ONLY · `modules/nhan-su/test/bao-cao.test.ts` · `apps/api/test/nhan-su-g15.test.ts` · `modules/nhan-su/test/nhac-han.test.ts` · `apps/api/test/nhan-su-g14.test.ts` — run_id `20261217T034625528Z-d764384242bb7190` (module 168/168), `20261217T034634053Z-526f63707f5ac248` (API 189/189), LOCAL_ONLY · `modules/nhan-su/test/truy-linh.test.ts` · `apps/api/test/nhan-su-g17.test.ts` — run_id `20261217T041452769Z-a134cc9697ce1067` (module 177/177), `20261217T041458021Z-293a6297d3459998` (API 192/192), LOCAL_ONLY · `modules/nhan-su/test/c12.test.ts`

## Nghiệm thu

`docs/nghiem-thu/nhan-su/NT-NS-001-chi-luong-p1.md` (Nháp) · `docs/nghiem-thu/nhan-su/NT-NS-002-nhac-han-vung-luong.md` (Nháp) · `docs/nghiem-thu/nhan-su/NT-NS-003-truy-linh-truy-thu.md` (Nháp) · `docs/nghiem-thu/nhan-su/NT-NS-004-luong-treo.md` (Nháp) · `docs/nghiem-thu/nhan-su/NT-NS-005-doi-chieu-c12.md` (Nháp) · `docs/nghiem-thu/nhan-su/NT-NS-006-bhxh-tra-thay.md` (Nháp).

## Dùng lại

Duyệt đi Workflow lõi (`modules/nhan-su/api/documents/*.workflow.yaml`); ghi sổ qua cổng sổ `@ketoan/ledger-port`. Không dựng sổ lương song song. Nhắc hạn hằng ngày dùng đồng hồ `bizcity.clock.daily` và `ctx.notify.send` của lõi, không dựng lịch / hàng chờ riêng.

## Ghi công

khanhtd (tài liệu nghiệp vụ, chỉ đạo phiên).

## Nguồn

`docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md` · `docs/huong-dan/nhan-su.md`
