# PHASE-048 · 12 — Nghiệm thu T01–T15
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — ánh xạ T01..T15 của Document Framework v1.0 sang đợt và test -->

| ID | Ca (v1.0 §8) | Cách đáp ứng | Đợt | Test |
|---|---|---|---|---|
| T01 | Hai bản cài trùng mã site, số phiếu | Hai bản cài = hai database (ADR-0036); trong một sổ `doc_key` duy nhất | có sẵn | `idempotency` |
| T02 | Hai tenant cùng đơn vị hạch toán | Không suy từ tenant (ADR-0039); một sổ = một tenant | có sẵn (nguyên tắc) | — |
| T03 | Chưa xác định quan hệ pháp nhân | giá vốn tháng không định khoản, khoá kỳ chặn (D048-9) <!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — theo D048-8 / D048-9 --> | W3c | ✅ test W3-1 / W3-2 <!-- [2026-12-19 04:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |
| T04 | Giao 100, nhận 60 + 38, biên bản 2 | nhận nhiều lần, biên bản | W4a, W4b | 🟡 phần nhận nhiều lần ✅ (W4a); biên bản ở W4b <!-- [2026-12-19 04:10 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W4a --> |
| T05 | Gửi lại cùng sự kiện | `doc_key` + băm nội dung (PHASE-029 §7.3) | có sẵn + ca A5 | W1 |
| T06 | Đảo lần nhận 38 | bỏ nhận lần cuối, sự việc lần đó bị huỷ; đối soát cộng phần còn hiệu lực | W4a | ✅ |
| T07 | Hai người cùng nhận phần cuối | khoá dòng phiếu ([05 §3](05-DOCUMENT-ITEM-CONTINUITY.md)) | W4a | ✅ một yêu cầu 200, một 409 |
| T08 | Phiếu gộp nhiều nguồn, nhiều lô | `inventory_lot_moves`; `originalLineRef` cấp dòng | sau đề xuất lõi | ☐ |
| T09 | Đổi SKU, thứ tự dòng, cha tổ chức | `item_id`; `line_key` (W1); `org_link_versions` | W1 (phần dòng) | W1 |
| T10 | Thu ngân mở link / xuất file | quyền đọc từng nút ([08](08-AUTHORIZATION-AND-TENANCY.md)) | W5 | ☐ |
| T11 | Nội bộ 100, trả 60 | ca B | có sẵn (B1) / W2 (B2) | `cash-internal` |
| T12 | Hai lần tổng hợp cùng kỳ | đợt tổng hợp có phiên bản | phase sau | ☐ |
| T13 | POS gửi chậm qua ngày khoá kỳ | `PERIOD_LOCKED`; vào `intake_inbox`; "chưa đủ dữ liệu" | có sẵn (phần khoá) | — |
| T14 | Giao dịch hỗn hợp ngoài + nội bộ | phân loại theo dòng / sự việc | W3 | ☐ |
| T15 | Truy xuôi / ngược nhiều cấp | hành trình 8 tầng, 2000 nút (có sẵn); `returns` (W1) | W1 (phần `returns`) | W1 |
