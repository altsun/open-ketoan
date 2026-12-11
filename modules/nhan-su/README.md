# Nhân sự (`nhan-su`)

<!-- [2026-12-07 08:28 AM khanhtd] PHASE-044 — B1 (S044-3): nghiệp vụ hồ sơ nhân viên, hợp đồng lao động (đóng góp) -->
<!-- [2026-12-09 12:20 PM khanhtd] PHASE-044 — B2 (S044-4): bảng lương tính thử — nghiệp vụ, action, màn NSU04, test (đóng góp) -->
<!-- [2026-12-11 04:10 PM khanhtd] PHASE-044 — B4–B5 (S044-6, S044-7): duyệt, ghi sổ bảng lương, tạm ứng, chi lương, nộp cơ quan (đóng góp) -->

Module nhân sự – lương của PHASE-044 ([kế hoạch](../../docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md)). Đợt B1: hồ sơ nhân viên và hợp đồng lao động. Đợt B2: bảng lương tính thử. Đợt B4: duyệt (phân tách nhiệm vụ), ghi sổ bảng lương (`payroll`). Đợt B5: tạm ứng, chi lương, nộp BH / KPCĐ / thuế (`manual_journal`).

## Nghiệp vụ

- **Hồ sơ nhân viên** (`mod_nhan_su.employees`, `dependents`): mã nhân viên **trùng mã Danh mục nhân viên DM04** của Core (`dimensions` kind `employee`). Mã này là chiều nhân viên trên sổ (141, …). Module không tự ghi DM04: màn thêm mã vào DM04 qua `PUT /api/v1/dimensions/:kind/:code` (kind `employee`) bằng phiên người dùng (quyền `catalog:write`), rồi mới lưu hồ sơ.
  - Bắt buộc: mã, họ tên, ngày vào làm, chi nhánh, vùng lương. CCCD (12 số) hoặc MST (10 / 12 số) sai dạng → chặn; để trống → nhắc.
  - Trùng mã / CCCD / MST với hồ sơ khác → chặn. MST người phụ thuộc trùng với nhân viên khác trong cùng kỳ → cảnh báo.
  - Không xoá hồ sơ (ECP-13), chỉ ngừng dùng / dùng lại. Mã không đổi sau khi lập.
  - CCCD, MST, số tài khoản không hiện ở danh sách, không ghi log, không vào sổ.
- **Hợp đồng lao động** (`mod_nhan_su.contracts`): thử việc / xác định thời hạn / không xác định thời hạn. Luồng: bản nháp → kế toán trưởng duyệt → đang hiệu lực → chấm dứt. Bản nháp huỷ được (giữ bản ghi). Hợp đồng đã duyệt không sửa được, phải lập hợp đồng mới.
  - Kiểm theo thư viện `vn.tham-so-phap-ly` tại ngày bắt đầu hợp đồng: lương cơ bản ≥ lương tối thiểu vùng, thử việc trong hạn của mức công việc, hợp đồng xác định thời hạn ≤ 36 tháng. Căn cứ (phiên bản thư viện, tham số) lưu ở `contracts.checks`.
  - Chặn hợp đồng xác định thời hạn lần thứ ba; chặn chồng thời gian với hợp đồng khác. Sắp hết hạn trong 30 ngày → nhắc.
  - Khi duyệt, kiểm lại toàn bộ luật tại thời điểm duyệt; lệch phiên bản → `CONFLICT`.

- **Bảng lương tính thử** (`mod_nhan_su.payroll_runs`, `payroll_lines`): một bảng cho một kỳ × một chi nhánh (mỗi cặp một bảng chưa huỷ). Chưa ghi sổ, chưa duyệt.
  - Lập bảng: lấy nhân viên đang dùng của chi nhánh có hợp đồng đã duyệt giao với kỳ (nhiều hợp đồng thì lấy hợp đồng bắt đầu muộn nhất), mặc định đủ công, tính ngay.
  - Nhập theo dòng: công hưởng lương, nghỉ không lương, giờ làm thêm (ngày thường / nghỉ tuần / lễ), giờ đêm, khoản khoán / thưởng / ăn ca, tạm ứng, thu hồi, trừ khác. **Tính lại** là tính lại cả bảng với dữ liệu hiện hành; dòng nào có lỗi chặn thì không ghi gì.
  - Lương, phụ cấp tính đóng BHXH (`contracts.ins_allowance`), có đóng bảo hiểm lấy từ hợp đồng. Đoàn viên, cư trú (`employees.union_member`, `tax_resident`), người phụ thuộc lấy từ hồ sơ.
  - Tham số pháp lý đọc ở thư viện `vn.tham-so-phap-ly` tại **ngày cuối kỳ** (bảng mã ở `PAY_PARAM_CODES`); thiếu mã → `NS_LIB_PARAM_MISSING`. Chính sách đơn vị chưa có ở thư viện (đoàn phí, ngưỡng ngày không đóng BH, mức miễn ăn ca, trần thu hồi) người lập nhập ([00 §8.3](../../docs/phases/PHASE-044-NHAN-SU-LUONG/00-MASTER-PLAN.md)). Cả hai lưu vào bảng lương làm căn cứ.
  - Miễn thuế tiền làm thêm theo `TNCN_MIEN_LAM_THEM_BAN_DEM` của thư viện (Q044-6 chờ kế toán trưởng); màn ghi rõ đang tính theo cách nào.
  - Cá nhân không cư trú: chặn (`NS_LUONG_NON_RESIDENT`), thuế 20% làm ở B9. Huỷ bảng nháp thay cho xoá.

- **Duyệt và ghi sổ bảng lương** (B4, [api/duyet-luong.ts](api/duyet-luong.ts)): nháp → gửi duyệt (khoá bảng) → duyệt 1 hoặc 2 cấp (cài đặt `bizcity.nhan_su.approval_levels`) → ghi sổ → đã chi lương. Trả lại đưa bảng về nháp; bỏ ghi sổ (khi chưa có phiếu chi / nộp) huỷ chứng từ trong sổ và đưa bảng về nháp, ghi sổ lại là phiên bản kế tiếp cùng `docKey`.
  - Phân tách nhiệm vụ (`NS_BL_SOD`, 403): người tính lại lần cuối và người gửi duyệt không được duyệt; hai cấp phải là hai người.
  - Ghi sổ dựng chứng từ `payroll` ([api/domain/so-sach.ts](api/domain/so-sach.ts)): nhóm chi phí theo hồ sơ (`cost_group`), đoàn phí / thu hồi / khoản trừ khác theo lý do loại `journal` ở cài đặt, đối tượng nhận BH / KPCĐ / thuế ở cài đặt `remit_*`. Thiếu lý do → `NS_SO_REASON_MISSING`. `advance` gửi 0 vì tạm ứng đã ghi Nợ 334 lúc chi.
  - Nhóm lương bảo mật (`employees.confidential`): người không có quyền `nhan-su:luong-bao-mat-xem` thấy tên, không thấy số.
- **Chi lương, nộp cơ quan** (B5, [api/chi-luong.ts](api/chi-luong.ts), bảng `payroll_payments`): mỗi phiếu là một chứng từ `manual_journal` một dòng theo lý do loại `journal` (Nợ 334 / 338x / 3335 — Có tiền mặt hoặc ngân hàng, kế toán khai ở lý do; chi tiền mặt và chuyển khoản là hai lý do). Lý do mặc định ở cài đặt, người lập chọn lý do khác được. Không dùng `supplier_payment`: luật trả nhà cung cấp luôn ghi Nợ tài khoản phải trả NCC, không theo lý do.
  - Tạm ứng lương: chỉ khi bảng kỳ đó còn nháp (`NS_CHI_RUN_LOCKED`); phiếu mang `employee` nên 334 theo dõi từng người; bảng lương trừ tạm ứng đã chi khi tính.
  - Chi lương: mỗi người một phiếu đúng số còn phải chi = thực lĩnh − tạm ứng; chi vượt → `NS_CHI_OVERPAID`; chi đủ mọi người → bảng "đã chi lương".
  - Nộp BHXH / BHYT / BHTN / KPCĐ (gồm đoàn phí) / thuế TNCN theo số còn phải nộp của bảng, nộp từng phần được; đối tượng nhận lấy ở cài đặt và phải có sẵn ở danh mục đối tượng.
  - Huỷ phiếu = huỷ chứng từ trong sổ (đảo bút toán), giữ bản ghi. Đối chiếu 334: so số còn phải chi với số dư sổ theo chiều nhân viên của tài khoản người xem nhập.
  - Gọi sổ đứng ngoài `ctx.data.module` (vai trò CSDL của module không đọc được bảng nhân) nhưng cùng giao dịch của runtime: sổ từ chối thì cả action huỷ.

Luật thuần ở [api/domain/rules.ts](api/domain/rules.ts) và bộ tính lương [api/domain/luong.ts](api/domain/luong.ts); SQL ở [api/store.ts](api/store.ts); nghiệp vụ ở [api/service.ts](api/service.ts) và [api/bang-luong.ts](api/bang-luong.ts).

## Action

| Action | HTTP | Quyền |
|---|---|---|
| `nhan-su.danh-muc.get` | `GET /api/v1/m/nhan-su/danh-muc` | `nhan-su:nhan-vien-xem` |
| `nhan-su.nhan-vien.list` | `GET /api/v1/m/nhan-su/nhan-vien` | `nhan-su:nhan-vien-xem` |
| `nhan-su.nhan-vien.get` | `GET /api/v1/m/nhan-su/nhan-vien/:id` | `nhan-su:nhan-vien-xem` |
| `nhan-su.nhan-vien.save` | `POST /api/v1/m/nhan-su/nhan-vien` | `nhan-su:nhan-vien-lap` (sửa: thêm `nhan-su:nhan-vien-sua`) |
| `nhan-su.nhan-vien.ngung` | `POST /api/v1/m/nhan-su/nhan-vien/:id/ngung` | `nhan-su:nhan-vien-sua` |
| `nhan-su.hop-dong.list` | `GET /api/v1/m/nhan-su/hop-dong` | `nhan-su:hop-dong-xem` |
| `nhan-su.hop-dong.save` | `POST /api/v1/m/nhan-su/hop-dong` | `nhan-su:hop-dong-lap` |
| `nhan-su.hop-dong.duyet` | `POST /api/v1/m/nhan-su/hop-dong/:id/duyet` | `nhan-su:hop-dong-duyet` |
| `nhan-su.hop-dong.huy` | `POST /api/v1/m/nhan-su/hop-dong/:id/huy` | `nhan-su:hop-dong-huy` |
| `nhan-su.bang-luong.list` | `GET /api/v1/m/nhan-su/bang-luong` | `nhan-su:bang-luong-xem` |
| `nhan-su.bang-luong.get` | `GET /api/v1/m/nhan-su/bang-luong/:id` | `nhan-su:bang-luong-xem` |
| `nhan-su.bang-luong.lap` | `POST /api/v1/m/nhan-su/bang-luong` | `nhan-su:bang-luong-lap` |
| `nhan-su.bang-luong.tinh` | `POST /api/v1/m/nhan-su/bang-luong/:id/tinh` | `nhan-su:bang-luong-lap` |
| `nhan-su.bang-luong.huy` | `POST /api/v1/m/nhan-su/bang-luong/:id/huy` | `nhan-su:bang-luong-huy` |
| `nhan-su.bang-luong.gui-duyet` | `POST /api/v1/m/nhan-su/bang-luong/:id/gui-duyet` | `nhan-su:bang-luong-lap` |
| `nhan-su.bang-luong.tra-lai` | `POST /api/v1/m/nhan-su/bang-luong/:id/tra-lai` | `nhan-su:bang-luong-duyet` |
| `nhan-su.bang-luong.duyet` | `POST /api/v1/m/nhan-su/bang-luong/:id/duyet` | `nhan-su:bang-luong-duyet` |
| `nhan-su.bang-luong.ghi-so` | `POST /api/v1/m/nhan-su/bang-luong/:id/ghi-so` | `nhan-su:bang-luong-duyet` |
| `nhan-su.bang-luong.bo-ghi-so` | `POST /api/v1/m/nhan-su/bang-luong/:id/bo-ghi-so` | `nhan-su:bang-luong-bo-duyet` |
| `nhan-su.chi-luong.list` | `GET /api/v1/m/nhan-su/chi-luong` | `nhan-su:chi-luong-xem` |
| `nhan-su.chi-luong.con-phai-chi` | `GET /api/v1/m/nhan-su/bang-luong/:id/con-phai-chi` | `nhan-su:chi-luong-xem` |
| `nhan-su.chi-luong.doi-chieu` | `GET /api/v1/m/nhan-su/bang-luong/:id/doi-chieu` | `nhan-su:chi-luong-xem` |
| `nhan-su.chi-luong.tam-ung` | `POST /api/v1/m/nhan-su/tam-ung` | `nhan-su:chi-luong-lap` |
| `nhan-su.chi-luong.chi` | `POST /api/v1/m/nhan-su/bang-luong/:id/chi-luong` | `nhan-su:chi-luong-lap` |
| `nhan-su.chi-luong.nop` | `POST /api/v1/m/nhan-su/bang-luong/:id/nop` | `nhan-su:chi-luong-lap` |
| `nhan-su.chi-luong.huy` | `POST /api/v1/m/nhan-su/chi-luong/:id/huy` | `nhan-su:chi-luong-huy` |
| `nhan-su.cai-dat.get` | `GET /api/v1/m/nhan-su/cai-dat` | `nhan-su:bang-luong-xem` |

Mọi action ghi cần `Idempotency-Key`. Không action ghi nào mở cho MCP / AI.

## Sự kiện

Chưa phát, chưa nghe sự kiện nào. Ghi sổ qua `ctx.port(LEDGER)`: `payroll` (bảng lương), `manual_journal` (tạm ứng, chi lương, nộp cơ quan).

## Màn

| Mã | Đường dẫn | Màn |
|---|---|---|
| NSU02 | `/app/nhan-su` | Hồ sơ nhân viên ([bản đồ lỗi](web/screens/NhanVienForm.failure-map.json)) |
| NSU03 | `/app/nhan-su/hop-dong` | Hợp đồng lao động ([bản đồ lỗi](web/screens/HopDongForm.failure-map.json)) |
| NSU04 | `/app/nhan-su/bang-luong` | Bảng lương tính thử ([bản đồ lỗi lập bảng](web/screens/BangLuongLapForm.failure-map.json), [bản đồ lỗi nhập công / tính lại](web/screens/BangLuongForm.failure-map.json)) |

## Kiểm thử

- `modules/nhan-su/test/rules.test.ts`: luật thuần.
- `modules/nhan-su/test/luong.test.ts`: bộ tính lương, golden theo ví dụ §8, §10.3, §11.3 của bản mô tả nghiệp vụ; ghép tham số từ mã thư viện.
- `apps/api/test/nhan-su-b1.test.ts`: tích hợp trên CSDL test. Phủ DM04, trùng mã / CCCD, phiên bản, lương tối thiểu, thử việc, duyệt và quyền, chồng thời gian, hợp đồng lần ba, chấm dứt, ngừng dùng.
- `apps/api/test/nhan-su-b2.test.ts`: bảng lương trên CSDL test. Phủ lập bảng, chính sách sai, kỳ trùng, khớp golden §8 qua API, lỗi theo dòng, phiên bản, không cư trú, dòng lạ, huỷ và quyền.
- `modules/nhan-su/test/so-sach.test.ts`: dựng chứng từ bảng lương / phiếu chi, số phải chi / phải nộp.
- `apps/api/test/nhan-su-b4-b5.test.ts`: tạm ứng, gửi duyệt khoá bảng, trả lại, phân tách nhiệm vụ 2 cấp, che dòng bảo mật, ghi sổ thiếu cài đặt, 334 từng người, bỏ ghi sổ và ghi lại phiên bản 2, chi từng người / chi hết, đối chiếu 334, nộp từng phần / nộp vượt, sổ từ chối thì không lưu phiếu, huỷ phiếu và quyền.
