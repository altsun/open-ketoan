<!-- [2026-12-19 08:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt S048-9: ghim phiên bản đích cho liên kết settles / adjusts (D048-7) -->
# 20 · S048-9 — Ghim phiên bản đích cho liên kết `settles` / `adjusts`

**Căn cứ:** D048-7 (đã chốt 18/12/2026, [02 §D048-7](02-LEAN-ARCHITECTURE-REVIEW.md)): `to_version` **chỉ** cho vai `settles` và `adjusts` — hai vai phụ thuộc nội dung đích; không thêm phiên bản cho mọi liên kết. [03](03-DATABASE-DESIGN.md) ghi cột này "chưa có nơi ghi". Tài liệu này chốt nơi ghi, không chờ S048-8 (`source{docRef, docVersion}` ở khuôn nạp, thuộc PHASE-044).

## 1. Vấn đề

Phiếu thu / chi đối trừ một chứng từ (`settles`), hoặc chứng từ điều chỉnh một chứng từ khác (`adjusts`), là quyết định trên **nội dung tại lúc đó** của chứng từ đích. Đích có thể ra phiên bản mới sau đó (sửa hoá đơn, lập lại phiếu). Hiện `document_links` không ghi phiên bản → không biết khoản thanh toán đã đối trừ theo bản nào, không phát hiện được "đã trả theo bản cũ, chứng từ đã đổi".

## 2. Quyết định

| | Chốt |
|---|---|
| Cột | `document_links.to_version integer NULL`; ràng buộc: khác NULL **chỉ** khi `role IN ('settles', 'adjusts')`, và > 0 |
| Nơi ghi | **một chỗ**: hàm `bizcity_doc_link` (mọi nơi ghi liên kết — trigger đối trừ 0212, hợp đồng 0164 / 0188, hoá đơn NCC 0179, phân hệ kho / mua hàng — đều đi qua hàm này). Không sửa nơi gọi, không chạm `phan-he/` |
| Giá trị | phiên bản **hiện hành của đích tại lúc ghi liên kết**: đích `ledger.event:<doc_key>` → `max(accounting_events.version)` của `doc_key` đó; đích khác → `business_documents.version` theo `doc_ref`. Không tra được → NULL (không đoán) |
| Liên kết đã có | `ON CONFLICT DO NOTHING` giữ nguyên: liên kết đầu tiên giữ phiên bản đã ghim, **không ghi đè** |
| Dữ liệu cũ | để NULL — không suy ngược phiên bản đã dùng lúc ghi trong quá khứ |
| Phép kiểm | `DOC_LINK_VERSION_STALE` (L3, **cảnh báo**, PC-013): liên kết `settles` / `adjusts` có `to_version` nhỏ hơn phiên bản hiện hành của đích. Mẫu `<from_ref>→<to_ref>:v<ghim>/v<hiện>`. Không chặn khoá kỳ (chứng từ đổi sau thanh toán có thể hợp lệ — vd điều chỉnh tăng có phiếu thu bổ sung riêng) |

## 3. Ngoài phạm vi

- `source{docRef, docVersion}` trong payload sự việc (S048-8) — chờ PHASE-044.
- Màn hiển thị phiên bản đã ghim (W5, S048-14).
- Đối chiếu số tiền giữa bản ghim và bản hiện hành.

## 4. Nghiệm thu (test `document-framework-048-s9`)

1. Đối trừ công nợ (thu tiền cho hoá đơn bán) → liên kết `settles` tới `ledger.event:<doc_key>` có `to_version` = phiên bản sự việc lúc đối trừ.
2. Gửi lại hoá đơn đó ở phiên bản mới → liên kết giữ phiên bản cũ; `DOC_LINK_VERSION_STALE` báo đúng một mẫu.
3. Liên kết vai khác (`source`, `uses` …) không mang `to_version`; ghi tay `to_version` cho vai khác bị CSDL chặn.
4. Liên kết cũ (NULL) không bị báo.

## 5. Quay lui

Migration chỉ thêm cột NULL + ràng buộc + thay thân `bizcity_doc_link` (giữ chữ ký). Gỡ khi chưa phát hành: khôi phục thân hàm của 0212, bỏ ràng buộc và cột.
