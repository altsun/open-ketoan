# Kịch bản kiểm thử — Chứng từ mua: Ghi sổ, Lập điều chỉnh, Huỷ, tồn âm, hoá đơn thay thế / điều chỉnh

<!-- [2026-12-12 Nguyễn Văn Thủy] kịch bản cho tester theo luồng mới (đóng góp) -->
<!-- [2026-12-20 01:07 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — mục A, C2, E3, E4, E8, F theo luật 16/12: không bỏ ghi sổ, sửa bằng Lập điều chỉnh; tên tệp giữ nguyên cho liên kết cũ -->

Dữ liệu: nạp bộ 25 tình huống (`scripts/mua-hang/nap-25-truong-hop.mjs`). Mỗi bước ghi **Đạt / Không đạt** + ảnh màn hình khi không đạt.

## A. Nháp → Ghi sổ → Lập điều chỉnh → Ghi sổ điều chỉnh; Huỷ

| # | Thao tác | Mong đợi |
|---|---|---|
| A1 | MH11 → Thêm phiếu nhập mua, điền đủ, bấm **Ghi** | Phiếu *Nháp*, ô vẫn sửa được. Nút: Ghi · Ghi và đóng · Ghi sổ · Huỷ. **Không có** Gửi duyệt, Duyệt ngoại lệ, Rà soát, Lập điều chỉnh |
| A2 | Bấm **Ghi sổ** | Trạng thái *Đã ghi sổ*; tab Hạch toán có bút toán; tồn kho tăng; phiếu ở chế độ xem. Nút: Lập điều chỉnh · Huỷ; **không có** Bỏ ghi sổ, Xoá |
| A3 | Bấm **Lập điều chỉnh**, ghi lý do, bấm **Ghi** | Phiếu mới *Nháp*, số mới, tham chiếu phiếu trước. Phiếu trước vẫn ghi sổ, nhãn *Đang điều chỉnh*; bút toán và tồn kho chưa đổi |
| A4 | Mở phiếu trước, thử **Lập điều chỉnh** lần nữa và thử **Huỷ** | Không làm được khi phiếu điều chỉnh còn nháp |
| A5 | Ở phiếu điều chỉnh: đổi số lượng + ngày hạch toán, **Ghi sổ điều chỉnh** | Phiếu mới ghi bút toán + kho theo **ngày hạch toán mới**; phiếu trước đảo hết (số âm), thành *Đã được điều chỉnh*; tồn, công nợ chỉ còn theo phiếu mới |
| A6 | Thẻ **Lịch sử điều chỉnh** của phiếu gốc và từ phiếu cuối | Cùng một chuỗi theo thứ tự lập: số phiếu, trạng thái, lý do, người, giờ, số tiền |
| A7 | Phiếu nhập có phiếu **trả lại hàng** đã ghi sổ → Huỷ, hoặc ghi sổ phiếu điều chỉnh | Báo *Phiếu … đang dựa trên phiếu … — điều chỉnh / huỷ các phiếu đó trước* |
| A7b | Phiếu nhập có phiếu **trả tiền** đã ghi sổ → Lập điều chỉnh → Ghi sổ điều chỉnh | Ghi được; phiếu trả tiền chuyển sang phiếu mới |
| A8 | Bill Z (quà không hoá đơn, số đuôi Z): Lập điều chỉnh → Ghi sổ điều chỉnh | Như A3–A5; Có 711 của phiếu trước đảo, phiếu mới ghi đúng |
| A9 | Phiếu đã ghi sổ, không có phiếu nào dựa vào → **Huỷ**, ghi lý do | *Đã huỷ*; bút toán đảo (số âm), số còn lại trên sổ và kho bằng 0 |
| A10 | Huỷ phiếu điều chỉnh còn nháp | Phiếu trước trở lại *Đã ghi sổ*, sổ và kho không đổi |

## B. Cảnh báo — chỉ báo, kế toán quyết

| # | Thao tác | Mong đợi |
|---|---|---|
| B1 | Phiếu vượt hạn mức công nợ NCC → Ghi sổ | Trợ lý báo vượt (đỏ), **vẫn ghi sổ được** |
| B2 | Phiếu nhập lệch SL với hoá đơn → Ghi sổ | Báo lệch, vẫn ghi sổ được |
| B3 | Phiếu nhập ngoài đơn có lý do → Ghi sổ | Nhãn vàng, ghi sổ được |

## C. Tồn kho âm

| # | Thao tác | Mong đợi |
|---|---|---|
| C1 | Mở phiếu, xem cột **Tồn kho** trên dòng | Hiện *tồn hiện tại → tồn sau ghi*; đổi số lượng thì số sau thay đổi theo |
| C2 | Lập điều chỉnh giảm số lượng cho phiếu nhập mà hàng đã bán hết (tồn sẽ âm), Ghi sổ điều chỉnh | Bảng đỏ *hàng âm kho* (mã, kho, trước, phiếu, sau, thấp nhất, ngày); nút *Vẫn ghi sổ* / *Quay lại sửa* |
| C3 | Chọn **Quay lại sửa** | Không ghi sổ, phiếu vẫn nháp |
| C4 | Chọn **Vẫn ghi sổ** | Ghi sổ, tồn âm đúng như bảng báo |

## D. Danh sách MH11

| # | Thao tác | Mong đợi |
|---|---|---|
| D1 | Sửa một phiếu ngày hạch toán tháng trước, rồi xem MH11 kỳ tháng này | Phiếu vẫn hiện, cột trạng thái có nhãn *Sửa dd/mm* |

## E. Hoá đơn thay thế / điều chỉnh (MH22, MH40)

| # | Thao tác | Mong đợi |
|---|---|---|
| E1 | Có hoá đơn gốc đã vào phiếu nhập đã ghi sổ; nhập XML hoá đơn **thay thế** | MH22 hiện băng vàng *1 hoá đơn thay thế / điều chỉnh chưa xử lý*, nhãn tím **Thay thế** |
| E2 | Bấm hoá đơn trên băng | Hộp: hoá đơn gốc (số, ngày, tiền, phiếu nhập + trạng thái) và hoá đơn mới; bảng **Gợi ý thay đổi** (mặt hàng lệch SL / giá / thuế) |
| E3 | Bấm **Xử lý và mở phiếu** | Mở phiếu **điều chỉnh** mới (*Nháp*, số mới), phiếu cũ vẫn ghi sổ; tab Hoá đơn có hoá đơn mới nhãn tím *Thay thế*, ghi chú *Thay thế cho HĐ …*; ngày hạch toán **giữ ngày cũ**; ngày hoá đơn = ngày hoá đơn mới; dòng hàng **chưa** tự đổi |
| E4 | Sửa dòng theo gợi ý, Ghi sổ điều chỉnh | Ghi sổ theo số mới, phiếu cũ *Đã được điều chỉnh*; MH40 dòng này *Đã xử lý* |
| E5 | Lặp E1–E4 với hoá đơn **điều chỉnh** | Nhãn cam *Điều chỉnh*; phiếu giữ hoá đơn gốc và thêm hoá đơn điều chỉnh (cột *Điều chỉnh cho HĐ*) |
| E6 | Mở **MH40** | Lọc theo trạng thái (Chưa xử lý / Đã xử lý / HĐ gốc chưa lập phiếu / Không thấy HĐ gốc), bấm dòng mở hộp xử lý |
| E7 | Bàn làm việc Mua hàng | Việc *Hoá đơn thay thế / điều chỉnh chưa đưa vào phiếu nhập* (đếm đúng); hoá đơn đã xử lý không còn trong *Hoá đơn NCC chưa có phiếu nhập* |
| E8 | Nhật ký (MH10) | Có dòng *lập điều chỉnh* và dòng *thay hoá đơn* với người, giờ |

## F. Chạy tự động

```
cd apps/api
DATABASE_URL=postgres://ketoan:ketoan@localhost:5434/ketoan_test npx vitest run test/mua-hang-25-tinh-huong.test.ts test/dieu-chinh-phieu-mua.test.ts test/hoa-don-thay-the-xu-ly.test.ts test/mua-hang-dieu-chinh.test.ts
```
Ca *mọi phiếu đã ghi sổ (cả bill Z)…* của bộ 25 tình huống kiểm: bỏ ghi sổ bị chặn; lập điều chỉnh không sửa gì rồi ghi sổ thì phiếu cũ thành *Đã được điều chỉnh*, sổ cái theo tài khoản và tồn kho theo mã / kho không đổi.
