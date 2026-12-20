# Theo dõi tiến độ bốn lane
<!-- [2026-12-20 07:59 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — trang theo dõi tiến độ; tiến độ cả bốn lane đi bằng PR tài liệu vào main -->

Mở ChatGPT hoặc Claude có đọc web, dán nguyên khối dưới đây. Muốn số mới thì hỏi lại "đọc lại và cập nhật"; trợ lý không tự theo dõi giữa hai lần hỏi.

```text
Đọc lại năm nguồn sau, không dùng bản đã nhớ:
1. Điểm và trạng thái: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/docs/dac-ta-nghiep-vu/chia-viec/SCOREBOARD.md
2. Ai đang giữ việc: https://raw.githubusercontent.com/hoanganh8389/open-ketoan/main/docs/phases/CLAIMS.md
3. PR đã vào main: https://github.com/hoanganh8389/open-ketoan/commits/main.atom
4. PR đã vào dev: https://github.com/hoanganh8389/open-ketoan/commits/dev.atom
5. PR đang mở: https://api.github.com/repos/hoanganh8389/open-ketoan/pulls?state=open&per_page=10

Người: lane 1 hoanganh8389; lane 2 H-Joyy; lane 3 Thuy2k; lane 4 TrongKien125.
Báo cho từng lane: điểm, việc xong, việc đang làm, PR đang mở và PR vừa merge (mã việc ở tên PR hoặc tên nhánh, nhánh đích), ca đỏ, việc đang chặn người khác.
Nêu riêng chỗ lệch: PR mã đã merge mà scoreboard chưa đổi, hoặc việc ghi 🟡 mà không có dòng giữ chỗ.
Điểm chỉ lấy từ nguồn 1, không tự tính từ PR. Mã ở nhánh dev là chưa lên main. Nguồn nào không đọc được thì nói rõ, không đoán.
```

## Cái gì đổi lúc nào

| Nguồn | Đổi khi |
|---|---|
| PR đang mở, PR đã merge | Ngay khi có người mở hoặc merge |
| CLAIMS, trạng thái 🟡 | Khi PR giữ chỗ được merge |
| Điểm, ca nghiệm thu | Khi PR tiến độ được merge ([bước 8](CACH-LAM.md)) |

Nguồn 3, 4 chỉ giữ khoảng hai mươi commit gần nhất, nguồn 5 chỉ mười PR mới nhất. Kết quả test do người làm tự nạp: CI chưa chạy được nên chưa có bên thứ hai kiểm lại. Địa chỉ PR không đăng nhập bị GitHub giới hạn số lần đọc mỗi giờ.
