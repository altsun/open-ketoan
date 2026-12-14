# Khuôn tài liệu nghiệp vụ: chi tiết từng mục

<!-- [2026-12-14 09:20 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — tách khỏi SKILL.md: công cụ đọc web của AI tóm tắt trang dài, nên SKILL.md chỉ giữ một trang -->

Đi kèm [SKILL.md](SKILL.md). Đọc khi viết.

## Hai mươi mục, mỗi mục phải có gì

| # | Mục | Phải có |
|---|---|---|
| 1 | Tổng quan nghiệp vụ | Nửa trang, người bận đọc xong là hiểu: vấn đề, đề xuất, việc cần quyết |
| 2 | Hiện trạng | Đã có gì, ở màn nào, nguồn nào, commit nào |
| 3 | Mục tiêu và phạm vi | Trong phạm vi, ngoài phạm vi |
| 4 | Bản đồ tri thức Silk | Bảng ở dưới |
| 5 | Phần còn thiếu | Muốn · đã có · thiếu |
| 6 | Quy trình nghiệp vụ | Hình vẽ, và bảng bước: ai, ở đâu, làm gì, ra gì |
| 7 | Kết quả mong đợi | Người dùng mở màn thấy số nào |
| 8 | Mockup | Hình vẽ, dữ liệu mẫu cụ thể, khoanh đỏ có số |
| 9 | Quy tắc nghiệp vụ | Mã `BR01…`, nguồn, trạng thái: kế thừa hay đề xuất |
| 10 | Ví dụ số | Tính từng bước, kiểm tổng |
| 11 | Yêu cầu chức năng | `FR01…`, nối tới BR và mockup |
| 12 | Dữ liệu | Trường, kiểu, nguồn, bắt buộc, đã có hay thêm mới |
| 13 | Ảnh hưởng kế toán | Bút toán, kỳ, sổ và báo cáo bị ảnh hưởng; không ảnh hưởng thì nói rõ |
| 14 | Phân quyền | Vai trò × thao tác |
| 15 | Ngoại lệ và điều không được sai | Mã `EX…`, `INV…` |
| 16 | Nghiệm thu | `UAT01…`, nối tới FR |
| 17 | Bảng điểm sẵn sàng của tài liệu | Theo mẫu dưới |
| 18 | Bảng điểm Silk | Theo mẫu dưới |
| 19 | Điều cần quyết | Câu hỏi · đề xuất · hệ quả · ai quyết · có chặn không |
| 20 | Bàn giao Silk và nguồn | Khối bàn giao ở dưới, danh sách nguồn |

## Trình bày

- A4, nền trắng, chữ có dấu đầy đủ (Inter, Be Vietnam Pro, Noto Sans, DejaVu Sans, Arial), 10–11 pt. Đầu tài liệu có tên, ngày, phiên bản, trạng thái "Bản nháp". Mỗi trang có số trang.
- Chữ phải chọn và chép được. Không dán cả trang thành ảnh.
- Chữ trong ô bảng không tràn, không bị cắt; tiêu đề không nằm lẻ ở cuối trang. Xuất xong thì **mở lại từng trang để xem**.
- Mockup **vẽ thành hình** (HTML, SVG hoặc công cụ vẽ), không tả bằng lời. Dưới hình ghi: *"Mockup đề xuất, không phải ảnh chụp màn hình hiện tại"*. Chỉ ghi là ảnh hiện tại khi thật sự là ảnh chụp.
- **Màu đỏ chỉ có một nghĩa: phần cần bổ sung hoặc sửa.** Mỗi vùng đỏ có khung và số ①②③; ngay dưới hình là bảng: số, thay đổi gì, FR nào.
- Quy tắc quan trọng nằm trong hình thì phải lặp lại bằng chữ hoặc bảng, để AI và người làm đọc được.

## Bản đồ tri thức Silk (mục 4)

| Silk (ID, phiên bản) | Repo, commit | Dùng thật không | Trạng thái của Silk | Quy tắc kế thừa |
|---|---|---|---|---|

Dưới bảng ghi: điều `NOT_FOUND` và đã tìm ở đâu · tri thức mới · ứng viên · mâu thuẫn giữa các nguồn. **Không bịa ID, phiên bản, commit, tên hàm hay bằng chứng.**

## Bảng điểm sẵn sàng (mục 17)

Điểm mỗi dòng = trọng số × mức. Mức: **Đã kiểm chứng** 100% (có bằng chứng dẫn được: mã + test, hoặc người phụ trách xác nhận) · **Đã đặc tả** 70% · **Đang chờ** 30% · **Thiếu** 0 · **Không áp dụng** bỏ khỏi mẫu số. Không có bằng chứng thì cao nhất là "Đã đặc tả".

| Tiêu chí | Trọng số | "Đã đặc tả" nghĩa là |
|---|---|---|
| Xác minh hiện trạng | 10 | đã đọc tài liệu; "Đã kiểm chứng" đòi đọc cả mã hoặc test ở commit ghi rõ |
| Mục tiêu và phạm vi | 10 | có cả phần ngoài phạm vi |
| Quy trình | 10 | có hình, có nhánh lỗi |
| Mockup và kết quả mong đợi | 10 | có dữ liệu mẫu, mọi vùng đỏ nối FR |
| Quy tắc và ví dụ | 15 | mỗi công thức có ví dụ tính lại được |
| Yêu cầu chức năng | 10 | mỗi FR có ít nhất một UAT |
| Kế toán và toàn vẹn dữ liệu | 10 | bút toán cân, nêu xử lý kỳ khoá |
| Ngoại lệ và phân quyền | 10 | có vai trò × thao tác |
| Nghiệm thu | 10 | có ca sai; "Đã kiểm chứng" đòi đã chạy |
| Truy vết và Silk | 5 | Silk → BR → FR → mockup → UAT không đứt |

Ngay dưới bảng là **điều kiện chặn**, tính riêng với tổng điểm: điều sai kế toán, pháp luật hoặc dữ liệu nếu chưa quyết. Còn một điều kiện chặn thì kết luận là "Chưa sẵn sàng triển khai", dù tổng điểm bao nhiêu.

## Bảng điểm Silk (mục 18)

Ghi số đếm và dẫn chứng, không chấm cảm tính: **Discovery** (đã tìm ở đâu, thấy mấy) · **Reuse** (số quy tắc kế thừa / tổng quy tắc) · **Coverage** (phần nào của nghiệp vụ đã có Silk) · **Delta** (số quy tắc mới hoặc đổi) · **Traceability** (số FR có đủ nguồn và UAT / tổng) · **Continuity** (REUSE / EVOLVE / CREATE / NO-OP) · **Handoff Readiness** (đủ khối bàn giao chưa) · **Rediscovery Cost Saved**: ghi "Chưa đo" trừ khi có phép đo thật.

## Khối bàn giao Silk (mục 20)

Để dạng chữ, chép được:

```yaml
silk_handoff:
  intent: <một câu>
  decision: REUSE | EVOLVE | CREATE | NO-OP
  existing: [{id: , version: , repo: , commit: }]      # chỉ ID có thật; không có thì []
  candidate: <id đề xuất, hoặc null>                   # chưa tạo
  base_commit: <commit đã đọc, hoặc "main, ngày đọc">
  rules: [BR01, …]
  invariants: [INV01, …]
  exceptions: [EX01, …]
  requirements: [FR01, …]
  uat: [UAT01, …]
  confirmed: [<điều người có thẩm quyền đã chốt>]
  open_decisions: [Q1, …]
  blocking: [Q…]
  sources: [<đường dẫn hoặc tên tài liệu>]
  contributors: [<người yêu cầu, chỉ khi họ cho ghi>]
  sharing: private                                     # mặc định; chỉ đổi khi chủ tài liệu đồng ý
```

Câu kết của tài liệu: "Đưa tệp PDF này cho Claude, Codex hoặc Cursor đang mở repo và nói: *Triển khai nghiệp vụ này.*"

## Công cụ

- Chat trên web (ChatGPT, Claude): dùng công cụ tạo tệp sẵn có, đưa cả PDF lẫn Markdown.
- Trợ lý chạy được lệnh trên máy: viết Markdown, hình để ở tệp `.svg`, rồi chạy `node skills/business-specification/xuat-pdf.mjs <tài-liệu>.md` trong repo đã `npm ci`. Lệnh ra PDF cạnh tệp Markdown và báo phần còn thiếu so với khuôn này; bổ sung tới khi báo đủ. `--kiem` chỉ kiểm, không cần Chrome. Không có repo trên máy thì dựng trang HTML và in bằng Chrome headless. <!-- [2026-12-14 11:20 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — lệnh xuất và kiểm khuôn -->
- Môi trường không tạo được PDF hoặc không đọc được repo: **nói thẳng giới hạn đó**, đưa đủ nội dung hai mươi mục dạng Markdown. Không nói đã tạo tệp khi chưa có tệp.
