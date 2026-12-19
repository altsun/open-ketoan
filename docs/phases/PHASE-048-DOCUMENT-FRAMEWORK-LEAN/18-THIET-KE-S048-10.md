# PHASE-048 · 18 — Chữ chốt S048-10: đối soát cặp đơn vị hạch toán (136 / 336, ca B2)
<!-- [2026-12-19 05:48 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt S048-10 (R-FLOW §3: migration + phép kiểm mới) -->

Chủ dự án giao làm tiếp đối soát ngày 2026-12-19. Việc này **không** chờ khuôn nạp (S048-8): chỉ đọc sổ cái, không đổi định khoản, không đổi cửa nạp.

## 1. Bài toán

Hai đơn vị hạch toán A và B chuyển tiền / hàng cho nhau. Phía A ghi phải thu nội bộ theo đối tượng "chi nhánh thuộc B", phía B ghi phải trả nội bộ theo đối tượng "chi nhánh thuộc A". Đối soát cặp trả lời ba câu:

1. Hai phía có ghi **khớp** nhau không (số A phải thu B = số B phải trả A)?
2. Khớp rồi thì **còn phải thanh toán** bao nhiêu?
3. Lệch thì lệch bao nhiêu, ở cặp nào?

"Khớp" khác "đã tất toán": khớp mà số dư khác 0 là còn công nợ nội bộ hợp lệ (ca B2: trả 60 của 100 → khớp, còn 40).

## 2. Hàm `bizcity_internal_pair_reconciliation(p_tenant bigint, p_to date)` — migration 0257

Trả một dòng cho mỗi cặp đơn vị (A, B) có phát sinh, A < B theo mã:

| Cột | Nghĩa |
|---|---|
| `unit_code`, `counter_unit_code` | mã đơn vị hạch toán (`accounting_units.code`; chi nhánh chưa gắn đơn vị gom vào mã rỗng) |
| `balance` | số dư (Nợ − Có) tới `p_to` ở sổ của A, trên tài khoản nội bộ, đối tượng là chi nhánh thuộc B |
| `counter_balance` | như trên, ở sổ của B, đối tượng là chi nhánh thuộc A |
| `diff` | `balance + counter_balance` (khớp = 0) |
| `state` | `matched_settled` (cả hai 0), `matched_open` (diff 0, còn số dư), `mismatch` (diff ≠ 0), `one_sided` (một phía không có dòng nào) |

Quy tắc:

- **Tài khoản nội bộ** tra theo khoá, không viết số: `internal_receivable`, `internal_receivable_goods`, `internal_payable` ở `posting_defaults` hiện hành **và** ở mọi phiên bản `posting_policy_versions.snapshot->'defaults'` (đổi số tài khoản giữa năm vẫn đọc đủ lịch sử). Tài khoản con cùng đầu số tính vào.
- **Đối tượng → chi nhánh:** đối tượng nội bộ `partners.kind = 'internal'`, mã `CN-<mã chi nhánh>` (như cửa nạp và phiếu giá vốn đang lập). Dòng nội bộ không gắn đối tượng chi nhánh thì không vào cặp nào; phép kiểm đếm riêng (mẫu `<đơn vị>:khong-doi-tuong`).
- Cộng **mọi dòng sổ** tới `p_to` như số dư sổ cái (sổ chỉ thêm: bút toán đảo triệt tiêu dòng gốc). Cùng đơn vị (A = B) bỏ qua: đó là hàng / tiền đang chuyển, đã có PC-008.
- `SECURITY INVOKER`, `STABLE`, cấp cho `ketoan_app`. Không bảng mới, không cột mới.

## 3. Phép kiểm `INTERNAL_PAIR_MISMATCH` (L3, cảnh báo)

- Mẫu: `<A>↔<B>:lech <diff>` cho cặp `mismatch` / `one_sided`; `<đơn vị>:khong-doi-tuong` khi có dòng nội bộ không gắn đối tượng chi nhánh.
- Cảnh báo, không chặn khoá kỳ: lệch thường do một phía chưa ghi (đi đường) — kế toán trưởng quyết.
- `closeRef: 'PC-013'` (công nợ khớp sổ cái). Đặt ở `ledger.diagnostics.ts`; sổ cổng kiểm `cong-kiem.json` đang thuộc dòng PHASE-044 nên thêm mã ở đợt sau (SC-GATE-2 chỉ cảnh báo).

## 4. Chưa làm ở bước này

- Màn đối soát cặp (Trung tâm kiểm soát, W5): chờ dòng KHO13 + DM16 trả tệp.
- Ghép với `settles` có phiên bản (D048-7): chờ S048-8.
- Tách 136 / 336 theo phía cho chuyển kho (TL-NOIBO Q1, [06 §3](06-INTERNAL-TRANSFER.md)): chính sách, chờ Kế toán trưởng. Hàm đọc mọi khoá nội bộ nên đúng cả trước lẫn sau khi tách.

## 5. Test (`apps/api/test/document-framework-048-s10.test.ts`)

| Ca | Kỳ vọng |
|---|---|
| B2 | A cấp 100.000.000 cho B, B trả 60.000.000 → `matched_open`, `balance` 40.000.000, `counter_balance` −40.000.000, `diff` 0 |
| B2-tất toán | B trả nốt 40.000.000 → `matched_settled` |
| B2-lệch | một phía ghi tay thêm dòng nội bộ → `mismatch`, phép kiểm có mẫu `<A>↔<B>` |
| Đổi tài khoản | phát hành chính sách đổi tài khoản `internal_receivable` giữa kỳ → số dư vẫn đủ (đọc cả hai tài khoản) |
