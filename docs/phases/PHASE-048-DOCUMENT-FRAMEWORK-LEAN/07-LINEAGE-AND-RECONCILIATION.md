# PHASE-048 · 07 — Truy vết và đối soát
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — đường truy vết hai chiều, hàm đối soát, loại trừ -->

## 1. Đường truy vết (đã có, nối thêm ở cấp dòng)

```text
business_documents ──document_links(ledger)──▶ ledger.event:<docKey> = accounting_events
       │                                             ├─▶ inventory_movements (event_id, line_key*) ─▶ inventory_lot_moves
 document_versions                                    └─▶ ledger_entries (event_id, event_version) ─▶ ledger_lines (source_line_key)
       │
 bizcity_doc_lines(ref)* ── document_item_id = ref#lineKey
```

`*` là phần thêm ở W1.

- **Ngược:** từ `ledger_lines` đi theo `entry_id` → `event_id` → `doc_key` → `document_links` (`to_ref = ledger.event:<docKey>`) → `business_documents`. Đường đọc đã có: `documentHistory()` (PHASE-029).
- **Kho và sổ là hai nhánh song song** từ cùng một sự việc. Không nhánh nào sinh ra nhánh kia.

## 2. Hàm đối soát (W1)

`bizcity_transfer_reconciliation(tenant, from, to)`: khuôn ở [03 §5](03-DATABASE-DESIGN.md).

<!-- [2026-12-18 09:29 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — giá trị theo nhóm từ dòng kho; giá trị theo giá vốn tháng đối chiếu ở cấp tháng × mã hàng -->
**Quy tắc ghép:** cộng theo nhóm trước, rồi mới ghép. Lượng và giá trị (khi dòng kho đã có `amount`) đọc từ sổ kho; giá trị hàng chuyển theo giá vốn tháng nằm ở phiếu giá vốn, gộp theo mã hàng, nên đối chiếu ở cấp tháng × mã hàng, không theo từng phiếu ([03 §5](03-DATABASE-DESIGN.md)). Không nối trực tiếp dòng kho × dòng sổ, không dùng `DISTINCT` trên số tiền.

Bốn view nội bộ của v1.0 ánh xạ như sau:

| View v1.0 | Ở PHASE-048 |
|---|---|
| `v_internal_documents` | `business_documents` lọc theo `meta.scope` (W3) |
| `v_internal_transfers` | `bizcity_transfer_reconciliation` (W1) |
| `v_internal_ledger` | hàm cặp đơn vị hạch toán (W2) |
| `v_internal_reconciliation` | ghép hai hàm trên ở tầng API (W2) |

Dùng hàm có tham số thay view không giới hạn, để không quét cả kỳ ([02 §3.9](02-LEAN-ARCHITECTURE-REVIEW.md)).

## 3. Thiếu dữ liệu

- Một site chưa gửi thì kết quả ghi **"chưa đủ dữ liệu"**, không coi số dư bên kia bằng 0.
- Trong một site, đầu nhận chưa có thì `qty_in = 0` và `pending_qty > 0`. Đó là "đang đi đường", không phải lệch.

## 4. Loại trừ BCTC (phase sau)

- Đợt tổng hợp là chứng từ `consolidation.run`, có phiên bản.
- Dòng loại trừ ở bảng riêng, tham chiếu `ledger_line_id`. Đạt Lean Gate ([02 §6](02-LEAN-ARCHITECTURE-REVIEW.md)).
- Không ghi vào sổ gốc, không gắn cờ lên bút toán.
