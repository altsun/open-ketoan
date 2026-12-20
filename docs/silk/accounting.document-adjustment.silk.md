---
silk: bizcity_silk_thread@1
id: accounting.document-adjustment
title: Điều chỉnh và huỷ chứng từ đã ghi sổ (DIEUCHINH)
intent: Chứng từ đã ghi sổ không bỏ ghi sổ, không sửa tại chỗ, không xoá: muốn sửa thì lập phiếu điều chỉnh số mới tham chiếu phiếu trước và phiếu gốc, ghi sổ thì đảo phiếu trước; muốn bỏ thì Huỷ (đảo bút toán rồi khoá).
keywords: [điều chỉnh chứng từ, lập điều chỉnh, phiếu điều chỉnh, đã được điều chỉnh, huỷ chứng từ, đảo bút toán, bỏ ghi sổ, hoá đơn thay thế, lịch sử điều chỉnh, DIEUCHINH, document adjustment, reversal]
version: 0.1.0
language: vi
repo: hoanganh8389/open-ketoan
commit: d1f40e738757ced33116383efb16f7caea370836
updated: 2026-12-19
origin: retrospective
spec: proposed
implementation: partial
verification: none
acceptance: not-recorded
sharing: repo
related: [accounting.posting-traceability]
contributors: [gh:Thuy2k]
---

<!-- sinh bằng silk.mjs new; trạng thái để mức thấp nhất, nâng khi có bằng chứng -->

# Silk — Điều chỉnh và huỷ chứng từ đã ghi sổ (DIEUCHINH)

## Ý định

Chứng từ đã ghi sổ không bỏ ghi sổ, không sửa tại chỗ, không xoá: muốn sửa thì lập phiếu điều chỉnh số mới tham chiếu phiếu trước và phiếu gốc, ghi sổ thì đảo phiếu trước; muốn bỏ thì Huỷ (đảo bút toán rồi khoá).

## Quy tắc hiện hành

| ID | Quy tắc | Nguồn |
|---|---|---|
| R01 | Chứng từ đã ghi sổ không bỏ ghi sổ được (trừ đơn đặt hàng), không xoá được kể cả nháp — dùng Lập điều chỉnh hoặc Huỷ; áp cho chứng từ mua hàng, phiếu kho, phiếu thu / chi / báo có / báo nợ / phiếu kế toán | `apps/api/src/phan-he/mua-hang/service.ts#unapproveIn` |
| R02 | Lập điều chỉnh là chứng từ mới, số kế tiếp, cùng loại, tham chiếu phiếu trước và phiếu gốc của chuỗi kèm lý do; chỉ phiếu đã ghi sổ chưa bị điều chỉnh mới điều chỉnh được, mỗi lúc một phiếu điều chỉnh mở | `apps/api/src/phan-he/mua-hang/service.ts#banSaoDieuChinh` |
| R03 | Phiếu điều chỉnh còn nháp thì phiếu trước vẫn ghi sổ (Đang điều chỉnh); ghi sổ phiếu điều chỉnh thì đảo phiếu trước trong cùng giao dịch (bút toán âm, gỡ tồn, gỡ đối trừ) và phiếu trước thành Đã được điều chỉnh; phiếu trả tiền chuyển sang phiếu mới để đối trừ lại | `apps/api/src/phan-he/mua-hang/service.ts#apDieuChinh` |
| R04 | Huỷ phiếu đã ghi sổ = đảo bút toán rồi khoá, lưu người, lúc, lý do; từ chối khi còn phiếu điều chỉnh nháp, khi còn chứng từ khác đã ghi sổ dựa trên phiếu (trừ phiếu trả tiền), hoặc khi đã có thẻ tài sản ghi tăng từ phiếu; phiếu nhập kho có sẵn (nhập trước, mua sau) không huỷ mà trả về giá tạm tính | `apps/api/src/phan-he/mua-hang/dieu-chinh.ts#daoChungTuKeToan` |
| R05 | Hoá đơn thay thế / điều chỉnh, hoặc gắn hoá đơn nhận sau trên phiếu nhập đã ghi sổ thì lập phiếu điều chỉnh thay vì bỏ ghi sổ; phiếu đã có điều chỉnh thì làm trên phiếu điều chỉnh đó | `apps/api/src/phan-he/mua-hang/hoa-don-thay-the.ts#xuLyThayThe` |
| R06 | Không tính trùng trong chuỗi điều chỉnh: phiếu điều chỉnh chưa ghi sổ không tính vào số đã nhận của đơn đặt hàng | `modules/mua-hang/domain/src/dat-hang.ts#conHieuLuc` |
| R07 | Phiếu nhập kho đã có chứng từ mua hàng thì điều chỉnh từ chứng từ mua hàng, không từ Kho; trước khi ghi sổ điều chỉnh hoặc huỷ phiếu kho, báo nếu tồn âm (nhắc, không chặn) | `apps/api/src/phan-he/kho/phieu-kho.ts#dieuChinhCua` |
| R08 | Lịch sử điều chỉnh chỉ đọc: phiếu gốc và mọi phiếu điều chỉnh theo thứ tự lập, kèm trạng thái, lý do, người, lúc, hoá đơn từng bản | `apps/api/src/phan-he/mua-hang/dieu-chinh.ts#lichSuDieuChinh` |

## Mâu thuẫn chưa giải

<!-- [2026-12-19 03:22 PM Johnny Chu - Chu Hoàng Anh] SCG-7 — (open-silk PHASE-009 UIU-05c) tài liệu còn tả luồng Bỏ ghi sổ đã bị chặn -->
- `docs/huong-dan/mua-hang-chung-tu.md` (mục Ghi sổ / Bỏ ghi sổ) và `docs/huong-dan/mua-hang-hoa-don-thay-the.md` (bước 3) còn tả Bỏ ghi sổ; mã đã chặn và chuyển sang Lập điều chỉnh / Huỷ.
- `docs/kiem-thu/mua-hang-ghi-so-bo-ghi-so.md` mục A còn kiểm luồng Bỏ ghi sổ.

## Ghi công

- gh:Thuy2k — làm ra luật trong hoanganh8389/open-ketoan#1955@183e9048d5f94b0ad04820bb4088862f2e3def99, hoanganh8389/open-ketoan#1969@c6a65a69d20a0d70ff369389b2753ee482327fe7

## Lịch sử

- 2026-12-19: hồi cứu (origin retrospective) từ hoanganh8389/open-ketoan#1955@183e9048d5f94b0ad04820bb4088862f2e3def99, hoanganh8389/open-ketoan#1969@c6a65a69d20a0d70ff369389b2753ee482327fe7; không tính là bằng chứng native (UIU-05b).

## Kiểm chứng

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `apps/api/test/vong-doi-phieu-tien.test.ts` | nháp → sửa nháp → ghi sổ → (không bỏ ghi sổ) Lập điều chỉnh 2 lần → Huỷ phiếu cuối; sổ chỉ tính phiếu cuối; xoá nháp |
| R01 | negative | `apps/api/test/mua-hang-dieu-chinh.test.ts` | Bỏ ghi bị chặn; Lập điều chỉnh: phiếu mới nháp, sổ bản cũ còn nguyên tới khi ghi sổ phiếu mới; ghi sổ → bản cũ đảo về 0, phiếu mới = 12 lon |
| R01 | negative | `apps/api/test/phieu-kho.test.ts` | Ghi = chờ duyệt (tồn, sổ chưa đổi), sửa khi chờ, chỉ người có quyền duyệt mới duyệt; Duyệt: tồn tăng, Nợ 156 / Có TK của lý do; đã ghi sổ: Lập điều chỉnh 2 lần (tồn chỉ phiếu cuối), Huỷ = đảo; huỷ phiếu chờ |
| R02 | positive | `apps/api/test/dieu-chinh-phieu-mua.test.ts` | ghi sổ 5 thùng → Bỏ ghi bị chặn → Lập điều chỉnh 6 thùng (ngày mới) → điều chỉnh lần 2 thành 7 thùng: phiếu cũ đảo hết, chỉ phiếu cuối tính tồn / công nợ / sổ cái |
| R03 | positive | `apps/api/test/mua-hang-dieu-chinh.test.ts` | Bỏ ghi bị chặn; Lập điều chỉnh: phiếu mới nháp, sổ bản cũ còn nguyên tới khi ghi sổ phiếu mới; ghi sổ → bản cũ đảo về 0, phiếu mới = 12 lon |
| R04 | positive | `apps/api/test/mua-hang-dieu-chinh.test.ts` | nhập nhầm: Huỷ phiếu đã ghi sổ (đảo bút toán), sổ không còn gì |
| R04 | positive | `apps/api/test/phieu-kho.test.ts` | phiếu nhập chờ chứng từ (có NCC, giá tạm tính) → chứng từ mua lấy từ phiếu nhập: tồn không đổi, giá kho = giá mua, 33888 về 0, phải trả đủ thuế; huỷ chứng từ mua trả giá tạm tính |
| R04 | negative | `apps/api/test/cho-ghi-tang-2411.test.ts` | thẻ đã ghi tăng không sửa nguyên giá; phiếu mua có thẻ không Huỷ / không ghi sổ điều chỉnh được; xoá thẻ thì đảo bút toán, dòng quay lại |
| R05 | positive | `apps/api/test/hoa-don-thay-the-xu-ly.test.ts` | Xử lý: lập phiếu điều chỉnh (số mới, nháp) thay hoá đơn, ngày hạch toán giữ, gợi ý lệch SL; sửa + ghi sổ → phiếu cũ đảo, tồn chỉ còn phiếu mới |
| R05 | negative | `apps/api/test/hoa-don-thay-the-xu-ly.test.ts` | HĐ điều chỉnh cho HĐ thay thế: chọn nhầm phiếu cũ bị chỉ sang phiếu cuối; vào phiếu cuối → phiếu điều chỉnh mới (adjusts), giữ HĐ 201 |

## Nguồn

- `apps/api/src/phan-he/mua-hang/service.ts`
- `apps/api/src/phan-he/mua-hang/dieu-chinh.ts`
- `apps/api/src/phan-he/mua-hang/hoa-don-thay-the.ts`
- `modules/mua-hang/domain/src/dat-hang.ts`
- `apps/api/src/phan-he/kho/phieu-kho.ts`
