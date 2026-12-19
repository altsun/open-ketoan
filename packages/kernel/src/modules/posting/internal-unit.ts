// @bizcity-layer K kernel/posting
// [2026-12-19 07:09 PM Johnny Chu - Chu Hoàng Anh] PHASE-048 — P0: một hàm phân loại cặp đơn vị công nợ nội bộ same / different / unresolved, tách khỏi nhóm giá vốn (thiết kế 19)
/**
 * Hai chi nhánh của một nghiệp vụ nội bộ (chuyển kho, chuyển tiền) có cùng ĐƠN VỊ CÔNG NỢ NỘI BỘ không — quyết định ghi qua
 * hàng / tiền đang chuyển (cùng) hay phải thu / phải trả nội bộ (khác). Tách khỏi nhóm giá vốn (`accounting_unit_id`, GRP / CGRP):
 * hai shop cùng nhóm giá vốn vùng vẫn có thể khác đơn vị công nợ (Nghệ An ↔ Hà Tĩnh) và ngược lại.
 *
 * Chính sách theo ngày, có phiên bản: khoá `bizcity.ke_toan.internal_unit_boundary`
 *   - `cost_group` (mặc định, như trước 0259): so nhóm giá vốn; hai bên trống coi là cùng, phiếu một đầu không biết bên kia coi là
 *     cùng — giữ nguyên để đơn vị chưa bật không đổi một bút toán nào; căn cứ ghi rõ `legacy_*` để chẩn đoán thấy.
 *   - `mapping`: theo ánh xạ org_link_versions 'internal_unit' tại ngày (hàm SQL bizcity_internal_pair_classify, 0259). Thiếu ánh
 *     xạ, thiếu bên kia, vòng lặp → `unresolved`: KHÔNG ghi bút toán suy đoán; cửa nạp lưu sự việc ở trạng thái lỗi để định
 *     khoản lại sau khi khai ánh xạ, phiếu giá vốn tháng bỏ dòng đó và báo `unresolvedUnits` (khoá kỳ bị chặn bởi
 *     INTERNAL_UNIT_UNRESOLVED).
 *
 * Ngày quyết định của một phiếu chuyển = ngày đầu xuất của nhóm (transferGroup): lần nhận sau khi đổi cơ cấu vẫn theo cặp của lần
 * xuất gốc (T05, T06).
 */
import { sql } from 'kysely';
import type { Db } from '@bizcity/platform/db/client';
import { Errors } from '@bizcity/platform/core/errors';
import { getSetting } from '@bizcity/platform/core/settings';

export const INTERNAL_UNIT_POLICY_KEY = 'bizcity.ke_toan.internal_unit_boundary';
export type InternalUnitPolicy = 'cost_group' | 'mapping';

export interface UnitDecision {
  state: 'same' | 'different' | 'unresolved';
  policy: InternalUnitPolicy;
  /** Phiên bản cấu hình của khoá chính sách đang áp (0 = mặc định / chưa ghi). */
  policyVersion: number;
  /** Căn cứ: legacy_cost_group | legacy_null_pair | legacy_missing_counter | <basis bên đi>/<basis bên tới> | missing_counter | from_none | to_unmapped … */
  reason: string;
  fromUnit: string | null;
  toUnit: string | null;
  /** Dòng org_link_versions đã dùng cho hai bên (căn cứ mapping). */
  mappingVersions: [string | null, string | null];
  date: string;
}

// Ngữ cảnh chi nhánh của luật định khoản mang quyết định này (cửa nạp điền khi đọc chi nhánh hai đầu). Khai bằng bổ sung khai báo để
// không đổi dòng của sale.rule.ts (dấu vân baseline gắn số dòng).
declare module './rules/sale.rule.js' {
  interface StockContext {
    /** Quyết định cùng / khác đơn vị công nợ nội bộ (P0, PHASE-048); có thì ưu tiên hơn sameAccountingUnit. */
    unitDecision?: UnitDecision;
  }
}

export interface PairInput {
  fromBranchId: string;
  toBranchId: string | null;
  /** Ngày nghiệp vụ dùng để quyết định (YYYY-MM-DD). */
  date: string;
  /** Nhóm giá vốn hai bên (branches.accounting_unit_id) — chỉ dùng cho chính sách cost_group. */
  fromCostGroup?: string | null;
  toCostGroup?: string | null;
}

/** Chính sách tại ngày + phiên bản (đọc qua registry cài đặt có ngày hiệu lực). */
export async function internalUnitPolicy(trx: Db, tenantId: string, date: string): Promise<{ policy: InternalUnitPolicy; version: number; validFrom: string }> {
  const r = await getSetting(trx, tenantId, INTERNAL_UNIT_POLICY_KEY, { date });
  const validFrom = typeof r.source === 'object' ? r.source.validFrom : '1900-01-01';
  return { policy: r.value === 'mapping' ? 'mapping' : 'cost_group', version: r.configVersion, validFrom };
}

/** Quyết định theo nhóm giá vốn — y nguyên cách cũ (document.service stockContext, costing.service baseGroup). */
export function legacyDecision(p: PairInput, version = 0): UnitDecision {
  const from = p.fromCostGroup ?? null;
  const to = p.toCostGroup ?? null;
  const base = { policy: 'cost_group' as const, policyVersion: version, fromUnit: from, toUnit: to, mappingVersions: [null, null] as [null, null], date: p.date };
  if (!p.toBranchId) return { ...base, state: 'same', reason: 'legacy_missing_counter' };
  if (from === null && to === null) return { ...base, state: 'same', reason: 'legacy_null_pair' };
  return { ...base, state: from === to ? 'same' : 'different', reason: 'legacy_cost_group' };
}

/** Phân loại nhiều cặp một lần (giá vốn tháng); khoá kết quả = `key` của từng cặp. */
export async function classifyInternalPairs(trx: Db, tenantId: string, pairs: (PairInput & { key: string })[]): Promise<Map<string, UnitDecision>> {
  const out = new Map<string, UnitDecision>();
  const policyAt = new Map<string, { policy: InternalUnitPolicy; version: number }>();
  for (const d of new Set(pairs.map((p) => p.date))) policyAt.set(d, await internalUnitPolicy(trx, tenantId, d));
  const mapped = pairs.filter((p) => policyAt.get(p.date)!.policy === 'mapping');
  for (const p of pairs) if (!mapped.includes(p)) out.set(p.key, legacyDecision(p, policyAt.get(p.date)!.version));
  if (!mapped.length) return out;
  const rows = (await sql<{ k: string; state: UnitDecision['state']; reason: string; fu: string | null; tu: string | null; fv: string | null; tv: string | null }>`
    SELECT x.k, c.state, c.reason, fb.code AS fu, tb.code AS tu, c.from_version::text AS fv, c.to_version::text AS tv
      FROM unnest(${sql.val(mapped.map((p) => p.key))}::text[], ${sql.val(mapped.map((p) => p.fromBranchId))}::bigint[],
                  ${sql.val(mapped.map((p) => p.toBranchId))}::bigint[], ${sql.val(mapped.map((p) => p.date))}::date[]) AS x(k, f, t, d)
      CROSS JOIN LATERAL bizcity_internal_pair_classify(${tenantId}, x.f, x.t, x.d) c
      LEFT JOIN branches fb ON fb.id = c.from_unit
      LEFT JOIN branches tb ON tb.id = c.to_unit`.execute(trx)).rows;
  const byKey = new Map(mapped.map((p) => [p.key, p]));
  for (const r of rows) {
    const p = byKey.get(r.k)!;
    out.set(r.k, { state: r.state, reason: r.reason, policy: 'mapping', policyVersion: policyAt.get(p.date)!.version, fromUnit: r.fu, toUnit: r.tu, mappingVersions: [r.fv, r.tv], date: p.date });
  }
  return out;
}

export async function classifyInternalPair(trx: Db, tenantId: string, p: PairInput): Promise<UnitDecision> {
  return (await classifyInternalPairs(trx, tenantId, [{ ...p, key: '0' }])).get('0')!;
}

/** Lời giải thích cho người dùng khi chưa phân loại được — dùng chung cửa nạp và giá vốn tháng. */
export function unresolvedMessage(d: UnitDecision, from: string, to: string | null | undefined): string {
  const who = d.reason.startsWith('to_') ? (to ?? 'bên kia') : d.reason.startsWith('from_') ? from : `${from} ↔ ${to ?? '?'}`;
  return `Chưa xác định được đơn vị công nợ nội bộ của ${who} tại ngày ${d.date} (${d.reason}). Khai đơn vị công nợ nội bộ ở Cơ cấu tổ chức (DM02) rồi định khoản lại; hệ thống không tự coi là cùng đơn vị.`;
}

/** Chặn ghi bút toán suy đoán khi chưa phân loại được (cửa nạp: sự việc lưu ở trạng thái lỗi, định khoản lại được). */
export function assertUnitResolved(d: UnitDecision | undefined, from: string, to: string | null | undefined): void {
  if (d?.state === 'unresolved') throw Errors.posting(unresolvedMessage(d, from, to), { code: 'INTERNAL_UNIT_UNRESOLVED', reason: d.reason, policyVersion: d.policyVersion });
}
