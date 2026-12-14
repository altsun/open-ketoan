// [2026-12-14 11:32 AM Võ Hoàng] PHASE-047 — S047-11: ca tự kiểm SC-MOD-1 — module import cổng sổ @ketoan/ledger-port là hợp lệ (BIZCITY-LEDGER-INTAKE 1.6.0) (đóng góp)
import type { LedgerQuery } from '@ketoan/ledger-port';

export const cauHoiSoDu: LedgerQuery = { to: '2026-12-31', accounts: ['131'], groupBy: 'partner' };
