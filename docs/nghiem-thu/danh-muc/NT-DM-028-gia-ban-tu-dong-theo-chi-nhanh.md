# NT-DM-028 · Giá bán tự động theo chi nhánh: cài đặt chung một giá toàn quốc / theo chi nhánh
<!-- [2026-12-15 03:50 PM Võ Hoàng] NGHIEM-THU — tạo phiếu theo yêu cầu 15/12, chốt cùng ngày (đóng góp) -->

| | |
|---|---|
| Phân hệ | Danh mục (bảng giá bán) · Mua hàng (bảng giá mua) · Kho (giá vốn) · Bán hàng (máy bán, BH10 đọc giá) |
| Màn hình | DM14 Bảng giá bán (ô chọn phạm vi, bảng giá tự động từng chi nhánh, xem trước); DM10 thẻ Giá bán; MH38 Bảng giá mua |
| Bộ phận yêu cầu | Phòng kế toán |
| Ngày tạo | 15/12/2026 |
| Trạng thái | Chờ nghiệm thu (chốt 15/12/2026) |

## 1. Yêu cầu

NT-DM-027 tính giá bán cố định từ **giá nhập NCC cao nhất mọi nơi**, ra **một giá cho cả nước**. TGS có 11 chi nhánh lớn, giá nhập mỗi chi nhánh một khác, các shop cùng chi nhánh bán chung giá. Lấy giá cao nhất toàn quốc làm shop ở chi nhánh nhập rẻ bán đắt hơn mức cần.

Cần một **cài đặt chung** chọn: một giá toàn quốc (như hiện nay, cho đơn vị khác dùng) hoặc **giá theo chi nhánh** (TGS bật).

## 2. Chốt (15/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Các lựa chọn | **Một giá toàn quốc** (mặc định, giữ như NT-DM-027) · **Giá theo chi nhánh** |
| 2 | "Chi nhánh" là gì | Đơn vị có **tên cấp "Chi nhánh"** ở sơ đồ tổ chức. Shop dùng giá của **chi nhánh gần nhất phía trên**; mọi shop cùng chi nhánh chung giá. Không phụ thuộc cách cài nhóm tính giá vốn |
| 3 | Giá làm gốc của một chi nhánh | Theo thứ tự: (1) giá nhập NCC khai cho **chính chi nhánh** (hoặc đơn vị bên dưới) → (2) khai ở **cấp trên** gần nhất (vd Miền) → (3) khai ở **Công ty** (ô đơn vị khai giá để trống) → (4) **giá vốn bình quân của chi nhánh** (các nhóm tính giá của shop trong chi nhánh, kỳ đã tính gần nhất) → không có thì cảnh báo, giữ giá cũ. Trong một mức có nhiều giá NCC thì lấy **cao nhất** |
| 4 | Giá vốn | Giữ tính **theo chi nhánh** như đang cài (phạm vi tính giá vốn, 0153) — không đổi |
| 5 | Cảnh báo chênh giá | Trong mức được dùng của một chi nhánh, giá NCC cao nhất **chênh trên 15%** so với thấp nhất → cảnh báo (vẫn ghi theo giá cao nhất) để kiểm lại dòng giá ở MH38 |

Công thức giữ như NT-DM-025 / 027: **làm tròn (giá làm gốc × hệ số quy đổi × (1 + tỷ lệ lãi / 100) × (1 + thuế bán ra / 100)) đến 500 đ gần nhất.**

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | DM14 Bảng giá bán | Không có lựa chọn | Đầu màn: **Cài đặt chung · Phạm vi giá bán tự động**: ○ Một giá toàn quốc ○ Giá theo chi nhánh (quyền `settings:write`, hỏi lại trước khi đổi). Đổi là ghi lại giá tự động ngay, báo số ô đổi + cảnh báo |
| 2 | Bảng giá tự động | Một bảng `TU-DONG` cho cả đơn vị | Giữ `TU-DONG` (toàn công ty). Theo chi nhánh: thêm mỗi chi nhánh một bảng **`TU-DONG-<mã chi nhánh>`** ("Bảng giá tự động — <tên chi nhánh>"), phần mềm tự ghi, chỉ xem |
| 3 | Máy bán / BH10 lấy giá (khung nhìn `branch_prices`) | Tự động = bảng `TU-DONG` | Theo chi nhánh: tự động = bảng của **chi nhánh gần nhất phía trên shop** → thiếu thì `TU-DONG`. Thứ tự với bảng giá công ty / bảng giá chi nhánh khai tay **giữ nguyên** (NT-DM-024: hàng chính công ty → tự động; hàng thường chi nhánh khai tay → tự động → công ty) |
| 4 | Đổi về một giá toàn quốc | — | Các bảng chi nhánh tắt **Đang dùng** (giữ dữ liệu); máy bán dùng lại `TU-DONG` ngay. Bật lại thì dùng lại các bảng cũ |
| 5 | Ghi lại giá tự động (bấm Cập nhật giá tự động, tính giá vốn, sửa giá mua, lưu mặt hàng, đổi tỷ lệ lãi) | Chỉ `TU-DONG` | Ghi cả bảng các chi nhánh khi đang theo chi nhánh. Đơn vị thôi là chi nhánh (đổi tên cấp / ngừng dùng) → bảng của nó tắt Đang dùng |
| 6 | Cảnh báo | Thiếu giá gốc / % lãi | Thêm: *"CN HN01: giá nhập NCC (chi nhánh) chênh 20% — thấp nhất 250.000, cao nhất 300.000 / ĐVT gốc; vẫn ghi theo giá cao nhất, kiểm lại dòng giá ở MH38"*. Cảnh báo của bảng chi nhánh có tiền tố "CN …" |
| 7 | DM14 xem trước theo tỷ lệ lãi | Gốc toàn quốc | Xem trước **bảng của một chi nhánh** dùng giá gốc của chi nhánh đó; nguồn giá vốn ghi *"giá vốn bình quân kỳ MM/YYYY · CN …"* |
| 8 | DM10 thẻ Giá bán | Dòng "Giá bán cố định" | Thêm mỗi chi nhánh một dòng **"Giá bán cố định · CN …"** khi đang theo chi nhánh |
| 9 | Báo kết quả (đổi phạm vi, bấm Cập nhật giá tự động) — góp ý 16/12 | Hộp `window.alert` một đoạn chữ dài, cắt 8 cảnh báo | **Hộp kết quả** (khung Modal chung): tóm tắt *phạm vi · ô giá đổi · ô bỏ · số cảnh báo*; bảng **từng bảng giá tự động đã ghi** (toàn công ty + từng chi nhánh: ô đổi, ô bỏ, số cảnh báo); cảnh báo **gom theo loại** (Thiếu giá mua NCC và giá vốn / Giá làm gốc bằng 0 / Chưa khai tỷ lệ lãi / Tỷ lệ lãi âm / Hệ số quy đổi ĐVT sai / Giá nhập NCC chênh trên 15%), bấm loại để lọc; bảng chi tiết *mã, tên, ĐVT, chi nhánh, cảnh báo, cách xử lý, giá đang giữ* — đủ mọi dòng, **Xuất Excel**. Hỏi đổi phạm vi bằng hộp xác nhận chung thay `window.confirm`. Máy chủ trả **mã cảnh báo ổn định** (`code`), màn hiện chữ theo mã |
| 10 | DM10 thẻ Giá bán khi **giá theo chi nhánh** — góp ý 16/12 | Dòng "Giá làm gốc lấy từ …" chỉ là gốc toàn công ty nhưng không nói vậy; dòng chi nhánh không có nguồn | Tiêu đề thêm **"— toàn công ty (shop không thuộc chi nhánh nào)"**, dòng bảng đổi thành "Giá bán cố định · toàn công ty". Mỗi dòng "Giá bán cố định · CN …" hiện **giá làm gốc + nguồn + link Xem** của chi nhánh đó (API mới `GET /api/v1/catalog/sale-markups/cost-branches?sku=` — cùng luồng máy chủ ghi bảng `TU-DONG-<CN>`). Một giá toàn quốc: giữ như cũ |

Lưu ở đâu: cờ phạm vi nằm trên bảng tự động toàn công ty (cột `price_lists.auto_scope`, migration **0251**), không ở HT13 — khung nhìn giá đọc thẳng cờ này nên đổi có hiệu lực ngay ở máy bán.

Không đổi: sổ cái, định khoản, công thức giá vốn, phạm vi tính giá vốn, tỷ lệ lãi (mặt hàng → nhóm → nhãn → ngành), làm tròn 500 đ, bảng giá công ty / bảng giá chi nhánh khai tay, giá mua NCC (MH38).

## 4. Cách kiểm tra

Test tự động: `apps/api/test/nt-dm-028-gia-tu-dong-theo-chi-nhanh.test.ts` (T0–T6, T5b giá làm gốc một mã theo chi nhánh; T4 kiểm mã cảnh báo `chenh-ncc` + chi nhánh + mức chênh), `apps/web/src/features/catalog/KetQuaGiaTuDong.test.tsx` (hộp kết quả).

Ví dụ: Sữa X, ĐVT Hộp, lãi 20%, thuế bán ra 8%. Cây: Công ty → Miền Bắc → CN Hà Nội, CN Hải Phòng; Công ty → CN TP.HCM, CN Cần Thơ; shop Online thẳng dưới Công ty. MH38: NCC-A 300.000 khai cho CN Hà Nội; NCC-B 280.000 cho CN TP.HCM; NCC-M 310.000 cho Miền Bắc; NCC-C 290.000 cấp Công ty.

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Sơ đồ tổ chức chưa có đơn vị tên cấp "Chi nhánh" → DM14 chọn **Giá theo chi nhánh** | Báo *"Chưa có đơn vị nào đặt tên cấp "Chi nhánh"…"*, giữ Một giá toàn quốc |
| 2 | Để **Một giá toàn quốc**, bấm Cập nhật giá tự động | Mọi shop **402.000** (gốc 310.000 cao nhất mọi nơi); không có bảng `TU-DONG-…` |
| 3 | Chọn **Giá theo chi nhánh** | Có 4 bảng `TU-DONG-<chi nhánh>`. Shop Hà Nội **389.000** (giá chi nhánh thắng giá Miền), shop Hải Phòng **402.000** (chưa khai → Miền), shop TP.HCM **363.000**, shop Cần Thơ **376.000** (→ Công ty), shop Online **402.000** (không thuộc chi nhánh → toàn công ty) |
| 4 | Mã không khai giá mua; giá vốn kỳ 11/2026: nhóm Hà Nội 100.000, nhóm TP.HCM 80.000 | Hà Nội **129.500**, TP.HCM **103.500**, Online 116.500 (bình quân cả công ty 90.000) |
| 5 | MH38 thêm NCC-E 250.000 cho CN Hà Nội, bấm Cập nhật giá tự động | Giá Hà Nội vẫn 389.000; cảnh báo *"CN HN…: giá nhập NCC (chi nhánh) chênh 20%…"* |
| 6 | DM14 chọn dòng `TU-DONG-<TP.HCM>` → xem trước | Giá làm gốc 280.000 (NCC-B · CN TP.HCM); mã chỉ có giá vốn ghi *"giá vốn bình quân kỳ 11/2026 · CN …"* |
| 7 | DM10 mở mã Sữa X → thẻ Giá bán | Có dòng "Giá bán cố định" và mỗi chi nhánh một dòng "Giá bán cố định · CN …" |
| 8 | Chọn lại **Một giá toàn quốc** | Các bảng chi nhánh hết Đang dùng; mọi shop về **402.000** ngay. Chọn lại Theo chi nhánh: dùng lại đúng 4 bảng cũ |
| 9 | Đổi phạm vi / bấm Cập nhật giá tự động khi có mã thiếu giá mua NCC | Hiện **hộp kết quả** (không phải hộp chữ của trình duyệt): tóm tắt số ô; bảng từng bảng giá; nhóm "Thiếu giá mua NCC và giá vốn (n)" … bấm để lọc; cột Cách xử lý chỉ chỗ sửa (MH38 / ACC49 / DM10); Xuất Excel ra đủ mọi dòng cảnh báo. Không có cảnh báo → báo xanh "Không có cảnh báo" |
| 10 | Đang **Giá theo chi nhánh**, DM10 mở mã Sữa X → thẻ Giá bán | Dòng tiêu đề ghi *"Giá bán cố định (20% — …) — toàn công ty (shop không thuộc chi nhánh nào)"*; dòng bảng "Giá bán cố định · toàn công ty". Mỗi dòng "Giá bán cố định · CN …" có thêm *"Giá làm gốc lấy từ: giá mua NCC-A · CN HN28: 300.000 / Hộp — Xem"* (CN Hải Phòng: NCC-M · CN Miền Bắc; CN Cần Thơ: NCC-C · mọi chi nhánh; mã chỉ có giá vốn: *"giá vốn bình quân kỳ 11/2026 · CN …"*); chi nhánh chưa có gốc ghi *"Chi nhánh này chưa có giá mua NCC / giá vốn — giữ giá cũ"*. Chân thẻ thêm câu shop dùng bảng chi nhánh mình. Đổi về **Một giá toàn quốc**: thẻ như cũ, không có các dòng trên |
