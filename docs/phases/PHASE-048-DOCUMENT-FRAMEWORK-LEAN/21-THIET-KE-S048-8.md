<!-- [2026-12-19 10:50 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-8: khảo sát nơi ghi phiên bản phiếu ở khuôn nạp, đề xuất D048-10 (chờ chủ dự án) -->
# 21 · S048-8 — Sự việc kế toán chỉ đúng phiên bản phiếu

<!-- [2026-12-19 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chủ dự án chốt D048-10 = A -->
**Trạng thái:** D048-10 **chốt phương án A** (chủ dự án, 2026-12-19). Đề xuất đã gửi open-silk [#843](https://github.com/hoanganh8389/open-silk/issues/843); mã chờ bản gói lõi có trường này. D048-7 đã chốt *có* ghi phiên bản; tài liệu này chốt *ghi ở đâu*.

## 1. Cần gì

Mỗi sự việc (`accounting_events`) cần trả lời được: lập từ phiếu nào, ở phiên bản nào của phiếu. Hiện liên kết vai `ledger` nối phiếu với sự việc nhưng không mang phiên bản; phiên bản sự việc và phiên bản phiếu là hai dãy số khác nhau.

## 2. Hiện trạng

| Điểm | Thực tế |
|---|---|
| Khuôn nạp | nằm ở gói lõi `@bizcity/contracts` (0.9.7), repo này không sửa được. Trường lạ ở đầu chứng từ bị bỏ khi đọc khuôn, riêng `payroll` báo lỗi |
| `sourceRef { type, id, label?, url? }` | **đã có** trong khuôn. Bán hàng, POS, xuất điều chỉnh, kiểm kê đang gửi (`phieu-ban.doc`, `pos.order` …); Mua hàng, chuyển kho cũng đã gửi (`purchase_document`, `stock_transfer`) <!-- [2026-12-20 08:44 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — sửa hiện trạng: khảo sát trước ghi nhầm --> |
| `type` + `id` | với các nơi trên, ghép lại đúng dạng `<phân hệ>.<loại>:<id>` của `docRef`; riêng xuất điều chỉnh gửi `export_adjust`, kiểm kê gửi `stock_count`, không phải `docRef` |
| Suy từ CSDL lúc ghi sự việc | không chắc: phiếu có thể lên phiên bản **sau** khi nộp sự việc trong cùng giao dịch, ghim sẽ lệch một bản |

## 3. Phương án

| | Cách làm | Được | Mất |
|---|---|---|---|
| **A (chốt)** | Thêm `sourceRef.version` (số nguyên ≥ 1, tuỳ chọn) ở gói lõi; nơi nộp tự điền | dùng lại trường có sẵn, nguồn cũ không đổi, nơi lập phiếu là nơi biết đúng phiên bản | phải ra bản mới của open-silk rồi nâng gói ở đây |
| B | Trường mới `source { docRef, docVersion }` như chữ D048-7 | tên rõ hơn | hai trường cùng nghĩa với `sourceRef`; cũng phải ra bản lõi |
| C | Ghi vào `extra` (khuôn cho phép dữ liệu tự do) | làm được ngay, không chờ lõi | không có kiểm kiểu, hợp đồng không bảo đảm; sau này phải chuyển |

Theo A, D048-7 đọc lại là: `source{docRef, docVersion}` = `sourceRef{type, id, version}`.

## 4. Các bước

1. Đề xuất ở open-silk (#843): `sourceRef.version` tuỳ chọn trong `baseDocument` và `payroll`.
2. Nâng `@bizcity/contracts`; sửa `BIZCITY-LEDGER-INTAKE-v1` (md + schema).
3. Nơi nộp điền `version`, từng phân hệ một PR: phiếu bán → Mua hàng → chuyển kho. Xuất điều chỉnh, kiểm kê giữ `type` cũ: báo cáo đang đọc trường này.
4. ~~Phép kiểm cảnh báo: sự việc đã ghi sổ có `sourceRef.version` nhỏ hơn phiên bản hiện hành của phiếu.~~ **Bỏ** <!-- [2026-12-20 08:44 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-8: bỏ phép kiểm cảnh báo -->: phiếu lưu kết quả ghi sổ (trạng thái duyệt, bản chốt chính sách, lần nhận) sau khi nộp sự việc trong cùng giao dịch, nên lên bản mới ngay — phép kiểm sẽ báo gần như mọi phiếu.

Phiên bản chỉ để truy vết; không dùng để định khoản, không chặn ghi sổ.

`version` là số bản ở `business_documents` **tại lúc dựng sự việc**: ảnh chụp bản đó (`document_versions`) là nội dung sinh ra bút toán. Bút toán phiếu kế toán phụ của Mua hàng (khuôn phiếu, không phải khuôn nạp) chưa mang số bản. <!-- [2026-12-20 08:44 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-8: nghĩa của version -->

## 5. Ngoài phạm vi

- Điền ngược phiên bản cho sự việc cũ.
- T07 (phân loại đơn vị nội bộ ở cửa nạp): thuộc S048-18, không cần trường này.
