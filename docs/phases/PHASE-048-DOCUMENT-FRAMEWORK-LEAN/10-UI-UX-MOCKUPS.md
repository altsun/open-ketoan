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
