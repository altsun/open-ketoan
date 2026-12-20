<!-- [2026-12-20 09:24 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thiết kế S048-23: đối soát bill QR chờ tiền về -->
# 27 · Đối soát bill QR đang chờ tiền về (S048-23)

Nối tiếp [26 §3](26-THIET-KE-S048-21.md): bill QR / thẻ treo ở tiền đang chuyển; khi ngân hàng báo có, người giữ tài khoản chọn các bill của lần tiền về và lập một phiếu chuyển tiền trong chi nhánh.

## 1. Phạm vi

Làm: danh sách bill còn chờ; chọn nhiều bill cho một lần tiền về; sinh phiếu chuyển tiền; giữ liên kết phiếu ↔ bill; bỏ phiếu thì bill về danh sách chờ.

Không làm: nhập / đọc sao kê ngân hàng (hệ thống chưa có dữ liệu này), tự khớp theo số tiền, khớp một phần bill, tự ghi phí ngân hàng.

## 2. Chỗ đặt

Module mới `modules/doi-soat-qr/` (ADR-0024). Nộp chứng từ qua `ctx.port(LEDGER)`, đọc qua `bizcity_read.*`, không ghi bảng sổ, không viết số tài khoản.

| Thành phần | Nội dung |
|---|---|
| Khung nhìn mới `bizcity_read.money_in_transit` (migration Core, chỉ đọc, `security_invoker`) | Mỗi chứng từ bán / trả hàng bán / thu tiền khách còn hiệu lực có phát sinh trên tài khoản `cash_in_transit` của đơn vị: `doc_key`, số chứng từ, ngày, chi nhánh giữ tiền, mã đối tượng trên dòng, số tiền ròng (Nợ − Có). Số tài khoản tra trong khung nhìn theo khoá đã khai, không viết cứng |
| Bảng `mod_doi_soat_qr.batches`, `batch_lines` | Lần tiền về và các bill thuộc lần đó (`doc_key`, số tiền lúc chọn). Một bill chỉ thuộc một lần còn hiệu lực (chỉ mục duy nhất một phần) |
| Action `doi-soat-qr.pending` / `save` / `cancel` / `list` | `save` và `cancel` ghi trong một giao dịch: bảng module và phiếu chuyển tiền |
| Màn | Một danh sách bill chờ (lọc chi nhánh, ngày, cửa hàng), tổng số đang chọn, ô ngân hàng nhận, ngày tiền về, ghi chú |

## 3. Quy tắc

1. Số tiền phiếu chuyển tiền = tổng các bill đã chọn, hệ thống tính. Người dùng không gõ số.
2. Phí ngân hàng trừ: ghi phiếu chi phí riêng (Có tiền đang chuyển hoặc tiền gửi); bill giữ nguyên số tiền (26 §3).
3. Chỉ chọn bill cùng một chi nhánh giữ tiền; ngày tiền về không trước ngày bill muộn nhất.
4. Bill hoàn (số ròng âm) chọn được cùng lần tiền về và trừ vào tổng; tổng phải lớn hơn 0.
5. Bill đã nằm trong lần còn hiệu lực thì không chọn lại được. Bỏ lần tiền về = huỷ phiếu chuyển tiền (bút toán đảo).
6. Chứng từ bill bị huỷ / sửa sau khi đã đối soát: màn đánh dấu "bill đã đổi", không tự sửa phiếu chuyển tiền.
7. Quyền: xem theo quyền đọc sổ tiền; lập / bỏ theo quyền lập phiếu chuyển tiền. Không cho AI ghi (`ai: 'deny'`).

Số dư tiền đang chuyển trên sổ trừ ở mức tài khoản; "bill nào đã về" đọc ở bảng module, không suy từ công nợ theo đối tượng.

## 4. Nghiệm thu

- T1: bill QR của cửa hàng hiện ở danh sách chờ của công ty, đúng số.
- T2: chọn hai bill, lập phiếu: Nợ tiền gửi / Có tiền đang chuyển đúng tổng; hai bill rời danh sách chờ.
- T3: chọn lại bill đã đối soát thì bị từ chối; hai người lưu cùng lúc chỉ một người được.
- T4: bỏ lần tiền về: bút toán đảo, hai bill trở lại danh sách.
- T5: bill hoàn trừ vào tổng; tổng ≤ 0 bị từ chối.
