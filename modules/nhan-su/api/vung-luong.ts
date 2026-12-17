/** Vùng lương của hồ sơ theo danh mục vùng (PHASE-044 G14, NT-NS-002). Không import service.ts (service gọi vào đây khi lưu hồ sơ). */
// [2026-12-17 11:55 AM khanhtd] PHASE-044 — G14 / NT-NS-002: hồ sơ chọn mục vùng → vùng pháp lý theo mục (đóng góp)
import { Errors } from '@bizcity/module-sdk';
import type { Tx } from './store.js';
import { zoneByCode, zoneById } from './store-vh.js';

const oneBlock = (field: string, code: string, title: string) => Errors.validation(title, { findings: [{ field, code, title, level: 'block' }] });

/**
 * Vùng của hồ sơ khi lưu: có mã mục → vùng pháp lý theo mục (mục ngừng dùng chỉ được giữ nếu hồ sơ đã gắn sẵn);
 * chuỗi rỗng / null → bỏ gắn, giữ vùng I–IV chọn trực tiếp; không gửi (undefined) → giữ mục đang gắn (nếu có).
 * Trả id mục (null = không gắn) và vùng pháp lý.
 */
export async function resolveZone(tx: Tx, code: string | null | undefined, region: number, currentZoneId: string | null): Promise<{ zoneId: string | null; region: number }> {
  if (code === undefined) {
    const cur = currentZoneId ? await zoneById(tx, currentZoneId) : null;
    return cur ? { zoneId: cur.id, region: cur.legal_region } : { zoneId: null, region };
  }
  const c = code?.trim();
  if (!c) return { zoneId: null, region };
  const z = await zoneByCode(tx, c);
  if (!z) throw oneBlock('wageZoneCode', 'NS_NV_ZONE_UNKNOWN', `Không có vùng ${c} trong danh mục vùng lương (NSU09)`);
  if (!z.is_active && z.id !== currentZoneId) throw oneBlock('wageZoneCode', 'NS_NV_ZONE_INACTIVE', `Vùng ${z.code} đang ngừng dùng — chọn vùng khác`);
  return { zoneId: z.id, region: z.legal_region };
}
