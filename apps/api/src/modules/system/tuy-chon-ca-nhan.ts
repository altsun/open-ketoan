// @bizcity-layer P module-sdk
// [2026-12-21 06:52 PM Johnny Chu - Chu Hoàng Anh] L1-12 — gắn tuỳ chọn cá nhân (`core.me.meta.*`) và bộ lọc dùng chung (`core.views.shared.*`) của lõi vào open-ketoan
/**
 * Action của lõi, app chỉ đổi quyền gác cho hợp vai của kế toán:
 *   - `core.me.meta.*` (đọc / ghi tuỳ chọn của CHÍNH người đang đăng nhập, khoá phải đăng ký — lõi đã khai `bizcity.list.saved_views`):
 *     lõi gác `documents:read`, vai `staff` không có ⇒ đổi sang `catalog:read` mà mọi vai đều có (như đọc cài đặt, Q046-25).
 *   - `core.views.shared.list`: đọc bộ lọc của đơn vị / chi nhánh của mình — cùng lý do, `catalog:read`. Lưu / xoá giữ `settings:write` của lõi.
 * Dữ liệu: `user_meta_values` (lõi 0017, nay "chạy" trong migrate-hooks) và `setting_values` (khoá `bizcity.list.shared_views`).
 * Giao diện vẫn dùng bộ chuyển ở trình duyệt (BoLocCuaToi.tsx) tới khi lane 2 làm BL-22 (đổi sang gọi máy chủ).
 */
import type { AnyActionDef } from '@bizcity/platform/core/actions';
import { USER_META_ACTIONS } from '@bizcity/platform/core/user-meta-actions';
// [2026-12-21 07:51 PM Johnny Chu - Chu Hoàng Anh] L1-17 — phiếu làm dở trên máy chủ (core.draft.*, lõi 0.9.9, ADR-0023); giữ quyền gác documents:read của lõi
import { DRAFT_ACTIONS } from '@bizcity/platform/core/draft-actions';
import { SHARED_VIEWS_ACTIONS } from '@bizcity/platform/core/shared-views';

const MOI_VAI = new Set(['core.me.meta.list', 'core.me.meta.set', 'core.me.meta.delete', 'core.views.shared.list']);

const forApp = (a: AnyActionDef): AnyActionDef => (MOI_VAI.has(a.id) ? ({ ...a, permission: 'catalog:read' } as AnyActionDef) : a);

export const APP_PERSONAL_ACTIONS: AnyActionDef[] = [...USER_META_ACTIONS, ...SHARED_VIEWS_ACTIONS, ...DRAFT_ACTIONS].map(forApp);
