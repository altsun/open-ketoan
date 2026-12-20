// @bizcity-layer M data/masterdata
// [2026-12-20 09:30 AM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-22: API đọc / khai đơn vị công nợ nội bộ có ngày hiệu lực (chữ chốt 25)
/**
 * Đơn vị công nợ nội bộ của từng đơn vị, có ngày hiệu lực — màn TI16 (chữ chốt PHASE-048 · 25). Nền SQL ở 0260 (org_link_versions
 * phạm vi 'internal_unit'); ở đây chỉ đọc, đề xuất và ghi phiên bản. KHÔNG bật chính sách `bizcity.ke_toan.internal_unit_boundary`.
 *
 *   GET /api/v1/co-cau/internal-units?date=   mọi đơn vị đang dùng: đơn vị công nợ tại ngày, căn cứ, phiên bản, đề xuất, phát hiện
 *   PUT /api/v1/co-cau/internal-units         lưu nhiều dòng trong một giao dịch; sai một dòng thì không lưu dòng nào
 *
 * Đề xuất chỉ điền sẵn cho người khai: hệ thống không biết chi nhánh nào có kế toán riêng, và không suy phải thu / phải trả từ MST.
 */
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction, mountActions, sameTx, type ActionTx, type AnyActionDef } from '@bizcity/platform/core/actions';
import { getSetting } from '@bizcity/platform/core/settings';
import type { AuthContext } from '../../core/auth.js';
import { writeAudit } from '../../core/audit.js';
import { Errors } from '../../core/errors.js';
import type { Db } from '../../db/client.js';

const tags = ['Danh mục: Cơ cấu tổ chức'];
const POLICY_KEY = 'bizcity.ke_toan.internal_unit_boundary';
const ngay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày dạng YYYY-MM-DD').refine((s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s); }, 'Ngày không có thật');
const ddmmyyyy = (d: string) => d.split('-').reverse().join('/');

/* ------------------------------------------------------------------ đề xuất (thuần) */

export type SuggestReason = 'branch-tax-id' | 'parent-branch' | 'company' | 'other-legal-entity' | 'many-roots';
export interface SuggestNode { code: string; parentCode: string | null; /** MST khai ở chính đơn vị, '' = không khai. */ ownTaxId: string; /** MST có hiệu lực (kế thừa). */ taxId: string }

const phapNhan = (mst: string) => mst.trim().slice(0, 10);

/**
 * Đề xuất đơn vị công nợ (25 §2): MST chi nhánh phụ thuộc (10 số đầu trùng công ty) ở chính nó hoặc cấp trên gần nhất → đơn vị đó; không có →
 * đơn vị gốc; pháp nhân khác hoặc nhiều gốc không phân biệt được → để trống.
 */
export function suggestUnits(nodes: readonly SuggestNode[], companyTaxId: string): Map<string, { unitCode: string | null; reason: SuggestReason }> {
  const by = new Map(nodes.map((n) => [n.code, n]));
  const roots = nodes.filter((n) => !n.parentCode || !by.has(n.parentCode));
  const congTy = phapNhan(companyTaxId) || (roots.length === 1 ? phapNhan(roots[0]!.ownTaxId) : '');
  const gocCongTy = roots.filter((n) => congTy && n.ownTaxId.trim() === congTy);
  const goc = roots.length === 1 ? roots[0]! : gocCongTy.length === 1 ? gocCongTy[0]! : null;
  const out = new Map<string, { unitCode: string | null; reason: SuggestReason }>();
  for (const n of nodes) {
    if (congTy && phapNhan(n.taxId) && phapNhan(n.taxId) !== congTy) { out.set(n.code, { unitCode: null, reason: 'other-legal-entity' }); continue; }
    const seen = new Set<string>();
    let x: SuggestNode | undefined = n;
    let cn: SuggestNode | null = null;
    while (x && !seen.has(x.code)) {
      seen.add(x.code);
      if (congTy && /^\d{10}-\d{3}$/.test(x.ownTaxId.trim()) && phapNhan(x.ownTaxId) === congTy) { cn = x; break; }
      x = x.parentCode ? by.get(x.parentCode) : undefined;
    }
    if (cn) out.set(n.code, { unitCode: cn.code, reason: cn === n ? 'branch-tax-id' : 'parent-branch' });
    else if (goc) out.set(n.code, { unitCode: goc.code, reason: 'company' });
    else out.set(n.code, { unitCode: null, reason: 'many-roots' });
  }
  return out;
}

/* ------------------------------------------------------------------ đọc */

export interface InternalUnitRow {
  code: string; name: string; levelLabel: string; parentCode: string | null; taxId: string; warehouses: string[];
  unitCode: string | null; unitName: string | null;
  /** direct | inherited | unmapped (khai rõ là không thuộc) | none (chưa khai) | cycle */
  basis: string;
  versions: { validFrom: string; validTo: string | null; unitCode: string | null; changedBy: string }[];
  suggestedUnitCode: string | null; suggestedReason: SuggestReason;
  findings: string[];
}

/** Người bị giới hạn chi nhánh không khai được: khai báo này áp cho cả đơn vị sử dụng. */
function caDonVi(auth: AuthContext): void {
  if ((auth as { branchScope?: readonly string[] | null }).branchScope) throw Errors.forbidden('Đơn vị công nợ nội bộ áp cho cả công ty; tài khoản giới hạn theo chi nhánh không xem, không khai được');
}

async function docDonVi(trx: Db, tenantId: string, date: string) {
  const rows = (await sql<{
    code: string; name: string; level_label: string; parent_code: string | null; own_tax: string | null; tax_id: string; warehouses: string[] | null;
    unit_code: string | null; unit_name: string | null; unit_tax: string | null; basis: string; versions: InternalUnitRow['versions'] | null;
  }>`
    SELECT b.code, b.name, b.level_label, p.code AS parent_code, bizcity_tax_ver_at(b.tenant_id, 'branch', b.id, ${date}::date) AS own_tax,
           bizcity_tax_id_at(b.tenant_id, b.id, NULL, ${date}::date) AS tax_id,
           (SELECT array_agg(w.name ORDER BY w.code) FROM warehouses w WHERE w.tenant_id = b.tenant_id AND w.branch_id = b.id AND w.is_active) AS warehouses,
           u.code AS unit_code, u.name AS unit_name, r.basis,
           CASE WHEN u.id IS NOT NULL THEN bizcity_tax_id_at(b.tenant_id, u.id, NULL, ${date}::date) END AS unit_tax,
           (SELECT jsonb_agg(jsonb_build_object('validFrom', to_char(o.valid_from, 'YYYY-MM-DD'), 'validTo', to_char(o.valid_to, 'YYYY-MM-DD'), 'unitCode', ob.code, 'changedBy', o.changed_by) ORDER BY o.valid_from)
              FROM org_link_versions o LEFT JOIN branches ob ON ob.id = o.parent_id WHERE o.tenant_id = b.tenant_id AND o.scope = 'internal_unit' AND o.ref_id = b.id) AS versions
      FROM branches b
      CROSS JOIN LATERAL bizcity_internal_unit_at(b.tenant_id, b.id, ${date}::date) r
      LEFT JOIN branches u ON u.id = r.unit_id
      LEFT JOIN branches p ON p.tenant_id = b.tenant_id AND p.id = CASE WHEN EXISTS (SELECT 1 FROM org_link_versions v WHERE v.tenant_id = b.tenant_id AND v.scope = 'unit_parent' AND v.ref_id = b.id)
             THEN bizcity_link_at(b.tenant_id, 'unit_parent', b.id, ${date}::date) ELSE b.unit_parent_id END
     WHERE b.tenant_id = ${tenantId} AND b.is_active ORDER BY b.unit_path, b.code`.execute(trx)).rows;
  return rows;
}

export async function internalUnits(trx: Db, tenantId: string, date: string) {
  const rows = await docDonVi(trx, tenantId, date);
  const cty = (await sql<{ tax_code: string | null }>`SELECT CASE WHEN bizcity_is_mst(tax_code) THEN tax_code ELSE '' END AS tax_code FROM tenants WHERE id = ${tenantId}`.execute(trx)).rows[0]?.tax_code ?? '';
  const goiY = suggestUnits(rows.map((r) => ({ code: r.code, parentCode: r.parent_code, ownTaxId: r.own_tax ?? '', taxId: r.tax_id })), cty);
  const policy = await getSetting(trx, tenantId, POLICY_KEY, { date });
  const tuNhan = new Map(rows.map((r) => [r.code, r.unit_code]));
  const out: InternalUnitRow[] = rows.map((r) => {
    const g = goiY.get(r.code)!;
    const findings: string[] = [];
    if (r.basis === 'none') findings.push('not-declared');
    if (r.basis === 'cycle') findings.push('cycle');
    if (r.unit_code && khacPhapNhan(r.tax_id, r.unit_tax)) findings.push('other-legal-entity');
    if (r.unit_code && tuNhan.has(r.unit_code) && tuNhan.get(r.unit_code) !== r.unit_code) findings.push('unit-not-self');
    return {
      code: r.code, name: r.name, levelLabel: r.level_label, parentCode: r.parent_code, taxId: r.tax_id, warehouses: r.warehouses ?? [],
      unitCode: r.unit_code, unitName: r.unit_name, basis: r.basis, versions: r.versions ?? [],
      suggestedUnitCode: g.unitCode, suggestedReason: g.reason, findings,
    };
  });
  // [2026-12-20 12:22 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — S048-21: TI16 báo hình thức thanh toán chưa chỉ ra chi nhánh nhận tiền
  // Hình thức ghi phải thu nội bộ mà đối tượng nhận hộ không phải CN-<chi nhánh> / DV-<đơn vị>: khi bật, phiếu có tiền này sẽ chờ định khoản.
  const unresolvedMethods = (await sql<{ code: string; name: string; partnerCode: string }>`
    SELECT m.code, m.name, m.partner_code AS "partnerCode" FROM payment_methods m
      JOIN posting_defaults d ON d.tenant_id = m.tenant_id AND d.key = 'internal_receivable' AND d.account_code <> '' AND m.account_code LIKE d.account_code || '%'
      JOIN partners p ON p.tenant_id = m.tenant_id AND p.code = m.partner_code AND p.kind = 'internal'
     WHERE m.tenant_id = ${tenantId} AND m.is_active
       AND NOT EXISTS (SELECT 1 FROM branches b WHERE b.tenant_id = m.tenant_id AND left(p.code, 3) IN ('CN-', 'DV-') AND b.code = substr(p.code, 4))
     ORDER BY m.code`.execute(trx)).rows;
  return { date, unresolvedMethods, policy: policy.value === 'mapping' ? 'mapping' as const : 'cost_group' as const, rows: out };
}

const khacPhapNhan = (a: string | null, b: string | null) => !!a && !!b && phapNhan(a) !== phapNhan(b);

/* ------------------------------------------------------------------ ghi */

export const internalUnitsSaveSchema = z.object({
  validFrom: ngay,
  reason: z.string().trim().min(5, 'Ghi lý do (ít nhất 5 ký tự)').max(500),
  items: z.array(z.object({ branchCode: z.string().trim().min(1).max(32), /** null = khai rõ là không thuộc đơn vị công nợ nào. */ unitCode: z.string().trim().min(1).max(32).nullable() })).min(1, 'Chưa có dòng nào để lưu').max(5000),
});

interface CapDaGhi { f: string; t: string; d: string; n: number; mau: string; state: string; fu: string | null; tu: string | null }
/** Quyết định hiện hành của mọi cặp đã ghi sổ theo ánh xạ từ ngày `tu` (phiếu chưa xác định đơn vị không tính: khai báo chính là để gỡ chúng). */
async function capDaGhi(trx: Db, tenantId: string, tu: string): Promise<CapDaGhi[]> {
  return (await sql<CapDaGhi>`
    SELECT x.f::text AS f, x.t::text AS t, to_char(x.d, 'YYYY-MM-DD') AS d, x.n, x.mau, c.state, c.from_unit::text AS fu, c.to_unit::text AS tu
      FROM (SELECT (e.unit_decision ->> 'fromBranchId')::bigint AS f, (e.unit_decision ->> 'toBranchId')::bigint AS t, (e.unit_decision ->> 'date')::date AS d,
                   count(*)::int AS n, min(COALESCE(NULLIF(e.doc_no, ''), e.doc_key)) AS mau
              FROM accounting_events e
             WHERE e.tenant_id = ${tenantId} AND e.status = 'posted' AND e.doc_type IN ('transfer', 'cash_transfer') AND e.unit_decision ->> 'policy' = 'mapping'
               AND e.unit_decision ->> 'state' <> 'unresolved' AND (e.unit_decision ->> 'date')::date >= ${tu}::date
             GROUP BY 1, 2, 3) x
     CROSS JOIN LATERAL bizcity_internal_pair_classify(${tenantId}, x.f, x.t, x.d) c`.execute(trx)).rows;
}

const ke = (ds: string[], n = 5) => `${ds.slice(0, n).join(', ')}${ds.length > n ? ` và ${ds.length - n} dòng nữa` : ''}`;

export async function saveInternalUnits(tx: ActionTx, auth: AuthContext, input: z.infer<typeof internalUnitsSaveSchema>) {
  return sameTx(tx, async (trx) => {
    const tid = auth.tenantId;
    const tu = input.validFrom;
    await sql`SELECT pg_advisory_xact_lock(hashtext(${`internal-unit:${tid}`}))`.execute(trx);
    await sql`SELECT set_config('ketoan.actor_name', ${auth.actorName || auth.actor}, true)`.execute(trx);

    const trung = input.items.map((i) => i.branchCode).filter((c, i, a) => a.indexOf(c) !== i);
    if (trung.length) throw Errors.validation(`Mã gửi hai lần: ${ke([...new Set(trung)])}`);
    const ma = [...new Set(input.items.flatMap((i) => (i.unitCode ? [i.branchCode, i.unitCode] : [i.branchCode])))];
    const br = (await sql<{ id: string; code: string; last_from: string | null; last_unit: string | null }>`
      SELECT b.id, b.code, to_char(o.valid_from, 'YYYY-MM-DD') AS last_from, o.parent_id::text AS last_unit FROM branches b
        LEFT JOIN LATERAL (SELECT v.valid_from, v.parent_id FROM org_link_versions v WHERE v.tenant_id = b.tenant_id AND v.scope = 'internal_unit' AND v.ref_id = b.id ORDER BY v.valid_from DESC LIMIT 1) o ON true
       WHERE b.tenant_id = ${tid} AND b.code = ANY(${ma}::text[])`.execute(trx)).rows;
    const by = new Map(br.map((b) => [b.code, b]));
    const thieu = ma.filter((c) => !by.has(c));
    if (thieu.length) throw Errors.validation(`Không có đơn vị: ${ke(thieu)}`);
    const lui = input.items.filter((i) => (by.get(i.branchCode)!.last_from ?? '') > tu);
    if (lui.length) throw Errors.validation(`Ngày hiệu lực ${ddmmyyyy(tu)} sớm hơn lần khai gần nhất: ${ke(lui.map((i) => `${i.branchCode} (${ddmmyyyy(by.get(i.branchCode)!.last_from!)})`))}`);

    const doi = input.items.filter((i) => { const b = by.get(i.branchCode)!; return b.last_from === null || (b.last_unit ?? null) !== (i.unitCode ? String(by.get(i.unitCode)!.id) : null); });
    if (!doi.length) return { saved: 0, unchanged: input.items.length, validFrom: tu };
    const truoc = await capDaGhi(trx, tid, tu);
    for (const i of doi) {
      await sql`SELECT bizcity_put_link_version(${tid}::bigint, 'internal_unit', ${by.get(i.branchCode)!.id}::bigint, ${i.unitCode ? by.get(i.unitCode)!.id : null}::bigint, ${tu}::date)`.execute(trx);
    }

    // Kiểm SAU khi ghi, trên kết quả cuối cùng (kế thừa theo cây tính cả): sai thì giao dịch huỷ, không dòng nào được lưu.
    const day = (await sql<{ unit: string; d: string }>`
      SELECT DISTINCT u.code AS unit, to_char(m.d, 'YYYY-MM-DD') AS d
        FROM (SELECT ${tu}::date AS d UNION SELECT v.valid_from FROM org_link_versions v WHERE v.tenant_id = ${tid} AND v.scope = 'internal_unit' AND v.valid_from > ${tu}::date) m
        JOIN org_link_versions o ON o.tenant_id = ${tid} AND o.scope = 'internal_unit' AND o.parent_id IS NOT NULL AND o.valid_from <= m.d AND (o.valid_to IS NULL OR m.d < o.valid_to)
        JOIN branches u ON u.id = o.parent_id
        CROSS JOIN LATERAL bizcity_internal_unit_at(${tid}, u.id, m.d) r
       WHERE r.unit_id IS DISTINCT FROM u.id ORDER BY 1, 2`.execute(trx)).rows;
    if (day.length) throw Errors.validation(`Đơn vị công nợ phải tự là đơn vị của chính nó. Khai thêm cho: ${ke(day.map((x) => `${x.unit} (từ ${ddmmyyyy(x.d)})`))}`, { units: day });
    const khac = (await docDonVi(trx, tid, tu)).filter((r) => r.unit_code && khacPhapNhan(r.tax_id, r.unit_tax));
    if (khac.length) throw Errors.validation(`MST cho thấy là pháp nhân khác, không dùng công nợ nội bộ (mua bán ghi phải thu, phải trả thường). Chọn "Không thuộc đơn vị nào" cho: ${ke(khac.map((r) => `${r.code} → ${r.unit_code}`))}`, { branches: khac.map((r) => r.code) });
    const sau = new Map((await capDaGhi(trx, tid, tu)).map((c) => [`${c.f}|${c.t}|${c.d}`, c]));
    const lech = truoc.filter((c) => { const s = sau.get(`${c.f}|${c.t}|${c.d}`); return !s || s.state !== c.state || s.fu !== c.fu || s.tu !== c.tu; });
    if (lech.length) {
      const cuoi = lech.map((c) => c.d).sort().at(-1)!;
      throw Errors.conflict(`${lech.reduce((s, c) => s + c.n, 0)} phiếu đã ghi sổ theo khai báo cũ sẽ đổi đơn vị công nợ (vd ${ke(lech.map((c) => c.mau), 3)}). Chọn ngày hiệu lực sau ${ddmmyyyy(cuoi)}`, { lastDate: cuoi });
    }
    await writeAudit(trx, {
      tenantId: tid, actor: auth.actor, action: 'co_cau.internal_units_save', objectType: 'internal_unit', objectId: tu,
      before: doi.map((i) => { const b = by.get(i.branchCode)!; return { branchCode: i.branchCode, validFrom: b.last_from, unitId: b.last_unit }; }),
      after: { validFrom: tu, reason: input.reason, items: doi },
    });
    return { saved: doi.length, unchanged: input.items.length - doi.length, validFrom: tu };
  });
}

/* ------------------------------------------------------------------ đường */

const anyOut = z.custom<object>((v) => typeof v === 'object' && v !== null);
export const internalUnitActions: AnyActionDef[] = [
  defineAction({
    id: 'core.co-cau.internal-units', title: 'Đơn vị công nợ nội bộ của từng đơn vị tại ngày', tags, permission: 'settings:write', effect: 'read', idempotency: 'none',
    input: z.object({ date: ngay }), output: anyOut, expose: { http: { method: 'GET', path: '/api/v1/co-cau/internal-units' }, mcp: false, ai: 'deny' },
    handler: (ctx, input) => { caDonVi(ctx.legacyAuth); return internalUnits(ctx.data.tx as unknown as Db, ctx.tenant.id, input.date); },
  }),
  defineAction({
    id: 'core.co-cau.internal-units-save', title: 'Khai đơn vị công nợ nội bộ từ ngày hiệu lực', tags, permission: 'settings:write', effect: 'write', sideEffects: ['masterdata'], idempotency: 'natural',
    input: internalUnitsSaveSchema, output: z.object({ saved: z.number(), unchanged: z.number(), validFrom: z.string() }), expose: { http: { method: 'PUT', path: '/api/v1/co-cau/internal-units' }, mcp: false, ai: 'deny' },
    evidence: { objectType: 'internal_unit', objectId: (i) => String(i.validFrom) },
    handler: (ctx, input) => { caDonVi(ctx.legacyAuth); return saveInternalUnits(ctx.data.tx, ctx.legacyAuth, input); },
  }),
];

export async function internalUnitRoutes(app: FastifyInstance): Promise<void> {
  mountActions(app, internalUnitActions);
}
