<!-- [2026-12-13 11:54 PM Johnny Chu - Chu Hoàng Anh] REL-0.6.1 — tiến độ bộ test đầy đủ trên rc.1, cập nhật sau từng mẻ -->
# REL-0.6.1 — bộ test đầy đủ trên v0.6.1-rc.1

Commit `67c57b006`, lõi open-silk 0.8.0. 540 tệp chia 14 mẻ, mỗi mẻ một CSDL sạch. Mẻ 1–3 chạy tuần tự; mẻ 4–14 chạy song song 4 luồng, mỗi luồng một PostgreSQL và một bản mã riêng.

Nâng cấp từ v0.6.0: **đạt**.

Đã chạy 10/14 mẻ: 400/540 tệp, 2811 ca đạt, 2 ca đỏ, 15 ca bỏ qua.

| Mẻ | Xong lúc | Tệp | Ca đạt | Ca đỏ | Bỏ qua | Tệp đỏ |
|---|---|---|---|---|---|---|
| 1 | 22:39:00 | 40/40 | 339 | 0 | 1 | — |
| 2 | 22:52:53 | 40/40 | 261 | 0 | 0 | — |
| 3 | 23:08:23 | 40/40 | 250 | 0 | 0 | — |
| 5 | 23:30:43 | 40/40 | 322 | 0 | 2 | — |
| 4 | 23:32:20 | 40/40 | 267 | 1 | 11 | hang-viec.test.ts |
| 6 | 23:32:22 | 40/40 | 329 | 0 | 0 | — |
| 7 | 23:37:16 | 40/40 | 293 | 1 | 0 | mua-hang.test.ts |
| 10 | 23:47:23 | 40/40 | 225 | 0 | 0 | — |
| 9 | 23:50:00 | 40/40 | 228 | 0 | 0 | — |
| 8 | 23:53:43 | 40/40 | 297 | 0 | 1 | — |
