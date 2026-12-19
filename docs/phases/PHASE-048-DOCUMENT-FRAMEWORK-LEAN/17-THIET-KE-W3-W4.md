# PHASE-048 · 17 — Chữ chốt W3 (Q8, phương án c) và W4 (D048-8, A1)
<!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt W3 / W4 sau khi chủ dự án chốt A1 và phương án c ngày 19/12 -->

> **Quyết định:** chủ dự án chốt ngày 2026-12-19 ("chốt chọn A1 và C"). Ghi thành D048-8 và D048-9 ở [ADR-0040](../../adr/ADR-0040-document-framework-lean.md).
> **Thứ dùng chung bị đổi (RULE-FLOW §3):** migration 0256; Kernel `costing.service.ts`, `period.diagnostics.ts`; API phiếu chuyển kho thêm `POST /api/v1/kho/transfers/:id/settle` (đề xuất, chưa có mã). Tài liệu này là chữ chốt cho các thay đổi đó.

## 1. Hai quyết định

| Mã | Câu hỏi | Chốt |
|---|---|---|
| D048-8 | Nhận chuyển kho thiếu / nhiều lần | **A1.** Nhập kho đúng số thực nhận, nhận được nhiều lần. Phần chưa nhận nằm ở tài khoản hàng đang chuyển (hoặc phải thu nội bộ nếu khác đơn vị hạch toán) tới khi có biên bản. Phiếu trả chỉ dùng khi có hàng thật gửi về. |
| D048-9 | Phiếu một đầu có mã chi nhánh bên kia chưa khai báo | **Phương án c.** Ghi lượng tồn kho như thường; **không** định khoản giá trị cặp đó tới khi xác định được bên kia; khoá kỳ bị chặn khi còn dòng chưa xác định. Không mặc định "cùng đơn vị hạch toán". |

## 2. W4 — nhận nhiều lần, biên bản chênh lệch

### 2.1. Trạng thái phiếu

```text
draft → shipped → receiving → received
            ↘ rejected     ↘ (bỏ nhận lần cuối) ↩
   cancelled (huỷ cả phiếu, từ mọi trạng thái trừ cancelled)
```

- `receiving` (mới): đã nhận ít nhất một lần, còn số chờ. `business_documents.status = in_progress`.
- `received`: số đã nhận + số đã lập biên bản = số xuất, ở mọi dòng.
- Từ chối (`reject`) chỉ khi chưa nhận lần nào, như hôm nay.

### 2.2. Lần nhận

- Mỗi lần nhận là **một sự việc** ở cửa nạp. Lần 1 giữ khoá cũ `erp:ck:<id>:in` (dữ liệu cũ đọc như cũ). Lần thứ n ≥ 2: `erp:ck:<id>:in:<n>`.
- Số nhận mỗi dòng không vượt số còn chờ (số xuất − đã nhận − đã lập biên bản). Ngày nhận không trước ngày xuất và không trước lần nhận trước.
- Lô: chia từ các lô đầu xuất đã xuất cho dòng đó, trừ phần các lần trước đã nhận (cùng cách `postIn` đang làm cho một lần).
- `lineKey` của dòng nhận giữ dạng `<dòng gốc>.<k>` như W1. Hàm đối soát nhận ra dòng gốc như cũ.
- Lịch sử lần nhận lưu ở cột mới `stock_transfer_docs.receipts` (jsonb, mặc định `[]`): mỗi phần tử `{ n, kind: 'receipt' | 'settle', docKeys, date, by, at, note, lines: [{ lineKey, qty, cause?, purposeCode? }] }`. `lines[].receivedQty` của phiếu vẫn là tổng đã nhận, để màn và báo cáo cũ đọc được.
- **Bỏ nhận** chỉ huỷ **lần cuối** (nhận hoặc biên bản), đảo đúng sự việc của lần đó. Muốn sửa lần trước thì bỏ lần lượt từ cuối.
- Dòng gửi trong yêu cầu nhận: dòng không gửi = nhận đủ phần còn chờ (giữ nghĩa cũ "dòng không gửi = nhận đủ").

### 2.3. Phần thiếu: không còn tự lập phiếu trả

- Nhận ít hơn số xuất → phiếu ở `receiving`, phần chênh nằm trên hàng đang chuyển. Đối soát chuyển kho (0255, sửa ở 0256) hiện ở cột chờ.
- Luồng NT-KHO-014 (nhập đủ rồi tự lập phiếu trả nháp) **dừng cho phiếu nhận từ nay**. Phiếu và phiếu trả đã lập trước giữ nguyên, đọc như cũ (ECP-13: không sửa lịch sử).
- Phiếu trả (`return_of_id`, vai `returns`) vẫn lập được bằng tay cho hàng **đã nhận rồi gửi lại**: `POST /api/v1/kho/transfers/:id/return` (W4a). Số trả ≤ đã nhận − phiếu trả còn hiệu lực; lô lấy trong các lô đã vào kho nhận. <!-- [2026-12-19 04:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4a: route phiếu trả lập tay -->

### 2.4. Biên bản chênh lệch: `POST /api/v1/kho/transfers/:id/settle` <!-- [2026-12-19 05:21 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4b: đã làm; nhiều Mục đích xuất trong một biên bản → mỗi mục đích một phiếu điều chỉnh :x, :x2…; bỏ biên bản = bỏ nhận lần cuối -->

Đầu vào: `{ date, note (≥ 5 ký tự), lines: [{ lineKey, qty, cause, purposeCode? }] }`. Số biên bản mỗi dòng không vượt số còn chờ. Năm nguyên nhân, hai cách ghi:

| `cause` | Nghĩa | Cách ghi |
|---|---|---|
| `sender_short` | Bên xuất giao thiếu, hàng còn ở kho xuất | Phiên bản mới của **đầu xuất** với số xuất trừ phần biên bản. Kỳ của đầu xuất đã khoá → từ chối, hướng dẫn lập phiếu trả trong kỳ mở |
| `returned` | Hàng quay về kho xuất, không qua bên nhận | Như `sender_short` |
| `transit_loss` | Mất / hỏng trên đường, chưa rõ nguyên nhân | Sự việc nhận `erp:ck:<id>:bb:<n>` vào kho nhận **và** phiếu điều chỉnh giảm `erp:ck:<id>:bb:<n>:x` cùng ngày, cùng kho, mục đích xuất `purposeCode` |
| `liable` | Quy trách nhiệm (người, bên vận chuyển) | Như `transit_loss` |
| `norm_loss` | Hao hụt trong định mức | Như `transit_loss` |

- `purposeCode` bắt buộc với ba nguyên nhân cuối, lấy từ danh mục **Mục đích xuất** (`stock_purposes`, chiều giảm). Kế toán khai tài khoản đối ứng ở đó. Mã không viết số tài khoản.
- **Hạn chế đã biết:** với ba nguyên nhân cuối, thẻ kho của kho nhận hiện một cặp nhập / xuất cùng ngày ghi "Biên bản chênh lệch <số phiếu>". Bút toán ròng đúng (Nợ tài khoản của mục đích / Có hàng đang chuyển, giá trị theo phiếu giá vốn tháng). Cách không qua kho (sự việc "xử lý hàng đi đường" riêng) cần khuôn nạp mới ở Kernel → để đề xuất bậc 4 sau, không làm ở đợt này.
- Đối soát: sự việc `:bb:<n>` tính vào số nhận (đóng phần chờ); phiếu điều chỉnh `:bb:<n>:x` không thuộc nhóm chuyển.

### 2.5. Cảnh báo hàng treo

- Phép kiểm `TRANSFER_IN_TRANSIT_STALE` (L3, cảnh báo): phiếu `shipped` / `receiving` có ngày xuất cũ hơn N ngày.
- N lấy ở khoá cài đặt `bizcity.kho.transit_stale_days`, mặc định 30; khoá đăng ký ở `bizcity-settings.registry.json`.
- Chỉ cảnh báo, không chặn khoá kỳ: hàng đang đi đường cuối kỳ là số dư hợp lệ.

## 3. W3 — phiếu một đầu chưa xác định bên kia (phương án c)

### 3.1. Phạm vi

Dòng kho `transfer_out` / `transfer_in` có `counter_branch_id IS NULL`: phiếu một đầu (POS, hệ thống ngoài) mà mã chi nhánh bên kia không có trong danh mục, hoặc không gửi mã.

### 3.2. Giá vốn tháng (`costing.service.ts`)

1. Tìm bên kia theo mã trong sự việc (`toBranchCode` với đầu xuất, `fromBranchCode` với đầu nhận), khớp `branches.code` **hoặc** `branches.external_ref`.
2. Khớp → dùng đơn vị hạch toán của chi nhánh đó như dòng có `counter_branch_id`. Không có mã (hoặc mã không khớp) mà phiếu mang `extra.transferGroup` có đầu kia đã ghi sổ ở chi nhánh khác → lấy chi nhánh của đầu kia. <!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W3c: thêm tra theo đầu kia cùng transferGroup (phiếu một đầu ghép nhóm không ghi mã bên kia) -->
3. Không khớp → **không** định khoản dòng đó trong phiếu giá vốn. Kết quả tính giá vốn trả thêm danh sách `unresolvedTransfers` (mã sự việc, chi nhánh, mã bên kia, mã hàng, số lượng).
4. Đơn giá của nhóm vẫn tính như cũ (dòng chuyển đi không đổi đơn giá bình quân của nhóm gửi).

Không sửa `inventory_movements` của dòng cũ: phân loại lấy lúc tính giá vốn từ danh mục, nên khai ánh xạ rồi tính lại giá vốn là đủ.

### 3.3. Khoá kỳ

- `periodCloseGaps` thêm việc `chuyen-chua-xac-dinh` → khoá sổ tháng bị chặn khi tháng đó còn dòng chưa xác định ở chi nhánh đó.
- Phép kiểm `TRANSFER_COUNTER_UNRESOLVED` (L3, lỗi) liệt kê mẫu, kèm cách sửa.

### 3.4. Cách gỡ

1. Khai chi nhánh bên kia ở Cơ cấu tổ chức, hoặc ghi mã của hệ thống nguồn vào **mã tham chiếu ngoài** (`external_ref`) của chi nhánh đã có. Rồi tính lại giá vốn tháng.
2. Hoặc nguồn gửi lại phiếu (phiên bản mới) với mã đúng.

### 3.5. Chưa làm ở đợt này

- Cửa nạp (`document.service.ts:211-219`) vẫn coi dòng **có giá trị gửi kèm** là cùng đơn vị khi thiếu ánh xạ. Sửa khi dòng PHASE-044 trả tệp (S048-12b).
- **Sửa D048-5:** không lưu phân loại ở `business_documents.meta` (cột này do trigger dựng lại mỗi lần đồng bộ, ghi vào sẽ mất). Ánh xạ ở danh mục chi nhánh là nơi lưu phân loại. Không dùng `intake_inbox`: bể chờ chỉ giữ chứng từ **bị từ chối** (R-INTAKE-2), còn phiếu ở đây đã vào sổ kho.

### 3.6. Hệ quả cho đơn vị đang chạy

Đơn vị có phiếu một đầu thiếu ánh xạ trong tháng chưa khoá sẽ không khoá được tháng đó tới khi khai ánh xạ. Đây là chủ đích của quyết định. Tháng đã khoá không bị tính lại.

## 4. Migration 0256

| # | Đổi | Ghi chú |
|---|---|---|
| M1 | `stock_transfer_docs_status_chk` thêm `receiving` | |
| M2 | `stock_transfer_docs.receipts jsonb NOT NULL DEFAULT '[]'` + `COMMENT ON` | |
| M3 | `bizcity_doc_sync_transfer()`: `receiving` → `in_progress`; nối vai `ledger` tới mọi sự việc trong `receipts` | thay bản 0255 |
| M4 | `bizcity_transfer_reconciliation`: nhóm nhận thêm sự việc `<grp>:in:<n>` và `<grp>:bb:<n>` | đo lại ca C trước khi merge |

Không đổi dữ liệu cũ. Quay lui: trả hàm / trigger về bản 0255; cột `receipts` để lại (rỗng với phiếu cũ).

## 5. Đợt nhỏ

| Đợt | Người dùng dùng được gì | Việc |
|---|---|---|
| W4a | Nhận nhiều lần, phần thiếu ở hàng đang chuyển, bỏ nhận lần cuối, đối soát thấy phần chờ | S048-13a, migration 0256 |
| W4b | Biên bản chênh lệch năm nguyên nhân | S048-13b |
| W3c | Giá vốn tháng không định khoản dòng chưa xác định; khoá kỳ chặn; phép kiểm liệt kê | S048-12a |
| W4c | Màn KHO01: nút "Nhận tiếp", hộp "Biên bản chênh lệch", cột Đã nhận / Còn chờ | S048-13c |

## 5b. Chỗ khác đọc trạng thái phiếu chuyển

| Tệp | Đổi | Ai làm |
|---|---|---|
| `apps/api/src/phan-he/kho/van-hanh-kho.ts` (báo cáo lệch, hàng treo) | `receiving` tính là còn treo và còn thiếu | W4a |
| `apps/web/src/lib/trangThai.ts` | không đổi: `receiving` không thuộc nhóm xong / huỷ nên tô cam như `shipped` | — |
| `apps/api/src/phan-he/mua-hang/phan-tich-chuyen-kho.ts` (KHO13, hàng sắp về) | lọc `status IN ('draft', 'shipped')` cần thêm `receiving` và trừ phần đã nhận | người giữ dòng KHO13 + DM16 (Nguyễn Văn Thủy); ghi việc ở PR W4a, không sửa thay |

## 6. Test

| Ca | Kỳ vọng |
|---|---|
| A6 | Xuất 100, nhận 60 rồi 38 → `receiving`, đối soát `qty_in 98`, chờ 2 |
| A6b | Biên bản 2 `transit_loss` → `received`, chờ 0; bút toán ròng Nợ tài khoản của mục đích / Có hàng đang chuyển sau giá vốn tháng |
| A6c | Biên bản 2 `sender_short` → đầu xuất phiên bản 2 có 98; tồn kho xuất +2 |
| T06 | Bỏ lần nhận 38 → `receiving`, chờ 40; sự việc lần 2 bị huỷ (đảo) |
| T07 | Hai yêu cầu nhận phần cuối cùng lúc → một thành công, một bị từ chối vì vượt số chờ (khoá dòng phiếu) |
| W3-1 | Phiếu một đầu mã bên kia lạ → giá vốn tháng không có dòng của sự việc đó, `unresolvedTransfers` có 1 dòng, khoá kỳ bị chặn |
| W3-2 | Khai `external_ref` cho chi nhánh rồi tính lại → dòng được định khoản theo đơn vị hạch toán của chi nhánh đó, khoá kỳ qua |
| Cũ | Test NT-KHO-014 đổi kỳ vọng: nhận thiếu không còn tự lập phiếu trả; phiếu trả lập tay vẫn nối `returns` |
