# PHASE-047 · 80 — Bộ khung chung: cần gì → dùng gì
<!-- [2026-12-14 02:05 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — chỉ đạo: danh mục chọn thành phần giao diện cho người đóng góp (S047-7); Võ Hoàng soạn (R-SIG-7) -->
<!-- [2026-12-14 02:05 PM Võ Hoàng] PHASE-047 — S047-7: danh mục chọn thành phần, một cửa import components/khung (đóng góp) -->

Bảng tra trước khi viết màn. Một việc chỉ có **một** thành phần chuẩn ở mỗi phía. Không thấy việc mình cần ⇒ đọc [50-VFER](50-VFER.md), không tự dựng bản mới.

- **Màn của app** (`apps/web/src/phan-he/**`, `features/**`): import từ `@/components/*`; khung màn từ **một cửa** `@/components/khung`.
- **Module** (`modules/<key>/web/**`): chỉ `@ketoan/ui-kit` (R-BOUND, SC-MOD-1). Bản thật do app cấp qua `provideUiKit`.
- **Đích ở lõi**: `@bizcity/web-shell`. Khi lượt đổi nguồn cung (PHASE-046 S046-9x) xong, cột "App" trỏ sang lõi mà không đổi tên / tham số.

Phép kiểm SC-UI-4 chặn màn **mới** tự dựng hộp thoại hoặc viết `<table>` thô ([70](70-SC-UI-4.md)). Ngoại lệ ghi `vf-ngoai-le: <lý do>` ngay tại chỗ.

## 1. Bảng và dữ liệu

| Cần | App | Module | Đích lõi / lượt |
|---|---|---|---|
| Danh sách nhiều dòng: lọc cột, sắp, giãn / ẩn cột, dòng tổng, nhóm, xuất Excel | `DataGrid` (`@/components/DataGrid`) | `DataGrid` | `web-shell/data-grid` · 9c |
| Bảng nhỏ trong một phần của phiếu (tiến độ giao, đối soát, bút toán, phân bổ…): cao theo nội dung, không chân "Tổng số" | `BangNho` (`@/components/khung`) — kiennt, NT-MH-048 | `DataGrid` + `footerLabel={false}` | VFER-005 / `data-grid` chế độ gọn |
| Khối nhãn / giá trị (Hạn trả, CK thanh toán…) + nút nhỏ trong ô | `BangO`, `DongO`, `NutO` (`@/components/khung`) | `Field` | VFER-008 |
| Hàng thẻ có số đếm (lọc nhanh theo nhóm) · dòng nhóm của lưới | `TheDem`, `DongNhom` (`@/components/khung`) | — | VFER-003 |
| Lưới dòng chứng từ **sửa tại chỗ** (thêm / bỏ dòng, ô SL / giá) | `BangDong` (`@/components/khung`, kiennt NT-MH-048): bảng nhỏ / nhập liệu trong phiếu và hộp thoại — khai theo cột, dòng Cộng, dòng nhập thêm ở cuối, khoá khi phiếu đang xem; lưới phiếu phức tạp (ô chọn mã, nhiều cột tính): ghi `vf-ngoai-le:` | ghi `vf-ngoai-le:` | **VFER-005** ([open-silk #704](https://github.com/hoanganh8389/open-silk/issues/704)) |
| Xem nhanh dòng đang chọn + chia khung kéo | `KhungXemNhanh`, `useCaoBangKeo` (`@/components/BangXemNhanh`) | — | VFER-004 ([#703](https://github.com/hoanganh8389/open-silk/issues/703)) |
| Trạng thái (chip) | `ChipTrangThai` (`@/components/khung`), `StatusBadge` (`@/components/ui`) | `StatusBadge` | VFER-006 ([#705](https://github.com/hoanganh8389/open-silk/issues/705)) |
| Thẻ số đầu danh sách | `KpiCards` | `KpiCards` | `web-shell/kpi-strip` (Q046-17) |

## 2. Hộp thoại, ngăn trượt, xác nhận

| Cần | App | Module | Đích lõi / lượt |
|---|---|---|---|
| Hộp nhập liệu giữa màn (xem trước rồi Sửa, Ctrl+S) | `Modal` (`@/components/ui`) | `Modal` | `web-shell/form-kit` · 9d |
| Hộp chung có thanh nút / ô tìm nhỏ | `HopThoaiChung`, `useNutBang` (`@/components/khung`) | `Modal` | VFER-007 |
| Ngăn trượt phải cho việc phụ của phiếu (bấm nền **không** đóng, phóng toàn màn, chồng ngăn) | `NganTruot` (`@/components/NganTruot`) | — | `web-shell/ui-kit` `Sheet` + VFER-007 |
| ~~Ngăn kéo đóng khi bấm nền~~ | `Drawer` — **@deprecated** từ 14/12, giữ cho 6 màn cũ, màn mới dùng `NganTruot` | — | — |
| Hỏi xác nhận / nhập một ô / thông báo (trả Promise) | `hoiXacNhan`, `hoiNhap`, `thongBao` (`@/components/khung`) | — | VFER-007 ([#701](https://github.com/hoanganh8389/open-silk/issues/701)) |
| Hướng dẫn theo màn | `HelpDrawer` | — | lõi `help` (S046-14) |

## 3. Thanh công cụ, lọc, thao tác

| Cần | App | Module | Đích lõi / lượt |
|---|---|---|---|
| Tiêu đề màn (mã màn, nút làm mới / in / trợ giúp) | `PageHeader` | `PageHeader` | `web-shell/ui-kit` · 9b |
| Thanh danh sách (thẻ loại, nút) | `ThanhDanhSach`, `TheDanhSach` (`@/components/khung`) | — | VFER-003 ([#702](https://github.com/hoanganh8389/open-silk/issues/702)) |
| Thanh công cụ danh mục | `CatalogToolbar` | `CatalogToolbar` | VFER-003 |
| Cột Chức năng của dòng (việc chính + ▾) · nút Thêm tách đôi · nút mở danh sách việc | `ChucNangDong`, `NutThemChungTu`, `NutMenu` (`@/components/khung`) | — | VFER-003 |
| Nút chính kèm ▾ (bản cũ, 4 nơi) | `NutMenu` (`@/components/NutMenu`) — trùng tên với bản ở `khung`; màn mới dùng bản `khung` | — | VFER-003 |
| Khung lọc báo cáo / danh sách | `FilterLayout` (`@/components/ReportPanel`), `useBoLoc` (`@/components/khung`) | `FilterLayout` | `web-shell/filter-kit` · 9e |
| Kỳ ngày · chi nhánh | `DateRange`, `BranchSelect` (`@/components/filters`) | `PeriodField`, `BranchPicker` | `filter-kit` · 9e; chi nhánh / kho: **VFER-002** ([#699](https://github.com/hoanganh8389/open-silk/issues/699)) |
| Chọn mã (đối tượng, hàng, danh sách) | `PartnerPicker`, `ItemPicker`, `ListPicker` (`@/components/pickers`) | `ItemPicker` | `web-shell/picker-kit` · 9e; `AccountPicker` ở lại app |


### 3b. Chọn chi nhánh / kho — một cửa (S047-44, S047-45) <!-- [2026-12-15 03:06 PM Võ Hoàng] PHASE-047 — chữ chốt: bộ chọn phạm vi chi nhánh / kho của lõi là đích duy nhất cho lọc; ô chọn MỘT chi nhánh ở form là hợp đồng riêng (đóng góp) -->

Hôm nay có 6 bản: `BranchMultiSelect`, `PanelBranchList` (+ `WarehouseCheckList`), `OChiNhanh`, `CayDonVi` (chế độ tích), `ChonPhamVi` (lõi), `BranchPicker` (chọn một). Lõi `@bizcity/web-shell/scope-selector` (0.8.2) đã có đủ năng lực lọc: cây, danh sách, thẻ kho, chọn nhiều, tích ba trạng thái, tìm không dấu, chỉ đang dùng, mở / thu, chọn hết / bỏ hết (đang tìm thì chỉ dòng thấy), **nháp → Áp dụng**, quyền lọc ở máy chủ qua adapter. ⇒ Không dựng bộ chọn thứ bảy.

| Việc | Dùng | Ghi chú |
|---|---|---|
| **Lọc** theo chi nhánh / kho (danh sách, báo cáo, thanh MH11) | `ScopePanel` / `ScopeSelector` của lõi qua **một adapter của app** trong `@/components/khung` | adapter: cây theo cơ cấu (nút cơ cấu id `dv:<mã>`, không trả ra ngoài), cắt theo chi nhánh làm việc, kho của chi nhánh đã nháp |
| **Nhập** một chi nhánh trên form (chứng từ, danh mục) | `BranchPicker` | không phải bộ lọc: chọn một, thêm nhanh F9 — giữ |
| Chọn **nút** cơ cấu (DM16, "Thuộc SĐTC") | `CayDonVi` chế độ `selected` / `ChonSoDoToChuc` | giữ; chế độ `checkable` thôi dùng sau S047-45 |

Giá trị giữ nguyên hợp đồng cũ để không đổi nghiệp vụ lọc: chi nhánh = mã cách nhau dấu phẩy, rỗng = mọi chi nhánh được phép (khi cắt theo chi nhánh làm việc: liệt kê đúng mã trong nhánh — `tatCaCn`); kho = mã cách nhau dấu phẩy, rỗng = mọi kho của chi nhánh đã chọn; bỏ chi nhánh thì kho của nó rời theo. Khác duy nhất: Áp dụng khi không tích gì = **tất cả** (luật của lõi), thay cho trạng thái "Chưa chọn" (`-`) — người dùng vẫn bỏ chọn rồi tích lại trong nháp.

Lượt: **S047-44** adapter + `OChiNhanh` (thanh MH11) + `BranchMultiSelect`; **S047-45** `PanelBranchList` của ngăn lọc báo cáo, thôi chế độ tích của `CayDonVi`.

## 4. Form và chứng từ

| Cần | App | Module | Đích lõi / lượt |
|---|---|---|---|
| Ô nhập có nhãn, lỗi theo trường | `Field` (`@/components/ui`) | `Field` | `form-kit` · 9d |
| Ô chỉ đọc có nhãn kiểu phần mềm kế toán · lưới chia cột · thẻ | `Field` / `InputField` / `FormGrid` / `FormTabs` / `GroupBox` (`@/components/FormBlocks`) — `Field` này là ô **chỉ đọc**, khác `Field` của `ui` | `FormGrid` (`form-page`) | VFER-008 ([#706](https://github.com/hoanganh8389/open-silk/issues/706)) |
| Đầu phiếu, phần phiếu, nhóm thông tin | `PhanPhieu`, `KhungThongTin`, `NhomThongTin`, `TieuDePhan` (`@/components/khung`) | `DocSheet`, `DocSheetPanel` | VFER-008 |
| Tiền · số | `Money`, `NumInput` (`@/components/ui`) | `Money` | `form-kit` · 9d |
| Ngày | `NgayInput` | `NgayInput` | `filter-kit` `DateInput` |

## 5. Trạng thái màn

| Cần | App | Module | Đích lõi |
|---|---|---|---|
| Đang tải · lỗi (mã lỗi, mã yêu cầu, sửa nhanh) · trống | `Loading`, `ErrorBox`, `Empty` (`@/components/ui` — đã vẽ bằng lõi, S046-9a) | `Loading`, `ErrorBox`, `Empty` | `web-shell/ui-kit` ✅ |
| Nút bị chặn nói lý do | `BlockedHint` (R-BLOCK, SC-UI-1) | — | — |

## 6. Chữ, số, ngày
<!-- [2026-12-14 08:42 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-17: tra cứu i18n -->

| Cần | Dùng | Lưu ý |
|---|---|---|
| Chữ của nút, trạng thái chung | `t('core:…')`, `t('shell:…')` | không khai lại trong phân hệ |
| Chữ nghiệp vụ | `defineMessages('<phân hệ>', { vi, en })` + `useT` | có `useT` ở app / module sau S047-18; trước đó viết tiếng Việt như hiện nay |
| Tiền, số, ngày | `Money`, `NumInput`, `NgayInput` | không gọi `toLocaleString` / `Intl` ở màn |
| So trạng thái, loại | mã (`'posted'`) | không so với `'Đã ghi sổ'` |
