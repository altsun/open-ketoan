# AI đọc trước khi viết tài liệu nghiệp vụ

<!-- [2026-12-14 11:55 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — đo phiên mới: AI chỉ có web đọc bản tóm tắt của trang; tên tệp ở gốc và bảng thì còn, danh sách viết liền thì mất -->

Dành cho ChatGPT, Claude và trợ lý AI khác khi người dùng đưa link repo này và xin **tài liệu nghiệp vụ**, đặc tả, flow, mockup. Mở lần lượt từng trang, đủ sáu bước rồi mới viết:

| Bước | Mở trang | Lấy gì |
|---|---|---|
| 1 | https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/KHUON.md | **Bắt buộc.** Bảng 20 mục và khối `silk_handoff`. Chép đủ 20 tiêu đề vào bản nháp trước, rồi mới điền |
| 2 | https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/skills/business-specification/SKILL.md | Bảy điều bắt buộc, cách xuất PDF |
| 3 | https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/docs/silk/index.json | Silk khớp ý định; mở cả tệp Silk, phiếu nguồn và mockup nó dẫn. Có rồi thì viết **bản tiếp theo**: giữ mã cũ, đánh số tiếp, chỉ tô đỏ phần mới |
| 4 | https://github.com/hoanganh8389/open-ketoan/tree/main/docs/nghiep-vu | Danh sách tài liệu nghiệp vụ; mở 1–3 tệp gần nhất |
| 5 | https://github.com/hoanganh8389/open-ketoan/tree/main/docs/huong-dan | Hướng dẫn của màn liên quan |
| 6 | https://github.com/hoanganh8389/open-ketoan/tree/main/docs/nghiem-thu | Phiếu yêu cầu đã có về việc này |

Công cụ web trả về bản tóm tắt mà chưa thấy đủ 20 tên mục thì mở lại trang ở bước 1 và hỏi: "Chép nguyên bảng 20 mục, đủ 20 dòng".

## Trước khi gửi, đếm lại

| Phải có | Hay bị sai |
|---|---|
| Đủ 20 tiêu đề, đúng tên, đúng thứ tự | Gộp hai mục làm một (17 và 18), đổi tên mục |
| Mục 17 và 18 là hai bảng điểm có số | Bỏ bảng điểm |
| Mỗi `FR` có ít nhất một `UAT` | FR không có cách nghiệm thu |
| Viết đủ từng mã: `FR03, FR04, FR05` | Viết tắt `FR03/04/05` |
| Mockup có ba ca: bình thường, thiếu dữ liệu, không đủ quyền | Chỉ vẽ ca đẹp |
| Mỗi câu hỏi ở mục 19 ghi repo đã có gì, tìm ở đâu | Hỏi điều repo đã trả lời, nhất là quyền (`bizcity.authz.json`) và công thức (`docs/huong-dan`) |
| Đã có Silk: quy tắc cũ giữ mã và ghi kế thừa, sửa hay thay; câu `Q` cũ giữ mã | Đánh `FR` lại từ 01, đổi `R01` thành `BR01`, tô đỏ cả phần lần trước, hỏi lại câu đã chốt |
| Mục mới viết tiếp trên cùng trang; cột mã không xuống dòng | Mỗi mục một trang, nửa trang trống; `BR` một dòng, `01` dòng dưới |
| Chép khối `silk_handoff` từ PDF ra vẫn đúng mã và dấu | Phông chữ đều làm chữ chép ra thành ký tự lạ |
| Mở mọi phiếu cùng mã màn | Chỉ đọc phiếu đầu tiên |
| Mục 20 có khối chữ bắt đầu bằng `silk_handoff:` | Chỉ tả bằng lời |

Thiếu thì bổ sung, không gửi bản rút gọn.
