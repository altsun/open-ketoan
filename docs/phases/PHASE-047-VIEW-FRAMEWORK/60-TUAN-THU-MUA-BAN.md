# PHASE-047 · 60 — Ma trận tuân thủ: Mua hàng (mẫu) và Bán hàng (100 %)
<!-- [2026-12-14 11:21 AM Johnny Chu - Chu Hoàng Anh] PHASE-047 — chỉ đạo: mở phase View Framework, P0 kiểm toán + bảng điểm + VFER; Võ Hoàng soạn (R-SIG-7) -->
<!-- [2026-12-14 11:15 AM Võ Hoàng] PHASE-047 — P0: ma trận gốc Mua hàng / Bán hàng, đọc import từng màn trên origin/main 9b20a897 (đóng góp) -->

Trạng thái ô: **Reuse** (đã dùng bản chung đúng đích) · **Configure** (dùng bản chung của app, đích lõi đã có — chờ đổi nguồn cung) · **Extend** (cần VFER) · **Replace** (bản tự dựng ở màn, phải thay) · **Exception** (ngoại lệ đã duyệt). "Bản chung của app" = `apps/web/src/components/*` — tính là dùng chung *trong app*, chưa phải tuân thủ View Framework cho tới khi trỏ lõi.

## 1. Mua hàng — `apps/web/src/phan-he/mua-hang` (không có `modules/mua-hang/web`)

109 tệp `.tsx`; proxy: 107 màn, 32 màn không bản trùng; 74 tệp / 149 thẻ `<table>` thô; 4 tệp tự dựng hộp thoại.

### 1a. MH01 danh sách chứng từ — `chung-tu/ChungTuPage.tsx` (748 dòng)

| Khối (ảnh tham chiếu) | Đang dùng | Đích | Trạng thái |
|---|---|---|---|
| Bộ chọn chi nhánh (Cây / Danh sách / Kho) | `BranchSelect` (`components/filters.tsx`), `ChonNhomHang` (`CayNhomHang`) | VFER-002 | Extend |
| Ngày / khung lọc | `DateRange` (`filters.tsx`), `FilterLayout` (`ReportPanel.tsx`), `useBoLoc` (`khung/LocGon.tsx`) | `filter-kit` | Configure (9e) |
| Thanh công cụ / nút Thêm | `ThanhDanhSach`, `TheDanhSach` (`khung/ThanhDanhSach.tsx`), `NutTao`, `PrintButton` | VFER-003 | Extend |
| Lưới + lọc cột + dòng tổng | `DataGrid` (`components/DataGrid.tsx`) | `data-grid` + VFER-001 | Configure (9c) + Extend |
| Thao tác dòng | `ChucNangDong` (`khung/NutMenu.tsx`), `useNutBang` (`khung/HopThoaiChung.tsx`) | VFER-003 | Extend |
| Xác nhận / thông báo | `hoiXacNhan`, `thongBao` (`khung/HopXacNhan.tsx`) | VFER-007 → `Confirm` | Extend |
| Xem nhanh + chia khung | `KhungXemNhanh`, `useCaoBangKeo` (`BangXemNhanh.tsx`) | VFER-004 | Extend |
| Trạng thái tải / lỗi | `Loading`, `ErrorBox` (`components/ui.tsx` → lõi) | `ui-kit` | Reuse ✅ |
| Tiêu đề màn | `PageHeader` | `ui-kit` `PageHeader` | Configure (9b) |
| `<table>` thô | ~~2 thẻ~~ → `BangNho` (#1710, 14/12), dòng tổng giữ tổng của chứng từ | `BangNho` (`@/components/khung`) | Reuse (app) ✅ |

### 1b. Phiếu mua — `chung-tu/PhieuMuaForm.tsx` (3 280 dòng)

| Khối | Đang dùng | Đích | Trạng thái |
|---|---|---|---|
| Khung cửa sổ phiếu | tự dựng `role="dialog"` ở dòng 1626 + `useDockWindow` | `dock-kit` `WindowDock` / VFER-007 | Replace |
| Đầu phiếu / nhóm thông tin | `NhomThongTin` (`khung/DauPhieu.tsx`) | VFER-008 | Extend |
| NCC / hàng / tài khoản / kho | `PartnerPicker`, `ItemPicker`, `ListPicker`, `AccountPicker` (`pickers.tsx`), `ChonKho`, `ChonNhieuKho`, `ChonNhieuChiNhanh` (`phieu-hang/*`), `BranchPicker` | `picker-kit`; `AccountPicker` ở lại (C); chi nhánh / kho VFER-002 | Configure + Extend |
| Lưới dòng hàng / chi phí / hoá đơn | ~~22~~ **19** `<table>` thô (14/12, #1710: phân bổ, bỏ ghi sổ, điều chỉnh → `BangNho`); còn bảng hạch toán (rowSpan) và lưới có ô nhập | VFER-005 ([#704](https://github.com/hoanganh8389/open-silk/issues/704)) | Replace (một phần) |
| Ô số / hộp nhập | `Modal`, `NumInput` (`ui.tsx`) | `form-kit` | Configure (9d) |
| Ngăn trượt | `NganTruot` | `ui-kit` `Sheet` | Configure |
| Kiểm lỗi | `useKiemLoi` + bản đồ lỗi | VFER-008 (tóm tắt lỗi) | Extend |
| Thêm danh mục nhanh | `ThemDanhMucNhanh`, `ThemKhoNhanh`, `ThemBoPhanNhanh` | action của chủ danh mục (R-REV-17 §3) | Configure |
| Menu | `NutMenu` (`components/NutMenu.tsx` — bản thứ hai) | VFER-003 | Replace (CLEAN) |
| Tiêu đề màn | không dùng `PageHeader` | `ui-kit` `PageHeader` | Replace |

**Đã gỡ chặn (14/12):** Võ Hoàng quyết chuyển `ChungTuPage.tsx`, `PhieuMuaForm.tsx` từ dòng UXMH sang S047-4 (#1705). Ghi chú cũ: cả hai tệp từng trong phạm vi dòng giữ chỗ **UXMH** và **TACHZ** (Nguyễn Văn Thủy) ở `docs/phases/CLAIMS.md`. PHASE-047 không sửa hai tệp này cho tới khi dòng đó nhả; việc tách phiếu mua thành mẫu (S047-4) sẽ thoả thuận với người giữ.

## 2. Bán hàng

Phạm vi đề xuất (Q047-4): `apps/web/src/phan-he/ban-hang` + `modules/phieu-ban/web`. Máy bán (`modules/pos/web`, 32 tệp) là giao diện riêng cho quầy, đo riêng.

| Màn | Tệp (dòng) | Đang dùng | `<table>` thô | Trạng thái |
|---|---|---|---:|---|
| BH tổng hợp / chi tiết / thanh toán / thu tiền | `sales/SalesSummaryPage.tsx` (172), `SalesDetailPage.tsx` (122), `SalesPaymentsPage.tsx` (84), `SalesReceiptsPage.tsx` (75) | `PageHeader`, `FilterLayout`, `BranchSelect`, `DateRange`, `DataGrid`, `Loading`/`ErrorBox`/`Empty`/`Money`, `KindSelect`/`ScopeSelect` (`salesFilters.tsx`), `PrintButton` | 0 | Configure (9b, 9c, 9d, 9e) — không có bản tự dựng |
| Chứng từ bán BH10 / trả lại | `phieu-ban/PhieuBanPages.tsx` (45) → `components/phieu-hang/PhieuHangPage` | khung phiếu hàng dùng chung của app | (trong `phieu-hang/**`) | Extend (VFER-005, VFER-008); khung phiếu là nghiệp vụ chứng từ — phần ở lại app chốt khi làm VFER-008 |
| Biểu đồ bán hàng | `bieu-do/BieuDoBanHangPage.tsx` (137), `bieu-do/the.tsx` (276) | `components/bieu-do/**` | 2 | Configure (biểu đồ ở lại app); `the.tsx` Replace 2 bảng |
| Quy trình bán | `quy-trinh/QuyTrinhBanHang.tsx` (133) | `quy-trinh/LuongChiTiet` | 0 | DEFER (Tracking — chưa đủ hai app) |
| Đơn đặt hàng | `modules/phieu-ban/web/screens/DonDatHangPage.tsx` (217) | `@ketoan/ui-kit` | 1 | Replace 1 bảng |
| Soạn đơn | `modules/phieu-ban/web/screens/OrderEditor.tsx` (456) | `@ketoan/ui-kit` (`Modal`, `Field`, `DocSheet`, `ItemPicker`, `BranchPicker`, `NgayInput`) | 3 | Replace 3 bảng (VFER-005) |
| Lập chuyển kho | `modules/phieu-ban/web/screens/LapChuyenKhoDialog.tsx` (156) | `@ketoan/ui-kit` (`Modal`, `Field`) | 2 | Replace 2 bảng |

**Gốc Bán hàng:** 11 màn; 0 màn trỏ thẳng lõi (**tuân thủ đã kiểm 0 %**); 0 hộp thoại tự dựng; 8 thẻ `<table>` thô ở 4 tệp màn (thêm 1 thẻ trong chuỗi in của `modules/phieu-ban/web/lib.ts` — công cụ đo đếm, ma trận không tính); module `phieu-ban` đã đi đúng mặt tiền `@ketoan/ui-kit` ⇒ khi S046-9g trỏ `provideUiKit` sang lõi, ba màn module đổi nguồn cung mà không sửa tệp.

**Đường tới 100 %:** (1) 9b–9e đổi nguồn cung → bốn màn `sales/*` thành Reuse; (2) thay 8 bảng thô bằng `DataGrid` hoặc lưới dòng (VFER-005); (3) 9g → ba màn `phieu-ban` thành Reuse; (4) VFER-008 cho khung phiếu BH10; (5) sau đó mới đề xuất phép kiểm chặn cho thư mục Bán hàng (Q047-5).

<!-- [2026-12-14 02:19 PM Võ Hoàng] PHASE-047 — cập nhật ma trận sau S047-4 lát 1 và S047-5 (đóng góp) -->
**Cập nhật 14/12:** Bán hàng — `modules/phieu-ban/web` hết nợ `table` của SC-UI-4 (#1697; lưới dòng soạn đơn ghi `vf-ngoai-le:` chờ VFER-005). Mua hàng — MH01 hết bảng thô; phiếu mua còn 19 (#1710).

## 3. Đa ngôn ngữ
<!-- [2026-12-14 08:42 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-17: ma trận i18n Mua / Bán -->

| Tiêu chí | Mua hàng | Bán hàng |
|---|---|---|
| Chữ qua `t()` | ☐ 0 / 6 584 | ☐ 0 / 501 |
| So bằng mã, không bằng chữ | ☐ còn 27 | ☐ còn 1 |
| Formatter chung | ☐ còn 297 | ☐ còn 14 |
| Bốn trạng thái hai ngôn ngữ | ☐ | ☐ |
| Cùng bút toán, quyền, nhật ký ở `vi` / `en` | ☐ chưa có phép thử | ☐ chưa có phép thử |
| Người có nghề soát bản `en` | ☐ | ☐ |

Bán hàng **không** được ghi "tuân thủ 100 %" khi bảng này còn ô ☐.

## 4. Rà soát đồng bộ khuôn MH11: Mua hàng, Bán hàng, Kho, Danh mục (18/12/2026)

<!-- [2026-12-18 07:03 PM Võ Hoàng] PHASE-047 — rà soát màn chạy thật 4 phân hệ so với khuôn MH11 (§3g BIZCITY-EXTENSION), ghi việc sửa theo nhóm, người đang giữ tệp (đóng góp) -->

Mục này ghi kết quả rà soát giao diện, để kiểm lại và giao việc sửa. Không đổi mã.

**Chuẩn so sánh.** Một khuôn MH11 ([BIZCITY-EXTENSION §3g](../../contracts/BIZCITY-EXTENSION-v1.md), [30 · Bảng điểm](30-BANG-DIEM.md)); chỉ đạo "đồng bộ 100 %, không vùng ngoại lệ". MH11 = Chứng từ mua hàng (`/mua-hang/tong-hop`):

1. dải thẻ loại (`TheDanhSach`, tuỳ màn);
2. một card chứa **thanh `ThanhDanhSach`** (`.ct-toolbar`):
   - bên trái: chi nhánh, kỳ;
   - bên phải, theo thứ tự: Thêm, Làm mới, Nhập Excel, Xuất Excel, In, Bộ lọc của tôi, Lọc, Cột, Hướng dẫn.

   Không có nút nào trên `PageHeader`, không có tiêu đề trùng.
3. **lưới `DataGrid gon`** (`.dgrid.gon`): Xuất và Cột nằm trên thanh, không có hàng "N dòng · Xuất Excel · Cột" riêng; có dòng Cộng và Tổng số;
4. Xem nhanh bên dưới, nếu màn có.

**Cách rà.**
- Chạy từng mục menu trên bản cài local (Docker). Bản cài ở commit `a6e95d2aa`, **đứng sau `origin/dev` 64 commit**: màn nào đã sửa trên dev thì kiểm lại sau khi cập nhật bản cài.
- Mỗi màn được chụp 1600×900 và đo phần tử đang hiện:
  - có `.ct-toolbar` không;
  - `.dgrid` có `gon` không;
  - có `<table>` thô không;
  - có lỗi hiện trên màn không;
  - có tiêu đề `h1` riêng không.
- Rồi xem ảnh từng màn lệch.
- Ảnh và số đo giữ ở máy rà, không đưa vào repo, vì trong ảnh có dữ liệu thử của bản cài.

**Kết quả.** 95 mục menu (MH11 có hai lối vào): **45 đạt · 50 lệch**.

| Nhóm | Số mục | Việc |
|---|---|---|
| A. Báo cáo có thanh MH11 nhưng lưới chưa gọn | 16 | đổi lưới sang `gon` và nối Xuất / Cột lên thanh |
| B. Danh sách chưa có thanh MH11 | 11 | thay `PageHeader` có nút bằng `ThanhDanhSach` và lưới `gon` |
| C. Màn không phải danh sách (cài đặt, công thức, tài liệu, biểu đồ) | 8 | **chờ chốt khuôn** (Q-RS-1) |
| D. Lời nhắc, lỗi hiển thị, chưa đủ dữ liệu để kết luận | 15 | sửa chữ hoặc kiểm lại với dữ liệu |

### 4.1 Đạt (45)

- **Mua:** MH11 (cả lối Trả tiền NCC), MH22, MH40, MH31, MH16, MH17, MH02, MH08, MH29, MH21, MH14, KHO05.
- **Bán:** BH10, BH11.
- **Kho:** KHO08, KHO09, KHO01, KHO02, KHO10, KHO12.
- **Danh mục:**
  - DM04 – DM15: DM04, DM05, DM06, DM07, DM08, DM09, DM10, DM11, DM12, DM13, DM14, DM15;
  - DM17 – DM21: DM17, DM18, DM19, DM21;
  - ACC1, ACC19, ACC20, ACC21, ACC24, ACC25, ACC37, ACC43.

### 4.2 Nhóm A: báo cáo có thanh MH11, lưới chưa gọn (16)

**Hiện trạng.** Thanh trên cùng đã đúng (chi nhánh, kỳ, icon Làm mới / In / Lọc / Hướng dẫn). Nhưng `DataGrid` không có `gon`, nên trên lưới còn một hàng "N dòng · Xuất Excel · Cột" và thanh không có icon Xuất, Cột.

**Sửa.** Làm như MH11 ([`ChungTuPage.tsx`](../../../apps/web/src/phan-he/mua-hang/chung-tu/ChungTuPage.tsx), nhánh `gon`):
- `DataGrid` nhận `gon`, `exportRef={nb.xuat}`, `columnsRef={nb.cot}` (`useNutBang`);
- thanh nhận `bang={nb}`;
- giữ tiêu đề in ("BẢNG KÊ…", "TỔNG HỢP…") nếu Q-RS-2 chốt giữ.

| Mã | Màn | Tệp | Ghi chú | Đang giữ tệp |
|---|---|---|---|---|
| MH23, MH23A | Sổ chi tiết / Tổng hợp mua theo mặt hàng | `phan-he/mua-hang/chung-tu/ChungTuPage.tsx` (chế độ `report`) | **có thêm một thanh nút thứ hai** (Mở / sửa · In · Lập phiếu ở MH11 · Làm mới · Chi tiết dòng hàng / Cộng dồn theo mã hàng): gộp vào thanh MH11 (nút Thêm, menu dòng) và đưa "Chi tiết / Cộng dồn" thành thẻ | NT-MH-036 (kiennt), DIEUCHINH (hoanganh8389), KHO13 + DM16 (Nguyễn Văn Thủy) |
| MH23B, MH23C | Tổng hợp mua theo chi nhánh / ngành, nhãn, nhóm | `phan-he/mua-hang/tong-hop/TongHopMuaPage.tsx` | thanh nút Xuất Excel · In riêng ở đầu card | — |
| MH30 | Công nợ phải trả theo hợp đồng | `phan-he/mua-hang/hop-dong/CongNoHopDongPage.tsx` | | — |
| MH32 – MH36 | 5 báo cáo hợp đồng / chính sách | `phan-he/mua-hang/hop-dong/BaoCaoHopDong.tsx` | MH32 có 2 lưới trên một màn | — |
| ACC77 | Sổ nhật ký mua hàng | `phan-he/ke-toan/reports/JournalsPages.tsx` | ACC84 (cùng tệp) ở nhóm D | — |
| ACC38 | Sổ tổng hợp công nợ | `phan-he/ke-toan/reports/PartnerBalancesPage.tsx` | | — |
| ACC83 | Nhập – xuất – tồn | `phan-he/kho/inventory/InventoryPages.tsx` | | — |
| BH04 | Lãi gộp | `phan-he/kho/reports/GoodsReportPages.tsx` | | — |
| KHO07 | Đối chiếu kho và sổ cái | `phan-he/kho/inventory/DoiChieuKhoSoCaiPage.tsx` | | — |
| KHO11 | Tồn có / không hoá đơn | `phan-he/kho/inventory/TonTheoHoaDonPage.tsx` | | TACHZ (Nguyễn Văn Thủy) |

**Cập nhật 19/12/2026** <!-- [2026-12-19 12:47 AM Võ Hoàng] PHASE-047 — rà soát MH11 nhóm A: đã sửa 13 mục / 8 tệp (đóng góp) -->: đã sửa 13 mục, gồm MH23B, MH23C, MH30, MH32–MH36, ACC77, ACC38, ACC83, BH04 và KHO07.
- `FilterLayout` / `ReportSideLayout` nhận `bang` (`useNutBang`): thanh hiện Xuất Excel (trước In) và Thiết lập cột (sau Bộ lọc), cùng thứ tự với `ThanhDanhSach`.
- Lưới chính của từng màn chuyển sang `gon`, nối `exportRef` / `columnsRef`.
- Kiểm lại trên màn chạy thật (bản dev, chụp 1600×900): 13/13 có thanh MH11 và lưới gọn, không có lỗi trên màn.
- Còn lại, có chủ ý:
  - MH32: lưới nhóm (phía trên) giữ hàng công cụ riêng, vì một màn chỉ có một cặp nút Xuất / Cột.
  - MH23B / MH23C: giữ nút In theo mẫu ở đầu lưới. Đây là mẫu in riêng, khác nút In trang.
  - MH35, thẻ "Tiến độ kế hoạch": nằm ở tệp của dòng TACHZ, chưa sửa.
  - Tiêu đề in: chưa đổi, chờ Q-RS-2.
- Chưa làm: MH23 / MH23A (`ChungTuPage`, ba dòng đang giữ tệp) và KHO11 (TACHZ).

### 4.3 Nhóm B: danh sách chưa có thanh MH11 (11)

**Hiện trạng.**
- Tiêu đề `PageHeader` mang nút Làm mới · In · Hướng dẫn (có màn còn "+ Thêm …") ở góc phải.
- Bộ lọc, ô tìm, thẻ con tự dựng trong thân màn.
- Không có thanh `.ct-toolbar`.

**Sửa.**
- `ThanhDanhSach` (chi nhánh / kỳ nếu màn có lọc; Thêm nếu màn có lập).
- `DataGrid gon`.
- Bỏ nút trên `PageHeader`. Thẻ con của màn chuyển thành `TheDanhSach`.

| Mã | Màn | Tệp | Hiện trạng thêm | Đang giữ tệp |
|---|---|---|---|---|
| MH05 | Công nợ phải trả NCC | `phan-he/mua-hang/han-muc/HanMucPage.tsx` | thẻ con tự dựng (Hạn mức / Đến hạn); thẻ hợp đồng dạng card, không lưới | — |
| MH06 | Tính chiết khấu, thưởng cuối kỳ | `phan-he/mua-hang/thuong/ThuongPage.tsx` | dòng chọn tháng riêng trên lưới | — |
| MH07 | Phân bổ & giá vốn thực tế | `phan-he/mua-hang/phan-bo/PhanBoPage.tsx` | thẻ con tự dựng, chưa có lưới khi trống | — |
| MH09 | Quà tặng | `phan-he/mua-hang/qua-tang/QuaTangPage.tsx` | ô "Kỳ báo cáo" và 4 ô số tự dựng trên lưới | — |
| MH04 | Chính sách thương mại NCC | `phan-he/mua-hang/chinh-sach/ChinhSachPage.tsx` | trang tổng quan dạng thẻ số; nút "+ Thêm chính sách", "Tiện ích" trên đầu | — |
| MH26 | Tách / gộp mã con khi đặt hàng | `phan-he/mua-hang/bien-the/BienTheMatHangPage.tsx` | hai bảng thô, nút "Lưu cấu hình" trên đầu (gần màn cài đặt, xem Q-RS-1, §4.6) | — |
| MH39 | So sánh chính sách giữa các chi nhánh | `phan-he/mua-hang/chinh-sach/SoSanhChinhSachPage.tsx` | bộ lọc dạng chip, bảng ma trận thô, nút "Tạo đơn mua" riêng | — |
| KHO13 | Phân tích chuyển kho | `phan-he/kho/phan-tich-chuyen/PhanTichChuyenKhoPage.tsx` | ô chọn kho tổng / kho xuất dạng `<select>`; 4 thẻ số | KHO13 + DM16 (Nguyễn Văn Thủy) |
| DM16 | Cơ cấu tổ chức | `features/catalog/co-cau/CoCauToChucPage.tsx` | thanh tự dựng (+ Thêm · Xem sơ đồ · ô Tìm kiếm · ô tích); "Giao diện đầy đủ", "…" trên đầu; lưới cây chưa gọn | KHO13 + DM16 (Nguyễn Văn Thủy) |
| ACC95 | Hành trình mặt hàng | `phan-he/kho/hanh-trinh/HanhTrinhMatHangPage.tsx` | chỉ một ô tìm mặt hàng, chưa có thanh | — |
| ACC49 | Tính giá vốn | `phan-he/kho/inventory/InventoryPages.tsx` | khung tham số (phạm vi / công thức / loại kho / tháng / nút Tính) + lịch sử bên trái + lưới chưa gọn | — |

### 4.4 Nhóm C: màn không phải danh sách (8), chờ chốt khuôn

Các màn này: MH12 Cài đặt mua hàng, MH18 Công thức đặt hàng, ACC49A Công thức giá vốn, MH20 Nhập dữ liệu khởi đầu, MH00 Tổng quan và dữ liệu mẫu, MH13 Tài liệu thiết kế dữ liệu mua hàng, MH28 Phân tích hàng hoá và giá vốn (tài liệu), BH29 Biểu đồ bán hàng.

Tệp của từng màn:
- `phan-he/mua-hang/cai-dat/CaiDatMuaPage.tsx`;
- `ton-max/CongThucPage.tsx`;
- `phan-he/kho/inventory/CongThucGiaVonPage.tsx`;
- `khoi-dau/KhoiDauPage.tsx`;
- `tong-quan/TongQuanMuaPage.tsx`;
- `csdl/CsdlPage.tsx`;
- `HieuNghiepVuPage.tsx`;
- `phan-he/ban-hang/bieu-do/BieuDoBanHangTabs.tsx`.

**Điểm chung.** Đều dùng `PageHeader` mang nút Làm mới · In · Hướng dẫn, thân màn là biểu mẫu / thẻ / văn bản / biểu đồ. MH11 không có khuôn cho loại màn này.

**Đề xuất cho Q-RS-1.** Một thanh chung cho màn không phải danh sách:
- `ThanhDanhSach` không có lưới, chỉ có Làm mới · In · Hướng dẫn và nút chính của màn (Lưu cấu hình, Nạp dữ liệu, Xuất báo cáo);
- bỏ nút trên `PageHeader`;
- thân màn giữ nguyên.

Như vậy mọi màn cùng một chỗ đặt nút.

### 4.5 Nhóm D: lời nhắc, lỗi hiển thị, chưa đủ dữ liệu (15)

| Mã | Màn | Vấn đề | Sửa đề xuất |
|---|---|---|---|
| MH24, MH25 | Sổ kho / Tồn kho theo mặt hàng (`phan-he/mua-hang/bao-cao-kho/BaoCaoKhoPages.tsx`) | Lời nhắc "…rồi bấm **Tìm kiếm**". Nút Tìm kiếm nằm trong ngăn lọc bên phải, không thấy trên màn. | Lời nhắc nói đúng chỗ: "bấm biểu tượng Lọc rồi Tìm kiếm"; hoặc đưa nút Xem lên thanh. |
| KHO06, ACC82 | Thẻ kho / Sổ chi tiết hàng hoá (`phan-he/kho/inventory/InventoryPages.tsx`) | "Chưa chọn mặt hàng, bấm vào ô **Mã hàng ở trên**". Ô Mã hàng nằm trong ngăn lọc đang đóng. | Đưa ô chọn mặt hàng lên thanh (như ô tìm ACC95), hoặc mở sẵn ngăn lọc khi chưa chọn mặt hàng. |
| MH19 | Điều chuyển hàng về cửa hàng (`phan-he/mua-hang/ton-max/ChuyenShopPage.tsx`) | Mặc định chọn 2 / 3 chi nhánh. Chữ đỏ "Chi nhánh CN01 không có kho" giữa màn, như lỗi hệ thống. | Bỏ chi nhánh không có kho khỏi lựa chọn mặc định, hoặc báo bằng dòng nhắc nhẹ trên lưới, không bằng chữ đỏ. |
| MH10 | Nhật ký mua hàng (`phan-he/mua-hang/nhat-ky/NhatKyMuaPage.tsx`) | Danh sách không phải `DataGrid` (không lọc cột, không Cột / Xuất); có nút "+ Thêm" trên màn nhật ký chỉ đọc. | `DataGrid gon`; bỏ hoặc giải thích nút Thêm. |
| MH38 | Bảng giá mua | Chỉ hiện "Chưa đủ điều kiện để so sánh giá" khi chưa chọn chi nhánh. Thanh đúng. | Kiểm lại lưới khi có dữ liệu. |
| BH01, BH02, BH03, BH05, ACC84, ACC64, ACC65, HH01 | Báo cáo bán hàng, nhật ký bán, thuế, chuyển kho | Thanh đúng. Kỳ mặc định (hôm nay / đầu tháng) không có số liệu ở bản cài thử, nên chưa thấy lưới. | Kiểm lại với kỳ có số liệu. Nếu lưới chưa gọn thì đưa vào nhóm A. |

### 4.6 Câu hỏi chốt

- **Q-RS-1.** Màn không phải danh sách (nhóm C, và MH26) dùng chung thanh `ThanhDanhSach` không lưới như đề xuất ở §4? Hay giữ `PageHeader` có nút?
- **Q-RS-2.** Báo cáo dạng in (ACC38, ACC64, ACC65, ACC83, KHO07, KHO11) có giữ dòng tiêu đề lớn "BẢNG KÊ… / TỔNG HỢP… / Từ ngày… đến ngày…" giữa màn không? Hay chỉ hiện khi In / Xuất? MH11 không có dòng này.
- **Đã chốt 19/12/2026** (người chỉ đạo được giao toàn quyền View Framework): Q-RS-1 = thanh nút biểu tượng chung, không giữ `PageHeader` có nút chữ; Q-RS-2 = tiêu đề lớn chỉ hiện khi In / Xuất. Chi tiết và cách thi hành ở cấp khung: §5.3, §5.4. <!-- [2026-12-19 10:29 AM Võ Hoàng] PHASE-047 — chốt Q-RS-1, Q-RS-2 (đóng góp) -->

### 4.7 Thứ tự sửa đề xuất

1. **Nhóm A** (16 mục, 9 tệp, cùng một cách sửa). Làm trước, vì thay đổi nhỏ và đều nhau. Bỏ qua tệp đang có người giữ (ChungTuPage, TonTheoHoaDonPage), hoặc nhờ người giữ làm luôn.
2. **Nhóm D**, phần lời nhắc (MH24, MH25, KHO06, ACC82) và MH19, MH10: sửa chữ và trạng thái mặc định.
3. **Nhóm B** (11 mục): mỗi màn một lát. KHO13, DM16 chờ dòng KHO13 + DM16 của Nguyễn Văn Thủy xong, hoặc nhờ Thủy theo §3g trong dòng đó.
4. **Nhóm C**: sau khi chốt Q-RS-1.

Mỗi lát sửa cần giữ chỗ riêng ở [CLAIMS](../CLAIMS.md) (mã S047 do chủ dự án cấp trong [40 · Checklist](40-MASTER-CHECKLIST.md)). Sửa xong: chụp lại đúng màn đó trên bản cài đã cập nhật, rồi đánh dấu vào mục này.

## 5. Rà soát toàn bộ màn theo khuôn MH11, sửa ở cấp khung (19/12/2026)
<!-- [2026-12-19 10:29 AM Võ Hoàng] PHASE-047 — rà soát 279 màn trên bản cài dựng lại (7c40431e), sửa ở cấp khung; chốt Q-RS-1, Q-RS-2 (đóng góp) -->

Rà §4 mới phủ Mua, Bán, Kho, Danh mục (83 màn). Lượt này rà **mọi màn có trong menu** của open-ketoan (phân hệ cũ và `modules/*`), từ mã tới giao diện chạy thật, rồi sửa ở **cấp khung**: sửa một chỗ dùng chung để cả nhóm màn cùng theo khuôn. Không sửa lắt nhắt từng màn.

Khuôn chuẩn vẫn là MH11 ([BIZCITY-EXTENSION §3g](../../contracts/BIZCITY-EXTENSION-v1.md), §4). Các mục chính:
- hàng thẻ (nếu có);
- một thanh nút: trái là Chi nhánh và Kỳ; phải là Thêm, Làm mới, Nhập, Xuất, In, Bộ lọc của tôi, Lọc, Cột, Hướng dẫn;
- không có dòng tiêu đề trùng;
- lưới gọn, không có hàng công cụ riêng;
- có dòng Cộng và chân "Tổng số".

### 5.1 Cách rà

| Bước | Công cụ | Kết quả |
|---|---|---|
| Gom màn | đọc `apps/web/src/phan-he/*/menu.ts` và `modules/*/web/index.tsx` | 279 màn (ke-toan 110, mua-hang 40, he-thong 18, nhân sự 18, ban-hang 16, tai-san 16, kho 12, pos 12, dev 9, thue 8, quy 6, api 4, module khác 10) |
| Nối màn ↔ tệp | lần `<Route>` tới tệp màn | 275 / 279 (4 màn là route động của module) |
| Đo giao diện thật | trình duyệt không giao diện, đăng nhập tài khoản mẫu của bản cài, mở từng màn, đo DOM và chụp ảnh | mỗi màn: tiêu đề hiện, số thanh `.ct-toolbar`, đầu trang và nút đầu trang, số lưới / lưới gọn / hàng công cụ, bảng `<table>` thô, nút và ô ngoài thanh |
| Đo mã | `node scripts/view-framework/do-view-framework.mjs` | 803 tệp, 479 màn, 85 % "màn sạch"; 87 tệp còn `<table>` thô; 642 mã màu hex; 4 948 `style=` |

Ảnh chụp chỉ lưu trên máy rà, không đưa vào repo.

### 5.2 Kết quả trước khi sửa (bản cài 7c40431e)

| Nhóm | Số màn | Nghĩa | Nguyên nhân chung |
|---|---:|---|---|
| Đạt | 157 | có thanh MH11, lưới gọn hoặc không có lưới, không có tiêu đề trùng | — |
| A — lưới chưa gọn | 46 | có thanh nhưng lưới còn hàng "số dòng · Xuất · Cột" riêng | 40 / 46 là báo cáo dựng bằng `FilterLayout` / `ReportSideLayout`; màn không khai `gon` + `bang` |
| A2 — bảng thô | 3 | có thanh, bảng tự dựng `<table>` | HT18 (cây hành trình), KH02, MH10 (ngoại lệ đã ghi ở S047-32) |
| B — danh sách chưa có thanh | 39 | có lưới / bảng nhưng chỉ có `PageHeader` với nút chữ | `PageHeader` vẽ tiêu đề lớn + nút chữ, không theo khuôn |
| C — màn không phải danh sách | 29 | cài đặt, bảng điều khiển, công cụ dev | như B |
| Thanh + đầu trang | 3 | ACC8, ACC9, B09: báo cáo có thanh nhưng Xuất Excel nằm ở đầu trang | nút chữ riêng của màn trên `PageHeader` |
| Lỗi dữ liệu / cấu hình | 2 | DEV03 (chưa cấu hình Loki), MH19 (chi nhánh CN01 chưa có kho) | không phải lỗi giao diện |

**Kết luận:** gần hết chỗ lệch (≈ 117 / 122) đến từ **ba khung dùng chung**: `PageHeader`, khung báo cáo, `DataGrid`. Từng màn gần như không viết sai. Vì vậy sửa ở ba khung đó.

### 5.3 Quyết định (người chỉ đạo được giao toàn quyền View Framework, 19/12)

- **Q-RS-1 — chốt:** màn không phải danh sách, và màn chỉ có `PageHeader`, dùng **cùng một thanh nút biểu tượng** như MH11:
  - việc riêng của màn (nút chữ chính) đứng đầu hàng;
  - sau đó là Làm mới · Xuất Excel · In · Thiết lập cột · Hướng dẫn.

  Không còn dòng tiêu đề lớn trên màn hình. Tên và mã màn đã có ở thẻ màn.
- **Q-RS-2 — chốt:** tiêu đề lớn của màn và của báo cáo dạng in **chỉ hiện khi In / Xuất** (đầu trang in có tên đơn vị, tên báo cáo). Trên màn hình không hiện, như MH11.
- **Lưới chính:** màn có **đúng một** lưới (không tính lưới trong hộp thoại, ngăn kéo, lưới lồng) thì:
  - lưới đó tự gọn;
  - Xuất / Cột nằm trên thanh nút của màn.

  Màn nhiều lưới (bảng điều khiển, màn ghép) giữ hàng công cụ của từng lưới. Màn tự nối `bang` thì khung không nối thêm. `gon={false}` là màn chủ ý giữ hàng công cụ.

### 5.4 Sửa ở cấp khung

| Khung | Đổi | Nhóm được sửa |
|---|---|---|
| `components/khung/BangChinh.tsx` (mới) | `KhungBangChinh` đặt quanh mỗi thẻ màn (`TabWorkspace`): lưới tự đăng ký làm ứng viên; thanh nút tự đăng ký làm chỗ đặt nút, theo thứ tự ưu tiên: thanh của màn trước, đầu trang sau. Đúng một ứng viên ⇒ lưới gọn, nút lên thanh. Luật thuần `chonLuoiChinh` có test. | A, B |
| `DataGrid` (lưới lõi và lưới app) | gọi `useLuoiChinh`; màn không phải khai gì | A, B |
| `ThanhDanhSach`, `ReportSideLayout` | không có `bang` thì nhận Xuất / Cột của lưới chính; bảng lọc có nút Xuất riêng (mẫu báo cáo có đầu trang) thì giữ nút đó | A |
| `FilterLayout` | thêm `xuat`: nút Xuất Excel riêng của báo cáo đặt trong bảng lọc ⇒ thanh hiện biểu tượng Xuất | Thanh + đầu trang (ACC8, ACC9, B09) |
| `PageHeader` | vẽ thành thanh nút biểu tượng (`.ct-toolbar.dau-trang-thanh`):<br>• tên, mã màn chỉ hiện khi in;<br>• mô tả ngắn vào chú thích của nút Hướng dẫn;<br>• nhận Xuất / Cột của lưới chính khi màn không có thanh riêng. | B, C |
| CSS (`theme.css`, `giao-dien-xanh.css`) | bố cục thanh đầu trang; nút Hướng dẫn cùng kiểu nút biểu tượng; luật ẩn đầu trang của báo cáo coi biểu tượng mô tả là nút trùng | B, C |

### 5.5 Kết quả sau khi sửa

Chụp lại cả 279 màn trên nhánh `feat/s047-ra-soat-khung` (vite của nhánh, API của bản cài).

| Nhóm | Trước | Sau |
|---|---:|---:|
| Đạt | 157 | **245** |
| Lưới chưa gọn (một lưới) | 46 | **0** |
| Danh sách / màn khác chưa có thanh | 68 | **0** |
| Tiêu đề trùng hiện trên màn hình | — | **0** |
| Thanh + Xuất Excel chữ trên đầu trang (ACC8, ACC9, B09) | 3 | **0** |
| Màn nhiều lưới, lưới phụ giữ hàng công cụ (đúng luật §5.3) | — | 9 |
| Còn bảng `<table>` tự dựng | 3 | 23 (xem §5.6; 20 màn được đếm thêm vì nay đã có thanh nên không còn nằm ở nhóm "chưa có thanh") |
| Lỗi dữ liệu / cấu hình | 2 | 2 |

Bộ kiểm trên nhánh:
- typecheck, `kiem-chuan`, OpenSilk Lint: ĐẠT;
- i18n-check: "mới" bằng dev (3367);
- test web: 2 đỏ có sẵn trên dev (`o-ngay-goc`, `i18n/chu`);
- selfcheck: không thêm đỏ mới ngoài nợ có sẵn (SC-DOC-4, SC-UI-5).

### 5.6 Việc còn lại theo màn (lát sau)

| Loại | Màn | Việc |
|---|---|---|
| Bảng nhập dòng tự dựng | KH02, HT16, MH12, MH18, MH26, TNDN03, ACC2, HT13 | chuyển sang `LineGrid` / `BangO` của khung |
| Bảng tài liệu / mẫu in | API02, API03, TI10, TI11, ACC8, ACC9, B01D, MH28, YC01, HT05 | báo cáo dạng mẫu biểu (Q-RS-2): giữ bảng in, ghi `vf-ngoai-le:` có lý do; tài liệu thuần: chuyển sang khối tài liệu chung |
| Cây / nhật ký | HT18 (cây hành trình + nút chuyển dạng đoạn), MH10 (ngoại lệ S047-32) | HT18: dạng xem thành `TheDanhSach`; cây chờ lưới lõi có dòng cha – con (đề xuất lõi) |
| Ma trận / biểu đồ | MH39, BH29, HT06 | ma trận so sánh và bảng kèm biểu đồ: xét từng màn |
| Nút chữ trùng việc khung | DEV01, DEV04, DEV06 ("Tải lại" trùng Làm mới); MH39 ("⤓ Xuất Excel" → biểu tượng Xuất); B01D, TT01 ("Ghi") | bỏ nút trùng; việc lưu của màn giữ nút chữ chính |
| Màn nhiều lưới | ACC51–54 (lưới Xem nhanh), MH32, BH17, BH18, BH19, HT14 | tách thẻ theo `TheDanhSach` để mỗi thẻ một lưới chính |

### 5.7 Đợt 2 — trả nợ theo màn (19/12/2026)
<!-- [2026-12-19 10:05 PM Võ Hoàng] PHASE-047 — rà soát đợt 2: kết quả chuyển bảng thô, bỏ nút trùng, hạ nợ SC-UI-4 (đóng góp) -->

Cách đo bổ sung: phép đo DOM tách `BangDong` (`.bang-dong-khung`) khỏi "bảng thô" — đó là bảng chung của khung (bảng nhập trong phiếu / thẻ cài đặt), không phải nợ.

| Màn | Trước | Sau |
|---|---|---|
| ACC2 | 3 bảng thô (ma trận khoá, danh sách kỳ, nhật ký) | 3 `DataGrid`; ma trận dùng nhóm tiêu đề (`band`) theo nhóm chứng từ, bấm tên hàng / cột vẫn đảo cả hàng / cột |
| API03, KH02, B01D | bảng nhập tự dựng | `BangDong` |
| MH12 | 4 bảng mini | 4 `BangDong` |
| MH18 | 4 bảng `tm-terms` | 2 `BangDong` + `BangO` (khối nhãn / ô) + `BangDong` ví dụ |
| MH26 | 2 bảng thô | `BangNho` (chỉ đọc, gọn, Xuất / Cột lên thanh) + `BangDong` (chọn gộp / tách) |
| BH17 (module POS) | 7 bảng thô, lưới chưa gọn | 9/9 `DataGrid` của ui-kit ở chế độ gọn, 0 bảng thô |
| TNDN03 | bảng thô | giữ, ghi `vf-ngoai-le:` — tờ khai theo mẫu nhà nước (R-VF-3) |
| DEV01, DEV04, DEV06 | nút "Tải lại" trùng Làm mới | bỏ (Làm mới của khung nạp lại mọi truy vấn đang mở) |
| MH39 | nút chữ "⤓ Xuất Excel" | nút biểu tượng Xuất của khung (`NutBang`) |
| B01D | hai nút In (In theo mẫu + In của khung) | nút In theo mẫu mang `nut-in-thanh`, nút In của khung tự ẩn |

SC-UI-4: hạ 10 mục nợ ở `baseline.json` (9 tệp `table` của đợt này + `GiaoHangCaiDat.tsx`); không nợ mới ở SC-UI-1, SC-UI-4, i18n.

Còn lại sau đợt 2: bảng tài liệu markdown (API02, TI11, MH28) và bảng đã có `vf-ngoai-le:` (HT05, HT06, HT13, HT16, ACC8, ACC9, YC01, TI10, MH10, HT18, BH29, MH39) là đúng luật; màn nhiều lưới (ACC51–54, MH32, BH18, BH19, HT14) chờ lát tách thẻ.

### 5.8 Đợt 3 — một kiểu thẻ (19/12/2026)
<!-- [2026-12-19 10:55 PM Võ Hoàng] PHASE-047 — rà soát đợt 3: bỏ thẻ nút to tabs-chinh (đóng góp) -->

BH18 (NT-BH-104) và BH29 (NT-BH-123) dùng thẻ nút to `tabs-chinh` — kiểu thẻ thứ hai, chỉ hai màn này có. Theo khuôn MH11 (một kiểu thẻ toàn hệ thống), hai màn về thẻ gạch chân chung (`.tabs .tab`, cùng cấu trúc `TheDanhSach`); luật CSS `tabs-chinh` bỏ khỏi `giao-dien-xanh.css`. Nút điều hướng `btn-dieu-huong` giữ (không phải thẻ).

Màn tổng quan nhiều khối (BH19, HT14, và lưới Xem nhanh của ACC51–54, MH32): mỗi khối một lưới có hàng công cụ riêng — đúng quyết định 19/12 (nhiều lưới giữ hàng công cụ), không tách thẻ.
