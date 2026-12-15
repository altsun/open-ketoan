# 58 — Chính sách mua hàng: danh mục, vòng đời chứng từ, có / ngoài hợp đồng

<!-- [2026-12-15 01:30 PM Nguyễn Văn Thủy] CSMUA — tài liệu thiết kế + kịch bản kiểm thử (đóng góp) -->

## 1. Mục tiêu

- **Danh mục › Mua hàng › Chính sách mua hàng (MH04)**: một danh sách mọi chính sách mua — theo hợp đồng và ngoài hợp đồng — cùng khuôn danh sách chứng từ mua hàng (MH11).
- Chính sách là **chứng từ** (sổ chứng từ `business_documents`, `doc_type = pricing.policy`), **không có sự kiện kinh tế**, không ghi sổ, không bút toán. Tiền chỉ phát sinh khi nhập mua.
- Chính sách **ngoài hợp đồng** khai đầy đủ như trong hợp đồng (chiết khấu, khuyến mại, CKTT, thưởng, giá mua…), áp cả đơn theo hợp đồng nhưng **xếp sau** chính sách của hợp đồng.
- Phiếu nhập: Trợ lý **chỉ cảnh báo, đối chiếu** — nêu phiếu đang hưởng chính sách nào, của hợp đồng hay ngoài hợp đồng.

## 2. Dữ liệu — không thêm bảng

| Thứ | Nơi lưu |
|---|---|
| Chính sách | `purchase_policies` (thêm 3 cột ở migration **0249**: `doc_status` draft / approved, `approved_by`, `approved_at`) |
| Sổ chứng từ | trigger `bizcity_doc_sync_policy` → `bizcity_doc_policy_put` (0249 thay hàm): nháp → `status = draft`; `meta.outsideContract`; liên kết `applies` tới hợp đồng như cũ |
| Các bản nội dung | `document_versions` + `policy_registry` (như cũ); nháp không phát hành bản, bản 1 ghi lúc duyệt |
| Đính kèm | `purchase_attachments` `owner_type = policy` (đã có) |
| Nhật ký thay đổi | JSONL `logEvents`: `policy_created`, `policy_changed`, `policy_approved`, `policy_unapproved`, `policy_stopped`, `policy_resumed`, `policy_deleted` |

## 3. Vòng đời

```
Nháp ──Duyệt──▶ Đã duyệt (Đang áp dụng / Chưa tới / Hết hiệu lực)
  ▲               │  ├─Ngừng áp dụng──▶ Ngừng áp dụng ──Áp dụng lại──┐
  └──Bỏ duyệt─────┘  │  (bản mới áp từ hôm nay; phiếu ngày trước giữ)  │
   (chỉ khi chưa áp)  └◀─────────────────────────────────────────────┘
Nháp ──Xoá nháp──▶ (xoá hẳn)
```

- Lệnh: `POST /api/v1/purchase/policies/:id/lifecycle` `{ action: approve | unapprove | stop | resume, effectiveFrom?, reason? }`; quyền **`mua-hang:chinh-sach-duyet`** (thao tác "Duyệt" của màn MH04).
- Lập qua giao diện: **Ghi nháp** (mặc định) hoặc **Ghi và duyệt**. Lập qua API / nạp dữ liệu không gửi `docStatus` → đã duyệt (giữ tương thích).
- Sửa nháp: không phát hành bản, vẫn nháp. Sửa chính sách đã duyệt: bản mới áp từ ngày chọn (như cũ).
- Bỏ duyệt khi đã áp vào phiếu (vết tính, chương trình trên dòng, phiếu thưởng) → 409, hướng dẫn dùng Ngừng áp dụng.

## 4. Cách áp lên đơn đặt / phiếu nhập

Bộ máy `@bizcity/mua-hang-domain`:

- `contractAppliesDoc(p, hợp đồng của phiếu)`:
  - chính sách của hợp đồng X → chỉ phiếu theo X;
  - chính sách **ngoài hợp đồng** (chiết khấu, KM, CKTT, lô / hạn dùng…) → **mọi** phiếu của NCC, có hay không hợp đồng;
  - **điều khoản hợp đồng** (hạn mức, hạn thanh toán) và **thưởng theo kỳ / chỉ tiêu** → tách bạch như cũ (ngoài hợp đồng chỉ phiếu ngoài hợp đồng).
- `soUuTien`: **thứ tự áp** trước (1 xét đầu tiên; không xếp = sau cùng) → cùng thứ tự thì **hợp đồng trước ngoài hợp đồng** → phạm vi hẹp hơn trước. Áp riêng theo mã cũng: thứ tự → hợp đồng → lợi hơn.
- Nháp không bao giờ áp (`policyApplies` bỏ `docStatus = draft`).
- Điều kiện kích hoạt của chính sách ngoài hợp đồng tính doanh số trên **mọi phiếu của NCC**.
- Giá mua: giữ như cũ — giá hợp đồng trước, không có mới lấy giá ngoài hợp đồng của NCC.

## 5. Giao diện

- **MH04**: thẻ trạng thái có số đếm (Tất cả · Nháp · Đang áp dụng · Chưa tới · Hết hiệu lực · Ngừng áp dụng); ô **Xem theo hợp đồng** xếp cây hợp đồng → chính sách (thụt lùi), nhóm **Ngoài hợp đồng** từng NCC ở trên; cột Mã, Tên, **Hợp đồng** (nhãn "Ngoài HĐ"), NCC, Loại, Nội dung, Chi nhánh áp dụng, Nhãn / mã, Hiệu lực, Thứ tự áp, Trạng thái, Người lập, Người duyệt, Thay đổi gần nhất; chọn nhiều nháp → **Duyệt (N)**; Thêm: mọi loại chính sách ngoài hợp đồng, **Giá mua ngoài hợp đồng của NCC…**, khai trong hợp đồng, MH14.
- **Form chính sách**: nhãn trạng thái ở tiêu đề; dải **Chính sách ngoài hợp đồng** (vàng) hoặc **Thuộc hợp đồng X** (xanh, bấm mở hợp đồng); nút theo trạng thái (Duyệt · Xoá nháp / Bỏ duyệt · Ngừng áp dụng / Áp dụng lại); bỏ ô "Trạng thái Đang áp / Tắt"; **Tệp đính kèm**; các bản; lịch sử.
- **Hợp đồng › Giá và chính sách**: vẫn thấy chính sách của hợp đồng (kể cả nháp).
- **Trợ lý phiếu nhập, thẻ Chính**: dòng **Chính sách** "N theo hợp đồng · M ngoài hợp đồng", danh sách mã; phiếu theo hợp đồng mà hưởng chính sách ngoài hợp đồng → chữ cam nhắc kiểm lại; chính sách nháp của NCC → "chưa duyệt nên chưa áp".
- Báo cáo: MH14 nhãn "Ngoài HĐ" trung tính (không còn coi là bản cũ); MH32 bỏ nháp; MH33 lọc "không hợp đồng" như cũ, trạng thái Nháp; MH39 chỉ chính sách đang áp.

## 6. Kịch bản kiểm thử (tester)

Chuẩn bị: NCC **A** có hợp đồng **HĐ-A** đang hiệu lực; mặt hàng X giá 1.000.000.

| # | Bước | Kết quả đúng |
|---|---|---|
| 1 | MH04 › Thêm › *Chiết khấu thương mại trên đơn (ngoài hợp đồng)*, NCC A, 5% › **Ghi nháp** | Dòng mới ở nhóm "Ngoài hợp đồng" của A, trạng thái **Nháp**; thẻ Nháp +1 |
| 2 | Lập đơn đặt NCC A, không hợp đồng, X × 100 | **Không** chiết khấu (nháp chưa áp) |
| 3 | Mở chính sách bước 1 › **Duyệt** | Trạng thái Đang áp dụng; nhật ký "Duyệt chính sách" |
| 4 | Lập lại đơn bước 2 | CK 5% = 5.000.000 |
| 5 | Đơn đặt NCC A **chọn HĐ-A** | Vẫn CK 5% (ngoài hợp đồng áp cả đơn theo hợp đồng) |
| 6 | Trong HĐ-A › Giá và chính sách: thêm CK 3% trên đơn, Duyệt | Đơn theo HĐ-A: **CK 3%** (cùng thứ tự áp → hợp đồng thắng); đơn không hợp đồng vẫn 5% |
| 7 | Sửa chính sách ngoài hợp đồng: Thứ tự áp = 1 | Đơn theo HĐ-A: CK 5% (thứ tự 1 xét trước) |
| 8 | Sửa chính sách hợp đồng: Thứ tự áp = 1 | Đơn theo HĐ-A: CK 3% (cùng thứ tự → hợp đồng thắng) |
| 9 | Thêm CKTT 1% ngoài hợp đồng (Ghi và duyệt); lập phiếu nhập theo HĐ-A | Trợ lý › Chính: "1 theo hợp đồng · 1 ngoài hợp đồng", dòng cam "Phiếu theo hợp đồng … đang hưởng 1 chính sách ngoài hợp đồng" |
| 10 | Thêm một chính sách ngoài hợp đồng nữa, để Nháp | Trợ lý: "1 chính sách nháp của NCC chưa duyệt nên chưa áp: …" |
| 11 | Ghi phiếu bước 9; mở chính sách ngoài hợp đồng › **Bỏ duyệt** | Báo không bỏ duyệt được (đã áp vào phiếu), gợi ý Ngừng áp dụng |
| 12 | **Ngừng áp dụng** | Trạng thái Ngừng áp dụng; phiếu mới ngày hôm nay không áp; phiếu đã ghi giữ nguyên |
| 13 | **Áp dụng lại** | Đang áp dụng; phiếu mới áp lại |
| 14 | Nháp chưa dùng › **Xoá nháp** | Mất khỏi danh sách; nhật ký "Xoá chính sách" |
| 15 | Đính kèm tệp PDF thông báo chương trình vào chính sách | Tệp hiện trong form; tải lại vẫn còn |
| 16 | Thưởng doanh số tháng ngoài hợp đồng của A; nhập phiếu theo HĐ-A | Doanh số phiếu theo HĐ-A **không** tính vào thưởng ngoài hợp đồng (thưởng tách bạch theo hợp đồng) |
| 17 | MH04 bỏ tích **Xem theo hợp đồng** / lọc "Ngoài hợp đồng" / thẻ "Nháp" | Danh sách phẳng / chỉ ngoài hợp đồng / chỉ nháp; số đếm thẻ khớp |
| 18 | Chọn 3 nháp › **Duyệt (3)** | Cả 3 thành Đang áp dụng |
| 19 | Người không có quyền `mua-hang:chinh-sach-duyet` | Không thấy Duyệt / Bỏ duyệt / Ngừng; vẫn Ghi nháp được |
| 20 | Sổ chứng từ (HT18) tìm mã chính sách | Nháp hiện trạng thái nháp; đã duyệt hiện đã duyệt; thuộc hợp đồng thì là con "Áp dụng" của hợp đồng |

Kiểm thử tự động: `apps/api/test/chinh-sach-ngoai-hop-dong.test.ts` (vòng đời, ưu tiên hợp đồng / ngoài hợp đồng, nháp trong hợp đồng, thưởng tách bạch), `apps/web/src/phan-he/mua-hang/chinh-sach/trang-thai.test.ts`.
