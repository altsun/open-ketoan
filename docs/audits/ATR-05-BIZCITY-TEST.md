# ATR-05 — Chạy bộ test `apps/api` bằng `bizcity-test` của lõi

<!-- [2026-12-20 02:15 PM Johnny Chu - Chu Hoàng Anh] ATR-05 — biên bản đo: cùng kết quả với vitest run hay không -->

Việc này trả lời một câu: `bizcity-test` (đi kèm `@bizcity/testing` 0.9.7 đang cài) có cho **cùng kết quả từng ca** với `vitest run` trên bộ test API không. Bộ chạy là công cụ tự chọn; `npm test` và CI không đổi.

## Kết luận

- **Một luồng: cùng kết quả.** 613 / 613 tệp, 0 / 4.439 ca khác với `vitest run`. Dùng được.
- **Hai luồng: khác 2 ca**, cả hai ở `entry-edits.test.ts`. Nguyên nhân nằm ở test (lấy bút toán không có `ORDER BY`), không ở bộ chạy. Chưa khuyến nghị hai luồng cho tới khi test đó được sửa và đo lại.
- Cả ba lượt đều **không PASS**, vì `main` đang có 26 ca đỏ sẵn.

## Môi trường

| Mục | Giá trị |
|---|---|
| Commit đo | `24b7dc5b7` (= `main` sau #2173 + `bizcity.test.json`) |
| Máy | container Linux, Node 22.23.5, PostgreSQL 16 riêng, `fsync=off` |
| Phạm vi | 613 tệp `apps/api/test/**/*.test.ts`, 4.439 ca |
| Mẻ | 40 tệp / mẻ, mỗi mẻ một CSDL sạch; các tệp trong `serial` chạy riêng |

## Ba lượt chạy đủ bộ

| Lượt | Tệp | Đạt | Đỏ | Bỏ qua | todo | Thời gian | CPU cấp cho container |
|---|---|---|---|---|---|---|---|
| `vitest run` (gốc) | 613 | 4.396 | 26 | 15 | 2 | 7.870 s | 5 |
| `bizcity-test`, 1 luồng | 613 | 4.396 | 26 | 15 | 2 | 8.181 s | 5 |
| `bizcity-test`, 2 luồng | 613 | 4.394 | 28 | 15 | 2 | 2.810 s | 8 |

Hai lượt đầu chạy **cùng lúc** trên một máy; lượt 2 luồng chạy một mình với nhiều CPU hơn. Vì vậy thời gian chỉ để tham khảo, **không** dùng để nói cách nào nhanh hơn.

So từng ca (tệp + tên ca + trạng thái) giữa lượt gốc và lượt 1 luồng: **0 / 4.439 ca khác nhau**.

## Hai ca khác nhau khi chạy 2 luồng

`T004-EE-1/2` và `T004-EE-4` đỏ ở lượt 2 luồng, đạt ở hai lượt kia.

- **Nguyên nhân:** `beforeAll` lấy `entryId` bằng `executeTakeFirst` trên `ledger_entries` mà không sắp thứ tự. Chứng từ mẫu sinh **hai** bút toán không đảo; PostgreSQL không hứa trả dòng nào trước. Lấy trúng bút toán thứ hai thì hai ca này sai.
- **Bằng chứng:** chạy riêng tệp ba lần trong container đo. Giữ nguyên: 5/5 đạt. Ép `ORDER BY id ASC`: 5/5 đạt. Ép `ORDER BY id DESC`: đỏ đúng hai ca này với cùng thông báo.
- **Chưa chứng minh:** vì sao đúng lượt đó PostgreSQL trả dòng thứ hai trước.
- **Cách sửa đề xuất (chưa làm, ngoài phạm vi giữ chỗ):** thêm `.orderBy('id')` vào câu lấy `entryId`.

Lỗi #1675 (migration 0229 báo thiếu `item_serials`, chỉ khi chạy song song) **không** xuất hiện ở lượt này. Một lượt không đủ để coi là đã hết; không đóng #1675 vì kết quả này.

## 26 ca đỏ có sẵn trên `main`

Đỏ như nhau khi chạy bằng lệnh gốc, nên không do bộ chạy. ATR-05 không sửa và không đánh giá là lỗi mã hay test cũ; người giữ từng phần cần xem.

| Tệp | Ca đỏ |
|---|---|
| `debt-items` | 5 |
| `ketoan-legacy-ban-sao` | 3 |
| `authz-manifest` · `bieu-do-ban-hang` · `closing` · `edit-permission` · `phase-031-purchase-contracts` | 2 mỗi tệp |
| `db-rules` · `gia-ban-tu-dong` · `module-manifests` · `nt-bh-005-pos-hoan-doi` · `period-locks` · `phan-quyen-ke-toan` · `signatures` · `voucher` | 1 mỗi tệp |

## Vì sao lượt đủ bộ chưa được tính PASS

- 26 ca đỏ ở trên.
- 17 ca bỏ qua / todo chưa khai lý do ở `allowSkips`: `golden-hop-dong` 11, `ketoan-legacy-ban-sao` 2, `document-framework-048-p0-doi-soat` 1, `nt-bh-044-xuat-dieu-chinh` 1, `sao-luu-loi` 1, `tenant-isolation` 1. Cố ý **không** khai hộ: chấp nhận một ca bỏ qua là quyết định của người giữ ca đó.

## Giới hạn

- Đo trên một commit, một máy. Không có kết luận về tốc độ.
- Chưa chạy đủ bộ trên Windows: thử hai tệp với Node 24 thì tiến trình con của Vitest thoát bất thường. Chạy bộ dài nên dùng Linux và Node ở `.nvmrc`.
- Mỗi cách chỉ chạy đủ bộ một lượt.
- Chưa dùng cơ chế chọn test theo thay đổi hay dùng lại kết quả; mọi lượt đều chạy đủ.
- Quan sát thêm, ngoài phạm vi: truyền `--reporter=json --outputFile` qua `npm test --` ở gốc bị npm lồng nhau nuốt cờ nên không ra tệp báo cáo (đã gặp khi đo). CI dùng cùng dạng lệnh, nên kiểm lại bước thu báo cáo ở đó.
