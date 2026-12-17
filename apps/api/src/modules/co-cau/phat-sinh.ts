// @bizcity-layer M data/masterdata
// [2026-12-17 09:40 PM Nguyễn Văn Thủy] DM16-GON — dữ liệu phát sinh của một đơn vị / phân kho / bộ phận: đếm chứng từ theo phân hệ (sổ chứng từ chung), bút toán, dòng nhập xuất (đóng góp)
/**
 *   GET /api/v1/co-cau/phat-sinh?key=u:MÃ | w:MÃ | d:MÃ
 * Đơn vị (bộ phận) tính cả các đơn vị (bộ phận) bên trong. Sổ chứng từ HT18 lọc bằng đúng khoá này (tham số coCau) nên hai nơi ra cùng một số.
 */
import { z } from 'zod';
import { sql } from 'kysely';
import { Errors } from '../../core/errors.js';
import type { Db } from '../../db/client.js';

export const khoaCoCau = z.string().regex(/^[uwd]:.+$/).max(80);

interface PhamVi { cot: 'branch_uid' | 'warehouse_uid' | 'department_uid'; uids: string[]; ids: string[]; codes: string[]; ten: string }

/** Định danh (uid) của mục đang xem và mọi mục bên trong. */
export async function phamViCoCau(tx: Db, tid: number | string, key: string): Promise<PhamVi> {
  const loai = key.slice(0, 1), code = key.slice(2);
  type R = { id: string; uid: string | null; code: string; name: string };
  const rows = loai === 'u'
    ? (await sql<R>`WITH RECURSIVE t AS (SELECT id FROM branches WHERE tenant_id = ${tid} AND code = ${code} UNION SELECT b.id FROM branches b JOIN t ON b.unit_parent_id = t.id)
        SELECT b.id, b.uid, b.code, b.name FROM branches b JOIN t ON t.id = b.id`.execute(tx)).rows
    : loai === 'w'
      ? (await sql<R>`SELECT id, uid, code, name FROM warehouses WHERE tenant_id = ${tid} AND code = ${code}`.execute(tx)).rows
      : (await sql<R>`WITH RECURSIVE t AS (SELECT id, code FROM dimensions WHERE tenant_id = ${tid} AND kind = 'department' AND code = ${code}
          UNION SELECT x.id, x.code FROM dimensions x JOIN t ON x.tenant_id = ${tid} AND x.kind = 'department' AND x.parent_code = t.code)
        SELECT x.id, x.uid, x.code, x.name FROM dimensions x JOIN t ON t.id = x.id`.execute(tx)).rows;
  const goc = rows.find((r) => r.code === code);
  if (!goc) throw Errors.notFound(`${loai === 'u' ? 'đơn vị' : loai === 'w' ? 'phân kho' : 'bộ phận'} ${code}`);
  return { cot: loai === 'u' ? 'branch_uid' : loai === 'w' ? 'warehouse_uid' : 'department_uid', uids: rows.map((r) => r.uid).filter((x): x is string => Boolean(x)), ids: rows.map((r) => r.id), codes: rows.map((r) => r.code), ten: goc.name };
}

export const phatSinhOut = z.object({
  ten: z.string(), gomCon: z.number().describe('Số mục bên trong được tính chung'),
  chungTu: z.array(z.object({ module: z.string(), docTypes: z.array(z.string()), n: z.number() })),
  butToan: z.number(), nhapXuat: z.number(),
});

export async function phatSinhCoCau(tx: Db, tid: number | string, key: string): Promise<z.infer<typeof phatSinhOut>> {
  const p = await phamViCoCau(tx, tid, key);
  const ct = (await sql<{ module: string; docTypes: string[]; n: string }>`SELECT module, array_agg(DISTINCT doc_type ORDER BY doc_type) AS "docTypes", count(*) AS n
      FROM business_documents WHERE tenant_id = ${tid} AND ${sql.ref(p.cot)} = ANY(${p.uids}::text[]) GROUP BY module ORDER BY count(*) DESC, module`.execute(tx)).rows;
  const dem = async (q: ReturnType<typeof sql<{ n: string }>>) => Number((await q.execute(tx)).rows[0]?.n ?? 0);
  const butToan = key.startsWith('u:') ? await dem(sql`SELECT count(*) AS n FROM bizcity_read.ledger_entries WHERE tenant_id = ${tid} AND branch_id = ANY(${p.ids}::bigint[])`) : 0;
  const nhapXuat = key.startsWith('u:') ? await dem(sql`SELECT count(*) AS n FROM inventory_movements WHERE tenant_id = ${tid} AND branch_id = ANY(${p.ids}::bigint[])`)
    : key.startsWith('w:') ? await dem(sql`SELECT count(*) AS n FROM inventory_movements WHERE tenant_id = ${tid} AND warehouse_code = ANY(${p.codes}::text[])`) : 0;
  return { ten: p.ten, gomCon: p.ids.length - 1, chungTu: ct.map((r) => ({ module: r.module, docTypes: r.docTypes, n: Number(r.n) })), butToan, nhapXuat };
}
