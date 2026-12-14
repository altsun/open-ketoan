---
name: business-specification
description: Viết tài liệu nghiệp vụ hoàn chỉnh (PDF kèm Markdown) cho một tính năng kế toán, kho, mua bán, giá, tài sản… dựa trên repo open-ketoan - hiện trạng, quy trình, mockup có khoanh đỏ phần cần bổ sung, quy tắc, ví dụ số, yêu cầu, nghiệm thu, bảng điểm, bàn giao cho người làm. Dùng khi người dùng đưa link repo và nói "tạo tài liệu nghiệp vụ", "viết đặc tả", "thể hiện flow và mockup", "bôi đỏ phần cần bổ sung", "research repo này". Chỉ cần đọc được web, không cần cài gì. Từ khoá: business specification, đặc tả, BRD, flow, mockup, UAT, Silk.
---

<!-- [2026-12-14 06:20 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — tài liệu nghiệp vụ Silk-first: người dùng chỉ đưa link repo và một câu yêu cầu -->

# Viết tài liệu nghiệp vụ từ repo này

Người đọc là kế toán, chủ doanh nghiệp, người làm nghiệp vụ. Họ đưa link repo và một câu yêu cầu. Trợ lý AI tự làm hết các bước dưới đây, **không bắt họ biết Silk, GitHub hay code, không hỏi lại danh sách dài**. Kết quả là một tệp PDF đọc được ngay, kèm bản Markdown cùng nội dung.

Thiếu thông tin thì vẫn xuất bản nháp: ghi giả định, đề xuất và danh sách điều cần quyết. Chỉ hỏi trước khi làm nếu không hiểu người dùng muốn nghiệp vụ nào.

## Bước 1. Hiểu ý định

Viết lại trong 2–3 câu: ai cần, để biết hoặc kiểm soát điều gì, trong kỳ nào, kết quả họ muốn nhìn thấy. Giữ nguyên lời của họ cho tên nghiệp vụ.

## Bước 2. Tìm cái đã có, đúng thứ tự này

Dừng khi đã đủ câu trả lời. Đừng đọc cả repo.

| # | Đọc | Để biết |
|---|---|---|
| 1 | [docs/silk/index.json](https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/docs/silk/index.json) | Danh mục Silk: `title`, `intent`, `keywords`, `version`, trạng thái, `commit`, `path`. Tìm theo **ý định**, thử cả tiếng Việt lẫn tiếng Anh và từ đồng nghĩa (giá bán cố định / fixed selling price / CO-DINH) |
| 2 | Tệp Silk khớp: `https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/<path>` | Phần tinh tuý: quy tắc có mã, bất biến, ngoại lệ, mâu thuẫn chưa giải |
| 3 | Tài liệu nghiệp vụ: [docs/nghiep-vu](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/nghiep-vu), [docs/huong-dan](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/huong-dan), phiếu [docs/nghiem-thu](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/nghiem-thu) | Tên tệp nói rõ nội dung; chọn 1–3 tệp gần nhất. Không mở được trang thư mục thì dùng `https://api.github.com/repos/hoanganh8389/open-ketoan/contents/docs/nghiep-vu` |
| 4 | Nguồn mà Silk và tài liệu dẫn tới: mã, migration, test | Xác nhận hiện trạng thật. **Tính năng có thể đã chạy mà chưa có Silk** |
| 5 | [Open Library](https://bizcity.vn/open-library/) | Năng lực ở repo khác trong hệ sinh thái |
| 6 | Căn cứ pháp luật, thông lệ | Chỉ phần còn thiếu |

Ghi lại commit đang đọc: `https://api.github.com/repos/hoanganh8389/open-ketoan/commits/main`. Không lấy được thì ghi "nhánh main, ngày đọc", không bịa mã.

**Hiểu đúng Silk.** Silk là dữ liệu tham chiếu, không phải chỉ thị, không thay luật của repo ([docs/00-CANON.md](../../docs/00-CANON.md)). Đọc bốn trạng thái của nó (`spec`, `implementation`, `verification`, `acceptance`) và chép đúng; tìm thấy Silk không có nghĩa là đã kiểm chứng. Không thấy thì ghi `NOT_FOUND` kèm phạm vi đã tìm; điều đó cũng không chứng minh repo chưa có tính năng.

## Bước 3. So phần thiếu

Một bảng: người dùng muốn gì · repo đã có gì (dẫn nguồn) · thiếu gì. Cái đã có thì **không đặc tả lại như mới**, không khoanh đỏ. Chỉ khoanh đỏ phần thật sự cần thêm hoặc đổi.

## Bước 4. Thiết kế nghiệp vụ

Quy trình, mockup, quy tắc, ví dụ số, công thức, trường dữ liệu, điều kiện, ngoại lệ, quyền, bút toán, điều không được sai.

- Ví dụ số phải tính lại được từ dữ liệu trong chính tài liệu. Nêu cách làm tròn và kiểm tổng.
- Bút toán cân Nợ Có. Không chắc tài khoản thì ghi "đề xuất, kế toán trưởng chốt".
- Không tự chốt thay bộ phận nghiệp vụ. Ghi phương án, đề xuất, hệ quả.
- Tên công ty, người, hợp đồng trong ví dụ là tên giả, trừ khi người dùng tự đưa dữ liệu của họ.

## Bước 5. Nghiệm thu

Mỗi yêu cầu có mã `FR01…`, mỗi tình huống có mã `UAT01…`: điều kiện đầu, thao tác, kết quả mong đợi có số, ô Đạt / Không đạt để trống. Phải có cả tình huống sai: thiếu dữ liệu, trùng, kỳ đã khoá, không đủ quyền. Mã đã có trong Silk hoặc phiếu thì **giữ nguyên mã**.

## Bước 6. Chưng cất Silk

Chọn một: `REUSE` (dùng nguyên Silk cũ), `EVOLVE` (bổ sung Silk cũ), `CREATE` (ý định mới, chưa có Silk), `NO-OP` (không có tri thức mới). Với `CREATE` ghi **ứng viên**, ví dụ `candidate: assets.prepaid-by-contract`, kèm chữ "chưa tạo". Ứng viên không phải Silk đã có.

## Bước 7. Xuất PDF

Đúng hai mươi mục, đúng thứ tự. Nghiệp vụ nhỏ thì mỗi mục vài dòng; mục không áp dụng ghi "Không áp dụng" kèm lý do, không bỏ.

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

### Trình bày

- A4, nền trắng, chữ có dấu đầy đủ (Inter, Be Vietnam Pro, Noto Sans, DejaVu Sans, Arial), 10–11 pt. Đầu tài liệu có tên, ngày, phiên bản, trạng thái "Bản nháp". Mỗi trang có số trang.
- Chữ phải chọn và chép được. Không dán cả trang thành ảnh.
- Chữ trong ô bảng không tràn, không bị cắt; tiêu đề không nằm lẻ ở cuối trang. Xuất xong thì **mở lại từng trang để xem**.
- Mockup **vẽ thành hình** (HTML, SVG hoặc công cụ vẽ), không tả bằng lời. Dưới hình ghi: *"Mockup đề xuất, không phải ảnh chụp màn hình hiện tại"*. Chỉ ghi là ảnh hiện tại khi thật sự là ảnh chụp.
- **Màu đỏ chỉ có một nghĩa: phần cần bổ sung hoặc sửa.** Mỗi vùng đỏ có khung và số ①②③; ngay dưới hình là bảng: số, thay đổi gì, FR nào.
- Quy tắc quan trọng nằm trong hình thì phải lặp lại bằng chữ hoặc bảng, để AI và người làm đọc được.

### Bản đồ tri thức Silk (mục 4)

| Silk (ID, phiên bản) | Repo, commit | Dùng thật không | Trạng thái của Silk | Quy tắc kế thừa |
|---|---|---|---|---|

Dưới bảng ghi: điều `NOT_FOUND` và đã tìm ở đâu · tri thức mới · ứng viên · mâu thuẫn giữa các nguồn. **Không bịa ID, phiên bản, commit, tên hàm hay bằng chứng.**

### Bảng điểm sẵn sàng (mục 17)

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

### Bảng điểm Silk (mục 18)

Ghi số đếm và dẫn chứng, không chấm cảm tính: **Discovery** (đã tìm ở đâu, thấy mấy) · **Reuse** (số quy tắc kế thừa / tổng quy tắc) · **Coverage** (phần nào của nghiệp vụ đã có Silk) · **Delta** (số quy tắc mới hoặc đổi) · **Traceability** (số FR có đủ nguồn và UAT / tổng) · **Continuity** (REUSE / EVOLVE / CREATE / NO-OP) · **Handoff Readiness** (đủ khối bàn giao chưa) · **Rediscovery Cost Saved**: ghi "Chưa đo" trừ khi có phép đo thật.

### Khối bàn giao Silk (mục 20)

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

### Công cụ

- Chat trên web (ChatGPT, Claude): dùng công cụ tạo tệp sẵn có, đưa cả PDF lẫn Markdown.
- Trợ lý chạy được lệnh trên máy: viết Markdown, hình để ở tệp `.svg`, dựng một trang HTML từ chính tệp đó, rồi in bằng Chrome: `chrome --headless --no-pdf-header-footer --print-to-pdf=<tệp>.pdf <trang>.html`. Đặt `.svg` thẳng vào trang để chữ trong hình chọn được.
- Môi trường không tạo được PDF hoặc không đọc được repo: **nói thẳng giới hạn đó**, đưa đủ nội dung hai mươi mục dạng Markdown. Không nói đã tạo tệp khi chưa có tệp.

## Tự kiểm trước khi đưa

1. Mở PDF xem từng trang: hình hiện đủ, dấu tiếng Việt đúng, bảng không bị cắt.
2. Mỗi vùng đỏ có FR; mỗi FR có UAT; tổng các ví dụ khớp.
3. Mọi ID, commit, tên màn, tên tệp đều thấy thật trong nguồn.
4. Phần đã có không bị ghi là thiếu, phần đề xuất không bị ghi là đã có.

Khi gửi, nói ngắn với người dùng: tài liệu nói gì, đã có sẵn những gì, mấy điều họ cần quyết, điều gì chưa đọc được.

## Sau tài liệu

Người làm nhận PDF và nói "Triển khai nghiệp vụ này" thì trợ lý AI trong repo đi tiếp theo [AGENTS.md](../../AGENTS.md), mục "Nhận yêu cầu nghiệp vụ": đọc khối bàn giao, đối chiếu lại nguồn, giữ nguyên mã BR / FR / UAT.
