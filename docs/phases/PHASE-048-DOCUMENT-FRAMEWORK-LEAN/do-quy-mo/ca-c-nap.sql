-- [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-15: nạp dữ liệu MÔ PHỎNG ca C (chỉ chạy trên CSDL test, không bao giờ trên bản cài / sản xuất)
-- Dùng: psql -v ON_ERROR_STOP=1 -v nhom_thang=4 -d ketoan_test_<...> -f ca-c-nap.sql
--   500 chi nhánh, cây 10 cấp (mỗi cấp 50, unit_parent_id = chi nhánh cấp trên);
--   12 tháng 2026, mỗi chi nhánh :nhom_thang phiếu chuyển / tháng tới chi nhánh khác; 5 dòng / phiếu;
--   đầu xuất ghi sổ; 90 % đã nhận (đầu nhận), 10 % còn treo; 2 % bị huỷ (sự việc cancelled);
--   document_versions: một ảnh chụp kho.transfer cho mỗi phiếu; document_links: 2.000 chuỗi chứng từ sâu 10 (vai source).
-- Không ghi ledger_*: hàm đo ở W6 không đọc sổ cái. Giá trị dòng kho để NULL như thật (giá vốn tháng định giá sau).
\set ON_ERROR_STOP 1
\if :{?nhom_thang}
\else
  \set nhom_thang 4
\endif

BEGIN;
SET LOCAL bizcity.tenant_id = '';

CREATE TEMP TABLE p (tenant_id bigint) ON COMMIT DROP;
WITH t AS (INSERT INTO tenants (code, name) VALUES ('ca-c-048-' || to_char(clock_timestamp(), 'HH24MISSMS'), 'Ca C mô phỏng PHASE-048') RETURNING id)
INSERT INTO p SELECT id FROM t;

-- 500 chi nhánh, 10 cấp × 50
INSERT INTO branches (tenant_id, code, name)
SELECT p.tenant_id, 'C' || lpad(i::text, 3, '0'), 'Chi nhánh mô phỏng ' || i FROM p, generate_series(1, 500) i;
UPDATE branches b SET unit_parent_id = par.id
  FROM p, branches par
 WHERE b.tenant_id = p.tenant_id AND par.tenant_id = p.tenant_id
   AND b.code ~ '^C[0-9]{3}$' AND substr(b.code, 2)::int > 50 AND par.code = 'C' || lpad((substr(b.code, 2)::int - 50)::text, 3, '0');

CREATE TEMP TABLE br ON COMMIT DROP AS
SELECT row_number() OVER (ORDER BY code) AS n, id FROM branches WHERE tenant_id = (SELECT tenant_id FROM p) AND code ~ '^C[0-9]{3}$';

-- nhóm chuyển kho
CREATE TEMP TABLE g ON COMMIT DROP AS
SELECT row_number() OVER () AS gid, m, b.n AS from_n,
       ((b.n + 1 + (k * 37 + m * 11) % 498) % 500) + 1 AS to_n, k,
       make_date(2026, m, (1 + (k * 7 + b.n) % 28)::int) AS d
  FROM generate_series(1, 12) m, br b, generate_series(1, :nhom_thang) k;
ALTER TABLE g ADD COLUMN st text;
UPDATE g SET st = CASE WHEN gid % 50 = 0 THEN 'cancelled' WHEN gid % 10 = 0 THEN 'pending' ELSE 'received' END;

CREATE TEMP TABLE ln ON COMMIT DROP AS
SELECT g.gid, j AS line_no, 'l' || j AS line_key, 'SKU-' || lpad((((g.gid * 7 + j * 13) % 2000) + 1)::text, 4, '0') AS sku, (1 + (g.gid + j) % 20)::numeric AS qty
  FROM g, generate_series(1, 5) j;

CREATE TEMP TABLE ev ON COMMIT DROP AS
SELECT g.gid, leg, 'sim:ck:' || g.gid || ':' || leg AS doc_key,
       CASE WHEN leg = 'out' THEN bf.id ELSE bt.id END AS branch_id,
       CASE WHEN leg = 'out' THEN bt.id ELSE bf.id END AS counter_id,
       CASE WHEN leg = 'in' THEN g.d + 1 ELSE g.d END AS d,
       CASE WHEN g.st = 'cancelled' THEN 'cancelled' ELSE 'posted' END AS status
  FROM g JOIN br bf ON bf.n = g.from_n JOIN br bt ON bt.n = g.to_n
  CROSS JOIN LATERAL (VALUES ('out'), ('in')) v(leg)
 WHERE leg = 'out' OR g.st = 'received';

INSERT INTO accounting_events (tenant_id, source_system, doc_key, version, doc_type, branch_id, doc_no, doc_date, total, payload, status, posted_at, created_by)
SELECT p.tenant_id, 'sim', ev.doc_key, 1, 'transfer', ev.branch_id, 'CK-' || ev.gid || '-' || ev.leg, ev.d, 0,
       jsonb_build_object('docType', 'transfer', 'leg', ev.leg, 'docKey', ev.doc_key, 'extra', jsonb_build_object('transferGroup', 'sim:ck:' || ev.gid),
         'lines', (SELECT jsonb_agg(jsonb_build_object('lineKey', l.line_key, 'sku', l.sku, 'qty', l.qty, 'unit', 'Cái', 'amount', 0) ORDER BY l.line_no) FROM ln l WHERE l.gid = ev.gid)),
       ev.status, now(), 'ca-c'
  FROM p, ev;

INSERT INTO inventory_movements (tenant_id, event_id, branch_id, doc_type, doc_date, line_no, line_key, kind, sku, unit, qty, amount, counter_branch_id)
SELECT p.tenant_id, e.id, ev.branch_id, 'transfer', ev.d, l.line_no, l.line_key,
       CASE WHEN ev.leg = 'out' THEN 'transfer_out' ELSE 'transfer_in' END, l.sku, 'Cái',
       CASE WHEN ev.leg = 'out' THEN -l.qty ELSE l.qty END, NULL, ev.counter_id
  FROM p, ev JOIN accounting_events e ON e.tenant_id = (SELECT tenant_id FROM p) AND e.doc_key = ev.doc_key
  JOIN ln l ON l.gid = ev.gid
 WHERE ev.status = 'posted';

INSERT INTO document_versions (tenant_id, doc_ref, version, snapshot, content_hash, created_by)
SELECT p.tenant_id, 'kho.transfer:sim' || g.gid, 1,
       jsonb_build_object('id', g.gid, 'lines', (SELECT jsonb_agg(jsonb_build_object('lineKey', l.line_key, 'sku', l.sku, 'qty', l.qty, 'unit', 'Cái') ORDER BY l.line_no) FROM ln l WHERE l.gid = g.gid)),
       md5(g.gid::text), 'ca-c'
  FROM p, g;

-- 2.000 chuỗi sâu 10: chung-tu.sim:c<chuỗi>-<cấp> → cấp trên (cấp 0 là gốc)
INSERT INTO document_links (tenant_id, from_ref, to_ref, role, created_by)
SELECT p.tenant_id, 'chung-tu.sim:c' || c || '-' || k, 'chung-tu.sim:c' || c || '-' || (k - 1), 'source', 'ca-c'
  FROM p, generate_series(1, 2000) c, generate_series(1, 10) k;

SELECT tenant_id AS ca_c_tenant FROM p \gset
COMMIT;

ANALYZE accounting_events; ANALYZE inventory_movements; ANALYZE document_versions; ANALYZE document_links;
SELECT :ca_c_tenant AS ca_c_tenant,
       (SELECT count(*) FROM branches WHERE tenant_id = :ca_c_tenant) AS chi_nhanh,
       (SELECT count(*) FROM accounting_events WHERE tenant_id = :ca_c_tenant AND doc_type = 'transfer') AS su_viec,
       (SELECT count(*) FROM inventory_movements WHERE tenant_id = :ca_c_tenant) AS dong_kho,
       (SELECT count(*) FROM document_versions WHERE tenant_id = :ca_c_tenant) AS phien_ban,
       (SELECT count(*) FROM document_links WHERE tenant_id = :ca_c_tenant) AS lien_ket;
