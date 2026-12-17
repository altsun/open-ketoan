# NT-BH-131 · Đề nghị điều chuyển: lô tự lấy hạn gần trước, nút Chọn lô, không gõ tay số lô / hạn dùng
<!-- [2026-12-17 09:40 AM Võ Hoàng] NGHIEM-THU — NT-BH-131: chốt 16/12 phương án B (đóng góp) -->

| | |
|---|---|
| Phân hệ | Kho — đề nghị điều chuyển (KHO04 kế toán, máy bán "Tạo phiếu đề nghị điều chuyển"), module `de-nghi-dieu-chuyen` |
| Bộ phận yêu cầu | Bán hàng — chốt 16/12/2026 |
| Ngày tạo | 17/12/2026 |
| Trạng thái | **Chờ thử** — code + test xong trên máy local 17/12/2026 |
| Liên quan | NT-BH-056 (đề nghị điều chuyển), NT-BH-107 (shop nhận duyệt), NT-BH-115 (tồn theo lô 0232), NT-BH-064 (lô trên phiếu bán) |
| Trụ cột / tiêu chí | Không migration (dùng khung nhìn `bizcity_read.lot_on_hand` có sẵn), không quyền mới. Hai repo: open-ketoan + tgs_pos (main, ot-chuong) |

## 1. Vấn đề

Ô Số lô / Hạn dùng trên dòng đề nghị là ô gõ tay — gõ sai thì lô không có thật trong kho. Phiếu xuất phải lấy lô có thật.

## 2. Chốt (16/12/2026) — phương án B

- Mặc định **tự lấy lô hạn gần trước** (sổ tự phân lô khi phiếu chuyển kho ghi sổ; màn hiện lô sẽ lấy).
- Nút **Chọn lô**: danh sách lô **đang còn tồn** ở kho xuất của shop (số lô, hạn dùng, tồn) — chọn để ghim lô cho dòng. Không gõ tay.
- Phiếu nhập vẫn gõ / quét lô (lúc tạo lô); phiếu trả lấy lô của dòng gốc.

## 3. Thay đổi

| # | Chỗ | Trước | Sau |
|---|---|---|---|
| 1 | Máy bán — dòng đề nghị | Hai ô gõ Số lô, Hạn dùng | Ô "Lô": **Tự động — hạn gần trước** (hiện lô đầu) hoặc lô đã chọn; nút **Chọn lô** mở danh sách lô còn tồn (hạn gần trước); Bỏ chọn → về tự động |
| 2 | API mới | — | `GET /api/v1/m/de-nghi-dieu-chuyen/lo?branchCode=&skus=` — lô còn tồn ở kho xuất mặc định, theo mã, hạn gần trước |
| 3 | Lưu đề nghị (máy bán, KHO04, nhập Excel) | Nhận mọi số lô / hạn dùng gõ vào | Lô phải có trong tồn của kho xuất (**DNDC_LOT_UNKNOWN**), các dòng cùng lô không vượt tồn lô (**DNDC_LOT_OVER**); hạn dùng lấy theo lô; dòng không chọn lô bỏ hạn dùng gõ tay |

## 4. Cách kiểm tra

Test tự động: `modules/de-nghi-dieu-chuyen/test/chon-lo.test.ts`, `apps/api/test/nt-bh-131-chon-lo-de-nghi.test.ts` (tgs_pos: test màn khoChuyen).

| # | Bước | Kết quả mong đợi |
|---|---|---|
| 1 | Shop có lô L1 (hạn 31/01/2027, 4) và L2 (hạn 30/06/2027, 6). Máy bán → Tạo phiếu đề nghị điều chuyển, thêm mã | Cột Lô hiện "Tự động — L1 · 31/01/2027" |
| 2 | Bấm Chọn lô | Danh sách L1, L2 (hạn gần trước, tồn); chọn L2 → dòng ghim L2 · 30/06/2027 |
| 3 | Lưu | Đề nghị ghi lô L2, hạn 30/06/2027 |
| 4 | Nhập Excel có cột lô sai | Lưu bị chặn "lô … không có trong tồn của shop — bấm Chọn lô" |
