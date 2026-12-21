-- [2026-12-21 10:00 AM Nguyễn Văn Thủy] HT — vết giá vốn trên từng phiếu: mỗi lần tính ghi / ghi đè bút toán giá vốn của phiếu nào, số trước, số sau (đóng góp)
-- =============================================================================
-- 0263 chỉ THÊM BẢNG cogs_fill_trace. Giá vốn nay nằm trên từng phiếu: bút toán doc_type 'cogs' gắn event_id = phiếu, dòng cost_fill;
--      tính lại ghi đè số tiền qua ledger_fill_cost_lines (0091), không đảo. Bảng này là vết để biết phiếu thuộc lần tính nào:
--        mode 'post'   = lần đầu ghi bút toán giá vốn cho phiếu
--             'fill'   = ghi đè số tiền (không đảo)
--             'repost' = đổi cấu trúc dòng (tài khoản, mã) nên đảo bút toán giá vốn cũ, ghi mới
--             'manual' = người dùng sửa tay giá vốn trên phiếu (run_id NULL); lần tính sau vẫn ghi đè
--      Lần tính cuối của một phiếu = run_id lớn nhất. Không đổi sổ, không đổi quyền sổ. Quay lui: DROP TABLE.
-- =============================================================================

CREATE TABLE IF NOT EXISTS cogs_fill_trace (
  id            bigserial PRIMARY KEY,
  tenant_id     bigint NOT NULL,
  run_id        bigint REFERENCES costing_runs(id),
  branch_id     bigint NOT NULL,
  event_id      bigint NOT NULL,
  entry_id      bigint NOT NULL,
  mode          text NOT NULL CHECK (mode IN ('post', 'fill', 'repost', 'manual')),
  amount_before numeric(18, 2) NOT NULL DEFAULT 0,
  amount_after  numeric(18, 2) NOT NULL DEFAULT 0,
  note          text NOT NULL DEFAULT '',
  actor         text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cogs_fill_trace_event ON cogs_fill_trace (tenant_id, event_id, run_id DESC);
CREATE INDEX IF NOT EXISTS cogs_fill_trace_run ON cogs_fill_trace (run_id);
COMMENT ON TABLE cogs_fill_trace IS 'Vết giá vốn trên phiếu theo lần tính (0263): lần tính nào ghi / ghi đè bút toán giá vốn của phiếu nào, số trước / sau.';

ALTER TABLE cogs_fill_trace ENABLE ROW LEVEL SECURITY;
ALTER TABLE cogs_fill_trace FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON cogs_fill_trace;
CREATE POLICY tenant_isolation ON cogs_fill_trace USING (bizcity_tenant_visible(tenant_id)) WITH CHECK (bizcity_tenant_visible(tenant_id));
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ketoan_app') THEN
    GRANT SELECT, INSERT ON cogs_fill_trace TO ketoan_app;
    GRANT USAGE ON SEQUENCE cogs_fill_trace_id_seq TO ketoan_app;
  END IF;
END $$;
