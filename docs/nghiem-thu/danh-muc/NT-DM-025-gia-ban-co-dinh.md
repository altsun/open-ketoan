# NT-DM-025 · Giá bán cố định tự tính theo giá vốn và tỷ lệ lãi (bảng giá CO-DINH)
<!-- [2026-12-14 07:10 PM Johnny Chu - Chu Hoàng Anh] MAT-12 — tạo phiếu Nháp từ đặc tả "Tự động tính giá bán cố định" bản 14/12/2026; chưa bộ phận nào chốt -->

| | |
|---|---|
| Phân hệ | Danh mục (mặt hàng, bảng giá bán) · Kho (giá vốn) · Máy bán (đọc giá) |
| Màn hình | DM10 thẻ Giá bán; DM14 Bảng giá bán; ACC49 Tính giá vốn |
| Bộ phận yêu cầu | Chưa rõ (tài liệu nguồn không ghi) |
| Ngày tạo | 14/12/2026 |
| Trạng thái | Nháp. **Chưa được code**: còn câu hỏi ở mục 7 |
| Trụ cột / tiêu chí | Chưa khai, chọn khi chốt phiếu |

Nguồn: đặc tả PDF 6 trang, bản 14/12/2026. Tệp gốc và ảnh màn hình không đưa vào repo vì có tên đơn vị và cửa hàng thật. Số liệu dưới đây là số minh hoạ của đặc tả.

## 1. Mục đích quản trị

Biết ngay giá bán tối thiểu đạt tỷ lệ lãi yêu cầu cho từng đơn vị tính, không phải tính tay. Khai tỷ lệ lãi ở DM10, giá tự hiện ở bảng giá cố định của DM14. Bảng giá công ty và chứng từ đã lập không đổi.

## 2. Công thức

**Giá bán cố định = làm tròn (giá vốn cơ sở × hệ số quy đổi × (1 + tỷ lệ lãi / 100)) đến 500 đ gần nhất; đúng điểm giữa thì làm tròn lên.** Không nhân thuế GTGT. Mỗi đơn vị tính tính và làm tròn riêng.

Hệ quả cần biết:

- Làm tròn gần nhất có thể làm lãi thực thấp hơn tỷ lệ yêu cầu một chút (450.100 lãi 10% ra 495.000, không phải 495.110).
- Giá thùng có thể khác số lon × giá lon: vốn 450.100/lon, thùng 6 lon ra 2.970.500, còn 6 × 495.000 = 2.970.000.

## 3. Yêu cầu và hiện trạng

Nguồn gom mã theo nhóm (FR01–03, FR04–06, FR07–09, FR10–13). Thứ tự từng mã trong nhóm ở bảng này là cách đọc của người lập phiếu.

| Mã | Yêu cầu | Đang có trong phần mềm | Kế hoạch |
|---|---|---|---|
| FR01 | Một logic tính ở máy chủ, dùng chung | Có cho bảng TU-DONG: `capNhatGiaTuDong` trong `apps/api/src/modules/catalog/gia-ty-le-lai.ts` | ADAPT: tách phần tính thành hàm thuần nhận chính sách (có thuế hay không, bước và kiểu làm tròn) |
| FR02 | Lấy giá vốn, tỷ lệ lãi, hệ số quy đổi | Có: `giaVonApGia`, tỷ lệ lãi của mặt hàng rồi nhóm, nhãn, ngành | REUSE, chờ Q2 và Q5 |
| FR03 | Tính, làm tròn theo từng đơn vị tính | Tính theo từng đơn vị, nhưng làm tròn giá vốn đến đồng trước, rồi làm tròn **lên 1.000** bằng số thực | C: làm tròn 500 gần nhất bằng số thập phân |
| FR04 | Tự đồng bộ sang CO-DINH | Có cho TU-DONG khi lưu mặt hàng, đổi % nhóm, tính giá vốn xong | REUSE các điểm kích hoạt |
| FR05 | Ghi theo bảng giá, mã hàng, đơn vị tính, **phạm vi áp dụng** | Khoá duy nhất có ba phần đầu. Giá không có cột phạm vi; chi nhánh gán ở cấp bảng giá | Chờ Q4 |
| FR06 | Không tạo trùng | Có: ràng buộc duy nhất của `product_prices` | REUSE |
| FR07 | Đổi nhãn "Đơn giá" thành "Giá bán cố định" ở CO-DINH | Chưa | C |
| FR08 | Chỉ đọc | Có cho bảng tự động: `savePriceRows` chặn gõ tay | REUSE |
| FR09 | Lịch sử giá cũ, giá mới, thời điểm, trạng thái | Chưa. Nhật ký chỉ ghi số dòng đã ghi, đã bỏ | C, cần migration |
| FR10 | Không ghi đè bảng giá khác, chứng từ cũ | Có: mỗi bảng giá một mã; chứng từ giữ giá của nó | REUSE, thêm test |
| FR11 | Xử lý lỗi đồng bộ | Một phần: lỗi sau khi tính giá vốn chỉ huỷ phần bảng giá, chưa lưu trạng thái lỗi | ADAPT |
| FR12 | Chạy lại an toàn | Có: giá không đổi thì không ghi | REUSE |
| FR13 | Dữ liệu cũ không ghi đè giá mới | Chưa có kiểm phiên bản khi hai lượt chạy chồng nhau | C |

Cơ sở dữ liệu cho phép **tối đa một** bảng giá tự động mỗi đơn vị (chỉ mục `price_lists_mot_bang_tu_dong`). Thêm CO-DINH phải đổi ràng buộc này bằng migration mới.

## 4. Kích hoạt và ngoại lệ

Tính lại khi: lưu tỷ lệ lãi mới, giá vốn được xác nhận, đổi hệ số quy đổi, thêm đơn vị tính. Thoát không lưu thì không đổi gì. Không cần bấm nút.

| Trường hợp | Phần mềm phải |
|---|---|
| Thiếu giá vốn, giá vốn bằng 0, thiếu tỷ lệ lãi, hệ số không hợp lệ | Cảnh báo, giữ giá hợp lệ cũ |
| Tỷ lệ 0% | Cho phép |
| Tỷ lệ âm | Chặn (đặc tả ghi là đề xuất; phần mềm đang chặn) |
| Hàng ngừng sử dụng | Không áp cho giao dịch mới |

## 5. Tình huống nghiệm thu

| Mã | Tình huống | Mong đợi |
|---|---|---|
| UAT01 | Vốn 450.000/lon, lãi 10% | 495.000 |
| UAT02 | Cùng mã, thùng × 6 | 2.970.000 |
| UAT03 | Đổi lãi thành 20% | 540.000/lon |
| UAT04 | Vốn 500.000, lãi 10% | 550.000 |
| UAT05 | Vốn 450.000, lãi 0% | 450.000 |
| UAT06 | Thiếu giá vốn | Cảnh báo, giữ giá cũ |
| UAT07 | Lưu lại cùng dữ liệu | Không trùng |
| UAT08 | Đối chiếu DM10 và DM14 | Giá bằng nhau |
| UAT09 | Bảng giá công ty | Không đổi |
| UAT10 | Lịch sử | Có dòng lịch sử |
| UAT11 | Thoát không lưu | Không cập nhật |
| UAT12 | Lỗi đồng bộ | Chạy lại được |
| UAT13 | Chứng từ cũ | Không hồi tố |
| UAT14 | Sửa trái quyền | Chặn |
| UAT15 | Trước làm tròn 495.110 | 495.000 |
| UAT16 | Trước làm tròn 495.330 | 495.500 |
| UAT17 | Trước làm tròn 506.250 | 506.500 |

Đã tính lại bằng số nguyên các ca có số (01–05, 15–17): khớp đặc tả. Đây là kiểm phép tính, **chưa phải kết quả chạy phần mềm**.

Phiếu đề nghị thêm: giá bán ra ở máy bán sau khi có CO-DINH (chờ Q1, Q3); hai lượt tính chồng nhau; đơn vị tính bị xoá.

## 6. Chỗ khác với điều đang chạy

| Chủ đề | Đang chạy (kế toán chốt 14/12, [NT-DM-024](NT-DM-024-gia-tu-dong-ty-le-lai.md)) | Đặc tả này |
|---|---|---|
| Thuế | Nhân (1 + thuế bán ra) | Không nhân |
| Làm tròn | Lên 1.000 đ | Gần nhất 500 đ |
| Chưa có giá vốn | Lấy giá mua nhà cung cấp | Cảnh báo, giữ giá cũ |
| Bỏ tỷ lệ lãi | Xoá dòng giá tự động | Giữ giá cũ |

Cùng vốn 450.000, lãi 10%, thuế 10%: TU-DONG ra 545.000, CO-DINH ra 495.000.

**Rủi ro lớn nhất:** toàn bộ bảng giá bán đang là giá **đã gồm thuế** (chú thích bảng `product_prices`, chữ trên thẻ Giá bán của DM10, máy bán). Nếu máy bán lấy 495.000 của CO-DINH như giá gồm thuế 10% thì doanh thu chưa thuế còn 450.000, đúng bằng giá vốn: **lãi thực 0%** thay vì 10%. Thuế 8% thì lãi còn 1,85%.

## 7. Cần chốt trước khi code

Q1–Q4 do đặc tả tự nêu ở mục "cần xác nhận". Q5–Q8 phát hiện khi đối chiếu phần mềm.

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Giá CO-DINH là chưa thuế. Khi lập chứng từ thì cộng thuế thế nào? | Đợt 1 chỉ hiện để tham khảo, ghi rõ "chưa thuế", máy bán chưa lấy. Muốn bán theo giá này thì chốt cách cộng thuế trước |
| Q2 | Giá vốn chính thức là số nào, lúc nào coi là "được xác nhận"? | Giá vốn bình quân kỳ đã tính gần nhất, xác nhận khi tính giá vốn (ACC49) xong. Không lấy giá mua thay |
| Q3 | CO-DINH đứng đâu trong thứ tự lấy giá, nhất là hàng chính? | Đợt 1 không vào thứ tự lấy giá; giữ nguyên thứ tự của NT-DM-024 |
| Q4 | Một giá cho toàn công ty hay theo HO, chi nhánh, shop? | Một bảng chung, như TU-DONG. Theo chi nhánh thì cần giá vốn theo chi nhánh và thêm cột phạm vi |
| Q5 | Mặt hàng không khai tỷ lệ riêng có lấy của nhóm, nhãn, ngành không? | Có, giống TU-DONG, để không phải khai hai lần |
| Q6 | Hai bảng tự động dùng chung một ô tỷ lệ lãi. Giữ cả hai lâu dài hay thay thế? | Giữ cả hai như đặc tả; ghi công thức cạnh tên bảng để không nhầm |
| Q7 | Ai được sửa tỷ lệ lãi, xem giá vốn, xem lịch sử? | Dùng quyền đang có của DM10, DM14; tách riêng quyền xem giá vốn nếu shop mở được DM14 |
| Q8 | Giữ lịch sử giá bao lâu, có cần xuất Excel không? | Giữ toàn bộ; xuất Excel để đợt sau |

## 8. Kế hoạch sau khi chốt

1. Hàm tính thuần và test cho 8 ca có số, kèm ca tại điểm giữa. Không đổi TU-DONG.
2. Migration: cho phép hai bảng tự động, bảng lịch sử giá có trạng thái đồng bộ.
3. Ghi CO-DINH ở các điểm kích hoạt đang có, giữ giá cũ khi thiếu dữ liệu, chặn lượt cũ ghi đè.
4. Màn DM10 và DM14: khung giá cố định, nhãn cột, cảnh báo, lịch sử, quyền.
5. Chạy 17 tình huống, ghi kết quả vào mục 9.

Không đụng sổ cái, định khoản hay công thức giá vốn. Phải giữ chỗ ở `docs/phases/CLAIMS.md` trước bước 1. Dòng giữ chỗ của NT-DM-024 vẫn còn trên `main` và trùng các tệp cần sửa: chờ trả chỗ hoặc thoả thuận với người giữ.

## 9. Kết quả chạy

Chưa chạy.

## 10. Biên bản nghiệm thu

| Ngày | Bộ phận | Kết quả | Ghi chú |
|---|---|---|---|

## 11. Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 14/12/2026 | Tạo phiếu Nháp từ đặc tả |
