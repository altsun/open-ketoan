# Việc cần làm cho vận hành chuỗi
<!-- [2026-12-20 01:52 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — backlog triển khai, chưa giữ chỗ việc nào -->

Viết cho người nhận việc. **Chưa việc nào được giữ chỗ.** Trước khi viết mã: kiểm [CLAIMS](../../phases/CLAIMS.md), thêm dòng giữ chỗ bằng PR tài liệu (R-FLOW). Việc đụng thứ dùng chung thì chốt thiết kế vào `main` trước. Mã BL chỉ dùng trong thư mục này; khi nhận việc thì gắn vào mã của phase sẵn có, không mở phase mới.

Cỡ: **nhỏ** là một chỗ, ít tệp; **vừa** là một API và một màn; **lớn** là có bảng mới hoặc chạm nhiều phân hệ.

## Đợt 1: đang gây hiểu sai hoặc ghi sai

| Mã | Việc | Nơi sửa | Xong khi | Cỡ | Chờ |
|---|---|---|---|---|---|
| BL-01 | Màn việc và bảng điều khiển phân biệt thiếu quyền, lỗi, hết việc | `apps/web/src/layout/rail/useViec.ts`, `ViecPanel.tsx` | UAT34. Nguồn trả 403 thì không hiện "Không có việc", không hiện số 0 | Nhỏ | Không |
| BL-02 | API chi tiết cặp nội bộ theo từng chiều, đọc đúng chính sách đang áp; nâng TC02 thẻ B | `apps/api/src/phan-he/ke-toan/reports/debt-reports.ts`, `KiemSoatNoiBoPage.tsx` | UAT50, UAT51. D5, D7, D8 đổi kết quả đúng. UAT52 (trả nợ, bù trừ) làm sau, chờ S048-20 | Vừa | Không, cho phần đọc |
| BL-03 | Nhận ra cùng một lần thanh toán đến từ phiếu bán và phiếu thu | Cửa nạp. **Chạm hợp đồng dùng chung**, cần chữ chốt | Phần bill trùng của UAT43. D10: lần hai bị từ chối hoặc giữ chờ, tiền ghi một lần | Vừa | Chữ chốt thiết kế |
| BL-04 | Người lập không tự duyệt phiếu chuyển kho (H4) | PHASE-028 · 82, P4 | H4 đổi từ `it.fails` sang đạt; UAT31 | Vừa | open-silk Δ2 |

## Đợt 2: nối liền vòng xử lý

| Mã | Việc | Nơi sửa | Xong khi | Cỡ | Chờ |
|---|---|---|---|---|---|
| BL-05 | Hồ sơ ngoại lệ: giao, nhận, giải trình, kiểm lại, đóng, mở lại | Trong `modules/tra-cuu`, dùng `entity_tasks` | UAT35, UAT36, UAT37 | Lớn | open-silk Δ4; Q-01 |
| BL-06 | Treo đầu kỳ, theo lô; tách nhận và mất trên HH01 | `apps/api/src/phan-he/kho/stock-transfers.ts` | UAT46, UAT48. D2, D4 đổi kết quả đúng | Vừa | Không |
| BL-13 | Mức quyền "thấy lượng, không thấy giá" | Báo cáo kho, HT18, tệp xuất | Phần che giá của UAT40. D3: thủ kho thấy lượng, API không trả giá | Vừa | Không (Q-07 đã chốt) |
| BL-17 | Việc đúng ghế, đúng phía; thêm nguồn chuyển kho, nộp tiền | `apps/api/src/modules/system/queue.routes.ts` | UAT30, UAT33. Số đếm bằng số dòng với mọi vai | Vừa | S028-32; bổ sung hạn sau Δ4 |
| BL-08 | Độ đủ dữ liệu từng cửa hàng | `modules/pos`, TC02 | UAT21 | Vừa | Không |
| BL-14 | Số theo cây đơn vị, bấm tới chứng từ | TC02 | UAT22, UAT23, UAT24; đo thời gian với 700 cửa hàng | Lớn | BL-02, BL-06, BL-08 |

## Đợt 3: tiền và khoá kỳ

| Mã | Việc | Nơi sửa | Xong khi | Cỡ | Chờ |
|---|---|---|---|---|---|
| BL-07 | Nối ca bán với phiếu nộp, ghi số thực nhận | `modules/pos`, Q2 | UAT41, UAT42 | Vừa | open-pos gửi mã ca |
| BL-18 | Sao kê, ghép và bỏ ghép bill QR. **Chính là S048-23** | Theo PHASE-048 · 26 §3 | UAT43, UAT44, UAT45 | Lớn | Người nhận S048-23 |
| BL-10 | Mục đích chuyển tiền; bảng vốn, giá vốn, chi phí, nghĩa vụ | Q2, ACC11, TC02 | UAT53, UAT54, UAT55 | Vừa | S048-20 |
| BL-11 | Ma trận sẵn sàng khoá kỳ theo đơn vị | ACC2 | UAT56 | Vừa | BL-02, BL-08 |
| BL-12 | Loại trừ ngoài sổ, kiểm, duyệt, trả lại, số lần lập | ACC99 | UAT57 tới UAT62. Số dòng sổ cái không đổi trước và sau khi lập | Lớn | BL-02, BL-11; Q-10 cho E04 |

## Đợt 4: hoàn thiện

| Mã | Việc | Nơi sửa | Xong khi | Cỡ | Chờ |
|---|---|---|---|---|---|
| BL-15 | Hồ sơ đơn vị theo ngày, xem trước ảnh hưởng khi đổi cấp | DM16, TI16 | UAT25, UAT26, UAT27; thêm ca đổi đơn vị giữa ngày xuất và nhận | Vừa | Không |
| BL-16 | Giải thích quyền, hạn mức theo người, uỷ quyền theo giờ, bằng chứng lúc ký. Mở rộng mục "Xem như" đang có, không làm màn mới | HT12 (`modules/phan-quyen`), open-silk | UAT28, UAT29, UAT31, UAT32; thêm ca chia nhỏ phiếu | Lớn | Δ1, Δ2, Δ3; Q-09 |
| BL-09 | So bốn bên khi mua giao thẳng | MH21 | UAT38, UAT39, UAT40 | Vừa | Q-03 |
| BL-19 | Phân biệt "sinh ra nhau" và "cùng giao dịch"; thao tác ngay trên hành trình | HT18 | UAT47, UAT49 | Vừa | Không |

## Không làm trong đợt này

Bật chính sách đơn vị công nợ, đổi số cũ, viết luật định khoản mới, tạo ACC61D riêng, thêm 12 mục menu.

## Gợi ý thứ tự

Làm **BL-01 và phần đọc của BL-02 trước**: không chờ ai, sửa đúng chỗ kế toán trưởng dễ kết luận sai nhất. Cùng lúc xin chữ chốt cho BL-03. Q-02, Q-04, Q-05, Q-06, Q-07 đã chốt ngày 20/12/2026; còn cần chỉ định người nhận S048-23.
