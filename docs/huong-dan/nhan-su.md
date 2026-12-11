# Nhân sự – tiền lương – bảo hiểm (NSU02–NSU09)

<!-- [2026-12-11 05:30 PM khanhtd] PHASE-044 — B4–B5: hướng dẫn sử dụng nhân sự – lương – bảo hiểm (đóng góp) -->

Quản lý hồ sơ nhân viên và hợp đồng lao động, tính lương tháng (bảo hiểm, đoàn phí, thuế TNCN), duyệt và ghi sổ bảng lương, chi lương, tạm ứng, nộp bảo hiểm, kinh phí công đoàn và thuế.

| Mã | Màn | Đường dẫn | Ai dùng |
|---|---|---|---|
| NSU02 | Hồ sơ nhân viên | `/app/nhan-su` | kế toán, kế toán trưởng, chủ đơn vị |
| NSU03 | Hợp đồng lao động | `/app/nhan-su/hop-dong` | kế toán lập, kế toán trưởng duyệt |
| NSU04 | Bảng lương | `/app/nhan-su/bang-luong` | kế toán lập, kế toán trưởng / chủ đơn vị duyệt, ghi sổ |
| NSU05 | Chi lương, nộp BH / thuế | `/app/nhan-su/chi-luong` | kế toán lập phiếu, kế toán trưởng huỷ phiếu |
| NSU09 | Cài đặt nhân sự – lương | `/app/nhan-su/cai-dat` | kế toán trưởng, chủ đơn vị |

Chưa có: chấm công, phép năm, thưởng và lương tháng 13, quyết toán thuế TNCN, nghỉ việc, lương năng suất cửa hàng. Trong lúc chờ, nhập số công và khoản thưởng tay ở bảng lương.

## 1. Thiết lập một lần (kế toán trưởng)

Làm đủ các bước này trước khi ghi sổ bảng lương đầu tiên. Thiếu bước nào thì màn báo đúng chỗ thiếu khi ghi sổ hoặc lập phiếu.

1. **Danh mục đối tượng**: thêm ba đối tượng nhận khoản phải nộp: cơ quan BHXH, công đoàn, cơ quan thuế. Ghi lại mã.
2. **Lý do – tài khoản (ACC18)**: thêm các lý do loại **journal** (phiếu kế toán) với cặp Nợ / Có. Ví dụ theo hệ thống tài khoản mẫu:

   | Dùng cho | Nợ | Có |
   |---|---|---|
   | Trừ đoàn phí vào lương | 334 | 3382 |
   | Thu hồi bồi thường trừ lương | 334 | 1388 |
   | Chi lương, tạm ứng bằng tiền mặt | 334 | 1111 |
   | Chi lương chuyển khoản | 334 | 1121 (tài khoản ngân hàng chi lương) |
   | Nộp BHXH | 3383 | 1121 |
   | Nộp BHYT | 3384 | 1121 |
   | Nộp BHTN | 3386 | 1121 |
   | Nộp KPCĐ, đoàn phí | 3382 | 1121 |
   | Nộp thuế TNCN | 3335 | 1121 |

   Mỗi cách trả tiền (tiền mặt, từng tài khoản ngân hàng) là **một lý do riêng**, vì lý do mang cả tài khoản tiền.
   Lý do trừ đoàn phí phải ghi Có đúng tài khoản mà lý do nộp KPCĐ ghi Nợ.
3. **NSU09 Cài đặt nhân sự – lương**: điền số cấp duyệt, ba mã cơ quan nhận, các mã lý do ở bước 2. Nhập lý do đổi rồi bấm **Lưu cài đặt**. Mỗi lần lưu là một phiên bản mới; bút toán đã ghi không đổi theo.
4. **Quy tắc hạch toán (ACC41)**: kiểm các khoá tài khoản bảng lương (`payroll_*`: phải trả người lao động, chi phí lương theo nhóm, BHXH, BHYT, BHTN, KPCĐ, thuế TNCN). Gói nền đã đặt sẵn; chỉ đổi khi đơn vị dùng tài khoản khác.
5. **Phân quyền**: chỉ chủ đơn vị có quyền xem lương nhóm bảo mật. Cấp thêm cho người khác ở màn phân quyền nếu cần.

## 2. Hồ sơ nhân viên (NSU02)

1. Bấm **+ Thêm**. Mã nhân viên phải có ở **Danh mục nhân viên (DM04)**. Người có quyền danh mục lưu hồ sơ thì mã tự được thêm vào DM04.
2. Bắt buộc: mã, họ tên, ngày vào làm, chi nhánh, vùng lương. CCCD (12 số) và MST (10 hoặc 12 số) sai dạng thì không lưu được. Để trống thì màn nhắc.
3. Ô dùng khi tính lương và ghi sổ:
   - **Đoàn viên công đoàn**: bảng lương trừ đoàn phí.
   - **Cá nhân cư trú**: chưa hỗ trợ người không cư trú, bảng lương sẽ chặn.
   - **Nhóm chi phí lương**: trực tiếp sản xuất, quản lý phân xưởng, bán hàng, quản lý doanh nghiệp. Quyết định tài khoản chi phí khi ghi sổ.
   - **Bộ phận**: mã phòng ban trên sổ (không bắt buộc).
   - **Mã đối tượng (công nợ)**: mã của nhân viên ở danh mục đối tượng. Cần khi trừ lương thu hồi bồi thường hoặc khoản trừ khác.
   - **Bảo mật lương**: người không có quyền xem lương bảo mật thấy tên nhưng không thấy số của người này.
4. Thêm **người phụ thuộc** (tên, quan hệ, từ tháng, đến tháng) để giảm trừ gia cảnh.
5. Không xoá hồ sơ. Nhân viên nghỉ: bấm **Ngừng dùng**.

## 3. Hợp đồng lao động (NSU03)

1. Kế toán lập hợp đồng: loại (thử việc, xác định thời hạn, không xác định thời hạn), ngày bắt đầu, ngày kết thúc, lương cơ bản, phụ cấp tính đóng BHXH, có đóng bảo hiểm không.
2. Máy kiểm theo tham số pháp lý tại ngày bắt đầu:
   - lương không thấp hơn lương tối thiểu vùng;
   - thời gian thử việc đúng hạn;
   - hợp đồng xác định thời hạn không quá 36 tháng và không ký lần thứ ba;
   - không chồng thời gian với hợp đồng khác.
3. Kế toán trưởng bấm **Duyệt**. Hợp đồng đã duyệt không sửa được; thay đổi thì lập hợp đồng mới. Hợp đồng sắp hết hạn trong 30 ngày có nhắc.

Chỉ nhân viên có **hợp đồng đã duyệt** trong kỳ mới vào bảng lương.

## 4. Lương hằng tháng

### Bước 1: Tạm ứng giữa tháng (NSU05, nếu có)

1. Vào **Chi lương, nộp BH / thuế**, bấm **+ Tạm ứng**.
2. Chọn nhân viên, kỳ lương sẽ trừ, số tiền, ngày chi. Lý do để trống thì dùng lý do chi lương ở NSU09.
3. Bấm **Lập phiếu**. Phiếu ghi sổ ngay: Nợ 334 của nhân viên, Có tiền.

Bảng lương kỳ đó đã gửi duyệt thì không lập tạm ứng được nữa. Khi đó chọn kỳ sau, hoặc nhờ người duyệt trả bảng về nháp.

### Bước 2: Lập và tính bảng lương (NSU04, kế toán)

1. Bấm **+ Lập bảng lương**, chọn kỳ, chi nhánh, công chuẩn của tháng, chính sách đơn vị: % đoàn phí và trần, số ngày nghỉ không lương thì không đóng BH, mức miễn thuế tiền ăn ca, trần thu hồi.
2. Bảng tự lấy mọi nhân viên đủ điều kiện, mặc định đủ công, tính ngay. Mỗi kỳ × chi nhánh chỉ có một bảng chưa huỷ.
3. Nhập từng dòng: công hưởng lương, nghỉ không lương, giờ làm thêm (ngày thường, nghỉ tuần, lễ), giờ đêm, năng suất, ăn ca, phụ cấp khác, tạm ứng nhập tay (tạm ứng chi ngoài phần mềm), thu hồi, trừ khác.
4. Bấm **Tính lại**. Máy tính lại cả bảng với hồ sơ, hợp đồng và tham số pháp lý tại ngày cuối kỳ. Dòng sai được tô đỏ; khi có lỗi chặn thì không dòng nào được lưu.
5. Cột cuối: tổng thu nhập, BH người lao động, đoàn phí, thuế TNCN, **thực lĩnh**, **chuyển khoản** (thực lĩnh − tạm ứng).

Tham số pháp lý (lương cơ sở, tối thiểu vùng, tỷ lệ bảo hiểm, biểu thuế) lấy từ thư viện tham số. Màn ghi rõ phiên bản thư viện và ngày đọc.

### Bước 3: Gửi duyệt và duyệt (NSU04)

1. Kế toán bấm **Gửi duyệt**. Bảng bị khoá, không tính lại được.
2. Kế toán trưởng hoặc chủ đơn vị mở bảng:
   - **Duyệt**: nếu cài 2 cấp, nút đầu là **Duyệt cấp 1**; người thứ hai bấm **Duyệt** để xong.
   - **Trả lại** (nhập lý do): bảng về nháp để kế toán sửa. Lý do hiện ở đầu bảng.
3. **Phân tách nhiệm vụ**: người tính lại lần cuối và người gửi duyệt không được duyệt; hai cấp phải là hai người khác nhau. Vi phạm thì máy báo "phân tách nhiệm vụ".

### Bước 4: Ghi sổ (NSU04, người duyệt)

Bấm **Ghi sổ** trên bảng đã duyệt. Phần mềm lập **một chứng từ bảng lương** (số `BL-<kỳ>-<chi nhánh>`, ngày cuối kỳ):

| Nợ | Có | Số tiền |
|---|---|---|
| Chi phí lương theo nhóm (622 / 627 / 641 / 642) | 334 từng nhân viên | tổng thu nhập |
| Chi phí theo nhóm | 3383 / 3384 / 3386 / 3382 (cơ quan nhận) | phần doanh nghiệp đóng |
| 334 từng nhân viên | 3383 / 3384 / 3386 | BH người lao động |
| 334 | 3335 (cơ quan thuế) | thuế TNCN khấu trừ |
| 334 | tài khoản Có của lý do (3382, 1388…) | đoàn phí, thu hồi, trừ khác |

Sau bút toán này, số dư 334 của mỗi người bằng thực lĩnh trừ tạm ứng đã chi.
Thiếu lý do khoản trừ ở NSU09 thì máy chặn trước, không ghi gì. Thiếu cơ quan nhận, hoặc kỳ đã khoá sổ, thì sổ từ chối.

**Bỏ ghi sổ** (kế toán trưởng / chủ đơn vị, nhập lý do): đảo bút toán và đưa bảng về nháp. Sau đó tính lại, duyệt lại rồi ghi sổ lại. Chỉ làm được khi bảng **chưa có phiếu chi / nộp** nào. Đã chi thì huỷ phiếu trước, hoặc điều chỉnh ở kỳ sau.

### Bước 5: Chi lương (NSU05)

1. Chọn bảng đã ghi sổ. Bảng trên cùng hiện từng người: thực lĩnh, tạm ứng, đã chi, **còn phải chi**.
2. Bấm **Chi lương**, bỏ chọn người chưa chi, chọn ngày và lý do (tiền mặt hay chuyển khoản), bấm **Lập phiếu**.
3. Mỗi người một phiếu, đúng số còn phải chi (Nợ 334 / Có tiền). Chi đủ mọi người thì bảng chuyển sang **Đã chi lương**.

### Bước 6: Nộp BH, KPCĐ, thuế (NSU05)

1. Bảng bên phải hiện từng khoản: phải nộp, đã nộp, còn.
   - BHXH, BHYT, BHTN = phần người lao động + phần doanh nghiệp.
   - KPCĐ = phần doanh nghiệp + đoàn phí đã trừ lương.
   - Thuế TNCN = thuế đã khấu trừ.
2. Bấm nút khoản cần nộp. Số nộp mặc định là số còn phải nộp; nộp từng phần được, nộp vượt thì bị chặn.
3. Phiếu ghi Nợ 338x / 3335 của cơ quan nhận, Có tiền.

### Bước 7: Đối chiếu 334 (NSU05)

Nhập tài khoản phải trả người lao động (ví dụ 33411), bấm **Đối chiếu 334**. Máy so số còn phải chi của từng người với số dư sổ theo nhân viên; dòng lệch được tô màu.
Lệch thường do tạm ứng nhập tay (chi ngoài phần mềm) hoặc bút toán 334 lập tay không gắn nhân viên.

### Huỷ phiếu (NSU05, kế toán trưởng)

Chọn phiếu, bấm **Huỷ phiếu**, nhập lý do. Bút toán bị đảo; phiếu vẫn còn với trạng thái "Đã huỷ". Huỷ phiếu chi lương thì số còn phải chi trở lại, bảng về **Đã ghi sổ**.

## 5. Lỗi thường gặp

| Báo | Nghĩa | Làm gì |
|---|---|---|
| NS_BL_NO_EMPLOYEE | Kỳ này chi nhánh không ai có hợp đồng đã duyệt | Duyệt hợp đồng ở NSU03 |
| NS_BL_EXISTS | Kỳ × chi nhánh đã có bảng chưa huỷ | Mở bảng cũ, hoặc huỷ bảng cũ |
| NS_LUONG_PAID_DAYS | Công hưởng lương vượt công chuẩn | Sửa công hoặc công chuẩn |
| NS_LUONG_OT_CAP | Giờ làm thêm vượt trần tháng | Kiểm lại giờ làm thêm |
| NS_LUONG_NON_RESIDENT | Có người không cư trú (chưa hỗ trợ) | Sửa hồ sơ nếu nhầm, hoặc ngừng dùng hồ sơ |
| Phân tách nhiệm vụ (NS_BL_SOD) | Người tính / người gửi / người duyệt cấp 1 tự duyệt | Nhờ người khác duyệt |
| NS_SO_REASON_MISSING | Có khoản trừ mà chưa khai lý do | Khai ở NSU09 |
| NS_BL_HAS_PAYMENTS | Bỏ ghi sổ khi đã có phiếu chi / nộp | Huỷ phiếu ở NSU05 trước |
| NS_CHI_RUN_LOCKED | Tạm ứng khi bảng kỳ đó đã gửi duyệt / ghi sổ | Chọn kỳ sau, hoặc trả bảng về nháp |
| NS_CHI_OVERPAID | Nộp / chi vượt số còn phải trả | Giảm số tiền |
| NS_CHI_NOTHING | Không còn gì phải chi / nộp | Tải lại; người khác có thể vừa chi |
| NS_CHI_REASON_MISSING | Chưa chọn lý do và chưa có lý do mặc định | Khai ở NSU09 hoặc chọn lý do trên phiếu |
| NS_CHI_REMIT_MISSING / NS_CHI_REMIT_UNKNOWN | Chưa khai cơ quan nhận, hoặc mã chưa có ở danh mục đối tượng | Khai ở NSU09, thêm đối tượng ở danh mục |
| Sổ không nhận phiếu / bảng lương | Lý do không có hoặc không phải loại journal, thiếu đối tượng, kỳ đã khoá | Sửa lý do ở ACC18 / khoá tài khoản ở ACC41; mở kỳ |

## 6. Còn chờ kế toán trưởng chốt

- **Q044-6**: miễn thuế tiền làm thêm, làm đêm toàn bộ hay chỉ phần chênh. Hiện theo thư viện: miễn toàn bộ.
- **Q044-10**: đoàn phí nộp chung phiếu KPCĐ hay tách riêng. Hiện gộp chung.
- Số cấp duyệt mặc định (hiện 1 cấp).
- Tham số pháp lý trong thư viện chưa được kế toán trưởng xác nhận; màn bảng lương ghi rõ điều này.
