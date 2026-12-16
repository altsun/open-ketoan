# 59 — Chính sách thương mại NCC: trọn luồng từ hợp đồng đến tiền về

<!-- [2026-12-15 Nguyễn Văn Thủy] CSTM — kế hoạch cho Claude + phòng mua HO (đóng góp) -->

> Góc nhìn: **phòng mua HO** — thấy hết NCC đang hứa gì, cửa hàng đã làm chưa, NCC đã nhận chưa, kế toán đã ghi chưa, tiền đã về chưa.
> Căn cứ: đặc tả `Dac_ta_chinh_sach_thuong_mai_NCC_V1.1` (BRD-NCC-CSTM-001) + 6 bản scan hợp đồng thật (mục 8).
> Bản vẽ giao diện: `59-mockup-chinh-sach-thuong-mai.html`. Lệnh nhờ thiết kế: `59-prompt-thiet-ke.md`.

## 1. Một câu cho sếp

**Mỗi đồng NCC hứa trong hợp đồng đi qua 8 bước, mỗi bước có người chịu trách nhiệm và một con số:**

```
Danh mục → Chính sách → Loại chính sách → Thực hiện → Đối soát → Hạch toán → Thanh toán → Báo cáo
 (NCC, HĐ,    (mua HO,     (cố định,     (chi nhánh/   (mua HO ↔  (kế toán)  (kế toán   (sếp)
  scan)        duyệt)       ra KT)        shop, máy      NCC)                  công nợ)
                                          tự gom)
   ─────────── Dự kiến ──────────▶ NCC xác nhận ──▶ Đã ghi phải thu ──▶ Đã tất toán ─▶ Còn phải thu
```

- **Chênh lệch** = Dự kiến − NCC xác nhận (phải giải trình).
- **Còn phải thu** = Đã ghi phải thu − Đã tất toán (phải đòi).
- Thiếu dữ liệu **không bao giờ coi là 0** — hiện "Chưa đủ dữ liệu" và chỉ rõ thiếu gì.

## 2. Đang có gì — không làm lại

| Đã có | Dùng tiếp thế nào |
|---|---|
| MH04 Danh mục chính sách mua (Nháp → Duyệt, có / ngoài HĐ, bản, đính kèm) | Trở thành thẻ **Chính sách** của màn mới; thêm cột **Loại (CS)** và **Bản chất (KT)** |
| Hợp đồng mua + AI đọc scan hợp đồng (tài liệu ai-nhan-dien) | Đọc thêm các điều khoản hỗ trợ → đề xuất chính sách **nháp** theo cấu phần |
| Bộ máy áp CK / KM / CKTT / thưởng trên phiếu nhập | Giữ nguyên: CS01, CS02, CS15, CS16 tính tự động trên phiếu |
| Phiếu thưởng (rebate), chi phí chờ phân bổ theo HĐ (tài liệu 56) | Là chứng từ ghi nhận / phân bổ cho CS13 vận chuyển |
| Cơ cấu tổ chức (HO – chi nhánh – shop), kho / shop mới | Phạm vi áp dụng, ai làm, ai xem |
| Sổ chứng từ `business_documents`, vòng đời Nháp ⇄ Ghi sổ | Biên bản đối soát, chứng từ ghi nhận đều là chứng từ, có cha – con |

## 3. Danh mục loại chính sách (cố định, người dùng không sửa mã)

Mỗi chính sách gồm **một hoặc nhiều cấu phần**; mỗi cấu phần một **bản chất kế toán (KT)**. KT mặc định theo loại, kế toán đổi được ở bước duyệt.

| Mã | Loại | Tính trên | KT mặc định | Đã có trên phiếu? |
|---|---|---|---|---|
| CS01 | Chiết khấu trực tiếp trên hoá đơn | Phiếu nhập | KT01 giảm giá mua | Có |
| CS02 | CK doanh số nhập (sell-in) | Nhập thực tế trong kỳ | KT01 | Có (thưởng kỳ) |
| CS03 | Thưởng doanh số bán (sell-out) | Bán ra thực tế | KT01 / KT05 | Mới |
| CS04 | Thưởng sản lượng / chỉ tiêu | Thùng, lon nhập | KT01 | Có |
| CS05 | Hỗ trợ giá bán | Bán ra × mức hỗ trợ | KT01 | Mới |
| CS06 | Bảo vệ giá (tồn kho) | Tồn tại ngày đổi giá | KT01 | Mới |
| CS07 | Hỗ trợ cận date | Tồn theo HSD | KT01 | Mới |
| CS08 | Hỗ trợ xả tồn | Bán ra hàng chỉ định | KT01 | Mới |
| **CS09** | **Trưng bày** | Shop đạt nghiệm thu (ảnh) | **KT03 doanh thu dịch vụ** | Mới |
| **CS10** | **Mặt kệ** | Số mặt / thùng trưng | **KT03** (hoặc KT01 nếu trừ giá) | Mới |
| **CS11** | **Marketing** | Bảng kê theo kỳ | **KT03 / KT04** | Mới |
| **CS12** | **Khai trương** | Shop mở mới | **KT04 / KT06 / KT07** | Mới |
| **CS13** | **Vận chuyển** | Đơn ≥ ngưỡng thùng | **KT01** (giảm giá vốn nhập) | Mới |
| CS14 | Nhân viên bán hàng / PG | Sản lượng bán hoặc theo người | KT04 | Mới |
| CS15 | CK thanh toán | Trả sớm | KT02 doanh thu tài chính | Có |
| CS16 | Hàng thưởng | Theo mốc | KT06 hiện vật | Có |
| CS17 | Hàng khuyến mại | Kèm hàng mua | KT06 | Có |
| CS18 | Phí listing / mã mới | Một lần | KT03 | Mới |
| CS19 | Thưởng tăng trưởng | So cùng kỳ | KT05 thưởng độc lập | Mới |
| CS20 | Hỗ trợ cố định | Theo tháng / quý | KT05 | Mới |
| CS21 | Gia hạn công nợ / hạn mức | — | KT07 không bút toán | Có |

Bản chất kế toán (tài khoản tham khảo, ACC41 quyết cuối):

| KT | Nghĩa | Ghi | Thanh toán |
|---|---|---|---|
| KT01 | Giảm giá mua | Có 156 / 632 (đã bán) · Nợ 331 hoặc 1388 | Cấn trừ công nợ |
| KT02 | Doanh thu tài chính | Có 515 | Cấn trừ / thu tiền |
| KT03 | Doanh thu dịch vụ (TGS xuất hoá đơn) | Nợ 131 · Có 511, 3331 | NCC cấn trừ / chuyển khoản |
| KT04 | Hỗ trợ chi phí | Có 641/642 · Nợ 1388 | Thu tiền / cấn trừ |
| KT05 | Thưởng độc lập | Có 711 | Thu tiền / cấn trừ |
| KT06 | Hiện vật | Nợ 152/153/156/211 | Nhận hàng |
| KT07 | Phi tiền tệ | Không bút toán | — |
| KT00 | Chưa xác định | **Chặn ghi sổ** | — |

## 4. Năm loại phòng mua đang cần (CS09–CS13)

### CS09 Trưng bày — "ảnh về, điểm ra, tiền về"
Ví dụ thật: 3A dinh dưỡng bột Q4/2026 (mức 36 lon = 540.000đ/tháng/shop), Abbott standee 250.000đ, thùng sữa nước 100–200.000đ, highlight 450.000đ.

1. **Đăng ký**: mua HO chọn shop tham gia × mức (36 lon / standee…). Đổi danh sách trước **ngày 22 tháng trước** — quá hạn hệ thống chặn, nhắc kỳ sau.
2. **Chụp ảnh**: shop chụp đủ **3 ảnh** (mặt tiền · toàn cảnh · chi tiết) **trước ngày 20**. Sau ngày 20 = không tính. Ảnh có giờ chụp, vị trí.
3. **Chi nhánh duyệt**: tick đạt / chưa đạt theo thang điểm của NCC (tổng mặt 40đ, từng nhãn 10đ × 5, đúng vị trí 10đ). Máy tự ra % thưởng: 100đ → 100%, ≥90đ → 90%, ≥80đ → 50%, <80 → 0.
4. **Dự kiến** = Σ shop đạt × mức × % thưởng.
5. **NCC gửi kết quả ngày 05–08 tháng sau** → nhập / tải lên → **Đối soát** (mục 5).
6. Khớp → **TGS xuất hoá đơn GTGT** (KT03) → NCC cấn trừ công nợ: hoá đơn tới NCC **trước ngày 13** → cấn trong kỳ thanh toán sau **ngày 16**; trễ → tháng sau. Máy tự tính ngày tiền về.
7. Cảnh báo: TGS trả NCC trễ hạn → NCC **treo** tiền trưng bày → hiện đỏ ở Tổng quan.

Shop chỉ thấy **việc cần làm và tiến độ**, không thấy tiền.

### CS10 Mặt kệ — "trưng bao nhiêu thùng, được giảm bao nhiêu"
Như CS09 nhưng đo bằng **số mặt / số thùng** (VD Abbott: 10 thùng Grow = 200.000đ; 5 thùng PediaSure = 100.000đ). Có thể trả bằng **CK khuyến mại trên đơn sau** → khi đó KT01 và tự vào phiếu nhập kỳ sau như CS01.

### CS11 Marketing — "bán xong, gửi bảng kê, xuất hoá đơn, NCC trả"
Ví dụ thật: Nutricare hỗ trợ PG 10.000đ/lon 800g theo **sản lượng bán ra**, đối soát tháng, TGS xuất hoá đơn, NCC trả **trước ngày 10** tháng sau; livestream / KOL (NCC tự làm → KT07, chỉ theo dõi đã làm chưa).

1. Máy gom **bán ra thực tế** theo mã hàng chỉ định (không dùng đơn đặt).
2. Đến lịch (VD ngày 03) → **Bảng kê đến hạn** hiện ở Việc cần xử lý.
3. Mua HO gửi bảng kê → NCC xác nhận → xuất hoá đơn (KT03) hoặc ghi giảm chi phí (KT04).
4. Theo dõi hạn NCC trả; quá hạn → nhắc.

### CS12 Khai trương — "biết trước shop mở, đòi đủ quyền lợi"
Ví dụ thật: hợp đồng thuê mặt bằng Vĩnh Tường bàn giao **26/07/2027**; Nutricare hỗ trợ khai trương "Tuần lễ vàng": 30 PG, quà ontop, 2 hộp sampling/thùng đơn đầu, POSM.

1. **Lịch mở shop** lấy từ: hợp đồng thuê (ngày bàn giao) → kho / shop mới ở cơ cấu (ngày dự kiến khai trương).
2. Máy liệt kê **NCC có chính sách khai trương** áp cho shop đó → danh sách quyền lợi cần đòi.
3. Nhắc theo mốc: **T−30** báo NCC lịch khai trương · **T−14** chốt đơn hàng khai trương (NCC giao hàng) · **T−3** kiểm POSM / PG đã về · **T+7** nghiệm thu, chụp ảnh.
4. Hàng / quà nhận được → phiếu nhập KT06; tiền hỗ trợ → KT04; PG / POSM → KT07 chỉ tick đã nhận.

### CS13 Vận chuyển — "đủ thùng NCC chịu, thiếu thùng mình chịu và phân bổ"
Ví dụ thật: KIDSCOM Điều 3.3 — đơn **từ 100 thùng** (không tính hàng khuyến mại) NCC hỗ trợ cước; dưới 100 thùng bên mua chịu.

1. Khai: ngưỡng (100), đơn vị (thùng), xét theo (đơn hàng / phiếu nhập), loại trừ hàng KM, mức hỗ trợ (đ/thùng, % hoặc toàn bộ cước).
2. **Đơn đặt / phiếu nhập**: Trợ lý đếm thùng (quy đổi theo ĐVT, bỏ hàng KM) → "đủ 100 thùng · NCC chịu cước" hoặc "thiếu 12 thùng · TGS chịu cước — gom thêm?" (gợi ý ngay lúc đặt).
3. NCC chịu → nếu NCC trả hộ: không phát sinh; nếu TGS trả rồi đòi → KT01 phải thu.
4. TGS chịu → cước là **chi phí mua**, phân bổ vào giá vốn phiếu nhập theo tài liệu 56 (theo giá trị / số thùng).
5. Báo cáo: số đơn dưới ngưỡng, tiền cước mất vì đặt lẻ → mua HO biết gom đơn.

## 5. Đối soát — một màn cho mọi loại

- Mỗi **NCC × kỳ** một biên bản đối soát (chứng từ `trade.reconcile`, Nháp → Chờ NCC → Đã xác nhận).
- Dòng = cấu phần chính sách: Dự kiến · NCC báo · Chênh · Lý do · Tệp NCC gửi.
- Chênh lệch phải chọn lý do (danh mục: NCC loại hàng ngoài kỳ, thiếu ảnh, sai mã, quy đổi, khác) + đính kèm.
- Quy tắc "im lặng là đồng ý" của NCC (VD KIDSCOM: 2 ngày không phản hồi = đồng ý; BBXN ngày làm việc thứ 5 tháng N+1) khai ở chính sách → máy đếm ngược.
- Xác nhận → sinh **chứng từ ghi nhận dự thảo** theo KT (mục 6). Không xác nhận → không ghi sổ.

## 6. Hạch toán — kế toán không gõ phiếu

- Từ biên bản đã xác nhận, máy sinh **chứng từ ghi nhận** (`trade.claim`) mỗi KT một chứng từ, đủ tài khoản theo ACC41, kế toán chỉ **Ghi sổ**.
- KT01 phần hàng còn tồn → giảm 156; phần đã bán → giảm 632 (tự chia theo tồn — đã có ở chiết khấu sau mua).
- KT03 → chờ **hoá đơn bán ra** (xuất từ chứng từ, một bấm).
- KT00 → chặn, hiện "Chưa phân loại bản chất".
- Bỏ ghi sổ được (vòng đời chung), sửa → ghi lại.

## 7. Thanh toán và báo cáo

- **Thanh toán**: mỗi khoản phải thu NCC có cách tất toán: Cấn trừ công nợ (đi cùng kỳ thanh toán NCC, có ngày dự kiến) · NCC chuyển khoản · Nhận hàng. Tất toán từng phần được.
- **Báo cáo** (ít cột, có biểu đồ):
  1. Theo dõi quyền lợi theo **loại** (Dự kiến / Xác nhận / Ghi nhận / Tất toán / Còn).
  2. Theo **NCC** — xếp theo còn phải thu, tuổi nợ.
  3. Theo **bản chất KT** — đối chiếu sổ (515, 511, 711, 641…).
  4. Theo **chi nhánh / shop** — tỷ lệ đạt trưng bày, tiền thưởng mang về (chỉ HO và GĐ chi nhánh thấy tiền).
  5. **Thất thoát**: tiền mất vì thiếu ảnh, nộp trễ, đơn dưới ngưỡng vận chuyển, khai trương không đòi.

## 8. Đối chiếu với 6 bản scan

| Tệp | NCC / loại | Điều khoản đáng chú ý | Loại CS |
|---|---|---|---|
| banscan2 | 3A — TB TGS-015 trưng bày dinh dưỡng bột Q4/2026 | 36 lon 540.000đ/tháng, chấm 100 điểm, ảnh trước ngày 20, kết quả 05–08, HĐ trước 13 → cấn sau 16, đổi danh sách trước ngày 22, trả trễ thì treo | CS09 |
| banscan3 | 3A — TB TGS-016 trưng bày Abbott Q4/2026 | Standee 250.000đ, thùng sữa nước 200/100.000đ, highlight 450.000đ | CS09, CS10 |
| banscan4 | VietCos / Đại Việt Hương — HĐ phân phối | Ký quỹ 50% doanh thu 30 ngày, nợ 150–180% ký quỹ, trả 50% ngày 05 + 50% ngày 20, CK lãi tiết kiệm 3 tháng trên ký quỹ (cấn cuối quý), hỗ trợ "xem phụ lục" | CS21, CS15 (KT02) |
| banscan5 | KIDSCOM — HĐ nước giặt Mompa | Đ3.3 vận chuyển ≥100 thùng; BBXN ngày làm việc thứ 5 N+1, 2 ngày im = đồng ý; PL01 500 thùng/tháng → hạn mức 500tr, nợ 30 ngày; PL02 bảng giá; PL03 quà theo quý 90/150 thùng, chốt ngày 27 | CS13, CS21, CS16 |
| banscan6 | Nutricare / Hùng Cường — phụ lục CK | CK cơ bản 8,3% + CKTM 17–22% trên hoá đơn; PG 10.000đ/lon theo bán ra, trả trước ngày 10; livestream / KOL; khai trương Tuần lễ vàng (30 PG, quà, sampling, POSM) | CS01, CS14, CS11, CS12 |
| hopdongthuenha | Thuê mặt bằng cửa hàng Vĩnh Tường | Bàn giao 26/07/2027, 10 năm, trả 6 tháng/lần → **ngày mở shop** cho CS12; tiền thuê trả trước → 242 (tài sản, ngoài phạm vi này) | CS12 (đầu vào) |

## 9. Lộ trình làm (mỗi giai đoạn chạy được, kiểm được)

| GĐ | Làm | Kết quả thấy được |
|---|---|---|
| 0 | Danh mục loại CS01–CS21 + KT00–KT07 (seed cố định); gán CS/KT cho 13 kind đang có; cột Loại / Bản chất ở MH04 | Mọi chính sách hiện có biết thuộc loại nào, ghi vào đâu |
| 1 | **Tổng quan** (5 số + Việc cần xử lý + theo loại) từ dữ liệu đang có; **CS13 vận chuyển** trên đơn / phiếu nhập + phân bổ | Sếp mở là thấy; phòng mua biết đơn nào thiếu thùng |
| 2 | **CS12 khai trương**: lịch mở shop (hợp đồng thuê / cơ cấu), danh sách quyền lợi theo NCC, nhắc T−30/−14/−3/+7 | Không bỏ sót quyền lợi shop mới |
| 3 | **CS09/CS10 trưng bày**: đăng ký shop, ảnh 3 góc, chấm điểm, chi nhánh duyệt, theo dõi theo chi nhánh | Thấy ngay shop thiếu ảnh trước ngày 20 |
| 4 | **Đối soát** chung + chứng từ ghi nhận theo KT + hoá đơn KT03 | Kế toán chỉ Ghi sổ |
| 5 | **Thanh toán** (cấn trừ theo lịch, thu tiền, nhận hàng) + **Báo cáo** 5 mẫu | Còn phải thu khớp sổ |
| 6 | **CS11 / CS14** bảng kê theo bán ra; AI đọc scan → nháp chính sách theo cấu phần, chỉ đoạn điều khoản trên PDF | Khai hợp đồng nhanh, có căn cứ |

## 10. Dữ liệu — ít bảng

| Thứ | Nơi lưu |
|---|---|
| Loại CS, bản chất KT | bảng danh mục cố định (seed), không sửa mã |
| Chính sách + cấu phần | `purchase_policies` (kind mới + `rule.components[]`: mã, KT, căn cứ, công thức, kỳ) |
| Đăng ký thực hiện (shop × chính sách × kỳ) | **1 bảng mới** `policy_participations` (shop, mức, trạng thái, điểm, ảnh qua `purchase_attachments`) |
| Lịch mở shop | cơ cấu tổ chức (ngày khai trương dự kiến) — không bảng mới |
| Biên bản đối soát, chứng từ ghi nhận | `business_documents` doc_type `trade.reconcile`, `trade.claim` (cha – con) |
| Tất toán | phiếu thu / cấn trừ công nợ đang có, liên kết chứng từ ghi nhận |

## 11. Kiểm thử chính (UAT rút gọn)

1. Shop nộp 3 ảnh ngày 21 → không tính, Tổng quan đếm "thiếu ảnh".
2. Shop 92 điểm, đủ số lượng → thưởng 90% × 540.000 = 486.000.
3. Đơn KIDSCOM 95 thùng + 10 thùng KM → 95 < 100 → TGS chịu cước, Trợ lý gợi ý gom thêm 5 thùng.
4. NCC báo 54tr, dự kiến 59tr → chênh 5tr bắt chọn lý do mới xác nhận được.
5. Cấu phần KT00 → không sinh chứng từ ghi sổ.
6. Hoá đơn trưng bày gửi ngày 14 → ngày tiền về dự kiến là kỳ sau ngày 16 tháng sau.
7. Tài khoản shop xem Thực hiện → không thấy cột tiền.
8. Thiếu dữ liệu bán ra kỳ → cột Dự kiến hiện "Chưa đủ dữ liệu", không hiện 0.
