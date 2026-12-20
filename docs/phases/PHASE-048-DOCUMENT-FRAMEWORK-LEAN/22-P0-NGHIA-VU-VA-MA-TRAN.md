<!-- [2026-12-19 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0: chữ chốt phần nối cửa nạp, đối soát theo nghĩa vụ; ma trận 14 nghiệp vụ; ca T12–T25; kế hoạch đo -->
# 22 · P0 — Một quyết định cho mọi đường ghi, đối soát theo nghĩa vụ

Bổ sung cho [19](19-THIET-KE-P0-DON-VI-NOI-BO.md); chỗ khác nhau thì tệp này thắng. Chính sách kế toán Q1–Q6 **chưa duyệt đủ**: câu trả lời từng phần ở mục 9. Mặc định vẫn là `cost_group`.

## 1. Vì sao phải sửa tiếp

Rà mã nhánh P0 ngày 19/12 (commit `4a2710158`), ngoài R1–R4 của tài liệu 19:

| Mã | Lỗi | Hậu quả |
|---|---|---|
| R5 | Đối soát lấy đơn vị theo **ngày ghi sổ**, còn giá vốn quyết định theo **ngày xuất gốc** | Đổi cơ cấu giữa tháng thì khoản 136 / 336 đã ghi bị coi là "cùng đơn vị" và biến mất khỏi đối soát |
| R6 | Dòng có đơn vị chưa khai bị lọc bỏ | Số nội bộ biến mất mà không có thông báo |
| R7 | Bên nhận hàng ghi **Có tài khoản phải thu** (13681), nên hàng chuyển hai chiều cùng giá trị đưa cả bốn số dư về 0 | `matched_settled` giả, dù chưa ai trả ai. Lỗi R4 vẫn còn ở phía hàng |
| R8 | Phiếu giá vốn tháng của hai chi nhánh có khoá chứng từ khác nhau | Mọi cặp có giá vốn tháng đều báo ngoại lệ |
| R9 | Luật chuyển kho chặn cả phiếu **không có giá trị** khi chưa phân loại được | Nối cửa nạp vào thì mất lượng tồn, trái D048-9 = c |
| R10 | Chuyển giữa hai kho của **cùng chi nhánh** chưa khai ánh xạ bị báo `unresolved` | Chặn khoá kỳ oan |

## 2. Cửa nạp (T07, S048-12b)

- `document.service.ts` chỉ gọi `transferUnitDecision()` ở `posting/internal-unit.ts`. Cửa nạp và giá vốn tháng dùng chung chính sách, ngày quyết định và hàm `bizcity_internal_pair_classify`.
- Ngày quyết định = ngày đầu xuất sớm nhất cùng `transferGroup`; không có nhóm thì ngày chứng từ.
- Không xác định được chi nhánh bên kia → `unresolved / missing_counter` ở **mọi** chính sách (D048-9 = c). Hai bên cùng chưa có nhóm giá vốn thì `cost_group` vẫn coi là cùng đơn vị, như hiện hành.

| Phiếu `unresolved` | Xử lý |
|---|---|
| Không có giá trị | Ghi lượng kho. Giá vốn tháng giữ dòng lại, khoá kỳ bị chặn |
| Có giá trị gửi kèm, hoặc chuyển tiền | Sự việc ở trạng thái lỗi, không bút toán, không lượng kho. Khai báo xong thì định khoản lại. Khoá kỳ bị chặn |

## 3. Căn cứ được lưu

Cột mới `accounting_events.unit_decision jsonb` (chỉ thêm, cho phép NULL), theo tiền lệ `policy_check`:
`{state, policy, policyVersion, reason, fromBranchId, toBranchId, fromUnit, toUnit, mappingVersions, date}`.
Phiếu giá vốn tháng gộp nhiều phiếu chuyển nên lưu `{policy, counterDates: {<id chi nhánh bên kia>: <ngày quyết định>}}`.

**Giới hạn:** trong cùng một tháng, nếu một cặp đổi sang đơn vị khác **hai lần** mà cả hai lần đều khác đơn vị, phiếu giá vốn chỉ giữ ngày sau cùng. Hết giới hạn khi có giá trị theo từng phiếu (S048-17).

Phép kiểm **chặn** mới `INTERNAL_UNIT_DECISION_DRIFT` (L3, error, PC-008): phiếu đã ghi theo một quyết định mà khai báo tại ngày xuất gốc nay cho kết quả khác. Chỉ chạy khi chính sách là `mapping`. Cách sửa: định khoản lại phiếu.

## 4. Đối soát theo nghĩa vụ

| Dòng sổ | Đọc là |
|---|---|
| Nợ tài khoản phải thu | phải thu mới |
| Có tài khoản phải trả | phải trả mới |
| Có tài khoản phải thu ở phiếu chuyển kho, giá vốn tháng | phải trả mới |
| Có tài khoản phải thu / Nợ tài khoản phải trả ở chứng từ khác | tất toán |
| Cùng một chứng từ giảm cả phải thu lẫn phải trả của một cặp | bù trừ |

Bút toán đảo ghi số âm cùng bên nên mở lại đúng nghĩa vụ. Không thêm bảng: mọi số đọc từ sổ cái.

| `state` | Nghĩa |
|---|---|
| `matched_settled` | Không còn nghĩa vụ mở ở cả hai phía, hai chiều |
| `matched_open` | Hai phía khớp, còn phải thanh toán |
| `mismatch` | Lệch ở ít nhất một chiều, **kể cả khi số thuần bằng 0** |
| `one_sided` | Chỉ một phía có sổ |
| `unresolved` | Có chi nhánh chưa thuộc đơn vị nào; mã hiện là `?<chi nhánh>` |
| `same_unit` | Số nội bộ trong cùng một đơn vị, ví dụ thu hộ |

Cột `settlement` = `none` / `partial` / `full`. Trạng thái "chờ xác nhận" chưa thêm: cần Q4.
Hàm đọc chứng từ kế toán đã ghi; nó **không** chọn thay cách ghi trả nợ nội bộ (Q4).
Giới hạn: khoá `gia-von` và `tat-toan` gộp theo cặp, chưa truy được tới từng phiếu (S048-17, S048-8).

## 5. Ma trận nghiệp vụ theo hai PDF 61

Đọc mã ngày 19/12. "Đạt" nghĩa là có test chạy.

| # | Nghiệp vụ | Hiện trạng | Việc còn lại |
|---|---|---|---|
| 1 | Chuyển kho cùng đơn vị | Có và đúng (1579) | — |
| 2 | Chuyển kho khác đơn vị | Có, cần sửa: bên nhận ghi Có 13681 | Có 33681: **chờ Q2** |
| 3 | Chuyển tiền cùng đơn vị | Có và đúng (11319) | — |
| 4 | Chuyển tiền khác đơn vị | Có và đúng (13681 / 33681) | Trả nợ nội bộ: **chờ Q4** |
| 5 | Thu hộ, trả hộ | Có và đúng, hai phía | Luôn qua 136 / 336 kể cả cùng đơn vị: kế toán xác nhận |
| 6 | Bán nội bộ XCN | Có nhưng thiếu: chỉ bên bán | Khuôn phiếu bán chưa có chi nhánh mua; **chờ Q3**, hợp đồng nạp |
| 7 | QR / POS về tài khoản công ty | Có nhưng thiếu: chỉ phía shop | Phía công ty: **chờ Q4** |
| 8 | Trả hàng giữa chi nhánh | Có cho chuyển kho; thiếu cho XCN | Theo mục 6 |
| 9 | Điều chuyển CCDC | Thiếu | Khoá 13688 / 33688: **chờ Q2** |
| 10 | Điều chuyển tài sản cố định | Thiếu phần bút toán hai phía | **chờ Q2**; phân hệ tài sản |
| 11 | PXKKVCNB | Có nhưng thiếu: chỉ lưu số, ngày | Sổ thuế: **chờ Q5** |
| 12 | HO mua, giao thẳng shop | Thiếu luồng riêng; ghép được bằng mua + chuyển kho | **chờ Q3** |
| 13 | Đối chiếu công nợ cuối kỳ | Hàm và phép kiểm có ở P0 | Màn ma trận, truy xuống (S048-14) |
| 14 | Điều chỉnh, đảo liên chi nhánh | Có: đảo hai phía cùng chứng từ, biên bản chênh lệch | Đảo chứng từ tất toán: ca T15 |

## 6. Ca nghiệm thu bổ sung

Tệp test `document-framework-048-p0-doi-soat` (trên nhánh mã), dữ liệu giả lập. Kết quả và commit ghi ở [14](14-EVIDENCE-LEDGER.md) khi mã vào `main`.

| ID | Ca | Trạng thái trên nhánh mã |
|---|---|---|
| T07 | Ghi ngay và tính cuối tháng cùng quyết định, cả hàng và tiền | PASS |
| T12 | Hai chiều cùng số tiền, chưa tất toán (tiền và hàng) | PASS |
| T13 | Thanh toán một phần | PASS |
| T14 | Bù trừ có chứng từ | PASS |
| T15 | Đảo chứng từ sau khi đối trừ | PASS |
| T16 | Đổi cơ cấu giữa tháng | PASS |
| T17 | Ghi sổ và tính giá vốn khác thời điểm | PASS (cùng ca T07) |
| T18 | Gửi trùng đồng thời | PASS; nhận hàng đồng thời ở test W4a |
| T19 | Một phía xong, phía kia lỗi | PASS |
| T20 | Định khoản lại sau khi khai báo hoặc chính sách đổi | PASS |
| T21 | Khoá kỳ khi còn `unresolved` | PASS |
| T22 / T23 | Khác đơn vị cùng nhóm giá vốn / cùng đơn vị khác nhóm | PASS; chưa thử với MST thật |
| T24 | QR hoàn tiền, phí, giao dịch chờ | BLOCKED: Q4 |
| T25 | Đầu kỳ + phát sinh = cuối kỳ | PASS |

T13 và T14 dùng phiếu kế toán tay làm chứng từ tất toán. Đó là dữ liệu thử, không phải cách ghi được duyệt.

## 7. Kế hoạch đo

| Phép đo | Quy mô | Đo gì | Trạng thái |
|---|---|---|---|
| Đối soát công nợ | 750 cửa hàng, 35 đơn vị, 200.000 chứng từ, 400.000 dòng nội bộ | p50 / lớn nhất của 12 lượt | đã đo, mục 7.1 |
| Nạp QR / POS hai phía | 4,9 triệu hoá đơn / năm | thông lượng, số bút toán, số dòng sổ | chờ Q4: chưa có phía công ty |
| Chuyển kho liên tỉnh | 35 tỉnh | thông lượng, tranh chấp khoá | chưa đo |
| Giá vốn tháng | 750 cửa hàng | thời gian, bộ nhớ | chưa đo |
| Khoá kỳ | 750 cửa hàng | thời gian từng phép kiểm | chưa đo |

### 7.1 Kết quả đo đối soát
<!-- [2026-12-19 11:37 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — đo đối soát quy mô 750 cửa hàng -->

Dữ liệu mô phỏng trên máy dev, PostgreSQL dùng chung với các việc khác, `work_mem` 4 MB. Đây không phải bằng chứng sản xuất. 12 lượt chưa đủ để nêu p95 / p99.

| Hàm | Bản đầu (1 lượt, máy bận) | Bản cuối p50 | Bản cuối lớn nhất |
|---|---|---|---|
| `bizcity_internal_pair_detail` | 71,7 giây | 12,5 giây | 18,7 giây |
| `bizcity_internal_pair_exceptions` | 33,2 giây | 10,8 giây | 13,8 giây |

Ba chỗ đã sửa: tra đơn vị theo **mốc đổi cơ cấu** thay vì theo từng ngày; khai `ROWS 1` và tắt JIT; `pair_detail` không quét sổ lần thứ hai. Kết quả trước và sau giống hệt nhau trên dữ liệu có đổi cơ cấu giữa năm, có lệch và có chi nhánh chưa khai.

Hàm đọc từ đầu sổ nên thời gian tăng theo số dòng nội bộ. Đủ dùng cho khoá kỳ và chạy theo yêu cầu; **không** gọi mỗi lần mở màn. QR ghi theo từng bill (mục 9) nên cần số dư luỹ kế theo kỳ.

4,9 triệu hoá đơn / năm là khoảng 13.400 mỗi ngày. Phía công ty ghi theo từng bill QR (mục 9), nên mỗi bill QR thêm một bút toán; cần số dư luỹ kế theo kỳ cho đối soát.

Nghiệm thu tháng 9/2026 Nghệ An – Hà Tĩnh với HTsoft (T11): cần bản sao dữ liệu được phép, ánh xạ Q1 đã duyệt, số dư đầu kỳ. Chưa có cả ba.

## 8. Thứ tự vào `main`

1. #2009 (PHASE-044 trả `document.service.ts`, `BIZCITY-LEDGER-INTAKE-v1.md`): **xong** 19/12.
2. S028-27 (migration 0259, trả `migrations.meta.json`).
3. PR mã P0 (migration 0260). Dòng S048-18 đã giữ `document.service.ts`; sau đó trả tệp cho S048-8.

## 9. Chủ dự án trả lời Q1, Q2, Q4 (19/12)
<!-- [2026-12-19 11:58 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ghi câu trả lời Q1, Q2, Q4; phần còn hai cách hiểu để chờ xác nhận, chưa đổi mã -->

| Câu | Trả lời | Ghi nhận | Còn phải xác nhận |
|---|---|---|---|
| Q1 | Đơn vị công nợ là nơi có nhân viên được giao quyền trên phần mềm: chi nhánh phụ thuộc có kế toán, cửa hàng, kho chi nhánh. Vùng, tỉnh chỉ là địa lý | Nút vùng, tỉnh **không** được làm đơn vị công nợ. Thay giả định "mỗi tỉnh có MST là một đơn vị" | Q1a |
| Q2 | "Có, đang ghi vậy" | Chưa đổi mã | Q2a |
| Q4 | Tiền QR về công ty, ghi theo từng bill của từng shop để giữ nguồn; đối soát làm sau | Phía công ty ghi theo **từng bill**, không gộp ngày. Bỏ phương án gộp ngày × hình thức × đơn vị ở mục 7 | Q4a, Q4b |

**Q1a.** Hai cửa hàng cùng một chi nhánh phụ thuộc chuyển hàng cho nhau:

- cách A: mỗi cửa hàng là một đơn vị riêng, nên ghi 136 / 336 giữa hai cửa hàng;
- cách B: cửa hàng thuộc chi nhánh phụ thuộc có kế toán, nên ghi hàng đang chuyển (1579), không có công nợ.

Đề xuất in ngày 19/12 gửi phòng Kế toán chọn tỉnh có MST, khác cả hai cách trên. Bộ phân loại 0260 chạy được cả A và B chỉ bằng khai báo, không cần sửa mã. Cách A có thể tạo số cặp đơn vị lớn hơn nhiều so với 35 đơn vị đã đo, phải đo lại.

**Q2a.** Mã hiện hành và HTsoft ghi bên nhận hàng là **Có 13681**. Cần biết giữ cách này, hay chuyển sang Có 33681. Bút toán cũ không sửa trong cả hai trường hợp.

**Q4 — bút toán dự kiến cho mỗi bill QR về tài khoản công ty (chưa làm):**

| Nơi ghi | Bút toán | Hiện trạng |
|---|---|---|
| Cửa hàng bán | Nợ 13681 (công ty) / Có 1311 | đã có |
| Công ty | Nợ tài khoản ngân hàng công ty / Có 33681 (cửa hàng bán) | thiếu |

Hai phía nằm trong cùng phiếu thu QR, cùng khoá `pos:<chi nhánh>:qr-receipt:<mã đơn>:<hình thức>`, nên gửi lại không ghi trùng và truy được về bill.

- **Q4a.** Trước khi đối soát ngân hàng, công ty ghi thẳng Nợ 112 hay treo ở tiền đang chuyển 113?
- **Q4b.** Cửa hàng nộp tiền về công ty thì ghi là trả nợ nội bộ hay phát sinh phải thu mới? Phí, hoàn tiền và giao dịch chờ cũng chưa có câu trả lời, nên T24 vẫn bị chặn.

Q3, Q5, Q6 chưa trả lời. Mặc định vẫn là `cost_group`; không khai ánh xạ cho dữ liệu thật.

## 10. Chốt Q1–Q6 (20/12)
<!-- [2026-12-20 12:05 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chủ dự án chốt Q1a = B, Q2a = Có 33681, Q4a = 113 và Q3, Q4b, Q5, Q6; thay phần "còn phải xác nhận" ở mục 9 -->

Chủ dự án trả lời hai lượt "đồng ý theo đề xuất" trên bảng câu hỏi kèm phương án. Câu nào khác mục 9 thì mục này thắng.

| Câu | Chốt | Phải làm |
|---|---|---|
| PR mã P0 | Mở và merge, mặc định giữ `cost_group` | Chờ 0259 vào `main` |
| Q1 | Chi nhánh phụ thuộc có kế toán là một đơn vị, gồm cửa hàng và kho của nó (cách B ở Q1a). HO là một đơn vị. Vùng, tỉnh chỉ là địa lý | Khai ánh xạ khi có danh sách; màn DM02 |
| Q2 | Giữ 13681 / 33681. Bên nhận hàng khác đơn vị ghi **Có 33681**, áp dụng từ ngày bật `mapping`; bút toán cũ giữ nguyên | Đổi luật ở giá vốn tháng, cửa nạp và cách đọc mục 4 |
| Q3 | HO giao thẳng shop: chuyển kho theo giá vốn, không doanh thu | Không thêm luồng XCN |
| Q4a | Công ty ghi Nợ 113 theo từng bill QR, chuyển sang 112 khi đối soát thấy tiền về | Bút toán phía công ty; bước đối soát ngân hàng |
| Q4b | Trả nợ nội bộ: bên trả Nợ 33681 / Có tiền, bên nhận Nợ tiền / Có 13681 | Làm mới ở phiếu chuyển tiền, sửa chú thích cũ ở `cash.rule.ts` |
| Q4, phí và hoàn | Ghi riêng khi tiền thực về / thực ra; giao dịch chờ ở danh sách đối soát | Ca T24 |
| Q5 | Phiếu xuất kho kiêm vận chuyển nội bộ cho mọi lần chuyển kho giữa hai địa điểm; vào sổ thuế chỉ khi bán nội bộ có hoá đơn | Nhắc lập phiếu ở màn chuyển kho |
| Q6 | Số dư cũ ở lại đơn vị cũ tới khi trả xong, giao dịch mới theo đơn vị mới, loại trừ khi lập báo cáo hợp nhất | Đã đúng với ngày quyết định = ngày xuất gốc |

**Ngày bắt đầu: 01/01/2027.** Ngoại lệ khai qua màn S048-22. Q1, Q2, Q5 đã được xác nhận ngày 20/12/2026 ([25 §6](25-THIET-KE-S048-22.md)). Còn chờ khai đủ ở màn TI16 và lần đồng ý cuối, nên chưa bật `mapping` cho dữ liệu thật; điều kiện ở [25 §5](25-THIET-KE-S048-22.md). <!-- [2026-12-20 09:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ngày bắt đầu, cách khai ngoại lệ -->
