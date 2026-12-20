<!-- [2026-12-20 11:51 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — chữ chốt S048-21: phía công ty của tiền QR, qua 113 -->
# 26 · Phía công ty của tiền QR vào tài khoản công ty (S048-21)

Nối tiếp Q4a ở [22 §10](22-P0-NGHIA-VU-VA-MA-TRAN.md): công ty ghi Nợ 113 theo từng bill, sang 112 khi đối soát thấy tiền về.

## 1. Hiện trạng trong mã

| Đường tiền | Phía cửa hàng | Phía công ty |
|---|---|---|
| Phiếu bán, phần thu bằng QR / thẻ (`sale.payments`) | Nợ 13681 (công ty) / Có 1311 | thiếu |
| Phiếu bán trả lại, phần trả tiền (`sale_return.payments`) | Nợ 1311 / Có 13681 (công ty) | thiếu |
| Phiếu thu QR của máy bán (`customer_payment`) | Nợ 13681 / Có 1311, nhưng 13681 gắn **khách hàng**, không gắn công ty | thiếu |

Dòng thứ ba là lỗi: `buildPaymentParts` bỏ qua đối tượng nhận hộ của hình thức thanh toán, còn `buildSaleParts` thì không. Hậu quả: đối soát nội bộ không thấy khoản phải thu công ty của bill QR.

Chỗ thiếu thứ hai: chín hình thức QR / thẻ mặc định trỏ đối tượng `NC600000` (Nội bộ công ty). Hàm đối soát 0260 chỉ nối được đối tượng `CN-<mã>` / `DV-<mã>` với chi nhánh, nên kể cả phiếu bán cũng chưa ghép được với công ty.

## 2. Cách làm

Nhân sổ tự dựng phía công ty từ chính phiếu đã nhận. Máy bán và khuôn nạp **không đổi**, không migration. Ngữ cảnh nơi nhận dựng ở `posting.service.ts`, không chạm `document.service.ts` đang có người giữ.

Điều kiện, đủ cả ba:

1. chính sách `internal_unit_boundary` tại ngày chứng từ là `mapping` (dự kiến từ 01/01/2027);
2. hình thức thanh toán có đối tượng nhận hộ là đối tượng nội bộ, tìm được nơi nhận tiền theo bảng dưới;
3. tài khoản của hình thức là tài khoản phải thu nội bộ (khoá `internal_receivable`).

**Nơi nhận tiền:**

| Đối tượng nhận hộ | Nơi nhận |
|---|---|
| `CN-<mã>` hoặc `DV-<mã>` | Chi nhánh có mã đó |
| Đối tượng nội bộ khác, như `NC600000` | Chưa biết nơi nhận: phiếu chờ ở trạng thái lỗi, không ghi một phía. Sửa DM05 rồi định khoản lại |
| Không phải đối tượng nội bộ | Không có phía công ty, ghi như cũ |

<!-- [2026-12-20 12:11 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-21: dùng lại 11319 và đối tượng nhận hộ ở DM05, bỏ khoá mới; kết quả test -->

Dùng lại hai thứ đã có, không thêm khoá cấu hình:

- **Nơi nhận** khai ở ô Đối tượng nhận hộ của DM05. Ô này thuộc bản chính sách kế toán có ngày hiệu lực (ADR-0009).
- **Tài khoản 113** là khoá `cash_in_transit` (11319), đang dùng cho tiền QR chờ về của các hình thức đuôi -CN. Đối tượng trên dòng là cửa hàng nên tách được với tiền chuyển giữa chi nhánh.

Thứ tự khi bật, để chứng từ cũ không đổi:

1. phát hành bản chính sách kế toán mới, hiệu lực từ ngày bật;
2. sửa Đối tượng nhận hộ của các hình thức QR / thẻ ở DM05 sang `CN-<mã công ty>`;
3. bật `mapping` từ cùng ngày.

| Việc | Cửa hàng | Công ty |
|---|---|---|
| Thu | Nợ 13681 (công ty) / Có 1311 | Nợ 113 / Có 33681 (cửa hàng) |
| Hoàn tiền từ tài khoản công ty | Nợ 1311 / Có 13681 (công ty) | Nợ 33681 (cửa hàng) / Có 113 |

- Hai phía nằm trong cùng chứng từ nguồn: gửi lại không ghi trùng, huỷ thì đảo cả hai, truy được về bill.
- Không cần biết hai nơi cùng hay khác đơn vị công nợ: thu hộ luôn ghi 136 / 336, như thu hộ giữa chi nhánh hiện nay. Cặp cùng đơn vị không vào bảng đối soát.
- Công ty tự bán và tự nhận tiền: Nợ 113 / Có 1311, không ghi nội bộ với chính mình.
- Trước ngày bật: không đổi bút toán nào, kể cả khi định khoản lại. Lỗi gắn khách ở mục 1 cũng chỉ sửa từ ngày bật, để bút toán cũ giữ nguyên.
- Kỳ của công ty đã khoá thì cả phiếu bị từ chối, như thu hộ hiện nay.

## 3. Phí, hoàn tiền, giao dịch chờ (T24)

| Trường hợp | Cách ghi |
|---|---|
| Bill chờ tiền | Chưa có phiếu thu, chưa ghi sổ tiền. Cửa hàng còn 1311 |
| Tiền về đủ | Công ty: Nợ 112 / Có 113 bằng phiếu chuyển tiền trong cùng chi nhánh, đã có sẵn |
| Ngân hàng trừ phí | Công ty ghi phí riêng khi ngân hàng trừ: Nợ chi phí / Có 113 hoặc 112. Bill giữ nguyên số tiền |
| Hoàn tiền | Ghi khi tiền ra, theo bảng ở mục 2 |

Màn đối soát bill với sao kê là việc riêng **S048-23**: danh sách bill còn treo ở 113, chọn nhiều bill cho một lần tiền về, sinh phiếu chuyển tiền và giữ liên kết tới từng bill. Cần chữ chốt riêng vì chưa có dữ liệu sao kê trong hệ thống.

## 4. Nghiệm thu

| Ca | Điều kiện đạt |
|---|---|
| Phiếu thu QR, phiếu bán, phiếu trả lại khi `mapping` | Hai phía đúng bảng mục 2, mỗi chi nhánh tự cân |
| Gửi lại, gửi đồng thời, huỷ | Một cặp bút toán; huỷ đảo đủ hai phía |
| `cost_group` và ngày trước khi bật | Bút toán giống hệt trước khi sửa |
| Đối tượng `NC600000` sau ngày bật | Phiếu ở trạng thái lỗi, câu báo chỉ tới DM05; sửa xong gửi lại thì đủ hai phía |
| Đối tượng nhận hộ không phải nội bộ | Chỉ có phía cửa hàng, như cũ |
| Đối soát cặp đơn vị | Phải thu = phải trả theo từng cặp |
| T24: chờ, phí, hoàn | Theo mục 3 |
| Nhiều cửa hàng ghi cùng lúc vào một công ty | Không khoá chết; đo thông lượng, ghi vào [14](14-EVIDENCE-LEDGER.md) |
