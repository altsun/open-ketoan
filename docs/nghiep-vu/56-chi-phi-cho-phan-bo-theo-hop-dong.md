# 56 — Chi phí chờ phân bổ theo hợp đồng (thuê nhà, mặt bằng…)

<!-- [2026-12-14 06:40 PM Nguyễn Văn Thủy] UXMH — luồng kỳ thanh toán hợp đồng → thẻ ACC23 → ghi sổ từng tháng ACC31, theo bản "Flow và mockup chi phí chờ phân bổ" (M01–M04); kịch bản kiểm thử (đóng góp) -->

> Viết cho kế toán và người kiểm thử. Luồng: **hợp đồng thuê → kỳ thanh toán → thẻ chi phí chờ phân bổ → ghi sổ từng tháng → đối chiếu**.

## 1. Luồng 6 bước

| Bước | Ở đâu | Làm gì |
|---|---|---|
| 1. Chọn kỳ thanh toán | Mua hàng › Hợp đồng (MH29) › thẻ **Kỳ thanh toán** | Hợp đồng đã duyệt, đang hiệu lực. Mỗi kỳ có hạn, số tiền và **Sử dụng từ – đến** (thời gian hưởng chi phí). |
| 2. Xác nhận nguồn | cùng chỗ | Kỳ phải có chứng từ **đã ghi sổ Nợ 242**: phiếu chi, phiếu kế toán hoặc chứng từ mua, đối ứng 331 / 111 / 112… |
| 3. Lập thẻ | nút **Lập thẻ chi phí** trên dòng kỳ | Mở ACC23, chọn dòng nguồn Nợ 242. Thẻ điền sẵn hợp đồng, số kỳ, ngày bắt đầu (= sử dụng từ), số tháng (theo khoảng sử dụng). Kiểm lại rồi **Ghi**. Kỳ đã có thẻ thì nút đổi thành **Mở thẻ …**. |
| 4. Xem dự kiến trong kỳ | Tài sản › **ACC23** Chi phí chờ phân bổ | Chọn **Tháng**: mỗi thẻ có Luỹ kế đã ghi · Còn theo sổ · **Dự kiến trong kỳ** · **Đã ghi trong kỳ** · nút **Mở lịch**. Dưới bảng: Còn lại cuối kỳ dự kiến, cảnh báo tháng thiếu. |
| 5. Ghi sổ tháng | Tài sản › **ACC31** Tính khấu hao, phân bổ | Chọn tháng → **Xem trước** (tính như lúc ghi, chưa ghi gì) → **Ghi sổ** (hỏi xác nhận, nêu phạm vi). Mỗi lần **một tháng**. **Bỏ ghi sổ** khi cần làm lại. |
| 6. Đối chiếu | ACC23 / **Mở lịch** / Sổ chứng từ HT18 | Đã ghi trong kỳ = thực tế, dự kiến về 0, còn theo sổ giảm. Chứng từ **KH mm/yyyy &lt;chi nhánh&gt;** ở sổ chứng từ (Hoàn tất; bỏ ghi → Huỷ). |

**Chưa đủ điều kiện lập thẻ.** Nút Lập thẻ chi phí bị khoá, rê chuột vào thì thấy lý do, khi:
- hợp đồng còn nháp / chờ duyệt;
- kỳ chưa có thời gian sử dụng;
- kỳ đã huỷ.

Lịch thanh toán vẫn giữ để theo dõi.

**Mỗi thẻ thuộc tối đa một kỳ. Một kỳ có thể có nhiều thẻ**, ví dụ nhiều dòng nguồn khác nhau.

## 2. Cách tính

Ví dụ trong tài liệu (dời sang năm 2026):
- Kỳ 1 trị giá **66.000.000**, sử dụng từ **26/07/2026 đến 25/01/2027**, tức **6 tháng**.
- Mức tháng = 66.000.000 ÷ 6 = **11.000.000**.

| Tháng | Theo lịch | Luỹ kế theo lịch | Còn theo lịch |
|---|---|---|---|
| 07/2026 | 2.129.032 (6/31 ngày) | 2.129.032 | 63.870.968 |
| 08/2026 | 11.000.000 | 13.129.032 | 52.870.968 |
| 09 – 12/2026 | 11.000.000 / tháng | … | … |
| 01/2027 | 8.870.968 (phần còn lại) | 66.000.000 | 0 |

| Chỉ tiêu (ACC23) | Nghĩa |
|---|---|
| **Dự kiến trong kỳ** | Số sẽ ghi khi chạy tháng đang xem ở ACC31 (cùng một hàm tính). Tháng đã ghi sổ thì = 0. |
| **Đã ghi trong kỳ** | Số đã ghi sổ thực tế của tháng. |
| **Luỹ kế đã ghi** | Luỹ kế chuyển sổ đầu kỳ + mọi tháng đã ghi sổ đến hết tháng chọn. |
| **Còn theo sổ** | Giá trị phân bổ − luỹ kế đã ghi. |
| **Còn lại cuối kỳ dự kiến** | Còn theo sổ − dự kiến trong kỳ. Tháng trước bỏ sót (⚠) thì khác lịch toàn vòng đời. |

**Bút toán khi ghi sổ tháng** (ngày cuối tháng):
- chi phí chờ phân bổ, CCDC: **Nợ TK chi phí / Có 242x**;
- TSCĐ: **Nợ TK chi phí / Có 214x**.

Mã hợp đồng của thẻ được ghi lên dòng Nợ chi phí, để truy về hợp đồng.

## 3. Kiểm soát

- **Xem trước** không ghi gì. ACC23 và ACC31 cùng ra một số dự kiến.
- **Tháng thiếu** (tháng trước chưa ghi sổ):
  - mặc định không dồn, chỉ cảnh báo và chỉ ra tháng gốc;
  - tích **Dồn các tháng chưa trích** thì phần bổ sung tách riêng ở cột "Trong đó tháng trước".
- **Kỳ sau đã ghi sổ:**
  - ghi lại tháng trước với số không đổi, hoặc ghi bù tháng thiếu: được;
  - số thay đổi, hoặc bỏ ghi sổ tháng trước: **chặn**. Phải bỏ ghi lần lượt từ tháng sau về.
- **Kỳ kế toán đã khoá** thì không ghi / bỏ ghi được; số sổ cái và số thẻ giữ nguyên.
- **Lưu lịch thanh toán:**
  - không bỏ được kỳ đã có thẻ;
  - trên màn không xoá được kỳ đã có thẻ, cũng không xoá được các kỳ đứng trước nó (để số kỳ không dịch).
- **Thẻ cũ không gắn hợp đồng** vẫn hiện đủ và chạy phân bổ như trước.

## 4. Kịch bản kiểm thử

Chuẩn bị:
- nhà cung cấp **Đỗ Văn Luyện**;
- hợp đồng thuê **UHKH** (loại thuê nhà), **duyệt** cho hiệu lực;
- một phiếu chi hoặc phiếu kế toán **Nợ 242 / Có 331** 66.000.000, đã ghi sổ.

| # | Làm gì | Mong đợi |
|---|---|---|
| 1 | MH29 › UHKH › Kỳ thanh toán › **Sửa**: kỳ 1 hạn 04/08/2026, 66.000.000, sử dụng 26/07/2026 – 25/01/2027 · **Ghi** | Lưu được; cột Sử dụng từ – đến hiện đúng. Ghi ngày đến trước ngày từ thì báo lỗi. |
| 2 | Hợp đồng còn **Nháp**: xem nút Lập thẻ chi phí | Nút khoá, rê chuột: "Chưa đủ điều kiện lập thẻ: hợp đồng chưa duyệt / chưa hiệu lực". |
| 3 | Hợp đồng đã duyệt: bấm **Lập thẻ chi phí** ở kỳ 1 | Mở ACC23, hộp chọn chứng từ nguồn có dòng phiếu Nợ 242. Chọn → thẻ điền sẵn HĐ UHKH, kỳ 1, bắt đầu 26/07/2026, 6 tháng, giá trị 66.000.000. Ghi. |
| 4 | Quay lại kỳ thanh toán | Kỳ 1 hiện nút **Mở thẻ TT-…**; bấm mở đúng thẻ. Sửa lịch: dòng kỳ 1 không có nút bỏ. |
| 5 | ACC23 · Tháng **07/2026** | Dự kiến trong kỳ 2.129.032 · Đã ghi 0 · Còn theo sổ 66.000.000. |
| 6 | **Mở lịch** | 7 dòng 07/2026 → 01/2027 đúng bảng mục 2; chứng từ ghi sổ trống. |
| 7 | ACC31 · 07/2026 · **Xem trước** | Dòng thẻ: Số phân bổ kỳ này 2.129.032, Đã ghi sổ 0, TK Nợ / Có đúng thẻ. Sổ cái chưa đổi. |
| 8 | **Ghi sổ** → xác nhận | Tình trạng tháng: Đã ghi sổ, chứng từ KH 07/2026 &lt;CN&gt;. ACC23 07: dự kiến 0, đã ghi 2.129.032, còn theo sổ 63.870.968. |
| 9 | ACC23 · Tháng **08/2026** (chưa ghi) | Đã ghi 0 · Dự kiến 11.000.000 · Còn theo sổ 63.870.968 · Còn cuối kỳ dự kiến 52.870.968. |
| 10 | ACC31 · 08/2026 · Ghi sổ | ACC23 08: dự kiến 0, đã ghi 11.000.000, còn theo sổ 52.870.968. Tháng 09 vẫn chỉ là dự kiến. |
| 11 | ACC31 · 07/2026 · **Bỏ ghi sổ** | Bị chặn: "tháng 08/2026 đã ghi sổ — bỏ ghi sổ lần lượt từ tháng sau về trước". |
| 12 | ACC31 · 08/2026 · Bỏ ghi sổ | Chứng từ KH 08/2026 ở Sổ chứng từ HT18 chuyển **Huỷ**; ACC23 08 về dự kiến 11.000.000. |
| 13 | Bỏ qua 09 – 12, ACC31 · **01/2027** · Xem trước | Cảnh báo "còn tháng trước chưa ghi sổ (từ 09/2026)"; số kỳ này chỉ của tháng 01. Tích Dồn → cột "Trong đó tháng trước" hiện phần bổ sung. |
| 14 | Ghi lần lượt 08 → 01/2027 | ACC23 01/2027: luỹ kế 66.000.000, còn theo sổ 0. |
| 15 | Khoá sổ tháng 08 (HT) rồi Ghi sổ / Bỏ ghi sổ 08 | Bị từ chối; số sổ cái và số thẻ giữ nguyên. |
| 16 | Thẻ cũ không gắn hợp đồng | Vẫn hiện ở ACC23 / ACC31 và phân bổ như trước. |

Bản test tự động: `apps/api/test/cptt-theo-hop-dong.test.ts`, chạy đúng các số 01 – 06 ở trên.

## 5. Điểm cần kế toán chốt

- **Tháng lẻ:** đang tính theo số ngày của tháng đầu (07: 6/31 ngày), phần lẻ dồn vào tháng cuối, như công thức hiện có.
- **Chứng từ ghi nhận sau tháng bắt đầu:** ví dụ phiếu Nợ 242 ghi tháng 09 cho kỳ dùng từ 26/07. Khi đó thẻ có tháng 07, 08 là tháng thiếu: ghi bù lần lượt, hoặc tích Dồn khi ghi tháng 09.
