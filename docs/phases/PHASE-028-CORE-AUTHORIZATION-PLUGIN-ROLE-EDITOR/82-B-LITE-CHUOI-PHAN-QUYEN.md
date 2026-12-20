# PHASE-028 · 82 — Phân quyền chuỗi: chốt B-lite, P0 + P1 vá phạm vi KHO01
<!-- [2026-12-19 03:20 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-24/25: ghi chốt B-lite của chủ (18/12) vào main theo R-FLOW-7; chữ chốt P0 + P1 -->

> **Trạng thái:** chủ dự án duyệt **B-lite** ngày 2026-12-18. Tài liệu này là chữ chốt trên `main` (R-FLOW-7). Bản khảo sát đầy đủ (audit, nghiên cứu, 16 mockup, phản biện ba phương án, 28 ca nghiệm thu) nằm ngoài repo và chỉ là bản làm việc. Bản đó khác tài liệu này thì tài liệu này thắng.
> **Việc:** S028-24 (P0), S028-25 (P1). Các pha sau chưa có mã việc. Mỗi pha thêm mã khi giữ chỗ.

## 1. Vấn đề

Bộ tính quyền của lõi (`bizcity_authorization@1`: `authorize`, `explain`, `scopeOf`, `authorizeScoped`, shadow) tính đúng trên tài nguyên. KHO01 thì đi đường riêng: hook `apps/api/src/modules/access/quyen-chi-nhanh.ts` tìm **chi nhánh của yêu cầu** theo thứ tự bản ghi → thân → header `X-Chi-Nhanh`. Bản ghi chỉ được tra cho lệnh đã đăng ký bằng `dangKyChiNhanhBanGhi`.

Ngày 2026-12-18 có 6 test thăm dò chạy trên dữ liệu giả: công tắc `bizcity.authz.branch_scope` bật, kho tổng PT và cửa hàng SD, mỗi thủ kho chỉ có quyền ở chi nhánh của mình. Bốn test đỏ:

| Ca | Thao tác | Kết quả đo | Phải là |
|---|---|---|---|
| H0 | Lan (chỉ SD) lập phiếu xuất từ PT | 403 | 403 (đối chứng, đúng) |
| **H1** | Lan + header `X-Chi-Nhanh: SD` duyệt xuất (`ship`) phiếu nháp xuất từ PT | **200**, trừ tồn PT | 403 |
| **H2b** | Bình (chỉ PT) từ chối (`reject`) thay bên nhận | **200** | 403 |
| H2a | Lan (bên nhận SD) từ chối | 403 | được |
| H3 | Bình nhận (`receive`) thay ở SD | 403 | 403 (đúng) |
| **H4** | Bình lập nháp rồi tự duyệt xuất | **200** | bị chặn (SoD) |
| **H5** | Lan + header SD mở và duyệt điều chỉnh (`adjust`, `adjust-approve`) phiếu xuất ở PT | **200** | 403 |

Nguyên nhân H1, H2, H5:
- Bảy lệnh theo mã (`ship`, `split-z`, `adjust`, `adjust-confirm`, `adjust-approve`, `adjust-cancel`, `einvoice`) không đăng ký chi nhánh của bản ghi. Vì vậy chúng lấy chi nhánh từ header.
- `reject` lại đăng ký **chi nhánh xuất**, trong khi đây là việc của bên nhận.

Nguyên nhân H4: chưa có tách nhiệm (SoD), và `created_by` lưu tên hiển thị chứ không lưu mã người.

## 2. Lựa chọn (chủ duyệt 2026-12-18)

| | Nội dung | Ca nghiệm thu đạt được | Chọn |
|---|---|---|---|
| A | KHO01 đi bộ tính của lõi theo tài nguyên; 9 quyền theo action; SoD | 25 / 28 | phần nền của B-lite |
| **B-lite** | A + việc giao tới **chỗ ngồi** (vai trò @ phạm vi, không thêm bảng), uỷ quyền theo giờ, leo thang theo cây | 28 / 28 | **chọn** |
| B đầy đủ | B-lite + đội nhóm, quyền xem theo thời điểm | 28 / 28 | không, quá tầm |
| C | thêm bảng vị trí (position) làm đơn vị giao việc | 28 / 28 | **bỏ** |

Ba ca A không đạt: việc tới chỗ ngồi, chuyển việc tồn khi đổi người, leo thang.

**Điều kiện mở lại C:** pilot P5 đo tỉ lệ việc rơi vào chỗ ngồi có từ 2 người trở lên cùng ca. Tỉ lệ trên 20% thì mới cân nhắc bảng vị trí.

**Hình dạng B-lite** (không thêm module, không thêm bảng):

| Mã | Thay đổi | Repo | Cần |
|---|---|---|---|
| Δ1 | `valid_until` (giờ phút) cho lần gán vai trò: uỷ quyền theo giờ | open-silk | ADR |
| Δ2 | mở `conditions` của luật, khoá điều kiện `sod` | open-silk | ADR |
| Δ3 | action runtime ghi bằng chứng thẩm quyền vào `audit_logs.after.authz` | open-silk | ADR |
| Δ4 | `entity_tasks` giao tới chỗ ngồi (vai trò @ phạm vi) + `due_at` | open-silk | ADR |
| Δ5 | cột `created_actor`, `edited_actor`, `shipped_actor` (mã người ổn định) trên `stock_transfer_docs`; phiếu cũ để trống, không đoán mã từ tên <!-- [2026-12-20 11:16 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-30: chữ chốt, làm trước P4 --> | open-ketoan | migration 0261 (S028-30) |

## 3. Lộ trình

| Pha | Mục tiêu | Repo | Nghiệm thu |
|---|---|---|---|
| **P0** | giữ hiện trạng bằng test đỏ trong CI | open-ketoan | 6 ca H0–H5 có trong `apps/api/test/` |
| **P1** | hết vượt phạm vi KHO01 | open-ketoan | H1, H2, H5 đạt; không test cũ nào đỏ |
| P2 | tách đơn vị hạch toán khỏi phạm vi giá vốn | open-ketoan | theo PHASE-048 |
| P3 | 9 quyền KHO01 theo action, `impliedBy` từ quyền cũ, bảng trước / sau | open-ketoan | không ai mất quyền ngoài dự kiến |
| P4 | SoD, hiệu lực giờ phút, KHO01 đi `authorizeScoped`, shadow 7 ngày | open-silk (Δ1, Δ2) + open-ketoan (Δ5) | H4 đạt; shadow `only_engine = 0` |
| P5 | việc tới chỗ ngồi, chuyển việc tồn, leo thang | open-silk (Δ4) + open-ketoan | đo tỉ lệ chỗ ngồi ≥ 2 người cùng ca |
| P6 | KHO01 sang `stock-transfer.workflow.yaml` | open-ketoan | test KHO01 hiện có vẫn đạt |
| P7 | bằng chứng thẩm quyền ở sổ, nút "Vì sao" | open-silk (Δ3) + open-ketoan | — |
| P8 | đồng bộ quyền HO → site, đo tải 500 site / 10 cấp / 20.000 người | open-silk benchmarks | công bố số kèm cấu hình |

Mỗi pha có scoreboard khi luật scoreboard của phase (PR #2029) vào `main`.

## 4. Chữ chốt P0 + P1

**P0 (S028-24).** Thêm `apps/api/test/kho01-pham-vi-theo-phia.test.ts` gồm sáu ca H0–H5 ở §1, dữ liệu giả, công tắc phạm vi bật.
- Ca đang sai viết bằng `it.fails` kèm ghi chú lỗ, nên CI xanh mà vẫn giữ bằng chứng.
- Khi lỗ được vá, `it.fails` tự đỏ và buộc người vá đổi sang `it`.
- H4 giữ `it.fails` tới P4.

**P1 (S028-25).** Mỗi lệnh `/api/v1/kho/transfers/:id…` tính phạm vi theo **phía của bản ghi**, đọc ở máy chủ:

| Lệnh | Phía |
|---|---|
| `GET /:id` (S028-29) | một trong hai phía |
| `PUT /:id`, `cancel`, `ship`, `split-z`, `adjust`, `adjust-approve`, `adjust-cancel`, `einvoice` | nguồn (`from_branch_code`) |
| `receive`, `unreceive`, `reject`, `adjust-confirm`, `return`, `settle` (S028-28) | đích (`to_branch_code`) |

- Header `X-Chi-Nhanh` không bao giờ quyết định phạm vi của lệnh theo mã. Đây đã là luật của hook (bản ghi đứng trước header); P1 chỉ đăng ký đủ lệnh.
- `adjust-approve` gác theo nguồn ở P1. Thiết kế đích là "đơn vị hạch toán của nguồn" và chuyển sang ở P2–P4.
- Khi P1 merge, ba ca H1, H2b, H5 đổi từ `it.fails` sang `it`. H2a (bên nhận từ chối được) cũng đổi sang `it`.

**S028-26 · lệnh mới của bên nhận** <!-- [2026-12-19 05:36 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-26: return (PHASE-048 W4a) theo đích; luật cho lệnh mới dưới /:id -->

- `POST /:id/return` (PHASE-048 W4a, #2050) lập phiếu trả nháp cho hàng **đã nằm ở kho nhận**, nên gác theo **đích**. #2050 và #2051 merge cùng ngày; theo luật mặc định của P1 (lệnh mới theo nguồn), `return` đang gác theo chi nhánh xuất: bên nhận bị 403, bên xuất lập được phiếu trả cho hàng ở kho người khác. S028-26 thêm `return` vào danh sách lệnh bên nhận.
- `POST /:id/settle` (PHASE-048 · 17 §2.4): biên bản chênh lệch do bên nhận lập ⇒ là lệnh bên nhận. <!-- [2026-12-19 09:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-28: settle đã vào main ở #2062 mà chưa có trong LENH_BEN_NHAN --> #2062 đã thêm route này (quyền `nhan`) nhưng chưa thêm vào `LENH_BEN_NHAN`, nên lệnh đang gác theo **nguồn**: bên nhận bị 403, bên xuất lập được biên bản cho hàng mình gửi. **S028-28** thêm `settle` vào danh sách, kèm ca H9.
- **Luật cho lệnh mới dưới `/api/v1/kho/transfers/:id/…`:** người thêm lệnh tự quyết phía. Lệnh của bên nhận phải thêm vào `LENH_BEN_NHAN` ở `apps/api/src/modules/access/quyen-chi-nhanh.ts` cùng PR, kèm một ca trong `apps/api/test/kho01-pham-vi-theo-phia.test.ts`. Không thêm thì lệnh gác theo nguồn (an toàn với bên xuất, nhưng bên nhận bị chặn).

**Ngoài P1, ghi để không quên:**
- ~~`GET /:id` chỉ gác theo nguồn~~ ⇒ kéo lên làm ở **S028-29** <!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-29: không chờ P4 -->: bật công tắc chi nhánh thì thủ kho bên nhận không mở được hộp Nhận hàng. Đăng ký chi nhánh bản ghi có thêm `docMotPhia`: lệnh GET đọc được khi làm việc ở **một** trong các phía; lệnh ghi không đổi.
- Ma trận trường logic → cột thật (Document Framework) thuộc PHASE-048, không làm ở đây.

**Kiểm bằng:** `npx vitest run apps/api/test/kho01-pham-vi-theo-phia.test.ts` và các test KHO01 hiện có (`phieu-chuyen-kho`, `phan-quyen-chi-nhanh`, `phan-quyen-pham-vi-chi-nhanh`, `nt-bh-107-duyet-de-nghi-shop-nhan`, `nt-kho-014-tra-phan-nhan-thieu`).

## 5. Chữ chốt P3 — tách quyền KHO01 theo thao tác (phương án A)
<!-- [2026-12-19 07:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: chữ chốt P3, chủ chọn phương án A (tách ở app, không đổi lõi) -->

> **Việc:** S028-27. Chủ chọn **phương án A** ngày 2026-12-19: tách ở open-ketoan bằng sổ màn hình `dangKyManHinh`, không đổi lõi.
> Phương án B (lõi cho quyền module kéo theo quyền module) bỏ: lõi chỉ cho quyền lõi kéo theo quyền module.
> **Mã:** xong ở `feat/s028-27-tach-quyen-kho01`: migration `db/migrations/0259_kho01_tach_quyen.sql`, nghiệm thu `apps/api/test/kho01-tach-quyen.test.ts`. <!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: mã xong; số 0259 vì S048-18 nhường -->

### 5.1. Hiện trạng (đọc ở `origin/main` 2026-12-19)

KHO01 có 5 thao tác (`apps/api/src/phan-he/kho/man-hinh-kho.ts`) cho 15 lệnh ghi:

| Thao tác · quyền | Lệnh | Vai trò mặc định (manifest) |
|---|---|---|
| `xem` · `kho:chuyen-kho-xem` | `GET` | owner, chief_accountant, accountant, viewer, auditor, developer, staff |
| `them` · `kho:chuyen-kho-lap` | tạo, `split-z`, `return` | owner, chief_accountant, accountant, staff |
| `sua` · `kho:chuyen-kho-sua` | `PUT /:id`, **`ship`**, `adjust`, **`adjust-approve`**, `adjust-cancel`, `einvoice` | owner, chief_accountant, accountant |
| `nhan` · `kho:chuyen-kho-nhan` | `receive`, `unreceive`, `adjust-confirm`, `settle` | owner, chief_accountant, accountant, staff |
| `huy` · `kho:chuyen-kho-huy` | `cancel` (nguồn), **`reject`** (đích) | không khai (chỉ qua `documents:write`) |

Ba chỗ gộp sai:
1. **Sửa = duyệt.** Ai sửa được phiếu nháp thì cũng duyệt xuất được (`ship` trừ tồn, ghi sổ), và cũng duyệt điều chỉnh được (`adjust-approve` ghi sổ). Không tách được người lập với người duyệt, kể cả ở mức vai trò.
2. **Huỷ = từ chối.** Một quyền cho cả việc của bên xuất (`cancel`) lẫn việc của bên nhận (`reject`). P1 đã sửa phía chi nhánh, nhưng muốn cho thủ kho cửa hàng từ chối mà không huỷ phiếu xuất thì vẫn không được.
3. **Mở điều chỉnh = duyệt điều chỉnh.** `adjust` và `adjust-approve` cùng một quyền.

**Hai đường duyệt xuất không qua `ship`** <!-- [2026-12-19 09:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: hai cửa duyệt xuất khác đọc thấy khi chuẩn bị mã -->. Tách quyền của riêng lệnh `ship` thì hai đường này vẫn đi vòng qua `duyet-xuat`:
- `PUT /:id` với `mode: 'ship'`: sửa phiếu nháp rồi duyệt xuất luôn, chỉ cần `sua`. P3 đòi thêm `duyet-xuat` trong lệnh; ngày đầu không ai mất quyền vì `duyet-xuat` được chép từ `sua`.
- `POST /api/v1/kho/transfers` với `mode` khác `draft` (mặc định): lập và xuất luôn, chỉ cần `them`. Vai trò `staff` có `them` mà không có `sua`, và nút lập chuyển kho từ đơn bán (`modules/phieu-ban/api/order-service.ts`) đang dùng đường này. Đòi thêm `duyet-xuat`, theo **Q-P3-3** (§5.5).

### 5.2. Sau P3: 9 quyền

| Thao tác mới (khoá trong mã viết liền: `duyetXuat`, `dieuChinh`, `duyetDieuChinh`, `tuChoi`) | Quyền | Loại | Lệnh lấy ra từ | Vai trò mặc định = của quyền cũ |
|---|---|---|---|---|
| `duyet-xuat` | `kho:chuyen-kho-duyet-xuat` | ghi | `ship` ← `sua`; lập và xuất luôn ← `them` (Q-P3-3) | owner, chief_accountant, accountant, staff |
| `dieu-chinh` | `kho:chuyen-kho-dieu-chinh` | ghi | `adjust`, `adjust-cancel` ← `sua` | owner, chief_accountant, accountant |
| `duyet-dieu-chinh` | `kho:chuyen-kho-duyet-dieu-chinh` | ghi | `adjust-approve` ← `sua` | owner, chief_accountant, accountant |
| `tu-choi` | `kho:chuyen-kho-tu-choi` | huy | `reject` ← `huy` | không khai (như `huy`) |

Năm quyền cũ giữ nguyên tên. Sau P3: `sua` còn `PUT /:id`, `einvoice`; `huy` còn `cancel`; `them` còn tạo, `split-z`; `nhan` thêm `return` (Q-P3-1).

**Không ai mất hay được thêm quyền ở ngày đầu:**
- Quyền lõi kéo theo quyền mới theo loại thao tác như quyền cũ (`ghi` ← `documents:write`, `huy` ← `documents:write`; `man-hinh.ts`), nên vai trò có `documents:write` giữ nguyên.
- Vai trò mặc định trong manifest chép từ quyền cũ.
- **Migration dữ liệu** (không thêm bảng): với mỗi dòng `tenant_role_rules` còn hiệu lực (`removed_at IS NULL`) có quyền cũ `kho:chuyen-kho-sua` / `kho:chuyen-kho-huy`, ghi thêm một dòng cho từng quyền mới tách ra từ nó, **cùng `effect`**. Chép cả `deny`: vai trò đang **Cấm** `sua` mà không chép thì tự nhiên được duyệt xuất. Ghi chú dòng: "P3 tách quyền KHO01, chép từ <quyền cũ>". Idempotent: bỏ qua nếu dòng mới đã có.
- Quyền `*` / `kho:*` khớp quyền mới như cũ (mẫu quyền của bảng cho `*`).

**Ai mất gì ở ngày đầu** <!-- [2026-12-20 12:06 AM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: hệ quả khi chép Cấm, đo bằng test -->:
- Vai trò mặc định: không ai mất; `staff` được thêm `ship`.
- Vai trò đơn vị đang **Cấm** `sua` mà vẫn lập được phiếu: lưu nháp được, **không lập và xuất luôn được nữa**, vì Cấm chép sang `duyet-xuat` và Cấm thắng Cho. Chọn phía chặt: không chép thì họ duyệt được phiếu nháp của người khác. Muốn cho lại thì gỡ dòng Cấm `duyet-xuat` ở HT12.
- Vai trò đơn vị **tạo sau** migration chỉ Cho `lap`: lưu nháp được, muốn xuất luôn phải Cho thêm `duyet-xuat`.

### 5.3. Mã đã đổi

| Tệp | Đổi |
|---|---|
| `apps/api/src/phan-he/kho/man-hinh-kho.ts` | thêm 4 thao tác |
| `apps/api/src/phan-he/kho/bizcity.module.json` | khai 4 quyền, nhãn tiếng Việt, vai trò mặc định như §5.2 |
| `apps/api/src/phan-he/kho/phieu-chuyen-kho.ts` | 6 lệnh `ship`, `adjust`, `adjust-cancel`, `adjust-approve`, `reject`, `return` đổi `quyenThaoTac(...)`; `PUT /:id` với `mode: 'ship'` đòi thêm `duyet-xuat`; lập và xuất luôn theo Q-P3-3 |
| `apps/web/src/phan-he/kho/chuyen-kho/**` | nút Duyệt xuất / Điều chỉnh / Duyệt điều chỉnh / Từ chối đọc thao tác mới thay `tt.sua` / `tt.huy` |
| `db/migrations/0259_kho01_tach_quyen.sql` | chép dòng `tenant_role_rules` như §5.2, thêm `lap` (chỉ Cho) → `duyet-xuat` (Q-P3-3) |
| HT12 "Sửa vai trò" | không đổi mã: bảng chức năng × thao tác đọc sổ màn hình, cột "Khác" hiện 4 thao tác mới |

### 5.4. Nghiệm thu

1. **Bảng trước / sau** sinh bằng test: mỗi vai trò mặc định × 15 lệnh, đọc kết quả `authorize` trước migration và sau migration. Hai bảng **phải bằng nhau** từng ô. Bảng in vào bằng chứng của PR.
2. Vai trò thuê bao **Cho** `sua` → sau migration vẫn duyệt xuất được; vai trò **Cấm** `sua` → vẫn không duyệt xuất được.
3. Bỏ `duyet-xuat` khỏi vai trò kế toán (HT12) → kế toán vẫn sửa phiếu nháp, nhưng `ship` trả 403. Đây là chỗ mà trước P3 không làm được.
4. Thủ kho cửa hàng chỉ có `tu-choi` + `nhan` → từ chối được, `cancel` trả 403.
5. `kho01-pham-vi-theo-phia` (13 ca sau S028-28) và các test KHO01 ở §4 vẫn đạt.
6. Vai trò có `sua` mà không có `duyet-xuat` → `PUT /:id` với `mode: 'ship'` trả 403, phiếu còn nháp.
7. Vai trò có `them` mà không có `duyet-xuat` → lập nháp được, lập và xuất luôn trả 403. `staff` mặc định vẫn lập và xuất luôn được (Q-P3-3); bảng ở mục 1 ghi riêng việc `staff` được thêm `ship`.

**Ngoài P3:** tách nhiệm theo **người** (người lập không tự duyệt cùng phiếu, H4) cần cột `*_actor` (Δ5) và điều kiện SoD (Δ2), là P4. P3 chỉ cho tách theo **vai trò**.

### 5.5. Câu hỏi cho chủ — đã chốt 2026-12-19
<!-- [2026-12-19 07:19 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: chủ duyệt Q-P3-1, Q-P3-2 theo đề xuất -->

| Mã | Câu hỏi | Chốt |
|---|---|---|
| Q-P3-1 | `return` (lập phiếu trả, việc của bên nhận) đang dùng quyền `them` (lập phiếu). Chuyển sang `nhan`? | **Chuyển sang `nhan`** (chủ duyệt): người nhận hàng là người trả hàng. Đây là thay đổi có chủ ý: vai trò có `nhan` mà không có `them` được thêm `return`, vai trò có `them` mà không có `nhan` mất `return`. Bảng trước / sau ghi riêng hai nhóm đó |
| Q-P3-2 | `unreceive` (bỏ nhận, đảo sổ) tách khỏi `nhan`? | **Chưa tách** (chủ duyệt). Thêm khi có người dùng xin; tách sau vẫn theo cách chép dòng ở §5.2 |
| Q-P3-3 <!-- [2026-12-19 09:02 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: câu hỏi mới, chờ chủ --> | Lập phiếu và **xuất luôn** (`POST` không phải nháp) đang chỉ cần `them`. Có đòi thêm `duyet-xuat` không? | **Có** (chủ duyệt 2026-12-19) <!-- [2026-12-19 09:18 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: chủ chốt Q-P3-3 -->. Đồng thời cho `staff` quyền `duyet-xuat` mặc định và chép `duyet-xuat` từ dòng Cho `lap` của vai trò đơn vị, để bán hàng không gãy ngày đầu. Đổi lại: những người này duyệt xuất được cả phiếu nháp do người khác lập (trong chi nhánh mình); đơn vị muốn chặt thì bỏ quyền ở HT12. Không đòi thì bỏ `duyet-xuat` của một vai trò vẫn để vai trò đó lập và xuất luôn |
