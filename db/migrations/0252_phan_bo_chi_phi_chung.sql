-- [2026-12-16 08:56 AM Johnny Chu - Chu Hoàng Anh] NT-KT-001 — duyệt migration 0252 phân bổ chi phí chung
-- [2026-12-15 04:45 PM kiennt] NT-KT-001 — phân bổ chi phí chung xuống shop, kèm NT-DM-029 (đóng góp)
--   Phiếu: docs/nghiem-thu/ke-toan/NT-KT-001-phan-bo-chi-phi-chung-xuong-shop.md, docs/nghiem-thu/danh-muc/NT-DM-029-khoan-muc-truc-tiep-chi-phi-chung.md
--   - allocation_runs: lần chạy phân bổ của một kỳ (tháng): mã PB-YYYY-MM-NN, trạng thái Chạy thử → Chờ duyệt → Đã duyệt → Đã ghi sổ → Đã đảo,
--     người chạy / duyệt / ghi sổ / đảo, ngưỡng biến động đã dùng, ảnh chụp shop – hạng – trọng số – đơn vị cha lúc chạy, giải trình biến động.
--     Mỗi kỳ chỉ một lần chạy còn hiệu lực (chưa đảo).
--   - allocation_run_lines: số chia của lần chạy (đơn vị nguồn, shop nhận, tài khoản, khoản mục, trọng số sau tỷ lệ ngày, chi phí chuẩn, số tiền, phần làm tròn).
--   - cost_allocation_exceptions: dòng chi phí vi phạm (thiếu khoản mục, khoản mục trực tiếp shop ở đơn vị cấp trên…) kế toán trưởng chấp nhận, có lý do.
--   - cost_allocation_settings: ngưỡng biến động phải giải trình (%, mặc định 20, 0 = tắt).
--   Bút toán phân bổ đi cửa ghi sổ sẵn có (loại chứng từ cost_allocation); không đổi bảng sổ cái.
--   Chỉ thêm bảng; không đổi dữ liệu cũ. Đường lui: DROP TABLE allocation_run_lines, allocation_runs, cost_allocation_exceptions, cost_allocation_settings.

CREATE TABLE IF NOT EXISTS allocation_runs (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id        bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  code             text   NOT NULL,
  period           text   NOT NULL CHECK (period ~ '^[0-9]{4}-[0-9]{2}$'),
  status           text   NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'approved', 'posted', 'reversed')),
  threshold        numeric(6,2) NOT NULL DEFAULT 20,
  snapshot         jsonb  NOT NULL DEFAULT '[]'::jsonb,
  sources          jsonb  NOT NULL DEFAULT '[]'::jsonb,
  warnings         jsonb  NOT NULL DEFAULT '[]'::jsonb,
  skipped          jsonb  NOT NULL DEFAULT '[]'::jsonb,
  variances        jsonb  NOT NULL DEFAULT '[]'::jsonb,
  explanations     jsonb  NOT NULL DEFAULT '{}'::jsonb,
  shop_days        jsonb  NOT NULL DEFAULT '{}'::jsonb,
  doc_keys         text[] NOT NULL DEFAULT '{}',
  run_by           text   NOT NULL DEFAULT '',
  run_by_name      text   NOT NULL DEFAULT '',
  run_at           timestamptz NOT NULL DEFAULT now(),
  submitted_at     timestamptz,
  approved_by      text   NOT NULL DEFAULT '',
  approved_at      timestamptz,
  returned_reason  text   NOT NULL DEFAULT '',
  posted_by        text   NOT NULL DEFAULT '',
  posted_at        timestamptz,
  reversed_by      text   NOT NULL DEFAULT '',
  reversed_at      timestamptz,
  reverse_reason   text   NOT NULL DEFAULT '',
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS allocation_runs_code_uq ON allocation_runs (tenant_id, code);
CREATE UNIQUE INDEX IF NOT EXISTS allocation_runs_hieu_luc_uq ON allocation_runs (tenant_id, period) WHERE status <> 'reversed';
COMMENT ON TABLE  allocation_runs IS 'Lần chạy phân bổ chi phí chung của HO / chi nhánh xuống shop theo trọng số hạng (0252, NT-KT-001). Mỗi kỳ một lần còn hiệu lực.';
COMMENT ON COLUMN allocation_runs.id              IS 'Khoá lần chạy';
COMMENT ON COLUMN allocation_runs.tenant_id       IS 'Đơn vị';
COMMENT ON COLUMN allocation_runs.code            IS 'Mã lần chạy PB-YYYY-MM-NN';
COMMENT ON COLUMN allocation_runs.period          IS 'Kỳ YYYY-MM';
COMMENT ON COLUMN allocation_runs.status          IS 'draft Chạy thử · pending Chờ duyệt · approved Đã duyệt · posted Đã ghi sổ · reversed Đã đảo';
COMMENT ON COLUMN allocation_runs.threshold       IS 'Ngưỡng biến động (%) đã dùng khi chạy; 0 = tắt';
COMMENT ON COLUMN allocation_runs.snapshot        IS 'Ảnh chụp đơn vị lúc chạy: mã, tên, đơn vị cha, cửa hàng, nhận phân bổ, hạng, trọng số, số ngày hoạt động';
COMMENT ON COLUMN allocation_runs.sources         IS 'Chi phí chung đã dùng: đơn vị × tài khoản × khoản mục × số tiền';
COMMENT ON COLUMN allocation_runs.warnings        IS 'Cảnh báo khi chạy (chi nhánh không còn shop…)';
COMMENT ON COLUMN allocation_runs.skipped         IS 'Nhóm chi phí không chia và lý do';
COMMENT ON COLUMN allocation_runs.variances       IS 'Shop biến động vượt ngưỡng so với kỳ trước: shop, kỳ trước, kỳ này, %';
COMMENT ON COLUMN allocation_runs.explanations    IS 'Giải trình biến động theo shop {mã shop: lời giải trình}';
COMMENT ON COLUMN allocation_runs.shop_days       IS 'Số ngày hoạt động trong kỳ của shop mở / đóng giữa kỳ {mã shop: số ngày}';
COMMENT ON COLUMN allocation_runs.doc_keys        IS 'Khoá chứng từ phân bổ đã ghi sổ (mỗi đơn vị nguồn một chứng từ)';
COMMENT ON COLUMN allocation_runs.run_by          IS 'Người chạy (khoá người dùng)';
COMMENT ON COLUMN allocation_runs.run_by_name     IS 'Tên người chạy';
COMMENT ON COLUMN allocation_runs.run_at          IS 'Lúc chạy thử gần nhất';
COMMENT ON COLUMN allocation_runs.submitted_at    IS 'Lúc gửi duyệt';
COMMENT ON COLUMN allocation_runs.approved_by     IS 'Người duyệt';
COMMENT ON COLUMN allocation_runs.approved_at     IS 'Lúc duyệt';
COMMENT ON COLUMN allocation_runs.returned_reason IS 'Lý do trả lại lần gần nhất';
COMMENT ON COLUMN allocation_runs.posted_by       IS 'Người ghi sổ';
COMMENT ON COLUMN allocation_runs.posted_at       IS 'Lúc ghi sổ';
COMMENT ON COLUMN allocation_runs.reversed_by     IS 'Người huỷ (đảo)';
COMMENT ON COLUMN allocation_runs.reversed_at     IS 'Lúc huỷ (đảo)';
COMMENT ON COLUMN allocation_runs.reverse_reason  IS 'Lý do huỷ (đảo)';
COMMENT ON COLUMN allocation_runs.updated_at      IS 'Lúc đổi gần nhất';

CREATE TABLE IF NOT EXISTS allocation_run_lines (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id        bigint NOT NULL REFERENCES allocation_runs(id) ON DELETE CASCADE,
  tenant_id     bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  source_code   text   NOT NULL,
  alloc_at_code text   NOT NULL,
  shop_code     text   NOT NULL,
  account_code  text   NOT NULL,
  cost_item     text,
  tier_code     text,
  weight        numeric(12,6) NOT NULL,
  weight_eff    numeric(12,6) NOT NULL,
  total_weight  numeric(14,6) NOT NULL,
  group_total   numeric(18,2) NOT NULL,
  standard      numeric(18,2) NOT NULL,
  amount        numeric(18,2) NOT NULL,
  rounding      numeric(18,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS allocation_run_lines_run_idx ON allocation_run_lines (run_id);
COMMENT ON TABLE  allocation_run_lines IS 'Số chia của lần chạy phân bổ chi phí chung (0252, NT-KT-001)';
COMMENT ON COLUMN allocation_run_lines.id            IS 'Khoá dòng';
COMMENT ON COLUMN allocation_run_lines.run_id        IS 'Lần chạy';
COMMENT ON COLUMN allocation_run_lines.tenant_id     IS 'Đơn vị';
COMMENT ON COLUMN allocation_run_lines.source_code   IS 'Đơn vị nguồn (ghi Có)';
COMMENT ON COLUMN allocation_run_lines.alloc_at_code IS 'Đơn vị có tập shop dùng để chia (khác nguồn khi nguồn không còn shop)';
COMMENT ON COLUMN allocation_run_lines.shop_code     IS 'Shop nhận (ghi Nợ)';
COMMENT ON COLUMN allocation_run_lines.account_code  IS 'Tài khoản chi phí (giữ nguyên tài khoản nguồn)';
COMMENT ON COLUMN allocation_run_lines.cost_item     IS 'Khoản mục chi phí';
COMMENT ON COLUMN allocation_run_lines.tier_code     IS 'Hạng shop lúc chạy';
COMMENT ON COLUMN allocation_run_lines.weight        IS 'Trọng số hạng';
COMMENT ON COLUMN allocation_run_lines.weight_eff    IS 'Trọng số sau tỷ lệ ngày hoạt động';
COMMENT ON COLUMN allocation_run_lines.total_weight  IS 'Tổng trọng số các shop của nhóm';
COMMENT ON COLUMN allocation_run_lines.group_total   IS 'Tổng chi phí chung của nhóm (đơn vị nguồn × tài khoản × khoản mục)';
COMMENT ON COLUMN allocation_run_lines.standard      IS 'Chi phí chuẩn = tổng ÷ tổng trọng số';
COMMENT ON COLUMN allocation_run_lines.amount        IS 'Số shop nhận';
COMMENT ON COLUMN allocation_run_lines.rounding      IS 'Chênh lệch làm tròn dồn vào dòng này';

CREATE TABLE IF NOT EXISTS cost_allocation_exceptions (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id      bigint NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ledger_line_id bigint NOT NULL,
  entry_id       bigint NOT NULL,
  reason         text   NOT NULL CHECK (length(btrim(reason)) > 0),
  accepted_by    text   NOT NULL DEFAULT '',
  accepted_name  text   NOT NULL DEFAULT '',
  accepted_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS cost_allocation_exceptions_line_uq ON cost_allocation_exceptions (tenant_id, ledger_line_id);
COMMENT ON TABLE  cost_allocation_exceptions IS 'Dòng chi phí 641 / 642 vi phạm quy tắc khoản mục mà kế toán trưởng chấp nhận (0252, NT-DM-029)';
COMMENT ON COLUMN cost_allocation_exceptions.id             IS 'Khoá dòng';
COMMENT ON COLUMN cost_allocation_exceptions.tenant_id      IS 'Đơn vị';
COMMENT ON COLUMN cost_allocation_exceptions.ledger_line_id IS 'Dòng sổ cái được chấp nhận';
COMMENT ON COLUMN cost_allocation_exceptions.entry_id       IS 'Bút toán chứa dòng';
COMMENT ON COLUMN cost_allocation_exceptions.reason         IS 'Lý do chấp nhận';
COMMENT ON COLUMN cost_allocation_exceptions.accepted_by    IS 'Người chấp nhận (khoá người dùng)';
COMMENT ON COLUMN cost_allocation_exceptions.accepted_name  IS 'Tên người chấp nhận';
COMMENT ON COLUMN cost_allocation_exceptions.accepted_at    IS 'Lúc chấp nhận';

CREATE TABLE IF NOT EXISTS cost_allocation_settings (
  tenant_id          bigint PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  variance_threshold numeric(6,2) NOT NULL DEFAULT 20 CHECK (variance_threshold >= 0),
  updated_by         text   NOT NULL DEFAULT '',
  updated_at         timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE  cost_allocation_settings IS 'Cài đặt phân bổ chi phí chung (0252, NT-KT-001)';
COMMENT ON COLUMN cost_allocation_settings.tenant_id          IS 'Đơn vị';
COMMENT ON COLUMN cost_allocation_settings.variance_threshold IS 'Ngưỡng biến động chi phí nhận phân bổ của shop so với kỳ trước phải giải trình (%); 0 = tắt';
COMMENT ON COLUMN cost_allocation_settings.updated_by         IS 'Người sửa gần nhất';
COMMENT ON COLUMN cost_allocation_settings.updated_at         IS 'Lúc sửa gần nhất';

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['allocation_runs', 'allocation_run_lines', 'cost_allocation_exceptions', 'cost_allocation_settings'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
    EXECUTE format('CREATE POLICY tenant_isolation ON %I USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id))', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO ketoan_app', t);
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT USAGE ON SEQUENCE allocation_runs_id_seq, allocation_run_lines_id_seq, cost_allocation_exceptions_id_seq TO ketoan_app;
  END IF;
END
$$;
