// [2026-12-21 10:45 PM Nguyễn Văn Thủy] HT12-CHUAN — P0-6 / K6: xuất, nhập nhóm quyền dạng JSON bizcity_quyen@1 (đóng góp)
/**
 * GIAO TIẾP JSON của phân quyền — lưu trữ bộ nhóm quyền đã ưng, mang sang hệ thống khác, nạp lại.
 *
 *   {
 *     "schema": "bizcity_quyen@1",
 *     "xuat_luc": "2026-12-21T15:45:00.000Z",
 *     "nguon": "open-ketoan",
 *     "nhom": [ { "ma": "r-thu-ngan", "ten": "Thu ngân", "loai": "job", "vai_nen": "staff",
 *                 "cho": ["pos:ca-xem", …], "cam": ["kho:chuyen-kho-huy"] } ],
 *     "chuc_nang": [ { "key": "kho.chuyen-kho", "ma": "KHO01", "nhan": "Phiếu chuyển kho", "thao_tac": { "xem": "kho:chuyen-kho-xem", … } } ]
 *   }
 *
 * Nhập KHÔNG ghi thẳng: `lapKeHoachNhap` so tệp với hệ thống đang chạy → xem trước (tạo nhóm mới / thêm luật / gỡ luật / quyền lạ bỏ qua),
 * người dùng bấm xác nhận mới gọi API vai trò có sẵn (lý do, nhập lại mật khẩu khi Cho quyền rủi ro cao — máy chủ kiểm).
 * Vai trò hệ thống (owner, accountant…) không nhập được — chỉ nhóm của đơn vị (mã r-…).
 */
import type { MatrixPermission, RoleDetail } from './matrix';
import type { ManHinhDef } from './man-hinh-grid';

export const SCHEMA_QUYEN = 'bizcity_quyen@1';

export interface NhomJson { ma: string; ten: string; loai: string; vai_nen: string | null; cho: string[]; cam: string[] }
export interface ChucNangJson { key: string; ma: string; nhom: string; nhan: string; duong_dan: string; loai?: string; thao_tac: Record<string, string> }
export interface QuyenJson { schema: typeof SCHEMA_QUYEN; xuat_luc: string; nguon: string; nhom: NhomJson[]; chuc_nang?: ChucNangJson[] }

export function xuatJson(roles: readonly RoleDetail[], screens: readonly (ManHinhDef & { loai?: string })[] = [], now = new Date()): QuyenJson {
  return {
    schema: SCHEMA_QUYEN,
    xuat_luc: now.toISOString(),
    nguon: 'open-ketoan',
    nhom: roles.map((r) => ({
      ma: r.code, ten: r.label, loai: r.kind, vai_nen: r.baseRole,
      cho: r.rules.filter((x) => x.active && x.effect === 'allow').map((x) => x.permission).sort(),
      cam: r.rules.filter((x) => x.active && x.effect === 'deny').map((x) => x.permission).sort(),
    })),
    ...(screens.length ? {
      chuc_nang: screens.map((s) => ({
        key: s.key, ma: s.ma, nhom: s.nhom, nhan: s.nhan, duong_dan: s.duongDan, ...(s.loai ? { loai: s.loai } : {}),
        thao_tac: Object.fromEntries(Object.entries(s.thaoTac).map(([k, t]) => [k, t.quyen])),
      })),
    } : {}),
  };
}

/** Đọc và kiểm hình tệp. Ném lỗi tiếng Việt khi sai. */
export function docJson(text: string): QuyenJson {
  let j: unknown;
  try { j = JSON.parse(text); } catch { throw new Error('Tệp không phải JSON hợp lệ'); }
  const o = j as Partial<QuyenJson>;
  if (o?.schema !== SCHEMA_QUYEN) throw new Error(`Tệp không đúng khuôn ${SCHEMA_QUYEN}`);
  if (!Array.isArray(o.nhom)) throw new Error('Tệp thiếu danh sách "nhom"');
  for (const [i, n] of o.nhom.entries()) {
    if (typeof n?.ma !== 'string' || typeof n?.ten !== 'string') throw new Error(`Nhóm thứ ${i + 1} thiếu mã / tên`);
    if (!Array.isArray(n.cho) || !Array.isArray(n.cam)) throw new Error(`Nhóm ${n.ma} thiếu "cho" / "cam"`);
  }
  return o as QuyenJson;
}

export interface KeHoachNhom {
  ma: string; ten: string; loai: string; vaiNen: string | null;
  /** tao = nhóm chưa có; cap-nhat = có rồi, đổi luật; giu = không đổi; bo-qua = mã vai trò hệ thống / mã sai. */
  viec: 'tao' | 'cap-nhat' | 'giu' | 'bo-qua';
  lyDoBoQua?: string;
  themCho: string[]; themCam: string[];
  /** Luật đang có mà tệp không có → gỡ (đồng bộ đúng như tệp). */
  go: { id: string; permission: string; effect: 'allow' | 'deny' }[];
  /** Quyền trong tệp mà hệ thống này không có (khác phiên bản / module chưa bật) → bỏ qua, báo người dùng. */
  quyenLa: string[];
  coRuiRoCao: boolean;
}

export function lapKeHoachNhap(file: QuyenJson, existing: readonly RoleDetail[], perms: readonly MatrixPermission[]): KeHoachNhom[] {
  const known = new Map(perms.map((p) => [p.key, p]));
  const byCode = new Map(existing.map((r) => [r.code, r]));
  return file.nhom.map((n) => {
    const base = { ma: n.ma, ten: n.ten, loai: n.loai || 'job', vaiNen: n.vai_nen ?? null, themCho: [] as string[], themCam: [] as string[], go: [] as KeHoachNhom['go'], quyenLa: [] as string[], coRuiRoCao: false };
    if (!/^r-[a-z0-9][a-z0-9-]{0,37}$/.test(n.ma)) return { ...base, viec: 'bo-qua' as const, lyDoBoQua: 'Chỉ nhập nhóm của đơn vị (mã r-…); vai trò hệ thống giữ theo mã nguồn' };
    // Luật Cấm theo mẫu (*) giữ nguyên; quyền lạ bỏ qua.
    const hop = (k: string) => k.includes('*') || known.has(k);
    const cho = [...new Set(n.cho)].filter(hop);
    const cam = [...new Set(n.cam)].filter(hop);
    const quyenLa = [...new Set([...n.cho, ...n.cam])].filter((k) => !hop(k));
    const cur = byCode.get(n.ma);
    const curAllow = new Map((cur?.rules ?? []).filter((r) => r.active && r.effect === 'allow').map((r) => [r.permission, r]));
    const curDeny = new Map((cur?.rules ?? []).filter((r) => r.active && r.effect === 'deny').map((r) => [r.permission, r]));
    const themCho = cho.filter((k) => !curAllow.has(k));
    const themCam = cam.filter((k) => !curDeny.has(k));
    const go = [
      ...[...curAllow].filter(([k]) => !cho.includes(k)).map(([, r]) => ({ id: r.id, permission: r.permission, effect: 'allow' as const })),
      ...[...curDeny].filter(([k]) => !cam.includes(k)).map(([, r]) => ({ id: r.id, permission: r.permission, effect: 'deny' as const })),
    ];
    const coRuiRoCao = themCho.some((k) => known.get(k)?.risk === 'high');
    const viec = !cur ? 'tao' : themCho.length || themCam.length || go.length ? 'cap-nhat' : 'giu';
    return { ...base, viec, themCho, themCam, go, quyenLa, coRuiRoCao };
  });
}

/** Tên tệp tải về: phan-quyen-<ngày>.json */
export const tenTep = (now = new Date()): string => `phan-quyen-${now.toISOString().slice(0, 10)}.json`;
