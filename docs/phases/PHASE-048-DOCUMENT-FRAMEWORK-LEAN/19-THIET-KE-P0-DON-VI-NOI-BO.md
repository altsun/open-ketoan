<!-- [2026-12-19 10:11 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 đổi số 0258 → 0259 → 0260 vì S048-9 (#2087) vào main trước -->
<!-- [2026-12-19 07:27 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 đơn vị công nợ nội bộ: thiết kế, hiện trạng, chặn, câu hỏi chờ duyệt -->
# 19 · P0 — Tách đơn vị công nợ nội bộ khỏi nhóm giá vốn

<!-- [2026-12-19 08:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — đưa thiết kế P0 lên main trước mã (R-FLOW-4); trạng thái theo thực tế -->
**Trạng thái:** thiết kế kỹ thuật P0 theo đề xuất "Open Kế toán · Tách đơn vị công nợ nội bộ khỏi nhóm giá vốn" 1.0 (19/12/2026) mà chủ dự án giao làm, cùng hai PDF 61 (luồng hạch toán nội bộ, bản nghiệp vụ và bản kỹ thuật). Mã ở nhánh `feat/phase-048-p0-don-vi-noi-bo` (giữ chỗ S048-18), **chưa vào main**. Chính sách kế toán Q1–Q6 **chưa duyệt** (§6); P0 không bật gì cho dữ liệu thật — mặc định `cost_group` giữ nguyên hành vi.

## 1. Vấn đề

Đơn vị hạch toán (`branches.accounting_unit_id`) đang trả lời cùng lúc hai câu hỏi khác nhau:

| Câu hỏi | Trước P0 | Sau P0 |
|---|---|---|
| Shop tính giá vốn chung với ai? | `accounting_unit_id` / `own_cost_center` (GRP, CGRP, `baseGroup`) | **giữ nguyên** |
| Shop theo dõi công nợ nội bộ (136 / 336) với ai? | suy từ cùng `accounting_unit_id` | ánh xạ `internal_unit` có ngày hiệu lực, khi chính sách = `mapping` |

Rủi ro đã xác nhận trên mã (`main` c6744820):

| Mã | Chỗ | Hành vi |
|---|---|---|
| R1 | `document.service.ts` (`sameAccountingUnit = (a ?? null) === (b ?? null)`), `costing.service.ts` (`COALESCE(accounting_unit_id, 0)`) | hai chi nhánh **cùng chưa có** đơn vị hạch toán bị coi là **cùng đơn vị** |
| R2 | `document.service.ts` (`ctx.sameAccountingUnit = true` khi không thấy chi nhánh bên kia) | thiếu bên kia → mặc định cùng đơn vị |
| R3 | `costing.service.ts` (chọn hàng đang chuyển / phải thu nội bộ hàng theo `baseGroup`) | Nghệ An, Hà Tĩnh cùng nhóm giá vốn vùng → không bao giờ ra 136 / 336 |
| R4 | 0257 `bizcity_internal_pair_reconciliation` | số thuần hai phía 0 → `matched_settled`, kể cả khi hai bên còn nợ nhau gộp |

## 2. Dữ liệu (0260)

- **Một cây.** Không dựng lại `org_units` (đã bỏ ở 0174), không chuyển Branch sang UAR, không sửa open-silk.
- **Ánh xạ** dùng lại `org_link_versions` (0121, 0174) với phạm vi mới `internal_unit`: `ref_id` = đơn vị, `parent_id` = nút trong cùng cây **đại diện** đơn vị công nợ (vd nút tỉnh), `NULL` = khai rõ "không thuộc đơn vị công nợ nào". Ghi bằng `bizcity_put_link_version` (đóng bản trước, **chặn lùi ngày** trước bản mới nhất). Trigger `org_link_versions_internal_unit_guard` chặn trỏ đơn vị của tenant khác.
- **Tra theo ngày** `bizcity_internal_unit_at(tenant, đơn vị, ngày)`: bản trực tiếp tại ngày, không có thì lên tổ tiên theo cha **tại ngày** (`unit_parent`, đơn vị chưa có lịch sử cha thì lấy cha hiện tại). Căn cứ trả về: `direct` · `inherited` · `unmapped` · `none` · `cycle` · `not_found`, kèm `version_id` (dòng lịch sử đã dùng).
- **Phân loại cặp** `bizcity_internal_pair_classify(tenant, từ, tới, ngày)`: `same` · `different` · `unresolved` + lý do (`missing_counter`, `from_none`, `to_unmapped`, `from_cycle` …). **Hai bên trống không bao giờ là `same`.** Thiếu dữ liệu không tự thành `different`.
- **Không thêm cột** vào `branches`. Không có cột "hiện tại" để suy ngược lịch sử.
- **Chủ dữ liệu:** kế toán trưởng (khai ánh xạ, ngày hiệu lực). P0 chưa có màn khai; khai bằng hàm CSDL trên môi trường thử. Màn DM02 là P1.

## 3. Chính sách và hai đường ghi nhận

Khoá cấu hình `bizcity.ke_toan.internal_unit_boundary` (hạng A, có phiên bản theo ngày, `affectsPosting`): `cost_group` (mặc định — giữ y cách cũ) | `mapping`. Đơn vị chưa bật: **không đổi hành vi** (T10 / test `L`).

Bộ phân loại dùng chung `packages/kernel/src/modules/posting/internal-unit.ts`:

- `classifyInternalPairs(trx, tenant, cặp[])`: đọc chính sách **tại ngày nghiệp vụ** của từng cặp; `cost_group` → quyết định cũ (lý do `legacy_*`); `mapping` → một truy vấn gộp gọi `bizcity_internal_pair_classify`. Trả `UnitDecision {state, policy, policyVersion, reason, fromUnit, toUnit, mappingVersions, date}`.
- `assertUnitResolved`: quyết định `unresolved` → `Errors.posting(code INTERNAL_UNIT_UNRESOLVED)` — sự việc lưu ở trạng thái lỗi, **xử lý lại được** sau khi khai ánh xạ; không ghi bút toán suy đoán.

| Đường | P0 |
|---|---|
| Giá vốn tháng (`costing.service.ts`) | **đã nối.** Ngày quyết định = ngày xuất đầu tiên của nhóm chuyển (`TRANSFER_REF_DATE`: ngày phiếu xuất sớm nhất cùng `transferGroup`, không có thì ngày của chính phiếu) → hai đầu phiếu một đầu dùng **cùng** quyết định dù ánh xạ đổi giữa ngày xuất và ngày nhận (T06). Dòng `unresolved` không định khoản, trả `unresolvedUnits`; tính lại sau khi khai ánh xạ thì định khoản một lần (bút toán cũ đảo, bản mới ghi — cơ chế tính lại sẵn có). |
| Phép kiểm `INTERNAL_UNIT_UNRESOLVED` (L3, error, PC-008) | **đã có.** Chỉ chạy khi chính sách tại cuối kỳ = `mapping`, chỉ xét dòng từ ngày bật chính sách → **khoá kỳ bị chặn** bằng cơ chế sẵn có (R-DIAG-4). |
| `stock.rule.ts`, `cash.rule.ts` | **đã nhận quyết định**: `StockContext.unitDecision` (khai báo bổ sung kiểu trong `internal-unit.ts`, không sửa `sale.rule.ts`); `unresolved` → lỗi xử lý lại được. |
| Cửa nạp `document.service.ts` (`stockContext`) | **bị chặn** — tệp thuộc giữ chỗ PHASE-044. Bản vá dự kiến: gọi `classifyInternalPair` với id hai chi nhánh + ngày chứng từ + `accounting_unit_id` hai bên, gán `ctx.unitDecision`, `ctx.sameAccountingUnit = decision.state === 'same'`. Tới khi vá: phiếu chuyển **có giá trị** gửi qua cửa nạp vẫn theo nhóm giá vốn ngay cả khi chính sách = `mapping` → **không bật `mapping` cho đơn vị có phiếu chuyển có giá trị / chuyển tiền nội bộ** (T07 chưa chạy). |
| `posting.service.ts` | không đổi (PHASE-044 giữ). |

Lưu căn cứ quyết định với sự việc: P0 dùng **ngày + lịch sử ánh xạ** (tái hiện được vì lịch sử chỉ thêm, chặn lùi ngày) và thẻ `sameUnit` trên dòng giá vốn. Lưu `UnitDecision` vào payload sự việc ở cửa nạp đi cùng bản vá `document.service.ts`.

## 4. Đối soát (sửa S048-10)

- `bizcity_internal_lines(tenant, tới ngày, căn cứ)`: mọi dòng trên khoá tài khoản nội bộ (`posting_defaults` ∪ mọi phiên bản chính sách), **có chiều** (phải thu = Nợ − Có, phải trả = Có − Nợ), bên kia đọc từ đối tượng `CN-<mã chi nhánh>` (sổ hiện hành) hoặc `DV-<mã nút đơn vị>` (đề xuất P1). Căn cứ `mapping` = đơn vị công nợ **tại ngày ghi sổ**; `cost_group` = mã đơn vị hạch toán như 0257.
- `bizcity_internal_pair_detail`: phải thu / phải trả từng phía tách riêng; `matched_settled` **chỉ khi cả bốn số bằng 0**; `detail_state` = `co_ngoai_le` khi còn nhóm chứng từ lệch.
- `bizcity_internal_pair_exceptions`: ngoại lệ **theo chứng từ** (khoá ghép `transferGroup`, không có thì khoá chứng từ), `mismatch` / `one_sided`, kèm ngày đầu để tính tuổi. Không ghép theo số tiền; dòng phiếu tay là nhóm riêng (chưa xác minh chi tiết).
- 0260 M8 thay thân `bizcity_internal_pair_reconciliation` (giữ chữ ký 0257): đọc từ bản có chiều → số thuần 0 không còn là `matched_settled`. Test s10 đổi kỳ vọng ca "trả nốt" thành `matched_open` (có dấu).
- **Không suy ra tất toán từ số thuần 0.** Sổ hiện hành ghi tiền trả lại thành phải thu chiều ngược (không có bút toán "trả nợ nội bộ" Nợ 336 / Có tiền), nên "đã trả đủ" và "hai bên cùng nợ nhau 100" giống hệt nhau trên sổ → cả hai ra `matched_open`. Ca "B trả đủ → matched_settled" của đề xuất cần **Q4** (cách ghi trả nợ nội bộ) — chờ duyệt.
- Truy xuống chứng từ và quyền xem: hàm trả khoá ghép + mã đơn vị, **không** trả dòng của đơn vị ngoài quyền; màn truy xuống (W5, S048-14) phải lọc theo phạm vi chi nhánh của người xem (T09 phần giao diện chưa làm).

## 5. Kiểm kê chỉ đọc

`bizcity_internal_unit_audit(tenant, ngày)`: mỗi đơn vị đang dùng — MST tại ngày, đơn vị công nợ dự kiến + căn cứ, MST của đơn vị công nợ, nhóm giá vốn; phát hiện `nhieu-goc`, `chua-gan:<căn cứ>`, `mst-khac-don-vi`. **Không ghi, không chọn MST theo đa số, không tự đề xuất 136 / 336 vì MST khác nhau.** Chạy trên dữ liệu thật chỉ khi được phép (T11).

## 6. Chờ duyệt (không tự quyết)

| | Câu hỏi | P0 làm gì |
|---|---|---|
| Q1 | Tỉnh có MST phụ thuộc nào tạo đơn vị công nợ? HO ở nút nào? Ngày bắt đầu, ngoại lệ? | Chỉ có hàm kiểm kê; không khai ánh xạ thật |
| Q2 | Tài khoản HO ↔ tỉnh, khác đơn vị có chuyển sang 13681 / 33681? | Giữ khoá `internal_receivable_goods` hiện hành; không thêm khoá mới |
| Q3 | HO giao thẳng shop: điều chuyển hay XCN? | Không đụng XCN |
| Q4 | Ghi nhận tiền về HO, phí, hoàn, giao dịch chờ; **cách ghi trả nợ nội bộ** | Không QR, không tự ghi 112; đối soát không báo tất toán từ số thuần |
| Q5 | Khi nào PXKKVCNB, chuyển sổ thuế? | Không đụng hoá đơn / sổ thuế |
| Q6 | Chuyển giao nghĩa vụ khi đổi cơ cấu, số dư cũ, loại trừ cuối kỳ | Không sửa lịch sử; quyết định theo ngày xuất gốc |

## 7. Nghiệm thu P0 (test `apps/api/test/document-framework-048-p0.test.ts`, dữ liệu giả lập)

| ID | Ca | P0 |
|---|---|---|
| T01 | cùng nhóm giá vốn, khác đơn vị công nợ | chạy — giá vốn tháng |
| T02 | khác nhóm giá vốn, cùng đơn vị công nợ | chạy — giá vốn tháng |
| T03 | hai chiều cùng / khác | chạy — giá vốn tháng |
| T04 | thiếu hai bên, một bên, trùng hiệu lực; xử lý lại một lần | chạy |
| T05 | nhận 60 + 38, đảo 38 | test W4a có sẵn (`document-framework-048-w4.test.ts`) |
| T06 | đổi ánh xạ sau ngày xuất | chạy — phiếu một đầu |
| T07 | ghi ngay ↔ tính giá cuối tháng cùng quyết định | **bị chặn** (cửa nạp, PHASE-044) |
| T08 | sáu tình huống đối soát | chạy 5 / 6 (s10 + p0); "trả đủ → settled" chờ Q4 |
| T09 | quyền shop A / B, tenant khác | một phần: chặn ánh xạ khác tenant ở CSDL; giao diện truy xuống chưa có |
| T10 | gửi lại sự việc, tính lại | chạy — gửi lại cùng sự việc, tính lại giá vốn |
| T11 | dữ liệu thật | **không chạy** — chưa có dữ liệu được phép |

## 8. Quay lui

- Chính sách: đặt lại `cost_group` từ ngày X (phiên bản cấu hình mới) → giao dịch mới theo cách cũ; bút toán đã ghi giữ nguyên, sai thì sửa bằng chứng từ được duyệt.
- 0260 chỉ thêm hàm / trigger / phạm vi; dữ liệu `internal_unit` chỉ có khi được khai. Gỡ khi chưa phát hành: `DROP` các hàm 0260, trả `org_link_versions_scope_check` về hai phạm vi (khi không còn dòng `internal_unit`), khôi phục thân `bizcity_internal_pair_reconciliation` của 0257.

## 9. P1 / P2

P1 (sau duyệt Q tương ứng): vá cửa nạp (T07), đối tượng `DV-*`, màn khai ánh xạ DM02, khoá tài khoản mới (Q2), XCN (Q3), QR / tiền về HO (Q4), lưu `UnitDecision` vào payload. P2: ma trận đối soát, truy xuống có lọc quyền (W5), loại trừ BCTC, nghiệm thu tháng 9/2026 Nghệ An – Hà Tĩnh trên dữ liệu được phép.
