// [2026-12-23 01:30 AM Nguyễn Văn Thủy] HT12-CHUAN — TẠM (chờ lõi có công tắc): mật khẩu khi giao quyền nhạy cảm theo cài đặt của đơn vị (đóng góp)
/**
 * Trước khi gọi core.roles.assign (lõi tự đòi nhập lại mật khẩu khi vai có quyền rủi ro cao của lõi):
 *  - `bizcity.authz.bat_mat_khau` tắt (mặc định) ⇒ không hỏi: đánh dấu phiên vừa xác nhận để lõi bỏ qua.
 *  - bật + đơn vị có danh sách `bizcity.authz.quyen_nhay_cam` ⇒ hỏi đúng khi vai có quyền trong danh sách; không có thì không hỏi.
 *  - bật + danh sách trống ⇒ để nguyên quy tắc của lõi.
 */
import type { FastifyRequest } from 'fastify';
import { sql } from 'kysely';
import { rolePermissions } from '@bizcity/platform/core/auth';
import { authOf } from '../../core/auth.js';
import { Errors } from '../../core/errors.js';
import { verifyPassword } from '../../core/security/password.js';
import { db } from '../../db/client.js';
import { batMatKhau, dsNhayCam } from './quyen-chi-nhanh.js';
import { tenantRoleGrants } from './tenant-role.service.js';

/** Phiên được coi là vừa xác nhận trong 10 phút (như lõi). */
const HAN_GIAY = 600;

async function quyenCuaVai(tenantId: string, ma: string): Promise<string[]> {
  const { rows } = await sql<{ id: string }>`SELECT id::text FROM tenant_roles WHERE tenant_id = ${tenantId} AND code = ${ma}`.execute(db);
  if (rows[0]) return [...(await tenantRoleGrants(db as never, tenantId, rows[0].id)).grants];
  return rolePermissions(ma as never) as string[];
}

export async function xacNhanTam(req: FastifyRequest, body: { role?: unknown; confirmPassword?: unknown }): Promise<void> {
  const a = authOf(req);
  if (a.kind !== 'user' || !a.sessionId) return;
  const uid = a.actor.slice('user:'.length);
  const danhDau = () => db.updateTable('user_sessions').set({ step_up_at: sql`now()` }).where('id', '=', a.sessionId!).where('user_id', '=', uid).execute();
  if (!(await batMatKhau(a.tenantId))) { await danhDau(); return; }
  const nhay = new Set(await dsNhayCam(a.tenantId));
  if (!nhay.size || typeof body.role !== 'string') return;
  if (!(await quyenCuaVai(a.tenantId, body.role)).some((p) => nhay.has(p))) { await danhDau(); return; }
  const { rows } = await sql<{ ok: boolean }>`SELECT step_up_at > now() - make_interval(secs => ${HAN_GIAY}) AS ok FROM user_sessions WHERE id = ${a.sessionId} AND user_id = ${uid}`.execute(db);
  if (rows[0]?.ok) return;
  if (typeof body.confirmPassword !== 'string' || !body.confirmPassword) throw Errors.validation('Vai trò có quyền nhạy cảm — nhập lại mật khẩu của bạn');
  const { rows: u } = await sql<{ password_hash: string }>`SELECT password_hash FROM users WHERE id = ${uid}`.execute(db);
  if (!u[0] || !(await verifyPassword(body.confirmPassword, u[0].password_hash))) throw Errors.validation('Mật khẩu xác nhận không đúng — nhập lại mật khẩu của bạn');
  await danhDau();
}
