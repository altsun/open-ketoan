-- [2026-12-19 09:19 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: chép luật vai trò của đơn vị sang bốn quyền KHO01 mới tách (82 §5.2, Q-P3-3)
-- [2026-12-19 10:22 PM Johnny Chu - Chu Hoàng Anh] PHASE-028 — S028-27: đổi số cho liền sau 0258 (S048-9 đã vào main; S048-18 nhường số này)
-- =============================================================================
-- 0259 chỉ THÊM DÒNG vào tenant_role_rules: không bảng, không cột, không sửa / gỡ dòng cũ.
--   kho:chuyen-kho-sua (Cho / Cấm) → duyet-xuat, dieu-chinh, duyet-dieu-chinh, cùng effect;
--   kho:chuyen-kho-huy (Cho / Cấm) → tu-choi, cùng effect;
--   kho:chuyen-kho-lap (chỉ Cho)   → duyet-xuat: người được lập phiếu đang lập và xuất luôn được (Q-P3-3).
--   Chép cả Cấm: vai trò đang Cấm sửa mà không chép thì tự nhiên duyệt xuất được. Cấm thắng Cho trong cùng phạm vi.
--   Luật dùng mẫu (kho:*, *) tự khớp quyền mới, không cần chép. Chạy lại không thêm dòng trùng.
-- =============================================================================

INSERT INTO tenant_role_rules (tenant_id, tenant_role_id, permission, effect, note, created_by)
SELECT DISTINCT ON (r.tenant_role_id, m.moi, r.effect)
       r.tenant_id, r.tenant_role_id, m.moi, r.effect, 'P3 tách quyền KHO01, chép từ ' || r.permission, 'migration:0259'
  FROM tenant_role_rules r
  JOIN (VALUES
    ('kho:chuyen-kho-sua', 'kho:chuyen-kho-duyet-xuat', false),
    ('kho:chuyen-kho-sua', 'kho:chuyen-kho-dieu-chinh', false),
    ('kho:chuyen-kho-sua', 'kho:chuyen-kho-duyet-dieu-chinh', false),
    ('kho:chuyen-kho-huy', 'kho:chuyen-kho-tu-choi', false),
    ('kho:chuyen-kho-lap', 'kho:chuyen-kho-duyet-xuat', true)
  ) AS m(cu, moi, chi_cho) ON m.cu = r.permission AND (NOT m.chi_cho OR r.effect = 'allow')
 WHERE r.removed_at IS NULL
 ORDER BY r.tenant_role_id, m.moi, r.effect, r.id
ON CONFLICT (tenant_role_id, permission, effect) WHERE removed_at IS NULL DO NOTHING;
