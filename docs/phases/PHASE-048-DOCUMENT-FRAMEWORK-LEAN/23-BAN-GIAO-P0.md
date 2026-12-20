<!-- [2026-12-20 12:05 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — bàn giao S048-18 / S048-12b theo yêu cầu của chủ dự án -->
# 23 · Bàn giao P0: đơn vị công nợ nội bộ (S048-18, S048-12b)

Người nhận: phiên "Tài liệu nghiệp vụ chứng từ nội bộ". Đọc theo thứ tự: tệp này → [22](22-P0-NGHIA-VU-VA-MA-TRAN.md) → [19](19-THIET-KE-P0-DON-VI-NOI-BO.md) → [11](11-GOLDEN-CASES.md), [13](13-IMPLEMENTATION-SCOREBOARD.md), [14](14-EVIDENCE-LEDGER.md).

## 1. Mã đang ở đâu

- Nhánh `feat/phase-048-p0-cua-nap`, **chỉ có trên máy**, worktree `D:/projects/okt-p0cn`. Chưa đẩy, chưa có PR.
- Đã gộp `main` tới #2091. Nhánh cũ `feat/phase-048-p0-don-vi-noi-bo` nằm trọn trong nhánh này, không dùng nữa.

| Phần | Tệp |
|---|---|
| Hàm CSDL, cột `accounting_events.unit_decision` | `db/migrations/0260_don_vi_cong_no_noi_bo.sql`, `migrations.meta.json` |
| Bộ phân loại dùng chung | `packages/kernel/src/modules/posting/internal-unit.ts` |
| Cửa nạp (T07) | `packages/kernel/src/modules/documents/document.service.ts` (`stockContext`, lưu `unit_decision`) |
| Luật định khoản | `rules/stock.rule.ts`, `rules/cash.rule.ts` |
| Giá vốn tháng | `inventory/costing.service.ts` (`counterDates`) |
| Phép kiểm | `inventory.diagnostics.ts`, `ledger.diagnostics.ts`, `docs/standard/cong-kiem.json` |
| Test | `document-framework-048-p0`, `-p0-doi-soat`, `-s10`; fixture `s045-4-thang-10.json` |

Sửa 0260 thì phải cập nhật `sha256` của nó trong `migrations.meta.json` (băm nội dung đã bỏ ký tự CR).

## 2. Việc phải làm để vào `main`

1. Chờ 0259 (S028-27, `feat/s028-27-tach-quyen-kho01`) vào `main`. Trước đó selfcheck đỏ SC-DATA-1 "hở số 0259", và `migrations.meta.json` còn do dòng S028-27 giữ.
2. Có lời cho phép của chủ dự án cho việc đẩy nhánh và mở PR mã.
3. Gộp `main`, chạy lại test ở mục 1, rồi chạy hook trước khi đẩy. Bước "hồi quy theo ca" của hook **chưa chạy xong lần nào** trên nhánh này; không coi là đạt. Hồi quy 86 tệp chạy tay có ở [14](14-EVIDENCE-LEDGER.md).
4. Chạy `document-framework-048-w5` với 0260: phiếu chuyển tiền `sent` là bút toán nội bộ duy nhất của cặp thì ra `one_sided`, không phải `mismatch`.
5. Sau khi vào `main`: trả `document.service.ts` cho S048-8; đề xuất dòng về đơn vị công nợ cho Silk chuyển kho (đã gỡ khỏi nhánh này).

## 3. Trả lời Q1–Q6: hai bản khác nhau, phải hỏi lại chủ dự án

<!-- [2026-12-20 12:05 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chủ dự án đã chốt các câu ở mục này -->
**Đã chốt 20/12, xem [22 §10](22-P0-NGHIA-VU-VA-MA-TRAN.md).** Phần dưới giữ làm lịch sử.

Chủ dự án trả lời ở hai phiên, gần như cùng lúc (19/12, khoảng 23:56–23:58).

| Câu | Trả lời trực tiếp, nguyên ý ([22 §9](22-P0-NGHIA-VU-VA-MA-TRAN.md)) | "Đồng ý theo đề xuất" ở phiên kia | Khớp? |
|---|---|---|---|
| Q1 | Đơn vị là chi nhánh phụ thuộc có kế toán, cửa hàng, kho chi nhánh. Vùng, tỉnh **chỉ là địa lý** | Mỗi **tỉnh** có MST phụ thuộc là một đơn vị | **Trái nhau** |
| Q2 | "Có, đang ghi vậy" | Giữ 13681 / 33681, tách theo đối tượng là đơn vị | Chưa rõ **bên nhận hàng**: đang ghi Có 13681 |
| Q4 | Tiền QR về công ty, ghi theo từng bill của từng shop; đối soát sau | Chỉ ghi khi tiền thực về; trả nợ: Nợ 33681 / Có tiền và Nợ tiền / Có 13681 | Không trái, bổ sung nhau |
| Q3, Q5, Q6 | Chưa trả lời | Có phương án | — |

Chưa có ngày bắt đầu, danh sách ngoại lệ, xác nhận của kế toán trưởng. **Không bật `mapping`, không khai ánh xạ trên dữ liệu thật.**

Câu cần hỏi:

- Q1: hai cửa hàng cùng chi nhánh phụ thuộc chuyển hàng cho nhau có phát sinh 136 / 336 không? Tỉnh có MST có phải là "chi nhánh phụ thuộc" không?
- Q2: bên nhận hàng ghi Có 13681 hay Có 33681?
- Q4: trước khi đối soát ngân hàng, công ty ghi Nợ 112 hay Nợ 113?

## 4. Việc P1 và điều cần biết trước

- **Trả nợ nội bộ chưa có trong phiếu chuyển tiền.** Chú thích đầu `cash.rule.ts` nói lý do `TBNH` đổi sang Có 13681, nhưng mã hiện hành coi lý do **chỉ là nhãn**: hai bên khác đơn vị luôn ghi Nợ 13681 / Có 33681. Test `cash-internal` ("lý do thu TBNH chỉ là nhãn") khoá hành vi này. Vì vậy tài liệu 19 §4 đúng; chú thích trong mã đã cũ. Làm phương án trả nợ là đổi luật và đổi test đó. T13, T14 hiện tất toán bằng phiếu kế toán tay.
- **QR về công ty, phía công ty:** thêm phần bút toán thứ hai trong cùng phiếu thu QR (`modules/pos/api/domain/qr-receipt.ts` → `buildPaymentParts`), khoá `pos:<chi nhánh>:qr-receipt:<mã đơn>:<hình thức>`. Phải giữ chỗ tệp của POS trước.
- **Tốc độ:** `pair_detail` p50 12,5 giây ở 400.000 dòng nội bộ, 35 đơn vị. Ghi QR theo từng bill hoặc lấy cửa hàng làm đơn vị thì phải đo lại và cần số dư luỹ kế theo kỳ.
- **Khoá `gia-von`, `tat-toan`** gộp theo cặp, chưa truy tới từng phiếu (S048-17).
- **Còn thiếu:** màn khai ánh xạ DM02; truy xuống theo quyền (T09); bên mua của XCN; đo nạp, giá vốn tháng, khoá kỳ; nghiệm thu HTsoft tháng 9/2026.
