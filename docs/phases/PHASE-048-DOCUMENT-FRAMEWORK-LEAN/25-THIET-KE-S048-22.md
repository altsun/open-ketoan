<!-- [2026-12-20 09:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt S048-22: màn khai đơn vị công nợ nội bộ; ngày bắt đầu, ngoại lệ, phiếu xác nhận -->
# 25 · Màn khai đơn vị công nợ nội bộ (S048-22) và điều kiện bật

Nối tiếp Q1–Q6 ở [22 §10](22-P0-NGHIA-VU-VA-MA-TRAN.md). Nền SQL đã có ở 0260; phần này thêm API ghi và màn. Không migration.

## 1. Chủ dự án chốt ngày 20/12

| Việc | Chốt |
|---|---|
| Ngày bắt đầu | **01/01/2027**, trùng đầu năm tài chính. Phiếu xuất trước ngày này giữ cách ghi cũ, kể cả khi nhận sau |
| Danh sách ngoại lệ | Không lập bảng riêng: màn S048-22 liệt kê mọi đơn vị kèm đề xuất, người dùng chỉ sửa chỗ sai |
| Xác nhận của kế toán trưởng (Q1, Q2, Q5) | Theo phiếu ở mục 6. Tài liệu chỉ ghi ngày và nội dung, không ghi tên người |

Cách xử ngoại lệ:

| Trường hợp | Đơn vị công nợ |
|---|---|
| Cửa hàng, kho trực thuộc thẳng công ty | Công ty |
| Kho tổng, kho vùng phục vụ nhiều chi nhánh | Công ty, trừ khi một chi nhánh giữ sổ của kho đó |
| Chi nhánh chưa có kế toán riêng | Công ty, tới khi có |
| Cửa hàng chuyển sang chi nhánh khác | Khai phiên bản mới từ ngày chuyển |
| Nơi đã đóng còn số dư | Giữ đơn vị cũ tới khi trả xong |
| Pháp nhân khác | **Không khai.** Mua bán với pháp nhân khác là 131 / 331 |

## 2. API

| Action | Đường | Quyền |
|---|---|---|
| `core.co-cau.internal-units` | GET `/api/v1/co-cau/internal-units?date=` | `settings:write` |
| `core.co-cau.internal-units-save` | PUT `/api/v1/co-cau/internal-units` | `settings:write` |

Quyền ghi là `settings:write` (chủ đơn vị, kế toán trưởng), không phải `catalog:write`: khai báo này quyết định tài khoản của phiếu chuyển kho. Cả hai `ai: 'deny'`, không MCP.

**Đọc** trả mỗi đơn vị đang dùng: cha, MST, kho bên trong, đơn vị công nợ tại ngày và căn cứ, các phiên bản đã khai, đề xuất kèm lý do, phát hiện. Cùng câu trả lời có chính sách đang áp tại ngày đó.

**Đề xuất** chỉ để điền sẵn, không tự lưu:

1. Đơn vị có MST riêng dạng chi nhánh phụ thuộc (10 số đầu trùng công ty) là một đơn vị; cấp dưới theo nó.
2. Còn lại theo đơn vị gốc.
3. MST khác 10 số đầu của công ty: không đề xuất, đánh dấu pháp nhân khác.
4. Nhiều đơn vị gốc: chỉ đề xuất khi có đúng một gốc mang 10 số MST của công ty, không thì để trống.

Hệ thống không biết chi nhánh nào có kế toán riêng, nên màn nói rõ phải kiểm lại các dòng đề xuất theo MST.

**Ghi** nhận `{ validFrom, reason, items: [{ branchCode, unitCode }] }`, một giao dịch, sai một dòng thì không lưu dòng nào. `unitCode` trống = khai rõ là không thuộc đơn vị nào. Từ chối khi:

- trùng mã trong một lần gửi, hoặc không có đơn vị đó;
- ngày hiệu lực sớm hơn phiên bản gần nhất của đơn vị;
- đơn vị công nợ được chọn không tự là đơn vị công nợ của chính nó tại ngày đó (tránh trỏ dây chuyền);
- sau khi lưu, còn đơn vị nào (kể cả theo cấp trên) thuộc đơn vị công nợ khác 10 số đầu MST: pháp nhân khác phải khai rõ là không thuộc;
- khai báo mới làm đổi quyết định của phiếu đã ghi sổ theo `mapping`. Báo số phiếu và vài số chứng từ; chọn ngày sau các phiếu đó. Phiếu đang `unresolved` không tính, vì khai báo chính là để gỡ chúng.

Mỗi lần lưu ghi một dòng nhật ký kiểm soát có trước, sau và lý do. Hai người lưu cùng lúc: khoá theo đơn vị sử dụng.

## 3. Màn

`modules/thiet-lap`, menu Thiết lập, mã **TI16 Đơn vị công nợ nội bộ**, đường `/app/thiet-lap/don-vi-cong-no`. Không đặt ở DM02 như dự kiến: ADR-0024 đóng băng `phan-he/`, và khai báo này là thiết lập một lần chứ không phải sửa danh mục.

- Thẻ số: chưa khai, khác đề xuất, có phát hiện. Bấm thẻ để lọc.
- Bảng: đơn vị, cha, kho bên trong, MST, đang thuộc, đề xuất và lý do, ô chọn.
- Nút **Điền theo đề xuất** chỉ điền dòng chưa khai. Lưu qua hộp xác nhận có ngày hiệu lực (điền sẵn 01/01/2027) và lý do.
- Màn **không có nút bật `mapping`**. Bật ở HT13 sau khi đủ điều kiện ở mục 5.

## 4. Ca kiểm

| Ca | Kỳ vọng |
|---|---|
| T32 · đề xuất | chi nhánh có MST phụ thuộc là đơn vị; cửa hàng dưới nó theo nó; phần còn lại theo gốc; pháp nhân khác để trống |
| T33 · lưu rồi đọc lại | đúng theo ngày; trước ngày hiệu lực chưa có; có nhật ký |
| T34 · sai một dòng | không dòng nào được lưu |
| T35 · ngày lùi, trỏ dây chuyền, pháp nhân khác | từ chối, nói rõ dòng nào |
| T36 · đổi khai báo khi đã có phiếu ghi theo `mapping` | từ chối, nêu số phiếu; ngày sau phiếu thì lưu được |
| T37 · quyền | người không có `settings:write` bị từ chối cả đọc lẫn ghi; đơn vị sử dụng khác không thấy |
| T38 · chính sách `cost_group` | lưu khai báo không đổi bút toán nào |

**Quan hệ cha lấy theo lịch sử cơ cấu.** Cha của đơn vị chỉ có từ ngày ghi trên Cơ cấu tổ chức, nên xem một ngày trước đó thì cấp dưới hiện "Chưa khai" dù cấp trên đã khai. Không ảnh hưởng ngày bắt đầu 01/01/2027. <!-- [2026-12-20 10:46 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — phát hiện khi viết test S048-22 -->

## 5. Điều kiện bật trên dữ liệu thật

1. ✅ Kế toán trưởng xác nhận phiếu mục 6 (20/12/2026).
2. Màn TI16: không còn dòng chưa khai hoặc có phát hiện chưa xử.
3. Chủ dự án đồng ý lần cuối. Sau đó mới đặt `bizcity.ke_toan.internal_unit_boundary` = `mapping` từ 01/01/2027 ở HT13.

## 6. Phiếu xác nhận của kế toán trưởng

| Câu | Nội dung xác nhận | Trả lời |
|---|---|---|
| Q1 | Công ty là một đơn vị công nợ. Mỗi chi nhánh phụ thuộc có kế toán riêng là một đơn vị, gồm cửa hàng và kho của chi nhánh. Vùng, tỉnh chỉ là địa lý | ☑ đồng ý |
| Q2 | Chuyển kho khác đơn vị từ 01/01/2027: bên xuất Nợ 13681 / Có hàng tồn, bên nhận Nợ hàng tồn / Có 33681. Bút toán trước ngày này giữ nguyên | ☑ đồng ý |
| Q5 | Lập phiếu xuất kho kiêm vận chuyển nội bộ cho mọi lần chuyển kho giữa hai địa điểm. Chỉ vào sổ thuế khi bán nội bộ có hoá đơn | ☑ đồng ý |

Ngày xác nhận: **20/12/2026**, đồng ý cả ba câu, không sửa; chủ dự án báo lại. <!-- [2026-12-20 11:18 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — kết quả phiếu xác nhận Q1, Q2, Q5 -->

## 7. Phạm vi tệp

`apps/api/src/modules/co-cau/don-vi-cong-no.ts`, dòng khai đường ở `apps/api/src/phan-he/loi.ts`, `modules/thiet-lap/**`, `apps/api/test/document-framework-048-s22.test.ts`, `docs/huong-dan/don-vi-cong-no-noi-bo.md`. Không sửa các tệp `co-cau` đang có người giữ chỗ.
