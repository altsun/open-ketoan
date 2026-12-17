# NT-KHO-017 · Biên bản kiểm kê: ô quét / tra mã để thêm dòng
<!-- [2026-12-17 09:30 PM kiennt] NGHIEM-THU — tạo phiếu; người dùng chốt yêu cầu 17/12/2026: "phần thêm dòng bổ sung ô input để quét mã barcode tự động thêm dòng sản phẩm, ô query barcode ncc, mã sp, tên sp"; quét trùng mặt hàng đã có → chỉ nhảy tới dòng; tra cả mã vạch, mã hàng NCC, mã hàng, tên (đóng góp) -->

| | |
|---|---|
| Phân hệ | kho |
| Màn hình | KHO02 Kiểm kê kho → Biên bản kiểm kê |
| Bộ phận yêu cầu | Phòng kế toán |
| Ngày tạo | 17/12/2026 |
| Trạng thái | Chờ nghiệm thu |
| Trụ cột / tiêu chí | không |

## 1. Mục đích quản trị
Khi kiểm kê tại cửa hàng, thủ kho cầm máy quét đi từng kệ. Trước đây muốn thêm hàng sổ không có phải bấm "+ Thêm dòng" rồi gõ tìm mã ở từng dòng.
Ô quét đặt cạnh nút "+ Thêm dòng": quét (hoặc gõ) mã, phần mềm tự tìm mặt hàng. Hàng chưa có trên biên bản thì tự thêm dòng; hàng đã có thì nhảy tới dòng đó để nhập số đếm.

## 2. Khai báo trước
- Danh mục mặt hàng: trường **Mã vạch** (nhiều mã cách nhau "/").
- Mã hàng NCC: khai ở bảng giá NCC hoặc học từ hoá đơn đầu vào (đã ghép mã).

## 3. Các bước thao tác
1. Kho → Kiểm kê → **+ Thêm**, chọn chi nhánh, kho kiểm, ngày (có thể bấm **Lấy số tồn** trước hoặc không).
2. Bấm vào ô **Quét / gõ mã vạch, mã NCC, mã hàng, tên** (cạnh nút "+ Thêm dòng").
3. Quét mã vạch (máy quét gửi Enter) hoặc gõ mã rồi Enter.
4. Gõ một phần tên (không dấu cũng được) → danh sách gợi ý, ↑ ↓ chọn, Enter hoặc bấm để chọn.

## 4. Số liệu đầu vào

| Mặt hàng | Mã vạch | Mã hàng NCC (NCC-A) | Trên biên bản |
|---|---|---|---|
| SP01 Sữa tươi 180ml (Hộp) | 8930001/8930002 | — | Chưa có |
| SP02 Bánh quy bơ (Gói) | — | A-BQ01 | Chưa có |
| SP03 Nước suối (Chai) | 8930003 | — | Có (lấy số tồn, 2 lô) |

## 5. Kết quả mong đợi

| Thao tác | Mong đợi |
|---|---|
| Quét `8930002` | Thêm dòng SP01 · Sữa tươi 180ml · Hộp, sổ 0, nhãn "thêm tay", ghi chú "Thêm khi quét mã"; con trỏ vào ô *Theo kiểm kê* của dòng đó |
| Quét `8930002` lần nữa | Không thêm dòng; nhảy tới dòng SP01, tô sáng, con trỏ vào *Theo kiểm kê* |
| Gõ `A-BQ01` + Enter | Thêm dòng SP02 (mã hàng NCC đã ghép → mã mình), ĐVT theo mặt hàng (Gói) |
| Quét `8930003` | SP03 đã có hai dòng lô: nhảy tới dòng đầu tiên của SP03, không đổi số |
| Gõ `SP01` + Enter | Như quét mã vạch (mã hàng đúng tuyệt đối) |
| Gõ `sua tuoi` | Gợi ý SP01 (tìm tên không dấu, nhiều từ); chọn → như trên |
| Ở ô *Theo kiểm kê* nhập số xong bấm Enter | Con trỏ về ô quét để quét tiếp |
| Mã không tìm thấy | Báo "Không tìm thấy mặt hàng có mã / mã vạch …", không thêm dòng, ô quét giữ nội dung đã bôi đen để quét lại |
| Một mã vạch / mã NCC trỏ tới nhiều mặt hàng | Không tự thêm; hiện danh sách các mặt hàng đó để chọn |
| Chưa chọn chi nhánh / biên bản đã ghi nhận | Ô quét khoá (biên bản đã ghi nhận thì không hiện) |

Thứ tự khớp: mã hàng → mã vạch → mã hàng NCC (bảng giá NCC, đã ghép từ hoá đơn) đúng tuyệt đối, không phân biệt hoa thường; không khớp tuyệt đối thì gợi ý theo mã / tên chứa chuỗi gõ.

**Bút toán:** không phát sinh. Dòng thêm bằng ô quét là dòng thêm tay (sổ 0) như "+ Thêm dòng"; ghi nhận chênh lệch như cũ.

## 6. Ngoài phạm vi
- Mỗi lần quét cộng 1 vào số đếm (đếm bằng máy quét) — người dùng chọn "chỉ nhảy tới dòng".
- Quy đổi ĐVT của NCC sang ĐVT mặt hàng: dòng luôn theo ĐVT của mặt hàng.
- Mã vạch theo lô / HSD (GS1): chưa tách lô từ mã vạch, số lô vẫn gõ tay.

## 7. Kết quả chạy
- `test/nt-kho-017-kiem-ke-quet-ma.test.ts`: 6/6 qua (mã vạch "a/b", mã hàng không phân biệt hoa thường, mã hàng NCC từ bảng giá và từ mã đã ghép, một mã vạch hai mặt hàng, tên không dấu nhiều từ, ký tự `%` `_`).
- Chạy lại `test/kiem-ke-kho.test.ts` (13/13), `test/kiem-ke-them-tay.test.ts` (1/1): qua.
- Thử trên giao diện local (chi nhánh 07001): quét mã vạch → thêm dòng, con trỏ vào *Theo kiểm kê*; nhập số + Enter → về ô quét; quét lại → nhảy tới dòng, không đổi số; gõ "hang hoa" → gợi ý; mã lạ → báo lỗi, bôi đen mã.

## Lịch sử
| Ngày | Nội dung |
|---|---|
| 17/12/2026 | Tạo phiếu theo yêu cầu người dùng; làm, chạy test, thử trên giao diện |
