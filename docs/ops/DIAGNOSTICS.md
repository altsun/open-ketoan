# Chẩn đoán, nhật ký, bằng chứng kiểm thử
<!-- [2026-10-29 10:24 PM Johnny Chu - Chu Hoàng Anh] INIT — khởi tạo Bizcity Core Framework: sổ cái chỉ thêm, cửa nạp sự việc, CANON, hợp đồng, bộ kiểm chuẩn. -->
<!-- [2026-10-29 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-001 — luật phát hành, thay đổi Kernel, bảo mật, tự chẩn đoán. -->
<!-- [2026-10-30 12:37 AM Johnny Chu - Chu Hoàng Anh] PHASE-001 — migration đúng chuẩn, vai trò CSDL thường cho API, bộ test xanh. -->
<!-- [2026-10-30 10:29 AM Johnny Chu - Chu Hoàng Anh] PHASE-003 — tự chẩn đoán L1 / L3, diagnostic_runs, khoá kỳ chặn khi sổ lỗi (PHASES 2.10). -->
<!-- [2026-10-30 11:27 AM Johnny Chu - Chu Hoàng Anh] PHASE-003 — bằng chứng chỉ thêm, chuỗi băm theo đơn vị, biên nhận (PHASES 2.6). -->
<!-- [2026-10-30 07:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-004 — một cửa ghi sổ: eventStore cho phiếu tay, kết chuyển, khấu hao, giá vốn. -->
<!-- [2026-10-30 07:46 PM Johnny Chu - Chu Hoàng Anh] PHASE-006 — transactional outbox, subscriber, đồng hồ, correlation_id. -->
<!-- [2026-10-30 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-005 — chính sách kế toán có phiên bản + ngày hiệu lực (ADR-0009). -->
<!-- [2026-10-31 05:07 PM Johnny Chu - Chu Hoàng Anh] R-REV — thêm TAX_INPUT_NO_INVOICE / DG-TAX-1 (thuế đầu vào chờ hoá đơn). -->
<!-- [2026-10-30 09:23 PM Johnny Chu - Chu Hoàng Anh] PHASE-007 — cô lập đơn vị bằng RLS. -->
<!-- [2026-11-02 10:45 AM Johnny Chu - Chu Hoàng Anh] PHASE-020 — S020-19: thêm INVENTORY_NEGATIVE / DG-INV-1, PERIOD_CLOSE_OPEN / DG-CLOSE-1 (lớp Doanh nghiệp); COST_FILL_OPEN không viết nữa. -->
<!-- [2026-11-08 04:40 PM Johnny Chu - Chu Hoàng Anh] PHASE-004 — S004-12: LEDGER_TRIGGERS dò thêm trigger còn nhắc cờ thoát (0086) -->

> **Luật tự chẩn đoán** (năm tầng L0–L4, chỉ đọc, lịch chạy, chặn khoá kỳ, cảnh báo, gói hỗ trợ): [../rules/RULE-SELF-DIAGNOSTICS.md](../rules/RULE-SELF-DIAGNOSTICS.md). Tệp này giữ danh sách mã kiểm và khuôn kết quả.
> Kiểm bản cài đã có trong bộ kiểm: `LEDGER_TRIGGERS` (DG-DB-2: trigger bảo vệ sổ còn và đang bật), `DB_APP_ROLE` (DG-SEC-1: vai trò `ketoan_app` đúng chuẩn), `DB_CONNECTION_ROLE` (DG-SEC-2: kết nối đang dùng không superuser), `DB_SETTINGS` (DG-DB-3: phiên bản PostgreSQL, múi giờ, UTF8).

## 1. Điểm kiểm đang có

| Điểm | Trả gì | Ai dùng |
|---|---|---|
| `GET /api/v1/system/health` (công khai) | L0: `{ status: "up", time, bookMode, envLabel, version, kernel, standard }` sau khi `select 1` | Giám sát, CLI |
| `GET /api/v1/system/health/ready` (công khai) | L1: `{ status: "ready", checks: [{ code, level, count }] }`; chưa sẵn sàng → **503 `NOT_READY`** kèm `details.checks`. Chỉ mã + mức, không số liệu | Docker healthcheck (`docker-compose.yml`), bộ cân bằng tải |
| `GET /api/v1/system/diagnostics` (`reports:read`) | L3 toàn vẹn sổ của đơn vị (§2); lưu vào `diagnostic_runs` | Kế toán, vận hành, sau triển khai (R-QG-10) |
| `GET /api/v1/system/diagnostics/runs`, `/runs/:id` (`reports:read`) | Lịch sử các lượt chẩn đoán (R-DIAG-5) | Vận hành |
| `GET /api/v1/system/capabilities` (đăng nhập / khoá) | Bảng năng lực Standard của bản đang chạy, mã lỗi, sự kiện lõi, điểm mở rộng, phân hệ / add-in bật, mã chẩn đoán đã đăng ký | Module, Cell / AI, bộ kiểm |
| `GET /api/v1/periods/check?year&month` | Bảng kiểm trước khi khoá kỳ; mục `integrity` = số lỗi L3 trong kỳ (R-DIAG-4) | Kế toán (màn Kỳ kế toán) |
| `GET /api/v1/system/modules` · `/system/addins` | Phân hệ, add-in đang bật | Vận hành |
| `GET /api/v1/system/schema` | Cấu trúc CSDL kèm chú thích | Dev, kiểm R-DB-5 |
| `GET /api/v1/reports/document-checks?from&to` | Kiểm toàn vẹn chứng từ (phiếu trả không nối được phiếu gốc…) — màn ACC93 | Kế toán, vận hành |
| `GET /api/v1/posting-log` · `GET /api/v1/documents/:id/posting-log` (ACC14) | Nhật ký nhận / định khoản / lỗi / huỷ | Kế toán |
| `audit_logs` | Ai đổi gì | Kiểm toán |

## 2. `GET /api/v1/system/diagnostics` (có từ PHASES 2.10)

Quyền `reports:read`. Tuỳ chọn:
- `from`, `to`: ngày hạch toán (bút toán theo `posting_date`, sự việc theo `doc_date`);
- `branchCode`;
- `layer`: `L3` mặc định, hoặc `L1`.

Chạy từng kiểm trong giao dịch `READ ONLY` (R-DIAG-2), mỗi kiểm một dòng kết quả, rồi lưu lượt chạy vào `diagnostic_runs` (chỉ thêm, migration 0034).

**Lịch mỗi đêm** <!-- [2026-11-09 11:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-032 — B2c-1: lịch tự chẩn đoán đêm -->: subscriber `core.diagnostics-nightly` (Platform, `system/diagnostics.ts`) nghe `bizcity.clock.daily` (01:00 giờ VN), mỗi đơn vị một lượt L3 cả sổ, lưu `trigger = schedule`, `actor = system:nightly`. Thẻ *Việc hôm nay* ở Bàn làm việc kế toán (HT08) đọc lượt đêm nay nếu có, không thì chạy ngay (PHASE-032 B2c-1).

**Ai khai kiểm nào.** Platform (`modules/system/diagnostics.ts`) giữ sổ đăng ký, bộ chạy và các kiểm L1 chung. Kernel (`modules/ledger/ledger.diagnostics.ts`) khai các kiểm sổ, được đăng ký lúc lắp ráp (`app.ts`). Platform không import Kernel (LAYOUT-1).

**Kết quả từng tuần** <!-- [2026-11-11 01:20 AM Johnny Chu - Chu Hoàng Anh] PHASE-032 — B4a: thẻ Kết quả từng tuần -->: `GET /api/v1/system/diagnostics/weeks?weeks=12` (quyền `reports:read`, chỉ đọc, Platform `weeklyDiagnostics`). Gom lượt L3 **cả sổ** đã lưu (bỏ lượt có khoảng ngày hoặc chi nhánh, như lượt khoá kỳ) theo tuần ISO tách theo tháng, giờ VN. Mỗi lát: `runs`, `days`, `applicable` (bỏ "rỗng"), `passed`, `errors`, `open[]` (kèm `since` = lượt đầu của chuỗi lượt liên tục còn báo mã), `opened` / `closed` so với lượt cuối lát trước, `oldestDays`. Thẻ *Kết quả từng tuần* ở HT08 đọc API này (PHASE-032 B4a). Lượt giữ 90 ngày; bản lưu tuần lâu dài là B4b.

**Điều kiện khoá sổ** <!-- [2026-11-10 10:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-032 — B2c-2: phép kiểm trỏ điều kiện khoá sổ -->: mỗi kiểm khai `closeRef` — mã PC hoặc `none` (việc vận hành). Sổ 23 PC do Kernel khai (`packages/kernel/src/modules/periods/close-conditions.ts`, `CLOSE_CONDITIONS`), `app.ts` đăng ký bằng `registerCloseConditions`. Mỗi kết quả trả thêm `closeRef`, `closeTitle`, `cadence` (`day` / `week` / `period`), `stage` (`pre` / `post` / `lock`) và `atClose` khi có chỗ sai (`explain` cho `error`, `note` cho `warn` / `info`, hoặc theo `severityAtClose` của kiểm). Khoá kỳ thật không đổi (R-DIAG-4). Chữ chốt: [RULE-SELF-DIAGNOSTICS §2b](../rules/RULE-SELF-DIAGNOSTICS.md); bảng gắn: [PHASE-032 · 70 §3a](../phases/PHASE-032-INVENTORY-ENGINE-GIA-VON-KHO/70-CHUAN-HOA-BANG-KIEM-KE-TOAN.md). Kiểm mới phải khai `closeRef` (`apps/api/test/close-conditions.test.ts`).

| Mã kiểm | Tầng | Kiểm | Mức khi sai | Trong app | Lane bộ kiểm |
|---|---|---|---|---|---|
| `LEDGER_BALANCED` | L3 | Mỗi bút toán: Σ Nợ = Σ Có | error | có | DG-LEDGER-1 |
| `LEDGER_BALANCES_DAILY` | L3 | `ledger_balances_daily` = Σ `ledger_lines` theo (chi nhánh, tài khoản, ngày) | error | có | DG-LEDGER-2 |
| `LEDGER_REVERSED_ONCE` | L3 | Bút toán `reversed` có đúng một bút toán đảo; bút toán đảo trỏ về bút toán `reversed` | error | có | DG-LEDGER-3 |
| `LEDGER_ORPHAN` | L3 | Mọi `ledger_entries.event_id` tồn tại | error | có | DG-LEDGER-4 |
| `EVENT_POSTED_VERSION` | L3 | `status = posted` ⇒ `posted_version = version` (trừ sự việc nội bộ) | error | có | DG-EVENT-1 |
| `EVENT_HAS_ENTRY` | L3 | Sự việc `posted` có bút toán hiệu lực | warn | có | DG-EVENT-2 |
| `LEDGER_HEADER_EDIT_UNATTRIBUTED` | L3 | Mọi lần sửa đầu bút toán đi qua ứng dụng: dòng nhật ký của trigger (`_source = db`) phải có dòng của ứng dụng cùng `_txid`, hoặc đã được kế toán trưởng xác nhận ở màn SC02 (action `core.ledger.header-edit-ack`, S004-16) <!-- [2026-11-09 08:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-004 — S004-15a, D004-13 --> | error | có | DG-LEDGER-5 |
| `LEDGER_SELF_APPROVED` | L3 | Chứng từ ghi sổ được duyệt bởi người khác người lập: đếm dấu `workflow.sod.self_approve` trong `notes.audit[]` của bằng chứng (duyệt phiếu mua hàng, `accounting.journal.approve`; `sod: warn`, R-WF-17). Chưa chặn theo quyết định 2026-11-10 <!-- [2026-11-10 10:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-029 — S029-25 đợt 1 --> | warn | có | DG-LEDGER-6 |
| `ENTRY_NO_VERSION` | L3 | Bút toán gắn sự việc có `event_version` (phiên bản chứng từ đã tạo ra nó) <!-- [2026-11-05 08:00 PM Johnny Chu - Chu Hoàng Anh] PHASE-029 — W1: DOC-01 --> | warn | có | DG-DOC-1 |
| `ENTRY_VERSION_UNKNOWN` | L3 | Phiên bản chứng từ của bút toán còn nội dung lưu <!-- [2026-11-05 08:00 PM Johnny Chu - Chu Hoàng Anh] PHASE-029 — W1: DOC-03 --> | warn | có | DG-DOC-2 |
| `EVENT_ENTRIES_STALE` | L3 | Bút toán hiệu lực của sự việc đã ghi sổ thuộc đúng `posted_version` <!-- [2026-11-05 08:00 PM Johnny Chu - Chu Hoàng Anh] PHASE-029 — W1: DOC-04 --> | warn | có | DG-DOC-3 |
| `EVENT_PENDING_AGE` | L3 | Sự việc `pending` / `error` quá 3 ngày | warn | có | DG-EVENT-3 |
| `TAX_INPUT_NO_INVOICE` | L3 | Thuế GTGT đầu vào đã vào sổ (tài khoản của loại thuế đầu vào / ngầm định `tax_input`) mà sự việc chưa có hoá đơn trong sổ hoá đơn quá 30 ngày — bảng kê mua vào thiếu so với sổ | warn | có | DG-TAX-1 |
| `INTERNAL_EVENT_VERSION` | L3 | Kết chuyển, giá vốn, khấu hao có `posted_version = version` (ghi qua `eventStore`; lệch = có đường ghi vòng qua cửa) | warn | có | DG-EVENT-4 |
| `INVENTORY_NEGATIVE` <!-- [2026-11-02 10:45 AM Johnny Chu - Chu Hoàng Anh] PHASE-020 — S020-19 --> | L3 | Tồn kho âm cuối ngày theo (chi nhánh, kho, mã hàng), số dư luỹ kế từ dòng kho đầu tiên; mẫu `<chi nhánh>:<kho>:<mã>@<ngày âm đầu>` (lớp Doanh nghiệp, C09) | warn | có | DG-INV-1 |
| `PERIOD_CLOSE_OPEN` | L3 | Tháng kết thúc quá 30 ngày (ngưỡng nội bộ) thiếu việc cuối kỳ: `gia-von` (hàng xuất chưa có phiếu giá vốn tháng), `ket-chuyen` (còn số theo bộ quy tắc kết chuyển của đơn vị, chưa lưu bộ riêng thì bộ mặc định), `thu-tu` (giá vốn tính lại sau kết chuyển), `khoa-so`; không chặn khoá kỳ (lớp Doanh nghiệp, C09) | warn | có | DG-CLOSE-1 |
| `VAT_REDUCED_RATE` <!-- [2026-11-02 06:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-020 — S020-11 --> | L3 | Dòng bán ra dùng loại thuế có thuế suất giảm (8%) ngoài thời gian giảm; thuế suất + khoảng ngày là tham số của ca `vn.vat-vn.rate.reduced_window.001` (rulepack), không viết cứng | warn | có | DG-VAT-1 |
| `VAT_INPUT_NONCASH` | L3 | Hoá đơn mua vào ≥ 5 triệu (gồm thuế), được khấu trừ, chưa ghi chứng từ thanh toán không dùng tiền mặt — dùng lại `taxIssues` / `NON_CASH_THRESHOLD` của ACC78 | warn | có | DG-VAT-2 |
| `INVOICE_FIELDS` | L3 | Hoá đơn trong sổ thiếu ký hiệu, thiếu tên / mã số thuế người bán (mua vào), mã số thuế sai dạng — dùng lại `taxIssues`; mẫu `<số chứng từ>: <điểm thiếu>` | warn | có | DG-EINV-1 |
| `INVOICE_ISSUE_DATE` | L3 | Hoá đơn bán hàng hoá có ngày lập sau ngày chứng từ bán (thời điểm chuyển giao) | warn | có | DG-EINV-2 |
| `CASH_NEGATIVE` <!-- [2026-11-02 09:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-022 — W2 --> | L3 | Quỹ tiền mặt âm cuối ngày theo (chi nhánh, tài khoản tiền mặt ngầm định `cash` và tài khoản con); mẫu `<chi nhánh>:<tài khoản>@<ngày âm đầu>` | warn | có | DG-CASH-1 |
| `ACCOUNT_WRONG_SIDE` | L3 | Tài khoản có `normal_side` một bên mà số dư cuối kỳ ở bên ngược lại; mẫu `<tài khoản>:<bên đang dư>` | warn | có | DG-ACC-1 |
| `INTAKE_OPEN_AGE` <!-- [2026-11-03 11:40 AM Johnny Chu - Chu Hoàng Anh] PHASE-021 — W4 (S021-19) --> | L3 | Mục bể chờ đầu vào `open` (cửa nạp từ chối, chưa vào sổ) quá `bizcity.intake.open_alert_days` ngày (mặc định 3); mẫu `docKey` (`#<id>` khi khuôn hỏng) | warn | có | DG-INTAKE-1 |
| `COGS_STALE` | L3 | Chứng từ kho của tháng được nhận / sửa (`received_at`) sau lần ghi phiếu giá vốn tháng; mẫu `<chi nhánh>:<YYYY-MM>` | warn | có | DG-STK-1 |
| `TRANSFER_IN_TRANSIT_STALE` <!-- [2026-12-19 06:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4b (S048-13b) --> | L3 | Phiếu chuyển kho đã xuất quá N ngày (khoá `bizcity.kho.transit_stale_days`, mặc định 30, tính lùi từ cuối phạm vi kiểm) mà còn số chờ nhận (`bizcity_transfer_reconciliation`.`pending_qty` > 0, D048-8 = A1). Cảnh báo, không chặn khoá kỳ. Mẫu `<chi nhánh xuất>:<khoá đầu xuất>:con <số chờ>` | warn | có | — |
| `TRANSFER_COUNTER_UNRESOLVED` <!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W3c (D048-9 = c) --> | L3 | Phiếu chuyển kho một đầu chưa xác định chi nhánh bên kia: dòng kho `transfer_out` / `transfer_in` không có `counter_branch_id`, mã bên kia trong sự việc (đầu nhận `fromBranchCode`, đầu xuất `toBranchCode`) không khớp `branches.code` lẫn `branches.external_ref`, và không có đầu kia cùng `extra.transferGroup`. Lượng đã vào kho, giá trị chưa định khoản ở phiếu giá vốn tháng (`unresolvedTransfers`). **Chặn khoá kỳ** (R-DIAG-4). Mẫu `<chi nhánh>:<YYYY-MM>:<mã bên kia | ?>:<khoá chứng từ>` | error | có | — |
| `INTERNAL_UNIT_UNRESOLVED` <!-- [2026-12-19 07:31 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 ([19](../phases/PHASE-048-DOCUMENT-FRAMEWORK-LEAN/19-THIET-KE-P0-DON-VI-NOI-BO.md)) --> | L3 | Chỉ khi chính sách `bizcity.ke_toan.internal_unit_boundary` tại cuối kỳ = `mapping`: dòng chuyển kho (từ ngày bật chính sách, ngày quyết định = ngày xuất đầu tiên của nhóm chuyển) mà `bizcity_internal_pair_classify` trả `unresolved` — một hoặc hai bên chưa thuộc đơn vị công nợ nội bộ nào, khai "không thuộc", vòng lặp cha. Phiếu giá vốn tháng không định khoản dòng đó (`unresolvedUnits`). **Chặn khoá kỳ** (R-DIAG-4). Mẫu `<chi nhánh>:<YYYY-MM-DD>:<lý do>:<khoá chứng từ>` | error | có | — |
| `INTERNAL_UNIT_DECISION_DRIFT` <!-- [2026-12-19 11:40 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 --> | L3 | Chỉ khi chính sách đơn vị công nợ tại cuối kỳ = `mapping`: phiếu chuyển kho / chuyển tiền đã ghi sổ mà quyết định lưu ở `accounting_events.unit_decision` khác quyết định tính lại tại ngày xuất gốc (khai lùi ngày ánh xạ / chính sách, hoặc đầu nhận tới trước đầu xuất). Sửa: định khoản lại phiếu. **Chặn khoá kỳ** (R-DIAG-4). Mẫu `<chi nhánh>:<YYYY-MM-DD>:<lúc ghi>→<nay>:<khoá chứng từ>` | error | có | — |
| `STOCK_ADJUST_NO_REASON` | L3 | Phiếu điều chỉnh kho (tăng / giảm) không có lý do | warn | có | DG-STK-2 |
| `INVENTORY_LEDGER_MISMATCH` <!-- [2026-11-03 07:17 PM Johnny Chu - Chu Hoàng Anh] ADR-0020 — trụ cột 7: F22-STK-11 --> | L3 | Giá trị tồn theo sổ chi tiết kho ≠ số dư tài khoản hàng tồn kho (tài khoản kho của các nhóm hạch toán) tới cuối phạm vi, theo (chi nhánh, mặt hàng); bỏ qua cặp còn dòng chưa định giá; mẫu `<chi nhánh>:<mã hàng>`, mã rỗng = bút toán kho không gắn mặt hàng. Chi tiết số: `GET /api/v1/inventory/reconcile` | warn | có | DG-STK-3 |
| `DEPRECIATION_OPEN` | L3 | Tháng đã qua 30 ngày (24 tháng gần nhất) có tài sản cần khấu hao / phân bổ mà chưa trích (tính cả khoảng dồn khi trích bù); mẫu `<chi nhánh>:<YYYY-MM>` | warn | có | DG-FA-1 |
| `CONFORMANCE_STALE` | L3 | Lượt Kiểm chuẩn gần nhất quá 2 ngày (lịch đêm không chạy); đơn vị tạo chưa tới 2 ngày thì không báo | warn | có | DG-CONF-1 |
| `VAT_INPUT_INVOICE_MATCH` <!-- [2026-11-06 10:00 AM Johnny Chu - Chu Hoàng Anh] PHASE-029 — E6 đợt 1 (S029-13) --> | L3 | Chứng từ đã có hoá đơn đầu vào mà thuế ròng trên sổ (tài khoản thuế đầu vào từ cấu hình; cộng ròng mọi bút toán của sự việc) lệch thuế trên sổ hoá đơn (hoá đơn `valid` / `adjusted`) quá 0,5 đồng; mẫu `doc_key` | warn | có | DG-REC-1 |
| `LEDGER_ROUNDING` | L3 | Bút toán có dòng sổ không tròn đồng (sổ ghi đồng Việt Nam); mẫu `entry_no` | warn | có | DG-REC-2 |
| `INTERNAL_PAIR_MISMATCH` <!-- [2026-12-19 06:07 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-10 --> | L3 | Cặp đơn vị hạch toán lệch công nợ nội bộ: số dư tài khoản nội bộ (khoá `internal_receivable`, `internal_receivable_goods`, `internal_payable`, mọi phiên bản chính sách) ở sổ A theo đối tượng chi nhánh của B cộng số dư ở sổ B theo đối tượng chi nhánh của A khác 0 (hàm `bizcity_internal_pair_reconciliation`, 0257). Cảnh báo, không chặn khoá kỳ (PC-013). Mẫu `<A>↔<B>:lech <chênh>`, `<đơn vị>:khong-doi-tuong` | warn | có | DG-REC-3 |
| `DOC_LINK_VERSION_STALE` <!-- [2026-12-19 09:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-9 --> | L3 | Khoản đối trừ công nợ còn hiệu lực lập trước khi chứng từ được thanh toán ra phiên bản hiện hành (liên kết `settles` ghim `document_links.to_version` nhỏ hơn, 0258). Liên kết cũ chưa ghim không bị báo. Cảnh báo, không chặn khoá kỳ (PC-013). Mẫu `<chứng từ tiền>→<chứng từ được trả>:v<ghim>/v<hiện>` | warn | có | DG-REC-4 |
| `DEBT_LINE_NO_PARTNER` <!-- [2026-12-20 07:17 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm theo quy tắc Silk --> | L3 | Dòng sổ của bút toán còn hiệu lực trên tài khoản `track_partner` / `is_debt` mà không có đối tượng (ghi vòng qua kiểm đầu vào, hoặc tài khoản bật theo dõi sau khi đã ghi sổ); mẫu `<số bút toán>:<tài khoản>` | warn | có | DG-DEBT-2 |
| `DEBT_ALLOCATION_MISMATCH` | L3 | `debt_items.settled_amount` khác tổng `debt_allocations`, hoặc lần đối trừ ghép khác đối tượng / khác tài khoản / cùng một bên; mẫu `<số chứng từ>:<tài khoản>:lech-tong\|khac-doi-tuong\|khac-tai-khoan\|cung-mot-ben` | warn | có | DG-DEBT-3 |
| `DEBT_AUTO_ORDER` | L3 | Một lượt tự đối trừ trừ khoản đến hạn sau trong khi khoản đến hạn trước (cùng đối tượng, tài khoản, bên) còn nợ và không đổi từ trước lượt đó; gỡ tay, hoặc phiếu thanh toán nêu đích danh chứng từ được trả, thì không báo. Mẫu `<chứng từ đã trừ>><chứng từ bị bỏ qua>` | warn | có | DG-DEBT-4 |
| `EVENT_NOT_IN_REGISTRY` | L3 | Sự việc đã ghi sổ thuộc loại lập trên sổ kế toán (`bizcity_ledger_doc_kind`, 0212) không có dòng ở `business_documents` và không có chứng từ nào nối tới bằng liên kết `ledger`; mẫu khoá chứng từ | warn | có | DG-DOC-5 |
| `STOCK_DOC_DERIVED` | L3 | Sổ chứng từ còn phiếu nhập / xuất kho sinh từ chứng từ nghiệp vụ (khoá không phải `kho:nk:` / `kho:xk:`; 0227 đã bỏ); mẫu khoá phiếu | warn | có | DG-DOC-6 |
| `RETURN_ORIGIN_UNLINKED` | L3 | Phiếu khách trả hàng đã ghi sổ không nêu `originalDocKey`, hoặc chứng từ gốc không có thật; mẫu khoá phiếu trả. Không gắn điều kiện khoá kỳ | warn | có | DG-DOC-7 |
| `PURCHASE_ADJUST_CHAIN` <!-- [2026-12-20 07:29 PM Johnny Chu - Chu Hoàng Anh] UIU-10 — phép kiểm điều chỉnh chứng từ mua --> | L3 | Chuỗi điều chỉnh chứng từ mua: mỗi phiếu một phiếu điều chỉnh, chỉ phiếu cuối có hiệu lực, nối đủ phiếu trước và phiếu gốc, có lý do. Mẫu: `<số phiếu>`:nhieu-phieu-dieu-chinh \| cung-hieu-luc \| dut-chuoi \| thieu-ly-do. | warn | có | DG-MH-1 |
| `PURCHASE_ADJUST_LEDGER` | L3 | Trạng thái chứng từ mua khớp sổ: đã huỷ hoặc đã được điều chỉnh thì bút toán đã đảo, đang hiệu lực thì bút toán còn, đã ghi sổ không về nháp, không bị xoá. Mẫu: `<số phiếu>`:con-but-toan \| chua-ghi-so-ma-co-but-toan \| ve-nhap \| mat-but-toan, hoặc `<khoá chứng từ>`:phieu-da-xoa. | warn | có | DG-MH-2 |
| `INVOICE_REPLACEMENT_OPEN` | L3 | Hoá đơn thay thế / điều chỉnh của nhà cung cấp đã được đưa vào phiếu nhập đang giữ hoá đơn gốc. Mẫu: `<hoá đơn mới>`>`<phiếu nhập>`. | warn | có | DG-MH-3 |
| `PURCHASE_ORDER_PROGRESS` | L3 | Tiến độ nhận hàng của đơn đặt tính đúng từ các phiếu nhập đã ghi sổ, không cộng phiếu điều chỉnh còn nháp. Mẫu: số đơn đặt hàng. | warn | có | DG-MH-4 |
| `RECEIPT_ADJUST_BYPASS` | L3 | Phiếu nhập kho đã có chứng từ mua thì điều chỉnh từ chứng từ mua, không lập phiếu điều chỉnh ở Kho. Mẫu: `<phiếu điều chỉnh ở Kho>`>`<chứng từ mua>`. | warn | có | DG-MH-5 |
| `ITEM_CODE_CASE_DUP` | L3 | Mã hàng trùng nhau khi bỏ khoảng trắng / không phân biệt hoa thường (không theo ngày); mẫu mã đã chuẩn hoá | warn | có | DG-MD-1 |
| `UNIT_BASE_INVALID` | L3 | Mặt hàng có khai ĐVT nhưng không đúng một ĐVT gốc tỉ lệ 1, hoặc hơn một ĐVT mua mặc định (không theo ngày); mẫu mã hàng | warn | có | DG-MD-2 |
| `PARTNER_TAX_MISMATCH` <!-- [2026-11-19 11:09 AM khanhtd] NT-DM-011 — mã kiểm hoá đơn lệch MST đối tượng (chữ chốt R-FLOW-2) --> | L3 | Hoá đơn (`tax_invoices`) của đối tượng đã từng đổi MST mang MST khác MST hiệu lực tại ngày hoá đơn (`bizcity_entity_attr_at`, so phần chữ số); mẫu `<mã đối tượng>:<số hoá đơn>:<dd/mm/yyyy>`; closeRef PC-011 | warn | chưa (NT-DM-011) | DG-MD-3 |
| `MIGRATIONS_PENDING` | L1 | Còn migration chưa áp | error | có | DG-DB-1 |
| `LEDGER_TRIGGERS` | L1 | Trigger khai trong migration còn đủ, đang bật và không còn nhắc cờ thoát `allow_ledger_purge` (0086) | error | có | DG-DB-2 |
| `DB_WRITABLE` | L1 | CSDL là bản chính, ghi được | error | có | DG-DB-4 |
| `TENANT_ISOLATION` | L1 | Mọi bảng có `tenant_id` bật RLS + FORCE + có chính sách (migration 0041, STD-DATA-1). Vai trò kết nối không vượt RLS: DG-SEC-1 / -2 | error | có | DG-PLAN-5 |
| `PROFILE_DECLARED` <!-- [2026-11-02 03:50 AM Johnny Chu - Chu Hoàng Anh] PHASE-020 — hai kiểm L5 của Conformance Engine. --> | L5 | Đơn vị đã khai hồ sơ kế toán (năm tài chính, chế độ, loại pháp nhân) áp cho ngày xét (ADR-0013) | warn | có | DG-PROFILE-1 |
| `PROFILE_PACK_REGIME` | L5 | Gói định khoản đang cài cùng chế độ kế toán với hồ sơ của đơn vị | warn | có | DG-PROFILE-2 |
| `POLICY_VERSION` | L3 | Bút toán định khoản theo luật (chứng từ nhận từ nguồn) ghi đúng phiên bản chính sách kế toán áp cho ngày hạch toán (ADR-0009, C-9) | warn | có | DG-POL-1 |
| `EVENT_DEAD` | L3 | Không có việc giao sự kiện hết lượt thử (dead) nằm im (bizcity_event@1, R-OUTBOX-3); xem `GET /api/v1/system/events`, sửa nguyên nhân rồi phát lại | warn | có | DG-EVT-1 |
| `MODULE_REGISTRY` <!-- [2026-11-02 04:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-011 — DG-MOD-1 --> | L1 | Module `active` trong `module_registry` được API nạp ở lần khởi động gần nhất: hash thư mục khớp, mã có (ADR-0011 D2). Lệch → API bỏ riêng module đó; sửa: dựng lại + `npm run module -w @ketoan/api -- sync`, hoặc khôi phục mã | error | chưa (lane) | DG-MOD-1 |
| `EVIDENCE_CHAIN` | L3 | Chuỗi băm `audit_logs` của đơn vị liền mạch: băm tính lại khớp, nối đúng dòng trước, không hở số (bizcity_evidence@1) | error | có | DG-EVD-1 |
| `SETTINGS_UNKNOWN` | — | Khoá trong `tenants.settings` không có trong registry | warn | Phase 3 (`settings.registry`) | DG-SET-1 |
| `DEBT_MATCH_LEDGER` <!-- [2026-11-02 09:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-022 — W2 --> | L3 | Khoản công nợ còn lại theo (đối tượng, tài khoản) = số dư sổ cái của đối tượng trên tài khoản có khoản công nợ; mẫu `<mã đối tượng>:<tài khoản>` | warn | có | DG-PLAN-1 |
| `TAX_BOOK_MATCH` | L3 | Sổ hoá đơn = phát sinh 33311 / 1331 theo kỳ | warn | chưa | DG-PLAN-2 |
| `COST_FILL_OPEN` | L3 | Dòng `cost_fill` còn 0 ở tháng đã qua | warn | không viết: từ khi có phiếu giá vốn tháng, dòng chờ về 0 là bình thường; việc giá vốn tháng đã qua xem `PERIOD_CLOSE_OPEN` | DG-PLAN-3 (giữ chỗ) |
| `TRANSIT_NONZERO` <!-- [2026-11-09 11:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-032 — B2b: định nghĩa còn treo --> | L3 | Tài khoản hàng / tiền đang chuyển (tài khoản ngầm định `goods_in_transit`, `cash_in_transit` và tài khoản con), toàn đơn vị, tại ngày xét: **còn treo** = số dư − Σ phát sinh Nợ trong 30 ngày gần nhất (quy chế nội bộ) ≥ 1 đồng, hoặc số dư ≤ −1 đồng (nơi nhận ghi nhiều hơn nơi xuất). Hàng / tiền đi đường trong 30 ngày là hợp lệ, không báo (PHASE-032 B2b). Mẫu `<tài khoản>:còn treo quá 30 ngày` · `<tài khoản>:nhận nhiều hơn xuất` | warn | có | DG-PLAN-4 |

**Một mã, hai nơi.**
- Mỗi mã có trong app phải có check DG-* cùng mã ở lane diagnostics (R-DIAG-9). Check **SC-DIAG-1** chặn nếu thiếu.
- SQL ở app thêm điều kiện đơn vị và phạm vi; lane chạy trên cả CSDL. Đổi SQL một bên thì đổi bên kia.

Phản hồi (mức: `pass` · `empty` (không có gì để xét, R-DIAG-7) · `info` · `warn` · `error`):

```json
{ "ok": true, "data": { "runId": "42", "tenant": "tgs", "layer": "L3", "at": "2026-10-30T09:00:00Z",
  "scope": { "from": "2026-10-01", "to": "2026-10-31" },
  "summary": { "pass": 5, "empty": 0, "info": 0, "warn": 2, "error": 0 },
  "checks": [ { "code": "LEDGER_BALANCED", "level": "pass", "title": "…", "fix": "…", "examined": 1250, "count": 0, "sample": [] },
              { "code": "EVENT_PENDING_AGE", "level": "warn", "title": "…", "fix": "…", "examined": 30, "count": 14, "sample": ["btsoft:95:sale:3058"] } ] } }
```

`sample` chỉ chứa khoá chứng từ hoặc số bút toán, tối đa 20. Không có số tiền, không có tên khách (R-DIAG-6).

**Khoá kỳ (R-DIAG-4).**
- `POST` / `PUT /api/v1/periods/locks` chạy L3 trên tháng đó (và chi nhánh nếu có), lưu lượt chạy với `trigger = period-lock`.
- Có mục `error` thì trả `CONFLICT`, kèm `details.diagnostics = { runId, errors[] }`.
- Muốn vẫn khoá: gửi lại kèm `acceptDiagnostics` (lý do, ít nhất 10 ký tự). Lý do và số lượt chạy vào `period_lock_events.reason` và audit. Màn Kỳ kế toán hiện ô lý do này.

**Trong test:** `assertLedgerInvariants()` (`apps/api/test/helpers.ts`) chạy các kiểm mức `error` của L3 trên các đơn vị mà tệp test tạo ra. Nó nằm ở `afterAll` chung của mọi tệp (`apps/api/test/setup.ts`, PHASES 2.2, R-QG-5): test làm lệch sổ thì cả tệp đỏ.

**Lane bộ kiểm (chạy trên bản sao, cả CSDL):**

```bash
BIZCITY_PSQL="docker exec -i ketoan-db-1 psql -U ketoan -d ketoan" node tests/conformance/selfcheck.mjs --lane diagnostics
```

<!-- [2026-11-06 10:00 AM Johnny Chu - Chu Hoàng Anh] PHASE-029 — E6 đợt 1 (S029-13) -->
## 2a. Sổ đăng ký đối chiếu (R-ECP-CONS-3)

Mỗi phép đối chiếu: hai bên so với nhau, mã chẩn đoán, tầng nhất quán ([R-ECP-CONS](../rules/RULE-ENTERPRISE-CONTINUITY.md)), mức. Mức `warn` vào bảng khoá kỳ như cảnh báo; mức `error` chặn khoá kỳ (R-DIAG-4). Thêm projection / đồng bộ mới phải thêm một dòng ở đây cùng PR (đợt 2: module tự khai, S029-21). Phần còn chạy tay (khuôn mã hàng riêng của phân hệ) ở `scripts/doi-chieu-ke-toan.sql`.

| Bên A | Bên B | Mã | Tầng | Mức |
|---|---|---|---|---|
| tổng Nợ | tổng Có | `LEDGER_BALANCED` | Strong (trigger) + kiểm lại | error |
| số dư theo ngày (`ledger_balances_daily`) | dòng sổ | `LEDGER_BALANCES_DAILY` | Strong (cùng giao dịch) + kiểm lại | error |
| khoản công nợ mở (`debt_items`) | số dư tài khoản công nợ theo đối tượng | `DEBT_MATCH_LEDGER` | Strong + kiểm lại | warn |
| sổ chi tiết kho | số dư tài khoản hàng tồn kho | `INVENTORY_LEDGER_MISMATCH` | Reconciliation | warn |
| phiếu giá vốn tháng | chứng từ kho đổi sau đó | `COGS_STALE` | Eventual (tính lại theo lô) | warn |
| thuế đầu vào trên sổ | sổ hoá đơn (có hay không) | `TAX_INPUT_NO_INVOICE` | Reconciliation | warn |
| thuế đầu vào trên sổ | thuế trên sổ hoá đơn cùng chứng từ | `VAT_INPUT_INVOICE_MATCH` | Reconciliation | warn |
| dòng sổ | làm tròn đồng | `LEDGER_ROUNDING` | Reconciliation | warn |
| mã hàng | mã hàng khác (bỏ khoảng trắng, hoa / thường) | `ITEM_CODE_CASE_DUP` | Reconciliation (danh mục) | warn |
| ĐVT của mặt hàng | luật một ĐVT gốc, một ĐVT mua mặc định | `UNIT_BASE_INVALID` | Reconciliation (danh mục) | warn |
| bút toán | phiên bản chứng từ đã tạo ra nó | `ENTRY_NO_VERSION`, `ENTRY_VERSION_UNKNOWN`, `EVENT_ENTRIES_STALE` | Reconciliation | warn |
| sự kiện miền đã phát | người nhận | `EVENT_DEAD` (+ phát lại) | Eventual | warn |

## 3. Nhật ký có cấu trúc

Fastify ghi JSON (pino) theo `LOG_LEVEL`. Chuẩn cho dòng nghiệp vụ (log ở service, mức `info`):

```json
{ "level": 30, "time": 1761616800000, "reqId": "req-1a2b", "evt": "bizcity.ledger.posted",
  "tenant": "12", "actor": "apikey:3", "docType": "sale", "docKey": "btsoft:95:sale:3058", "version": 2,
  "entries": ["BT26-0001234"], "reversed": 1, "ms": 41 }
```

| `evt` | Khi |
|---|---|
| `bizcity.event.received` | Sự việc lưu `pending` |
| `bizcity.event.unchanged` | Gửi lại cùng phiên bản |
| `bizcity.event.rejected` | Sai khuôn / 409 |
| `bizcity.ledger.posted` | Ghi sổ xong |
| `bizcity.ledger.reversed` | Đảo |
| `bizcity.posting.failed` | Định khoản lỗi (kèm `code`, danh sách chỗ thiếu) |
| `bizcity.connector.pulled` | Một lần kéo (kèm `PullResult`) |

Không ghi `payload`, bí mật, token (R-TEN-8).

## 4. Bằng chứng kiểm thử (dán vào PR / phiếu phát hành)

Chuẩn tối thiểu — copy nguyên khối, không cắt:

```text
== BẰNG CHỨNG ==
commit:      <sha>       nhánh: <branch>      ngày: 2026-10-28 14:05 +07
lệnh:        npm run typecheck && npm test
typecheck:   PASS (contracts, api, web)
vitest:      Test Files  71 passed (71)
             Tests       624 passed (624)
             Duration    3m12s
diagnostics: pass=10 warn=2 error=0   (CSDL test, tenant t1761634000)
selfcheck:   ĐẠT — tuân chuẩn 95.4 (A) · sẵn sàng 12.4 (F) · độ phủ 47 (F)   (tests/conformance/output/latest/evidence.txt)
ghi chú:     <warn nào, vì sao chấp nhận>
```

CI tải lên `test-report.json` (`vitest --reporter=json`) làm artefact; PR đụng nhân phải dẫn link artefact đó.
