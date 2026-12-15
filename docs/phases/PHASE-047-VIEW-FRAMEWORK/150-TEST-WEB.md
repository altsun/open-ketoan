# PHASE-047 · 150 — Chạy test web và cách đo ảnh / a11y (S047-6)
<!-- [2026-12-15 02:01 PM Võ Hoàng] PHASE-047 — S047-6: lượt chạy test web, đề xuất đo ảnh / a11y; đưa vào CI là bước chốt riêng (đóng góp) -->

## 1. Hiện trạng (đo trên `main` 2026-12-15)

- `apps/web` có 13 tệp `*.test.ts(x)` nhưng **không có script `test`**. Gốc `npm test` chỉ chạy `@ketoan/api`; CI (`.github/workflows/ci.yml`) cũng vậy. Test web chỉ chạy khi ai đó gõ tay `npx vitest run src`.
- Không có `jsdom`, `happy-dom`, `playwright`, `axe-core` trong `node_modules`. Test giao diện hiện có vẽ tĩnh bằng `renderToStaticMarkup` (`ui-loi.test.tsx`, `khung.test.tsx`, `ReportPanel.test.tsx`), đủ cho cấu trúc và thuộc tính ARIA, không đủ cho tương tác và hình.
- Một rào đang đỏ sẵn: `o-ngay-goc.test.ts` bắt 4 ô ngày gốc ở `modules/nhan-su/web` (dòng PHASE-044 đang làm, nhánh của họ còn thêm ô mới).

## 2. Làm ở S047-6 (PR code vào `dev`)

1. `apps/web/package.json`: script `test` = `vitest run src --testTimeout=30000`. Gốc thêm `test:web` gọi script đó. `npm test` gốc **không đổi**.
2. `o-ngay-goc.test.ts`: miễn `modules/nhan-su/` như rào khuôn S047-42 (`khung.test.tsx`); PHASE-044 tự theo §3d (`NgayInput` của `@ketoan/ui-kit`) rồi bỏ miễn.
3. Kết quả mong đợi: `npm run test:web` xanh hết.

## 3. Đề xuất đo a11y (chưa làm)

- **Mức 1, không thêm phụ thuộc:** mỗi thành phần khung có một ca vẽ tĩnh kiểm: nút chỉ có biểu tượng phải có `aria-label` hoặc `title`; `role="tab"` có `aria-selected`; ô nhập có nhãn; bảng có `role="grid"` / tiêu đề cột. Cách viết như S047-14 (3 lỗi đã bắt được, xem [30](30-BANG-DIEM.md)).
- **Mức 2:** `axe-core` chạy trên chuỗi HTML vẽ tĩnh. Thêm phụ thuộc dev ⇒ hỏi Nhóm Lõi trước (R-KER-8); lõi web-shell đã có kiểm aria riêng thì dùng lại của lõi.

## 4. Đề xuất đo hồi quy hình (chưa làm)

- Lõi web-shell đã có bộ chụp `test/chup/*` (ngoài lượt chạy). Không dựng bộ chụp thứ hai ở app: đề xuất lõi mở bộ chụp thành công cụ dùng được cho app (một VFER), app khai danh sách màn mẫu (MH11, một báo cáo, một phiếu) để chụp.
- Tới khi có, hồi quy hình đo bằng rào cấu trúc (`khung.test.tsx`: một khuôn, không thanh cũ) — đã chặn được các lệch khuôn hay gặp.

## 5. Đưa test web vào CI (bước chốt riêng)

Thêm bước `npm run test:web` vào `ci.yml` là **phép kiểm mức chặn mới** ⇒ theo [RULE-FLOW §3](../../rules/RULE-FLOW.md) cần chữ chốt ở [RULE-QUALITY-GATE](../../rules/RULE-QUALITY-GATE.md) trước. Điều kiện đề xuất: `test:web` xanh trên `main` một tuần liền; khi đó mở PR tài liệu chốt, rồi PR sửa `ci.yml`.
