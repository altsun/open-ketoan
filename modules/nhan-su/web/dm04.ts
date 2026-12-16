/**
 * Đồng bộ hồ sơ nhân sự (NSU02) với Danh mục nhân viên DM04 của Core — hồ sơ là gốc (PHASE-044, quyết định 2026-12-16).
 * Module không ghi được danh mục Core: màn gửi PUT /api/v1/dimensions/employee/:code bằng phiên người dùng (catalog:write).
 * PUT ghi đè cả dòng (tên, ghi chú, trạng thái, mã cấp cha, thông tin thêm) nên thân gửi đi phải mang lại các ô DM04 hiện có.
 */
// [2026-12-16 09:15 PM khanhtd] PHASE-044 — đồng bộ DM04: hàm thuần dựng thân PUT và tìm nhân viên DM04 chưa có hồ sơ (đóng góp)

/** Dòng Danh mục nhân viên DM04 (GET /api/v1/dimensions/employee). */
export interface Dm04Row { code: string; name: string; parentCode: string | null; note: string; isActive: boolean; extra: Record<string, unknown> }

/**
 * Thân PUT /api/v1/dimensions/employee/:code để DM04 theo hồ sơ: tên và trạng thái dùng lấy từ hồ sơ, các ô khác giữ của dòng DM04 hiện có.
 * Trả null khi DM04 đã khớp (không cần ghi).
 */
export function dm04Body(cur: Dm04Row | undefined, name: string, isActive: boolean) {
  if (cur && cur.name === name && cur.isActive === isActive) return null;
  return { name, note: cur?.note ?? '', isActive, extra: cur?.extra ?? {}, ...(cur?.parentCode ? { parentCode: cur.parentCode } : {}) };
}

/** Nhân viên đang dùng ở DM04 mà chưa có hồ sơ (mã chưa nằm trong danh sách hồ sơ, gồm cả hồ sơ ngừng dùng). */
export function chuaCoHoSo(dm04: Dm04Row[], hoSo: { code: string }[]): Dm04Row[] {
  const co = new Set(hoSo.map((e) => e.code));
  return dm04.filter((d) => d.isActive && !co.has(d.code));
}
