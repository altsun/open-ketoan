# Trung tâm kiểm soát nội bộ (TC02)

<!-- [2026-12-19 11:25 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-14: hướng dẫn màn TC02 -->

Một chỗ để thấy hai việc nội bộ chưa xong. Màn chỉ xem, không sửa số.

**Mở ở đâu:** menu **Tra cứu → Trung tâm kiểm soát nội bộ**. **Quyền:** xem báo cáo (`reports:read`).

| Thẻ | Cho biết |
|---|---|
| A · Hàng còn chờ nhận | Phiếu chuyển kho đã xuất mà nơi nhận chưa nhận đủ: còn bao nhiêu, giá trị bao nhiêu, đã chờ mấy ngày |
| B · Cặp đơn vị hạch toán | Công nợ nội bộ giữa hai đơn vị: hai phía có ghi khớp nhau không, còn phải thanh toán bao nhiêu |

**Không cộng A với B.** A là hàng đang trên đường, B là tiền hai đơn vị còn nợ nhau.

## Thẻ A

- Phiếu chờ lâu nhất đứng đầu. Mặc định nhìn lại 12 tháng.
- Bấm một dòng để xem chứng từ và bút toán; đóng lại thì bộ lọc còn nguyên.
- **Giá trị đang chờ** để trống khi tháng đó chưa tính giá vốn.
- Cách xử lý: hàng đã tới thì nhận tiếp ở Phiếu chuyển kho (KHO01); không tới đủ thì lập biên bản chênh lệch cũng ở KHO01.

## Thẻ B

| Tình trạng | Nghĩa |
|---|---|
| Lệch hai phía | Hai đơn vị ghi khác số |
| Mới một phía ghi | Một đơn vị đã ghi, đơn vị kia chưa |
| Chưa xác định đơn vị | Chi nhánh chưa gắn với đơn vị nào nên chưa kết luận được |
| Khớp, còn phải thanh toán | Số đúng, còn nợ chưa trả: không phải lỗi |
| Khớp, đã tất toán | Không còn nợ |

- Số của thẻ chỉ tải khi bạn mở thẻ B; đơn vị nhiều cửa hàng có thể phải chờ vài giây.
- Số dư tính tới hết **Đến ngày**, gồm mọi chi nhánh; ô Chi nhánh không áp cho thẻ này.
- Người bị giới hạn theo chi nhánh không xem được thẻ B, vì số của thẻ gồm cả đơn vị khác.
- Tìm chứng từ gây lệch ở Chi tiết công nợ theo đối tượng (ACC40), lọc đối tượng chi nhánh (CN-…).
