<!-- [2026-12-19 07:49 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-18: kho mẫu cố ý sai cho SC-FLOW-5 -->
# Kho mẫu SC-FLOW-5

Kho mẫu **cố ý sai** cho SC-FLOW-5 (R-FLOW-11). Mong đúng 3 phát hiện:

| Phase | Tình huống | Phát hiện |
|---|---|---|
| PHASE-901-LECH | `50-SCOREBOARD.md` sinh xong rồi đổi checklist (S901-2 ☐ → ✅) mà chưa sinh lại | `lech:PHASE-901` |
| PHASE-902-SAI | `scoreboard.json` sai contract | `sai:…PHASE-902-SAI/scoreboard.json` |
| PHASE-049-MOI | phase mới (≥ 049) chưa có `scoreboard.json` | `thieu:PHASE-049` |
| PHASE-048-CU | phase cũ chưa có scoreboard | không báo |
| PHASE-903-DUNG | bảng khớp nguồn | không báo |

Sinh lại bảng của mẫu đúng: `node scripts/scoreboard-phase.mjs --root tests/conformance/fixtures/flow-scoreboard --phase PHASE-903 --write`.
