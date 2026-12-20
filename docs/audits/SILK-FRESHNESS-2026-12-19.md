<!-- [2026-12-20 12:25 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — soát 22 Silk sau Phase 028 / 048, chạy lại test được dẫn, bảng điểm trước / sau -->
# Silk theo kịp nghiệp vụ: soát 22 Silk sau Phase 028 và Phase 048 (19–20/12/2026)

Người đọc: chủ dự án và người sửa Silk của open-ketoan. Mã soát: `0fcba4fde` → `08ce6714f`. Công việc hồi cứu, không tính là bằng chứng native.

## 1. Kết luận

- Hai Silk kho dạy sai luật nhận thiếu. Đã sửa: "chuyển 100 nhận 60" nay trả về đúng luật D048-8.
- Hết Silk lỗi thời (7 → 0), thêm hai Silk mới: chuyển tiền nội bộ, ranh giới đơn vị công nợ nội bộ.
- Ba PR khai `NO-OP` trong khi luật nghiệp vụ đã đổi (#2050, #2053, #2062). Cổng có nhắc nhưng nhắc không có mã nên không ai đếm được; đã thêm mã ở bizcity-platform.
- **Lỗi sản phẩm K08 đã sửa (20/12, #2188):** bật công tắc phạm vi chi nhánh thì chỉ người có phạm vi ở chi nhánh nhận mới xác nhận hoặc bỏ xác nhận nhận tiền được; lô có phiếu ngoài phạm vi bị từ chối cả lô.
- "Ghim còn mới" không chứng minh Silk đúng: quy tắc đối trừ công nợ sai dù cờ báo OK. Chỉ chạy lại test được dẫn mới lộ ra.

## 2. Bảng điểm

| Chỉ số | Trước | Sau | Ghi chú |
|---|---|---|---|
| Silk đã soát | — | 22/22 | mục 3 |
| Silk lỗi thời (`silk stale`) | 7/22 | 0/24 | |
| Quy tắc sai còn trả về ở hai Silk kho | 5 (R01–R04 nhận thiếu, R01 chuyển kho) | 0 | câu hỏi nguyên văn ở mục 4 |
| PR `NO-OP` sai, trên 6 PR khai NO-OP | không đo được | 3/6 | #2050, #2053, #2062 sai; #2093 đúng; #2061, #2087 thiếu tri thức nhưng chưa Silk nào dẫn mã đó |
| PR có NO-OP sai được cổng gắn mã | 0/3 | 3/3 | cùng 9 PR, cùng base / head |
| PR chạm luật mà cổng không thấy nghiệp vụ | 3 (#2051, #2055, #2086) | Silk nay dẫn tệp đó | có hiệu lực từ PR sau; không chạy lại được trên lịch sử |
| Cảnh báo sai, tính theo PR | 0/3 | 0/3 | mẫu nhỏ; ở #2053 cổng chỉ vào R01 giá vốn (không đổi), còn luật mới thật nằm ở D048-9 |
| Tra cứu K01 / K02 / K11 | sai / sai / không ra | đúng | mục 4 |
| Trust: bỏ kiểm quyền trong lõi 0.9.7 | chưa đo trên 0.9.7 | cổng bắt được | 2/2 đạt, ca âm đỏ đúng |
| Trust: H4 tự lập rồi tự duyệt | còn mở | còn mở | `it.fails`, chờ PHASE-028 P4 |
| Trust: K08 phạm vi bên nhận tiền | chưa biết | đã chặn | 7/7; trước khi sửa đỏ 5/7; mục 8 |
| Ghi nhận native (Silk viết trước mã) | UNKNOWN | UNKNOWN | đợt này là hồi cứu |
| Dùng Silk ở repo khác | UNKNOWN | 1 việc, chỉ để nghiệm thu | mục 7: đối chiếu open-pos đang chạy với `cash.internal-transfer`; chưa viết mã mới theo Silk |

## 3. Từng Silk

"Test" là test do Silk dẫn, chạy lại 19–20/12 trên CSDL test mới.

| Silk | Kết luận | Căn cứ |
|---|---|---|
| `inventory.short-receipt-return` | EVOLVE 0.2.0 | D048-8, #2050, #2062; test 12/12 |
| `inventory.stock-transfer` | EVOLVE 0.3.0 | D048-8, D048-9, phạm vi theo phía (#2051, #2055, #2086), tách quyền (#2111), mở xem từ hai phía (#2137), hai phần sau vào `main` trong lúc soát; test 14/14, 9/9, 9/9, 4/4 |
| `accounting.debt-reconciliation` | EVOLVE 0.2.0 | R03 đổi từ 15/12 mà Silk chưa theo; thêm đối soát cặp đơn vị (#2061, #2140) |
| `accounting.posting-traceability` | EVOLVE 0.3.0 | ghim phiên bản liên kết (#2087); test 35/35 |
| `purchasing.purchase-policy` | EVOLVE 0.2.0 | bước Chờ duyệt / Từ chối (migration 0253) |
| `trust.action-authorization` | cập nhật 0.2.0 | đo trên lõi 0.9.7; nêu phần ngoài phạm vi |
| `cash.internal-transfer` | CREATE 0.1.0 | tra "chuyển tiền nội bộ" trước đó không ra |
| `accounting.internal-unit-boundary` | CREATE 0.1.0 | P0 (#2140) và Q1–Q6 chốt 20/12; test 9/9, 17/17 |
| `inventory.replenishment-transfer` | làm rõ 0.1.1 | số đang về đúng khi nhận một phần; hai danh sách bỏ sót |
| `inventory.fifo-costing` | giữ luật, 0.1.2 | phương pháp tính không đổi; test costing 22/22 |
| `inventory.fefo-picking` | giữ, ghim lại | test lô 12/12 |
| `inventory.fifo-picking` | giữ, ghim lại | không quy tắc nào bị chạm |
| `sales.pos-line-money` | giữ, ghim lại | test pos 39/39 |
| `inventory.transfer-request` | giữ | test đề nghị điều chuyển 8/8, 8/8, 4/4, 3/3 |
| `catalog.item-identity` | giữ, ghim lại | test mặt hàng 18/18 |
| `pricing.fixed-selling-price` | giữ | 32/32 và DM-027 5/5 theo ngày Việt Nam (mục 5) |
| `hr.payroll` | giữ, không sửa | PHASE-044 đang giữ tệp; test nhân sự đạt hết |
| `accounting.document-adjustment` | giữ | mã nguồn không đổi từ lần ghim; Silk không dẫn test |
| `accounting.shared-cost-allocation` | giữ | như trên |
| `catalog.combo-identity` | giữ | vẫn chưa có mã, đúng như Silk ghi |
| `loyalty.sale-doc-points` | giữ | mã nguồn không đổi; Silk không dẫn test |
| `sales.manual-sale-doc` | giữ | như trên |
| `sales.no-invoice-lines` | giữ | như trên |
| `sales.pos-einvoice-hold-adjustment` | giữ | như trên |

Sáu Silk cuối có mã (trừ `catalog.combo-identity`) chỉ có căn cứ "mã không đổi", yếu hơn "test chạy lại đạt". Nên bổ sung test được dẫn khi có người chạm tới.

## 4. Các ca kiểm K01–K11

| Ca | Kết quả | Bằng chứng |
|---|---|---|
| K01 nhận 60 / 100 | Đạt | hỏi nguyên văn "Chuyển 100 nhận 60, tự lập trả 40 không?": trước không ra, nay ra Silk nhận thiếu |
| K02 phiếu cũ đã sinh trả nháp | Đạt, nhưng xếp thứ hai | đứng sau `hr.payroll` vì trùng chữ "trả", "phiếu" |
| K03 các câu quen ("nhận thiếu", "chênh lệch", "trả hàng đã nhận") | Đạt | đều ra Silk nhận thiếu đầu tiên |
| K04 người lập tự duyệt | Silk nói đúng là còn hở | #2111 tách quyền theo vai trò, chưa theo người; H4 vẫn `it.fails`; không đổi kỳ vọng để lấy xanh |
| K05 phiếu một đầu | Đạt | không định khoản, chặn khoá kỳ; test 2/2 |
| K06 hai khoản ngược chiều chưa trả | Đạt từ 20/12 | ngày 19/12 hàm còn trả `matched_settled`; sau #2140 trả `matched_open` (ca T12) |
| K07 ánh xạ đơn vị theo ngày | Đạt trên dữ liệu giả lập | ca T16, T20; chưa thử cơ cấu thật |
| K08 xác nhận nhận tiền theo phía | Đạt từ 20/12 | ngày 19/12 bốn ca còn `it.fails`; sau #2188 đạt 7/7, `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts` |
| K09 PR đổi luật mà khai NO-OP | Đạt | nhắc `NOOP_TOUCHES_RULES`, không chặn |
| K10 PR chỉ đổi cách viết | Đạt | NO-OP giữ nguyên `COVERED`; hàm không liên quan không bị nhắc |
| K11 tra đúng ID, bản, quy tắc | Đạt | nhận thiếu → `inventory.short-receipt-return` 0.2.0 R01–R05; xác nhận nhận tiền → `cash.internal-transfer` 0.1.0 R04–R06 |

## 5. Phát hiện ngoài Silk

| # | Phát hiện | Mức | Người nhận |
|---|---|---|---|
| 1 | **Đã sửa ở #2188.** Xác nhận / bỏ xác nhận nhận tiền không theo chi nhánh nhận khi bật công tắc phạm vi (công tắc mặc định tắt). Chốt: từ chối cả lô (mục 8) | cao khi bật công tắc | PHASE-028 |
| 2 | `apps/api/test/debt-items.test.ts` đỏ 5/7 trên `main`: test đòi chặn thu vượt, mã cho thu vượt từ 15/12 (`9cac856b3`) | trung bình | Nguyễn Văn Thủy |
| 3 | Hai test đỏ khi chạy từ 0 đến 7 giờ sáng vì lấy ngày theo UTC: `apps/api/test/chinh-sach-ngoai-hop-dong.test.ts`, `apps/api/test/nt-dm-027-gia-ban-theo-gia-ncc.test.ts`. Đổi sang ngày Việt Nam thì đạt 4/4 và 5/5; bản gốc chạy lại lúc 9 giờ sáng cũng đạt | thấp | Nguyễn Văn Thủy; Võ Hoàng |
| 4 | KHO13 bỏ sót phiếu nhận một phần ở hai danh sách. Số lượng cần chuyển không sai | thấp | Nguyễn Văn Thủy |
| 5 | `npm run typecheck` đỏ trên `main` ở `apps/api/test/nhan-su-b9.test.ts` dòng 209 (giá trị có thể `undefined`) | thấp | khanhtd |

Bài học từ #2093 (chạy test từ đúng thư mục để nạp kiểm bất biến cuối tệp) không thành Trust Silk: chưa có bất biến nào trong danh mục và chưa có phép kiểm lặp lại được.

## 6. Việc chưa làm

- Không công bố Silk nào ra thư viện, không đổi đồng ý chia sẻ. Các Silk `sharing: library` ở repo này nay mới hơn bản thư viện.
- bizcity-platform #303 đã vào `main` ngày 20/12; open-ketoan ghim công cụ 0.9.7 nên chưa thấy mã `NOOP_TOUCHES_RULES` cho tới khi open-silk phát hành bản có thay đổi đó.
- Q1–Q6 chủ dự án đã chốt ngày 20/12. Hai phần mã chưa theo kịp và Silk ghi rõ: bên nhận hàng ghi phải trả nội bộ (S048-19), phiếu trả nợ nội bộ (S048-20). Chưa bật `mapping` cho dữ liệu thật.
- Pilot: chủ dự án chọn open-pos thay cho Open Kiot; kết quả ở mục 7.

## 7. Pilot open-pos: nộp tiền cuối ca (20/12/2026)

<!-- [2026-12-20 10:44 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — pilot open-pos theo cash.internal-transfer, #303 đã merge -->

Bản thử WordPress trên máy, dữ liệu giả. Mã: open-pos `e5c49245`, open-pos-backend `b607b66a`, open-ketoan-bridge `826f33e`. Sổ là một bản open-ketoan dựng ngày 22/11, **không phải `main` mới nhất**. Gọi REST của POS trong PHP, không bấm giao diện. Chuẩn đối chiếu: `cash.internal-transfer` 0.1.0.

| Quy tắc | Kết quả | Quan sát |
|---|---|---|
| R01 bên gửi ghi ngay, bên nhận chờ | Đạt (bút toán xem trước) | Phiếu 450.000 CN01 → CN02 sang sổ ở trạng thái `sent`: Nợ 11319 / Có 1111 ở CN01, CN02 chưa có gì. Phiếu còn chờ định khoản, chưa vào sổ cái |
| R03 nộp quỹ cùng chi nhánh | **Không dùng được từ POS** | open-pos từ chối "Chi nhánh gửi và nhận đang trùng nhau", trong khi Kernel có sẵn bút toán cho ca này. Shop một chi nhánh không nộp được tiền cuối ca bằng phiếu này |
| R04 xác nhận là việc của người đăng nhập | Đạt một phần | Khoá API bị từ chối đúng. Chưa thử người đăng nhập xác nhận trên bản thử; đã có `apps/api/test/cash-internal.test.ts` |
| Sửa phiếu 400.000 → 450.000 | Đạt | Cầu nối tự gửi bản mới; gửi lại bản cũ bị sổ từ chối (`CONFLICT`) |
| R02 khác đơn vị, R05–R07 | Chưa thử | |

Phát hiện thêm:

- Form POS đặt sẵn lý do `CPCT` / `TPCT` kể cả khi kế toán chưa khai. Trên bản sổ 22/11, phiếu kẹt với lỗi "Lý do CPCT chưa khai báo"; đổi sang `CTIEN` thì qua. Test hiện có chỉ phủ trường hợp hai mã đã khai. Chưa kiểm trường hợp chưa khai trên `main`.
- Mỗi shop của bản thử là một đơn vị kế toán riêng với một chi nhánh, nên chuyển tiền giữa hai shop nằm ngoài phạm vi Silk này. Pilot phải tạo thêm chi nhánh CN02 trong cùng đơn vị.
- Các phát hiện thuộc mã của open-pos được báo riêng cho chủ dự án.

Giới hạn: một việc, một shop, không đo thời gian hay chi phí AI, không chứng minh Silk giúp viết mã nhanh hơn.

## 8. Chữ chốt K08: xác nhận nhận tiền theo chi nhánh nhận

<!-- [2026-12-20 11:20 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — K08: chủ dự án chốt 20/12, từ chối cả lô -->

Chủ dự án chốt ngày 20/12/2026: **lô có phiếu ngoài phạm vi thì từ chối cả lô**. Áp dụng khi đơn vị bật `bizcity.authz.branch_scope`.

| Lệnh | Chi nhánh dùng để kiểm | Ngoài phạm vi |
|---|---|---|
| `POST` / `DELETE /api/v1/documents/:id/confirm-receipt` | chi nhánh **nhận** của phiếu, đọc ở máy chủ | 403 `BRANCH_OUT_OF_SCOPE`, không ghi |
| `POST /api/v1/documents/confirm-receipts` | chi nhánh nhận của **mọi** phiếu trong lô | 403 cho cả lô, không phiếu nào được ghi |

- Dùng cơ chế `dangKyChiNhanhBanGhi` đang có; thêm khả năng tra theo danh sách mã trong thân lệnh. Không sửa Kernel, không thêm quyền, không migration.
- Lỗi khác trong lô (phiếu đã xác nhận, đã huỷ…) vẫn theo từng phiếu như cũ.
- Công tắc tắt, chủ đơn vị: không đổi.

<!-- [2026-12-20 01:18 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — K08 đã vào main ở #2188: đóng kết luận, bảng điểm và phát hiện 1 -->

**Đã làm (PR #2188, 20/12/2026).** Kiểm trên bản gộp với `main` cùng ngày, dữ liệu giả:

| Phép kiểm | Kết quả |
|---|---|
| `apps/api/test/chuyen-tien-pham-vi-theo-phia.test.ts` | 7/7; trước khi sửa đỏ 5/7 |
| 25 tệp test có phạm vi chi nhánh hoặc xác nhận nhận tiền | 25/25 tệp đạt |
| `selfcheck` | 3 kiểm đỏ, giống `main`; không thêm đỏ |
| Bộ hồi quy đầy đủ của cổng đẩy | **chưa chạy xong**: quá giới hạn 30 phút, kết quả là chưa biết |

Chưa thử trên đơn vị thật bật công tắc. `POST /api/v1/documents/post` (ghi sổ theo lô) cũng chưa đăng ký chi nhánh của bản ghi: mới thấy khi đọc mã, chưa dựng ca tái hiện.
