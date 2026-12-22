// [2026-12-23 01:30 AM Nguyễn Văn Thủy] HT12-CHUAN — TẠM (chờ lõi có công tắc): mật khẩu khi cấp / giao quyền nhạy cảm theo cài đặt của đơn vị (đóng góp)
/**
 * Quyền nhạy cảm = danh sách `bizcity.authz.quyen_nhay_cam` của đơn vị; trống ⇒ các quyền rủi ro cao của hệ thống.
 *  - `bizcity.authz.bat_mat_khau` tắt (mặc định) ⇒ không hỏi: phiên được đánh dấu vừa xác nhận để core.roles.assign bỏ qua bước của lõi.
 *  - bật ⇒ thêm quyền nhạy cảm vào vai (tạo / sửa vai) hoặc giao vai có quyền nhạy cảm phải nhập lại mật khẩu (10 phút một lần mỗi phiên).
 */
import type { FastifyRequest } from 'fastify';
import { sql } from 'kysely';
import { rolePermissions } from '@bizcity/platform/core/auth';
import { authOf } from '../../core/auth.js';
import { Errors } from '../../core/errors.js';
import { verifyPassword } from '../../core/security/password.js';
import { db } from '../../db/client.js';
import { batMatKhau, dsNhayCam } from './quyen-chi-nhanh.js';
import { isHighPermission, tenantRoleGrants } from './tenant-role.service.js';

/** Phiên được coi là vừa xác nhận trong 10 phút (như lõi). */
const HAN_GIAY = 600;

async function quyenCuaVai(tenantId: string, ma: string): Promise<string[]> {
  const { rows } = await sql<{ id: string }>`SELECT id::text FROM tenant_roles WHERE tenant_id = ${tenantId} AND code = ${ma}`.execute(db);
  if (rows[0]) return [...(await tenantRoleGrants(db as never, tenantId, rows[0].id)).grants];
  return [...rolePermissions(ma as never)];
}

/** Hỏi mật khẩu khi `quyen` có quyền nhạy cảm và đơn vị bật; tắt ⇒ đánh dấu phiên để lõi không hỏi. */
async function kiem(req: FastifyRequest, quyen: () => Promise<string[]>, confirmPassword: unknown): Promise<void> {
  const a = authOf(req);
  if (a.kind !== 'user' || !a.sessionId) return;
  const uid = a.actor.slice('user:'.length);
  const danhDau = () => db.updateTable('user_sessions').set({ step_up_at: sql`now()` }).where('id', '=', a.sessionId!).where('user_id', '=', uid).execute();
  if (!(await batMatKhau(a.tenantId))) { await danhDau(); return; }
  const ds = new Set(await dsNhayCam(a.tenantId));
  const nhay = (p: string) => (ds.size ? ds.has(p) : isHighPermission(p));
  if (!(await quyen()).some(nhay)) { await danhDau(); return; }
  const { rows } = await sql<{ ok: boolean }>`SELECT step_up_at > now() - make_interval(secs => ${HAN_GIAY}) AS ok FROM user_sessions WHERE id = ${a.sessionId} AND user_id = ${uid}`.execute(db);
  if (rows[0]?.ok) return;
  if (typeof confirmPassword !== 'string' || !confirmPassword) throw Errors.validation('Có quyền nhạy cảm — nhập lại mật khẩu của bạn');
  const { rows: u } = await sql<{ password_hash: string }>`SELECT password_hash FROM users WHERE id = ${uid}`.execute(db);
  if (!u[0] || !(await verifyPassword(confirmPassword, u[0].password_hash))) throw Errors.validation('Mật khẩu xác nhận không đúng — nhập lại mật khẩu của bạn');
  await danhDau();
}

// [2026-12-23 05:30 PM Nguyễn Văn Thủy] HT12-CHUAN — tích quyền nhạy cảm (đơn vị bật) hỏi mật khẩu ngay lúc tích; đúng ⇒ phiên được coi là vừa xác nhận 10 phút (đóng góp)
/** Kiểm mật khẩu của chính người đang đăng nhập; đúng thì đánh dấu phiên vừa xác nhận (lưu sau đó không hỏi lại). */
export async function xacNhanMatKhau(req: FastifyRequest, matKhau: string): Promise<void> {
  const a = authOf(req);
  if (a.kind !== 'user' || !a.sessionId) throw Errors.validation('Chỉ người dùng đăng nhập mới xác nhận mật khẩu');
  const uid = a.actor.slice('user:'.length);
  const { rows: u } = await sql<{ password_hash: string }>`SELECT password_hash FROM users WHERE id = ${uid}`.execute(db);
  if (!u[0] || !(await verifyPassword(matKhau, u[0].password_hash))) throw Errors.validation('Mật khẩu không đúng');
  await db.updateTable('user_sessions').set({ step_up_at: sql`now()` }).where('id', '=', a.sessionId).where('user_id', '=', uid).execute();
}

/** Trước core.roles.assign: quyền của vai được giao. */
export const xacNhanTam = (req: FastifyRequest, body: { role?: unknown; confirmPassword?: unknown }) =>
  kiem(req, async () => (typeof body.role === 'string' ? quyenCuaVai(authOf(req).tenantId, body.role) : []), body.confirmPassword);

/** Trước core.roles.create / update: các luật Cho mới thêm. Trả thân đã bỏ `confirmPassword` (lõi không nhận trường lạ). */
export async function xacNhanSuaVai(req: FastifyRequest, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { confirmPassword, ...than } = body;
  const luat = (Array.isArray(than.addRules) ? than.addRules : Array.isArray(than.rules) ? than.rules : []) as { permission?: unknown; effect?: unknown }[];
  await kiem(req, async () => luat.filter((l) => l.effect !== 'deny' && typeof l.permission === 'string').map((l) => l.permission as string), confirmPassword);
  return than;
}
