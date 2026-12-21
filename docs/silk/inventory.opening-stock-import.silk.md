---
silk: bizcity_silk_thread@1
id: inventory.opening-stock-import
title: Nhập tồn khởi đầu từ tệp tồn bán lẻ một lần, giữ mã nguồn
intent: Đơn vị mới chuyển từ phần mềm bán hàng khác đưa một tệp tồn (nhóm, mã, mã vạch, tên, giá bán, giá vốn, tồn) vào sổ trong một lần: tạo cây nhóm, mặt hàng, giá bán, phiếu cân tồn và giá vốn đầu kỳ, không cấp lại mã
keywords: [nhập tồn, tồn đầu kỳ, dữ liệu khởi đầu, mã nguồn, opening stock, import, cân tồn, giá vốn đầu kỳ, KiotViet]
version: 0.3.0
language: vi
repo: hoanganh8389/bizcity-open-ketoan
commit: d5c558c147cf3011ffd82014852075e60052f5fe
updated: 2026-12-21
origin: native
spec: proposed
implementation: implemented
verification: reported
acceptance: not-recorded
sharing: repo
related: [catalog.item-identity, catalog.combo-identity]
contributors: [gh:H-Joyy]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Nhập tồn khởi đầu từ tệp tồn bán lẻ một lần, giữ mã nguồn

## Ý định

Đơn vị mới chuyển từ phần mềm bán hàng khác đưa một tệp tồn (nhóm, mã, mã vạch, tên, giá bán, giá vốn, tồn) vào sổ trong một lần: tạo cây nhóm, mặt hàng, giá bán, phiếu cân tồn và giá vốn đầu kỳ, không cấp lại mã

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Giữ nguyên mã nguồn khi đơn vị chọn bizcity.item.code_rule = free; mặc định segmented giữ luật mã 9 số; màn nhập không tự bật | `docs/dac-ta-nghiep-vu/khong-gian-lam-viec/nt-kho-018-thiet-ke.md` |
| R02 | Cột Loại hàng thành nhóm cấp 1, Nhóm hàng thành nhóm cấp 2 trong cây DM11; không ghi Loại hàng DM20 | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |
| R03 | ĐVT, kho, ngày cân tồn, bảng giá do người nhập chọn trên màn; không đoán ngày từ tên tệp; chưa chọn ĐVT thì không ghi | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |
| R04 | Tồn âm ghi 0 kèm cảnh báo kiểm kê; giá vốn 0 thì để trống giá vốn đầu kỳ (không ghi 0) và cảnh báo; nhóm dòng giả Chạy Pot bỏ | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |
| R05 | Hàng trùng tên lon / thùng gộp thành một mặt hàng nhiều ĐVT, tỉ lệ gợi ý từ giá bán và người nhập xác nhận; tồn, giá vốn quy về ĐVT nhỏ nhất | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |
| R06 | Vật tư tiêu hao và hàng ghi là tài sản dưới ngưỡng TSCĐ vào nhóm cố định CCDC / vật tư và kho vật tư, không tính vào tổng hàng hoá | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |
| R07 | Ghi qua action có sẵn: core.catalog.import → cân tồn postDocumentIn (mỗi kho một phiếu điều chỉnh) → giá vốn đầu kỳ tháng kế tiếp; nhập lại cả tệp không sinh thêm mặt hàng hay chênh lệch; module không ghi bảng nhân, không viết tài khoản | `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md` |

## Màn và mockup

- Màn TI17 Nhập tồn khởi đầu: module nhap-ton-khoi-dau (modules/nhap-ton-khoi-dau/web/screens/NhapTonPage.tsx), logic thuần ở web/lib/nhap-ton.ts. Đã có mã: đọc tệp 8 cột, ngày / kho / bảng giá / ĐVT, quyết cặp trùng tên, ghi nhóm → mặt hàng → cân tồn, nút giá vốn đầu kỳ.
- Quy tắc mã theo đơn vị (R01): apps/api/src/modules/catalog/sku-rule.ts (codeRuleOf), GET /api/v1/catalog/code-rule, form mặt hàng.
- Test: modules/nhap-ton-khoi-dau/test/nhap-ton.test.ts (R02–R06), apps/api/test/nt-kho-018-quy-tac-ma.test.ts (R01), apps/api/test/nt-kho-018-nhap-ton-khoi-dau.test.ts (R07).

## Quyết định

- Q1 (21/12/2026): hàng ghi là tài sản có giá vốn dưới ngưỡng TSCĐ 30 triệu vào CCDC; người nhập đổi được từng dòng.
- Q2 (21/12/2026): tỉ lệ quy đổi lon / thùng bắt buộc người nhập xác nhận; chưa xác nhận thì không gộp.
- Q3 (21/12/2026): giá vốn lẻ giữ 2 chữ số thập phân.
- Q-MA-1 (21/12/2026): bịt lỗ hổng mã tiền tố trong cùng PR mã.
- Q-MA-2 (21/12/2026): khoá bizcity.item.code_rule nhận segmented | free, mặc định segmented.

## Chưa quyết

- Không còn câu nghiệp vụ mở.

## Mâu thuẫn chưa giải

- Luật mã 9 số và nhóm cấp 3 đang áp cho mọi đơn vị: Võ Hoàng báo hướng chế độ mã free đã được duyệt; bản thiết kế chờ chủ dự án nâng thành ADR.

## Ghi công

- gh:H-Joyy

## Nguồn

- `docs/dac-ta-nghiep-vu/khong-gian-lam-viec/nt-kho-018-thiet-ke.md`
- `docs/nghiem-thu/kho/NT-KHO-018-nhap-ton-khoi-dau-tep-8-cot.md`
