// [2026-12-18 10:13 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-15: đo ca C (p50 / p95 / p99) trên dữ liệu mô phỏng của ca-c-nap.sql — chỉ CSDL test
/**
 * Dùng: DATABASE_URL=postgres://…/ketoan_test_<…> node ca-c-do.mjs <tenant ca C> [số lần]
 * Đo (mỗi phép N lần, tham số ngẫu nhiên có hạt giống cố định):
 *   recon_thang   bizcity_transfer_reconciliation một tháng
 *   recon_nam     bizcity_transfer_reconciliation cả năm
 *   doc_lines_ref bizcity_doc_lines theo kho.transfer:<…> (ảnh chụp)
 *   doc_lines_ev  bizcity_doc_lines theo ledger.event:<docKey> (payload)
 *   hanh_trinh    đi ngược document_links (vai source) từ lá tới gốc, sâu 10
 * Kiểm: trùng dòng đối soát, liên kết mồ côi, truy cập trái quyền (role ketoan_app + bizcity.tenant_id khác → 0 dòng).
 * Không chuẩn hoá số đo: in đúng số đo được trên máy chạy, kèm cấu hình.
 */
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url || !/test/.test(new URL(url).pathname)) { console.error('Chỉ chạy trên CSDL test (tên có "test")'); process.exit(2); }
const tenant = process.argv[2];
const N = Number(process.argv[3] ?? 50);
const c = new pg.Client({ connectionString: url });
await c.connect();

let seed = 48;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return 1 + (seed % n); };
const groups = Number((await c.query(`SELECT count(DISTINCT payload #>> '{extra,transferGroup}') AS n FROM accounting_events WHERE tenant_id = $1 AND doc_type = 'transfer'`, [tenant])).rows[0].n);

const pct = (a, p) => a[Math.min(a.length - 1, Math.ceil((p / 100) * a.length) - 1)];
async function measure(name, make) {
  await c.query(...make()); // làm nóng
  const t = [];
  let rows = 0;
  for (let i = 0; i < N; i++) {
    const q = make();
    const s = process.hrtime.bigint();
    const r = await c.query(...q);
    t.push(Number(process.hrtime.bigint() - s) / 1e6);
    rows += r.rowCount;
  }
  t.sort((x, y) => x - y);
  return { phep: name, lan: N, p50_ms: +pct(t, 50).toFixed(1), p95_ms: +pct(t, 95).toFixed(1), p99_ms: +pct(t, 99).toFixed(1), dong_tb: Math.round(rows / N) };
}

const out = [];
out.push(await measure('recon_thang', () => { const m = rnd(12); const d = `2026-${String(m).padStart(2, '0')}-01`; return [`SELECT * FROM bizcity_transfer_reconciliation($1, $2::date, ($2::date + interval '1 month' - interval '1 day')::date)`, [tenant, d]]; }));
out.push(await measure('recon_nam', () => [`SELECT * FROM bizcity_transfer_reconciliation($1, '2026-01-01', '2026-12-31')`, [tenant]]));
out.push(await measure('doc_lines_ref', () => [`SELECT * FROM bizcity_doc_lines($1, $2)`, [tenant, `kho.transfer:sim${rnd(groups)}`]]));
out.push(await measure('doc_lines_ev', () => [`SELECT * FROM bizcity_doc_lines($1, $2)`, [tenant, `ledger.event:sim:ck:${rnd(groups)}:out`]]));
const walk = `WITH RECURSIVE w(ref, d) AS (SELECT $2::text, 0 UNION ALL
  SELECT l.to_ref, w.d + 1 FROM w JOIN document_links l ON l.tenant_id = $1 AND l.from_ref = w.ref AND l.role = 'source' WHERE w.d < 50)
  SELECT * FROM w`;
out.push(await measure('hanh_trinh', () => [walk, [tenant, `chung-tu.sim:c${rnd(2000)}-10`]]));
console.table(out);

// kiểm
const dup = (await c.query(`SELECT count(*) - count(DISTINCT transfer_group) AS n FROM bizcity_transfer_reconciliation($1, '2026-01-01', '2026-12-31')`, [tenant])).rows[0].n;
const lech = (await c.query(`SELECT count(*) FILTER (WHERE pending_qty <> 0 AND in_doc_key IS NOT NULL) AS nhan_lech, count(*) FILTER (WHERE in_doc_key IS NULL) AS con_treo, count(*) AS nhom FROM bizcity_transfer_reconciliation($1, '2026-01-01', '2026-12-31')`, [tenant])).rows[0];
const moCoi = (await c.query(`SELECT count(*) AS n FROM document_links l WHERE l.tenant_id = $1 AND l.from_ref LIKE 'chung-tu.sim:%'
  AND NOT EXISTS (SELECT 1 FROM document_links x WHERE x.tenant_id = l.tenant_id AND x.from_ref = l.to_ref) AND l.to_ref NOT LIKE '%-0'`, [tenant])).rows[0].n;
const hanhTrinh = (await c.query(walk, [tenant, 'chung-tu.sim:c1-10'])).rowCount;
// trái quyền: role ứng dụng, tenant phiên khác
await c.query('BEGIN');
await c.query('SET LOCAL ROLE ketoan_app');
await c.query(`SELECT set_config('bizcity.tenant_id', '1', true)`);
const traiQuyen = {
  recon: (await c.query(`SELECT count(*) AS n FROM bizcity_transfer_reconciliation($1, '2026-01-01', '2026-12-31')`, [tenant])).rows[0].n,
  doc_lines: (await c.query(`SELECT count(*) AS n FROM bizcity_doc_lines($1, 'kho.transfer:sim1')`, [tenant])).rows[0].n,
  doc_lines_ev: (await c.query(`SELECT count(*) AS n FROM bizcity_doc_lines($1, 'ledger.event:sim:ck:1:out')`, [tenant])).rows[0].n,
};
await c.query('ROLLBACK');
// cùng role, đúng tenant → thấy được (để chắc phép trái quyền không ra 0 vì lỗi khác)
await c.query('BEGIN');
await c.query('SET LOCAL ROLE ketoan_app');
await c.query(`SELECT set_config('bizcity.tenant_id', $1, true)`, [String(tenant)]);
const dungQuyen = (await c.query(`SELECT count(*) AS n FROM bizcity_doc_lines($1, 'kho.transfer:sim1')`, [tenant])).rows[0].n;
await c.query('ROLLBACK');
const plan = (await c.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT * FROM bizcity_transfer_reconciliation($1, '2026-06-01', '2026-06-30')`, [tenant])).rows.map((r) => r['QUERY PLAN']);
const ver = (await c.query('SHOW server_version')).rows[0].server_version;
console.log(JSON.stringify({ nhom: groups, trung_dong_doi_soat: Number(dup), ...lech, lien_ket_mo_coi: Number(moCoi), hanh_trinh_c1_so_nut: hanhTrinh, trai_quyen: traiQuyen, dung_quyen_doc_lines: Number(dungQuyen), postgres: ver }, null, 1));
console.log(plan.slice(0, 3).join('\n'));
await c.end();
