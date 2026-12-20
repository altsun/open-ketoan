# PHASE-048 — Document Framework lean: dòng chứng từ, liên kết, đối soát nội bộ
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — W0: mở phase theo bản phản biện Document Framework v1.0 đã chốt (ADR-0040) -->

> **Việc lộ trình:** — (dòng ở [phases/README](../README.md))
> **Checklist công bố:** —
> **Phân hệ:** chung-tu · kho
> **Trạng thái:** 🟡 P0 xong (#2140); còn S048-8 (chờ open-silk 0.9.8) và S048-19..22 (sau P0) <!-- [2026-12-20 08:57 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0 xong -->; các đợt khác xong, S048-16 / S048-17 chuyển sang PHASE-032 <!-- [2026-12-20 12:24 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — trạng thái sau W5 --> <!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — trạng thái sau khi chốt D048-8 / D048-9 -->
> **Nền:** open-ketoan `origin/main` `c1b8f205` · `@bizcity/*` 0.9.4
> **Quyết định:** [ADR-0040](../../adr/ADR-0040-document-framework-lean.md) (D048-1..7 chấp nhận 2026-12-18; D048-8 = A1, D048-9 = phương án c, D048-10 = A chốt 2026-12-19)
> **Liên quan:** [PHASE-029](../PHASE-029-CHUAN-HOA-CHUNG-TU-GOC-TRUY-VET/README.md) (lịch sử chứng từ) · [PHASE-040](../PHASE-040-DOCUMENT-CONTINUITY-TIEN-DO-TRU-COT/README.md) (trụ cột X) · [PHASE-032](../PHASE-032-INVENTORY-ENGINE-GIA-VON-KHO/README.md) (Inventory Engine)

Mục tiêu: truy được mọi nghiệp vụ từ chứng từ tới dòng hàng, tới bút toán và ngược lại, **không thêm nguồn sự thật thứ hai**. Năm thành phần logic của Document Framework v1.0 được giữ; phần lớn đã có dưới tên khác ([02](02-LEAN-ARCHITECTURE-REVIEW.md) §1).

| Tệp | Một câu |
|---|---|
| [00-MASTER-PLAN](00-MASTER-PLAN.md) | quyết định D048-*, bước thắng nhỏ, phạm vi từng đợt, việc chờ |
| [01-CURRENT-STATE-AUDIT](01-CURRENT-STATE-AUDIT.md) | ma trận yêu cầu → hiện trạng → tệp → tái dùng → thay đổi tối thiểu → rủi ro → test |
| [02-LEAN-ARCHITECTURE-REVIEW](02-LEAN-ARCHITECTURE-REVIEW.md) | bản phản biện v1.0 đã chốt, Lean Gate |
| [03-DATABASE-DESIGN](03-DATABASE-DESIGN.md) | chữ chốt migration W1 |
| [04-DOCUMENT-FRAMEWORK-CONTRACT](04-DOCUMENT-FRAMEWORK-CONTRACT.md) | đổi gì ở `bizcity_document@1`, `bizcity_inventory@1` |
| [05-DOCUMENT-ITEM-CONTINUITY](05-DOCUMENT-ITEM-CONTINUITY.md) | định danh dòng, quan hệ dòng, đồng thời |
| [06-INTERNAL-TRANSFER](06-INTERNAL-TRANSFER.md) | chuyển kho nội bộ: hai đầu, trả thiếu, trạng thái |
| [07-LINEAGE-AND-RECONCILIATION](07-LINEAGE-AND-RECONCILIATION.md) | đường truy vết, hàm đối soát, loại trừ |
| [08-AUTHORIZATION-AND-TENANCY](08-AUTHORIZATION-AND-TENANCY.md) | tenant, site, quyền đọc từng nút |
| [09-MIGRATION-AND-ROLLBACK](09-MIGRATION-AND-ROLLBACK.md) | cách chạy, kiểm trước / sau, quay lui |
| [10-UI-UX-MOCKUPS](10-UI-UX-MOCKUPS.md) | màn bị ảnh hưởng, mockup |
| [11-GOLDEN-CASES](11-GOLDEN-CASES.md) | ca A, B, C và trạng thái thật |
| [12-UAT-CHECKLIST](12-UAT-CHECKLIST.md) | T01–T15 của v1.0 → test |
| [13-IMPLEMENTATION-SCOREBOARD](13-IMPLEMENTATION-SCOREBOARD.md) | điểm theo bằng chứng |
| [14-EVIDENCE-LEDGER](14-EVIDENCE-LEDGER.md) | lệnh đã chạy, kết quả |
| [15-QUY-MO-CA-C](15-QUY-MO-CA-C.md) <!-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm tệp W6 --> | ca C: số đo p50 / p95 / p99 trên dữ liệu mô phỏng, tệp nạp và đo ở `do-quy-mo/` |
| [16-DE-XUAT-BAC-4](16-DE-XUAT-BAC-4.md) <!-- [2026-12-18 11:06 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm tệp đề xuất --> | đề xuất bậc 4: `originalLineRef` cấp dòng (open-silk #815), giá trị theo phiếu chuyển (PHASE-032) |
| [17-THIET-KE-W3-W4](17-THIET-KE-W3-W4.md) | chữ chốt W3 (phiếu một đầu thiếu ánh xạ) và W4 (nhận nhiều lần, biên bản) <!-- [2026-12-19 03:59 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm 17 --> |
| [18-THIET-KE-S048-10](18-THIET-KE-S048-10.md) | chữ chốt S048-10: đối soát cặp đơn vị hạch toán 136 / 336 (ca B2) <!-- [2026-12-19 05:48 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |
| [19-THIET-KE-P0-DON-VI-NOI-BO](19-THIET-KE-P0-DON-VI-NOI-BO.md) | P0: đơn vị công nợ nội bộ tách khỏi nhóm giá vốn — ánh xạ có ngày, phân loại, đối soát có chiều (bản làm việc, chưa chữ chốt) <!-- [2026-12-19 07:31 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |
| [21-THIET-KE-S048-8](21-THIET-KE-S048-8.md) | S048-8: sự việc kế toán chỉ đúng phiên bản phiếu, `sourceRef.version` (D048-10 = A) <!-- [2026-12-19 10:52 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm tệp 21 --> |
| [20-THIET-KE-S048-9](20-THIET-KE-S048-9.md) | chữ chốt S048-9: ghim phiên bản đích cho liên kết `settles` / `adjusts` (D048-7) <!-- [2026-12-19 08:41 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |
| [22-P0-NGHIA-VU-VA-MA-TRAN](22-P0-NGHIA-VU-VA-MA-TRAN.md) | chữ chốt P0 đợt 2: nối cửa nạp, đối soát theo nghĩa vụ, ma trận 14 nghiệp vụ, ca T12–T25 <!-- [2026-12-19 11:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 --> |
| [23](23-BAN-GIAO-P0.md) | Bàn giao P0: mã ở đâu, việc còn lại, câu trả lời Q1–Q6 còn trái nhau |
| [23-BAN-GIAO-P0](23-BAN-GIAO-P0.md) | bàn giao P0 giữa hai phiên (lịch sử) |
| [24-THIET-KE-S048-19-20](24-THIET-KE-S048-19-20.md) | chữ chốt S048-19 (bên nhận ghi phải trả nội bộ), chỗ vướng của S048-20 (trả nợ nội bộ) <!-- [2026-12-20 08:59 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm tệp 23, 24 --> |
| [25-THIET-KE-S048-22](25-THIET-KE-S048-22.md) | chữ chốt S048-22 (màn khai đơn vị công nợ nội bộ), ngày bắt đầu, phiếu xác nhận của kế toán trưởng, điều kiện bật <!-- [2026-12-20 09:25 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — thêm tệp 25 --> |
| [40-MASTER-CHECKLIST](40-MASTER-CHECKLIST.md) | việc `S048-*`, nhật ký |
