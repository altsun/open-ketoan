# 60 — Điều chỉnh chứng từ bán từ máy POS (gửi bên làm POS)

<!-- [2026-12-16 11:45 PM Nguyễn Văn Thủy] DIEUCHINH — luật điều chỉnh áp cho chứng từ POS: phần POS cần đổi, phần kế toán đã đổi (đóng góp) -->

Tài liệu này để người làm phân hệ **Máy bán POS** (`modules/pos`) và cổng nhận đơn từ website / POS cũ (btsoft) đọc. Bên kế toán đã đổi luồng của mình xong. Bên POS chỉ cần đổi các chỗ ở mục 3.

## 1. Luật mới (chốt 16/12/2026, đã chạy ở Mua hàng, Thu chi, Kho, Phiếu bán BH10/BH11)

1. **Chứng từ đã ghi sổ thì không sửa tại chỗ, không bỏ ghi sổ, không xoá.**
2. **Muốn sửa thì lập phiếu điều chỉnh**:
   - Đó là một chứng từ **mới**, mang **số mới** và mã chứng từ (docKey) mới.
   - Nó **tham chiếu** chứng từ ngay trước nó và chứng từ gốc của chuỗi.
   - Khi phiếu điều chỉnh được ghi sổ, chứng từ trước bị **đảo** (bút toán âm, gỡ dòng kho) và chuyển trạng thái **"Đã được điều chỉnh"**.
3. **Huỷ = đảo**: chứng từ đã ghi sổ mà huỷ thì đảo bút toán và kho. Chứng từ vẫn nằm trong danh sách với trạng thái **Đã huỷ**.
4. **Tồn kho, doanh thu, công nợ chỉ tính chứng từ cuối còn hiệu lực.** Chứng từ cũ giữ lại để tra cứu, xem ở mục "Lịch sử điều chỉnh".
5. Nhờ đó luôn biết **ai lập phiếu sai, sai gì, ai sửa, lúc nào**. Sau này dùng để thống kê sai sót theo nhân viên.

## 2. Bên POS hiện đang làm gì với kế toán (đọc từ code)

| Việc ở POS | Hiện gửi sang kế toán thế nào | So với luật mới |
|---|---|---|
| Bán xong một đơn | `ctx.port(LEDGER).submit` chứng từ `sale`, docKey của đơn, phiên bản 1 | Đúng |
| Huỷ đơn **chờ thanh toán** (QR chưa về) | `ctx.port(LEDGER).cancel(docKey)`, đơn chuyển `cancelled` | Đúng: huỷ = đảo |
| Khách trả hàng sau khi đã bán | Phiếu trả hàng là chứng từ riêng (`sale_return`) | Đúng |
| Đơn đã hoàn tất muốn huỷ | Bị chặn, phải lập phiếu trả | Đúng |
| **Sửa đơn ở BH27** (hàng chờ phát hành hoá đơn, `einvoice-holds.ts`) | Nộp lại **cùng docKey**, phiên bản + 1. Lõi đảo bản cũ rồi ghi bản mới, **số chứng từ giữ nguyên** | **Chưa đúng**: đây là sửa tại chỗ, không có phiếu điều chỉnh riêng, không biết ai sửa gì |
| **Chuyển dòng 0đ sang bill Z** (`order-move-to-z.ts`) | Nộp lại cùng docKey, phiên bản + 1, chỉ thêm `extra.zLines` (tiền, số lượng không đổi) | Chấp nhận được tạm thời vì không đổi tiền hay hàng, chỉ đổi cờ hoá đơn của dòng kho. Xem 3.3 |
| Đơn từ POS cũ / website (cổng nhận chứng từ, nguồn `btsoft`) | Gửi phiên bản mới cùng docKey khi đơn đổi | Như BH27: là sửa tại chỗ. Xem 3.4 |

## 3. Bên POS cần đổi

### 3.1 Sửa đơn ở BH27 → lập chứng từ điều chỉnh thay vì nộp lại cùng mã

Khi kế toán sửa một đơn đã hoàn tất ở BH27 (đổi số lượng, giá, thêm hoặc bớt dòng, đổi hình thức thanh toán):

1. **Không** nộp lại docKey cũ với phiên bản + 1 nữa.
2. Dựng chứng từ bán mới:
   - `docKey`: mã mới, ví dụ `pos:<orderId>:dc<n>` (n = lần điều chỉnh thứ mấy, 1, 2, 3…).
   - `docNo`: số mới. Đề xuất `<số đơn>-DC<n>` (ví dụ `HD0001234-DC1`) để nhìn là biết của đơn nào, hoặc xin số tiếp theo của cửa hàng.
   - `docDate`: ngày hạch toán của lần sửa. Mặc định giữ ngày đơn gốc; kế toán đổi được.
   - `extra.adjustOf`:
     ```json
     { "docKey": "<docKey chứng từ ngay trước>", "docNo": "<số chứng từ ngay trước>",
       "rootDocKey": "<docKey đơn gốc>", "rootDocNo": "<số đơn gốc>", "reason": "<lý do sửa>" }
     ```
3. Thứ tự gọi:
   1. `ctx.port(LEDGER).cancel(<docKey chứng từ ngay trước>, "Điều chỉnh bởi <docNo mới>: <lý do>")` — đảo bút toán, gỡ dòng kho của bản trước.
   2. `ctx.port(LEDGER).submit(<chứng từ mới>)`.

   Nếu bước 2 lỗi: gọi lại bước 2 với **cùng docKey** (lõi chống trùng theo docKey). Đừng đảo lần nữa.
4. Lưu trong `mod_pos`:
   - Đơn lưu docKey **hiện hành** (bản cuối) và danh sách các docKey trước đó (chuỗi điều chỉnh).
   - Nhật ký sửa ghi người sửa, lúc sửa, lý do.
5. Phần chênh tiền giữ như hiện tại: tăng thì lập phiếu thu thêm, giảm thì lập phiếu chi trả khách. Mỗi phiếu thu / chi đó ghi `reference` = số chứng từ điều chỉnh.
6. Phát lại `pos.order.recorded` kèm `adjustOf` để bản sao website biết đây là bản điều chỉnh.

### 3.2 Hoá đơn điện tử đã phát hành

- Đơn **chưa** phát hành hoá đơn: làm như 3.1, hoá đơn phát hành theo chứng từ cuối.
- Đơn **đã** phát hành hoá đơn: sửa tiền hay hàng thì phải có **hoá đơn điều chỉnh / thay thế** (Viettel) đi kèm chứng từ điều chỉnh. Ghi số hoá đơn mới vào chứng từ điều chỉnh (`invoice`) và ghi loại (thay thế / điều chỉnh) vào `extra.hoaDonGoc`. Chưa làm được việc này thì **chặn sửa** đơn đã phát hành hoá đơn ở BH27, như đang chặn đơn đổi hàng.

### 3.3 Chuyển dòng 0đ sang bill Z

Tạm giữ cách nộp phiên bản mới cùng docKey, vì không đổi tiền hay số lượng, chỉ đổi cờ "không hoá đơn" của dòng kho. Nếu sau này dòng chuyển Z có tiền, hoặc đổi số lượng, thì phải theo 3.1.

### 3.4 Đơn từ POS cũ / website qua cổng nhận chứng từ (nguồn `btsoft`)

Phía gửi nên làm như 3.1: đơn đã gửi sổ mà đổi thì gửi **chứng từ mới** có `extra.adjustOf`. Không gửi đè cùng docKey nữa. Trong lúc phía gửi chưa đổi, kế toán vẫn nhận phiên bản mới; lịch sử phiên bản xem ở Sổ chứng từ.

## 4. Bên kế toán đã làm (không cần bên POS làm)

- Ở sổ cái (Chứng từ kế toán), nút **Bỏ định khoản không còn áp cho chứng từ của phân hệ**: mua, kho, phiếu bán, POS, lập tay. Muốn sửa thì phải lập điều chỉnh hoặc huỷ ở chứng từ gốc. Lõi cũng chặn đường `unpost` cho các nguồn `erp`, `phieu-ban`, `pos`.
  - Tên nguồn `pos` ở danh sách chặn là đoán theo tên phân hệ, chưa đối chiếu với tên nguồn POS thật sự gửi lên sổ — bên POS xác nhận giúp. Nếu khác thì đổi ở `packages/kernel/src/modules/documents/document.service.ts`, `ledger.routes.ts`, `ledger-vouchers.ts`.
- Phiếu bán BH10 / phiếu trả BH11 (phân hệ `phieu-ban`):
  - Đã bỏ nút Bỏ duyệt, thay bằng **Lập điều chỉnh** và **Huỷ**.
  - Trạng thái mới: Đã huỷ / Đã được điều chỉnh (migration `modules/phieu-ban/migrations/0006_huy_dieu_chinh.sql`).
  - Có mục Lịch sử điều chỉnh, gọi `GET /api/v1/m/phieu-ban/docs/:id/lich-su-dieu-chinh`.
  - Phiếu bán còn phiếu trả đã duyệt thì không đảo được, phải xử lý phiếu trả trước.
- Kho: tồn, thẻ kho, sổ kho chỉ tính chứng từ cuối vì bản bị đảo đã gỡ dòng kho.

## 5. Việc bên POS cần làm

- [ ] BH27 "Sửa đơn": đổi sang lập chứng từ điều chỉnh (3.1), có ô **Lý do sửa** bắt buộc.
- [ ] Đơn lưu chuỗi docKey điều chỉnh; màn xem đơn có mục **Lịch sử điều chỉnh** (số chứng từ, ngày, người sửa, lý do, tiền trước → sau).
- [ ] Đơn đã phát hành hoá đơn: chặn sửa, hoặc làm hoá đơn điều chỉnh / thay thế (3.2).
- [ ] Phát `pos.order.recorded` kèm `adjustOf` cho website.
- [ ] Xác nhận tên nguồn (`sourceSystem`) chứng từ POS gửi sổ, để kế toán chặn đúng nút Bỏ định khoản (mục 4).
- [ ] Thử: bán → sửa ở BH27 → kiểm tra sổ cái có bút toán đảo bản cũ cộng bút toán bản mới, tồn kho chỉ trừ theo bản mới, báo cáo doanh thu không cộng trùng.

Có gì chưa rõ thì hỏi người phụ trách kế toán. Mã đối chiếu bên kế toán: `apps/api/src/phan-he/mua-hang/dieu-chinh.ts` (mua hàng) và `modules/phieu-ban/api/dieu-chinh.ts` (phiếu bán).
