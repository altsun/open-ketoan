# NT-NS-001 · Chi lương kỳ 01/2027 — tạm ứng, số tài khoản, lệnh chi gộp, nộp BH theo tỉnh, 02-LĐTL
<!-- [2026-12-16 09:30 AM khanhtd] NGHIEM-THU — tạo phiếu từ tài liệu nghiệp vụ lương (bản 15/12/2026), mục G01–G07 (đóng góp) -->

| | |
|---|---|
| Phân hệ | Nhân sự – lương (`modules/nhan-su`) |
| Màn hình | NSU01 hồ sơ nhân viên, NSU05 chi lương / nộp BH, NSU04 bảng lương |
| Bộ phận yêu cầu | Phòng kế toán, HR |
| Ngày tạo | 16/12/2026 |
| Trạng thái | Nháp |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị

Chạy kỳ lương đầu tiên (01/2027) mà không chi nhầm: tạm ứng không vượt công đã làm, không chi vào số tài khoản vừa đổi chưa kiểm, một ủy nhiệm chi cho cả bảng nhưng sổ vẫn theo dõi 33411 từng người, lệnh chi có hai người duyệt, số phải nộp BH tách theo mã đơn vị BHXH từng tỉnh.

## 2. Khai báo trước

- Hồ sơ nhân viên có mã ở danh mục nhân viên (DM04), hợp đồng đang hiệu lực, số tài khoản ngân hàng.
- Bảng công kỳ đang mở (để tính công đã làm khi tạm ứng).
- Cài đặt NSU09: lý do chi lương, lý do nộp từng quỹ, mã cơ quan nhận; số ngày chặn chi sau khi đổi số tài khoản (mặc định 3).
- Chi nhánh khai tỉnh; mỗi tỉnh một mã đơn vị BHXH (Q2, chốt 15/12/2026).

## 3. Các bước thao tác

1. HR lập tạm ứng nhiều người cho kỳ (G07).
2. HR sửa số tài khoản của một nhân viên → hệ thống tạo yêu cầu đổi, người khác duyệt (G03).
3. Kế toán thanh toán lập lệnh chi từ bảng lương đã ghi sổ (G01).
4. Kế toán trưởng duyệt cấp 1, chủ đơn vị / giám đốc tài chính duyệt cấp 2; người lập không duyệt, một người không duyệt cả hai cấp (G02). <!-- [2026-12-16 01:36 PM khanhtd] NGHIEM-THU — G02 chốt 16/12: hai cấp KTT → chủ đơn vị; bỏ chi lương trực tiếp; tiền mặt là dòng trong lệnh chi có lý do; G01 tạm mỗi người một chứng từ (đóng góp) -->
   - Chi lương còn lại của bảng **chỉ** qua lệnh chi đã duyệt; tạm ứng giữa kỳ (G07) vẫn lập phiếu trực tiếp.
   - Người không chi chuyển khoản được (thiếu / vừa đổi số tài khoản) bị loại khỏi lệnh chi, hoặc chuyển dòng đó sang tiền mặt; dòng tiền mặt bắt buộc ghi lý do, hai người duyệt lệnh là duyệt luôn ngoại lệ (Nợ 334 / Có 111).
   - Trong lúc lõi chưa có chiều nhân viên theo dòng (G01, obs-0006), bấm "đã chuyển" sinh mỗi người một chứng từ; lệnh chi vẫn gộp ở màn hình và bảng kê.
5. Kế toán đánh dấu ngân hàng đã chuyển → ghi sổ (quyết định 16/12/2026: ghi sổ lúc bấm "đã chuyển").
6. In 02-LĐTL có cột ký nhận và phiếu lương từng người (G06).
7. Lập số phải nộp BH theo mã đơn vị BHXH × tháng, dữ liệu D02-LT (G04, G05).

## 4. Số liệu đầu vào

Dữ liệu giả.

| Nhân viên | Lương HĐ + phụ cấp BH | Công chuẩn | Công đã làm đến ngày tạm ứng | Đã tạm ứng | Xin tạm ứng |
|---|---|---|---|---|---|
| NV-A | 26.000.000 | 26 | 10 | 0 | 8.000.000 |
| NV-B | 26.000.000 | 26 | 10 | 5.000.000 | 6.000.000 |
| NV-C (hồ sơ nghỉ việc đã duyệt) | 13.000.000 | 26 | 12 | 0 | 1.000.000 |

## 5. Kết quả mong đợi

**Trên chứng từ / màn hình:**

| Mục | Mong đợi |
|---|---|
| Trần tạm ứng NV-A | 26.000.000 / 26 × 10 = 10.000.000 → 8.000.000 được |
| NV-B | đã 5.000.000 + 6.000.000 = 11.000.000 > 10.000.000 → chặn `NS_CHI_ADV_OVER_WORKED` |
| NV-C | chặn `NS_CHI_TERMINATED` |
| Tạm ứng nhiều người | một dòng sai thì cả lần lập không ghi |
| Chi chuyển khoản, nhân viên chưa có số tài khoản | chặn `NS_CHI_BANK_MISSING` |
| Số tài khoản được duyệt đổi ngày 10 | chi chuyển khoản ngày 11, 12, 13 bị chặn `NS_CHI_BANK_HOLD` (ngày đổi nằm trong 3 ngày trước ngày chi); từ ngày 14 chi được |
| Sửa số tài khoản ở hồ sơ | hồ sơ giữ số cũ tới khi duyệt; người gửi không tự duyệt |

**Bút toán:**

| Nợ | Có | Số tiền | Ghi chú |
|---|---|---|---|
| 33411 (chiều nhân viên NV-A) | 1121 | 8.000.000 | tạm ứng |
| 33411 (chiều nhân viên từng dòng) | 1121 | tổng còn phải chi | lệnh chi gộp, ghi lúc bấm "đã chuyển" |

**Báo cáo phải thấy:** đối chiếu 33411 theo nhân viên = 0 sau khi chi đủ.

**Sai số làm tròn chấp nhận:** 0đ.

## 6. Trường hợp lệch chuẩn

| # | Làm thế này | Phần mềm phải |
|---|---|---|
| 1 | Tạm ứng cho kỳ đã gửi duyệt bảng lương | chặn `NS_CHI_RUN_LOCKED` |
| 2 | Tạm ứng khi kỳ chưa có bảng công | chặn `NS_CHI_ADV_NO_TIMESHEET` |
| 3 | Người gửi đổi số tài khoản tự duyệt | chặn `NS_STK_SOD` |
| 4 | Gửi đổi số tài khoản khi còn một yêu cầu chờ duyệt | chặn `NS_STK_PENDING` |
| 5 | Chi tiền mặt (ngoại lệ) | không kiểm số tài khoản; thiếu lý do ngoại lệ thì chặn `NS_LC_CASH_NOTE` |
| 6 | Người lập lệnh chi tự duyệt, hoặc người đã duyệt cấp 1 duyệt tiếp cấp 2 | chặn `NS_LC_SOD` |
| 7 | Lập lệnh chi thứ hai khi bảng còn một lệnh chưa chuyển | chặn `NS_LC_OPEN` |
| 8 | Bấm "đã chuyển" khi lệnh chưa đủ hai cấp duyệt | chặn (trạng thái) |
| 9 | Số tài khoản trên lệnh khác hồ sơ lúc bấm "đã chuyển" (vừa duyệt đổi) | chặn `NS_LC_BANK_CHANGED`, trả lại lệnh để lập lại |

## 7. Kết quả chạy
| | |
|---|---|
| Ngày chạy | |
| Bản code (commit) | |
