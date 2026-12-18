# NT-NS-016 · Báo cáo quỹ lương và biến động lương (G15)
<!-- [2026-12-18 10:03 PM khanhtd] NGHIEM-THU — tạo phiếu từ tài liệu nghiệp vụ lương (bản 15/12/2026) mục G15 (4.6; 6.6 dòng 4), quyết định 18/12/2026 (đóng góp) -->

| | |
|---|---|
| Phân hệ | Nhân sự – lương (`modules/nhan-su`) |
| Màn hình | NSU18 Báo cáo nhân sự (thêm thẻ Quỹ lương, Biến động lương) |
| Bộ phận yêu cầu | Phòng kế toán, quản lý cửa hàng |
| Ngày tạo | 18/12/2026 |
| Trạng thái | Đã chốt 18/12/2026 (phương án đề xuất: nhóm theo chi nhánh × bộ phận × nhóm chi phí; biến động theo người, ngưỡng 10%) |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị

Xem quỹ lương từng tháng theo cửa hàng, bộ phận, tách phần cố định / biến động để kiểm soát chi phí; thấy ngay người có thu nhập thay đổi lớn so với tháng trước để soát lại trước khi chi.

## 2. Hiện trạng

- NSU18 đã có bảng trích bảo hiểm, danh sách người phụ thuộc, chi phí nhân sự / doanh thu (G24 — theo chi nhánh, không tách khoản).
- Dòng bảng lương đã ghi sổ lưu `gross`, `employer_ins` và kết quả tính (`result.earnings` từng khoản).

## 3. Quy tắc

1. **Nguồn:** dòng của mọi bảng đã ghi sổ / đã chi có kỳ là tháng xem — bảng lương, đợt thưởng, quyết toán nghỉ việc, bảng chi cộng tác viên. Số đúng như lúc ghi sổ, không tính lại.
2. **Quỹ lương** nhóm theo chi nhánh của bảng × bộ phận của hồ sơ (`org_unit_code`, trống = "Chưa gắn bộ phận") × nhóm chi phí của hồ sơ. Mỗi dòng: số người, **lương cố định**, **lương biến động**, tổng thu nhập, BH + KPCĐ doanh nghiệp đóng, tổng chi phí.
3. **Cố định** = khoản "Lương cơ bản" + "Phụ cấp tính đóng BHXH" của bảng lương tháng. **Biến động** = tổng thu nhập − cố định (làm thêm, làm đêm, năng suất, khoản cộng, thưởng, truy lĩnh, phần quy đổi lương net, khoản quyết toán nghỉ việc, chi cộng tác viên).
4. **Biến động lương** theo người: tổng thu nhập tháng xem và tháng trước (cùng nguồn, cộng mọi chi nhánh trong phạm vi xem), chênh, % chênh = chênh / tháng trước. Đánh dấu khi |%| ≥ ngưỡng (mặc định 10%, người xem đổi 1–100). Tháng trước bằng 0 → "Mới có thu nhập"; tháng xem bằng 0 → "Không còn thu nhập".
5. **Quyền:** quyền xem bảng lương; chỉ chi nhánh được giao. Nhóm lương bảo mật: người không có quyền xem lương bảo mật thấy tên, không thấy số ở biến động lương; tổng quỹ lương vẫn gồm.
6. Chỉ đọc, không ghi sổ, không viết số tài khoản.

## 4. Không được sai

- Cố định + biến động = tổng thu nhập; tổng thu nhập + DN đóng = tổng chi phí; tổng quỹ lương tháng = tổng chi phí nhân sự G24 cùng phạm vi.
- Người lương bảo mật không lộ số với người không có quyền.

## 5. Tình huống nghiệm thu (dữ liệu giả)

| # | Tình huống | Kết quả đúng |
|---|---|---|
| 1 | NV A bán hàng CN01, bộ phận BH1: lương cơ bản 10.000.000, phụ cấp BH 1.000.000, làm thêm 500.000 | Cố định 11.000.000, biến động 500.000 |
| 2 | Cùng tháng có đợt thưởng 2.000.000 cho A | Biến động thêm 2.000.000 |
| 3 | A tháng trước 10.000.000, tháng này 11.500.000 | Chênh 1.500.000 = 15% → đánh dấu |
| 4 | B tháng trước 10.000.000, tháng này 10.500.000 | 5% → không đánh dấu |
| 5 | C mới vào tháng này | "Mới có thu nhập" |
| 6 | Người xem không có quyền lương bảo mật, D lương bảo mật | Thấy tên D, không thấy số; tổng quỹ gồm D |

## 6. Đã làm

<!-- [2026-12-18 10:19 PM khanhtd] PHASE-044 — G15 / NT-NS-016: đã làm (đóng góp) -->
- API: `GET /api/v1/m/nhan-su/bao-cao/quy-luong`, `GET /api/v1/m/nhan-su/bao-cao/bien-dong-luong` (quyền xem bảng lương, phạm vi chi nhánh được giao); đọc `fundLines` (`modules/nhan-su/api/store-bc.ts`), tính ở `fixedOf`, `payrollFund`, `payVariance` (`modules/nhan-su/api/domain/bao-cao.ts`).
- Màn: NSU18 thẻ **Quỹ lương**, **Biến động lương**.
- Test: `modules/nhan-su/test/bao-cao.test.ts` (tình huống 1–5, ngưỡng đổi, giảm cũng đánh dấu); `apps/api/test/nhan-su-g15.test.ts` (chỉ bảng đã ghi sổ, tổng khớp chi phí nhân sự G24, tình huống 6, mới / không còn thu nhập, ngưỡng sai → 400, lọc chi nhánh).
- Bằng chứng (LOCAL_ONLY): module 234 / 234 `20261218T151843776Z-e05f3f67560cb2e3`; API 247 / 247 `20261218T151052693Z-0463f685871f7742`. Đột biến tính cố định cho cả bảng thưởng và bỏ trị tuyệt đối ở ngưỡng: 2 ca đỏ.
