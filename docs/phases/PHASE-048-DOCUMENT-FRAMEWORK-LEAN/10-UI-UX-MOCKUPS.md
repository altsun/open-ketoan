# PHASE-048 · 10 — Màn hình và mockup
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — màn bị ảnh hưởng, mockup tham chiếu (W5) -->

Mockup trong `mockups/` lấy từ đặc tả "Truy vết chứng từ nội bộ, bút toán và thẩm quyền" ngày 18/12/2026.

- Đây là **mockup đề xuất, không phải ảnh chụp màn hình**; dữ liệu giả lập.
- Viền đỏ là đánh dấu của BA, **không** đưa vào giao diện sản xuất.
- Ví dụ trên ảnh ghi phần thiếu theo phương án A1. Đây chỉ là minh hoạ: D048-8 chưa chốt.

| Màn | Đổi gì | Đợt | Phụ thuộc |
|---|---|---|---|
| HT18 Sổ chứng từ | thẻ Bút toán, lọc nơi giao / nhận, đường truy ngược, vai `returns` | W5 | dòng KHO13 + DM16 trả `SoChungTuPage.tsx` |
| HH01 Sổ chuyển kho nội bộ | cột lượng đi / về / chờ xử lý từ hàm đối soát; cột giá trị chỉ khi `value_basis = movement_amount`, còn lại ghi "theo giá vốn tháng"; dòng tổng giá trị = số dư hàng đang chuyển (sổ cái) | W5 | W1 |
| Trung tâm kiểm soát (mới) | thẻ cùng đơn vị và khác đơn vị không cộng chung; đi sâu giữ bộ lọc | W5 | W1, W2 |
| SC01 Bút toán sổ cái | lọc theo nhóm hành trình, cột phiên bản | W5 | W2 |
| ACC61D (TL-NOIBO 0.1) | còn phải thanh toán tách khỏi lệch đối soát | W5 | W2 |

![HT18 hành trình](mockups/08-ht18-hanh-trinh.png)
![HH01 sổ chuyển kho](mockups/13-hh01-so-luan-chuyen.png)
![Trung tâm kiểm soát](mockups/16-trung-tam-kiem-soat-ho.png)
![D01 quan hệ dữ liệu](mockups/D01-so-do-quan-he-du-lieu.png)
![D02 dòng dữ liệu ví dụ A](mockups/D02-dong-du-lieu-vi-du-a.png)

## 2. Phạm vi làm (S048-14)

<!-- [2026-12-19 11:19 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt W5: dùng lại API và thành phần sẵn có, chỉ thêm một API đọc -->

Dùng lại cái đã có trước; mockup là hướng nhìn, không phải danh sách phải làm đủ.

| Màn | Làm | Dùng lại |
|---|---|---|
| HT18 chi tiết chứng từ | thẻ **Bút toán** theo từng sự việc của chứng từ, kể cả bút toán đảo; liên kết hiện phiên bản đã ghim (S048-9); tên vai `returns` | `GET /api/v1/documents/:id`, `DanhSachButToan` |
| HT18 danh sách, hành trình | lọc **nơi nhận** (nơi giao là ô Chi nhánh đang có) | `meta.toBranch`, `meta.toBranchCode` |
| HH01 | cột và tổng **giá trị đang chờ** = giá trị xuất × lượng chưa nhận / lượng xuất; dòng chưa có giá vốn để trống, không ghi 0 | `GET /api/v1/reports/stock-transfers` |
| TC02 Trung tâm kiểm soát (mới, module `tra-cuu`) | hai thẻ **không cộng chung**: A hàng còn chờ nhận (từ HH01), B cặp đơn vị hạch toán; bấm dòng A mở hộp xem chứng từ ngay trên màn nên bộ lọc còn nguyên; có lối mở HH01 và sổ chi tiết công nợ | HH01, `bizcity_internal_pair_reconciliation` |

API mới duy nhất: `GET /api/v1/reports/internal-pairs?to=` (quyền `reports:read`, chỉ đọc). API này không có tham số chi nhánh, nên người bị giới hạn chi nhánh không đọc được (quyền theo chi nhánh, NT-HT-003).

**Không làm ở đợt này:**

- Giao việc, hạn xử lý, mã ngoại lệ: cần bảng và luồng duyệt riêng, chưa có người cần cụ thể.
- SC01 lọc theo nhóm hành trình, ACC61D: thẻ Bút toán và TC02 đã trả lời câu hỏi đó.
- Đối chiếu tổng HH01 với số dư tài khoản hàng đang chuyển: giá trị vào sổ theo phiếu giá vốn tháng, nên trong tháng hai số lệch là bình thường. Kiểm số dư đã có phép kiểm của Kernel.
