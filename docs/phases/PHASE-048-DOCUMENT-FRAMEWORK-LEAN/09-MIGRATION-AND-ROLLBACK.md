# PHASE-048 · 09 — Migration và quay lui
<!-- [2026-12-18 09:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — cách chạy, kiểm trước / sau, quay lui cho migration W1 -->

## 1. Tính chất migration W1

- Chỉ **cộng thêm**: một cột nullable, một chỉ mục một phần, mở rộng CHECK, thay một hàm trigger, hai hàm chỉ đọc.
- **Không** đổi số dư, không chạm `ledger_*`, không xoá dữ liệu.
- **Chạy lại an toàn:** dùng `IF NOT EXISTS`, `CREATE OR REPLACE`, `DROP CONSTRAINT IF EXISTS` rồi `ADD`.
- Lệnh kích lại trigger chỉ chạm phiếu `rejected` hoặc có `return_of_id`, bằng `SET updated_at = updated_at`, nên không đổi giá trị.

## 2. Kiểm trước / sau (theo từng sổ)

```sql
-- trước và sau phải bằng nhau: không đổi sổ
SELECT count(*), sum(debit), sum(credit) FROM ledger_lines WHERE tenant_id = :t;
SELECT count(*), sum(qty) FROM inventory_movements WHERE tenant_id = :t;
-- sau: phiếu bị từ chối không còn ở nhóm done
SELECT count(*) FROM business_documents WHERE tenant_id = :t AND doc_type = 'inventory.transfer' AND status_raw = 'rejected' AND status <> 'cancelled';  -- = 0
-- sau: mỗi phiếu trả có một liên kết returns
SELECT count(*) FROM stock_transfer_docs s WHERE s.tenant_id = :t AND s.return_of_id IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM document_links l WHERE l.tenant_id = s.tenant_id AND l.from_ref = 'kho.transfer:'||s.id AND l.role = 'returns');  -- = 0
```

## 3. Quay lui

Migration đã phát hành không được sửa. Quay lui là một migration mới:

- trả `bizcity_doc_sync_transfer()` về bản 0166;
- xoá liên kết `returns`, rồi trả CHECK về 9 vai;
- `DROP FUNCTION` hai hàm đọc;
- giữ cột `line_key`, vì nullable và không ai bắt buộc đọc.

Không cần khôi phục dữ liệu sổ, vì sổ không đổi.

## 4. Không chạy trên sản xuất

Trong phase này migration chỉ chạy trên CSDL test riêng `ketoan_test_<nhánh>`. Đưa lên bản cài thật đi theo quy trình phát hành (R-REL), không thuộc phase này.
