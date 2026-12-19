// [2026-12-19 07:46 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-18: SC-FLOW-5 scoreboard của phase khớp nguồn; phase mới (≥ 049) phải có scoreboard (R-FLOW-11)
/**
 * Kiểm tĩnh, chỉ đọc qua ctx. Không chạy test: kết quả ca lấy ở dòng cuối scoreboard-lich-su.jsonl (lần --write gần nhất).
 * Khuôn: docs/rules/RULE-FLOW.md §5 · thiết kế: docs/rules/RULE-QUALITY-GATE.md (SC-FLOW-5).
 */
import { PHASE_BAT_BUOC_TU, SCOREBOARD_JSON_RE, boLichSu, dungScoreboard, kiemScoreboardJson } from './scoreboard.lib.mjs';

const PHASE_DIR_RE = /^docs\/phases\/(PHASE-(\d{3})[^/]*)\/(?:40-MASTER-CHECKLIST|README)\.md$/;

export const checks = [
  {
    id: 'SC-FLOW-5',
    title: 'Scoreboard của phase (50-SCOREBOARD.md) khớp scoreboard.json + checklist + lịch sử; phase mới (≥ 049) phải có scoreboard.json — R-FLOW-11',
    gate: 'DOCS', contract: 'docs', rules: ['R-FLOW-11'], conf: [], tier: 1, enforce: 'block', weight: 1, targets: ['repo'],
    run(ctx) {
      const files = ctx.repo.files({ under: ['docs/phases'], ext: ['.md', '.json'] });
      const findings = [];
      const coScoreboard = new Set();
      let examined = 0;
      for (const f of files) {
        const m = SCOREBOARD_JSON_RE.exec(f);
        if (!m) continue;
        examined++;
        const ma = m[1];
        const dir = f.slice(0, -'scoreboard.json'.length);
        coScoreboard.add(dir);
        const lenh = `node scripts/scoreboard-phase.mjs --phase ${ma} --write`;
        let D;
        try { D = JSON.parse(ctx.repo.read(f) ?? ''); kiemScoreboardJson(D); } catch (e) {
          findings.push(ctx.finding(f, null, `${f}: ${e.message}`, `sai:${f}`));
          continue;
        }
        let lichSu = [];
        try { lichSu = String(ctx.repo.read(`${dir}scoreboard-lich-su.jsonl`) ?? '').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); } catch {
          findings.push(ctx.finding(`${dir}scoreboard-lich-su.jsonl`, null, 'scoreboard-lich-su.jsonl có dòng không phải JSON', `lichsu:${dir}`));
          continue;
        }
        const { md } = dungScoreboard({ ma, D, checklist: ctx.repo.read(`${dir}40-MASTER-CHECKLIST.md`) ?? '', lichSu, coTep: (p) => ctx.repo.exists(p), bayGio: '' });
        const hien = ctx.repo.read(`${dir}50-SCOREBOARD.md`);
        if (hien == null) findings.push(ctx.finding(`${dir}50-SCOREBOARD.md`, null, `${ma} có scoreboard.json nhưng chưa sinh 50-SCOREBOARD.md — chạy ${lenh}`, `thieu-md:${ma}`));
        else if (boLichSu(hien) !== boLichSu(md)) findings.push(ctx.finding(`${dir}50-SCOREBOARD.md`, null, `${ma}: 50-SCOREBOARD.md lệch nguồn (đổi checklist / scoreboard.json mà chưa sinh lại) — chạy ${lenh}`, `lech:${ma}`));
      }
      const phaseMoi = new Map();
      for (const f of files) {
        const m = PHASE_DIR_RE.exec(f);
        if (!m || Number(m[2]) < PHASE_BAT_BUOC_TU) continue;
        phaseMoi.set(`docs/phases/${m[1]}/`, `PHASE-${m[2]}`);
      }
      for (const [dir, ma] of phaseMoi) {
        if (coScoreboard.has(dir)) continue;
        findings.push(ctx.finding(`${dir}scoreboard.json`, null, `${ma} mở sau R-FLOW-11 mà chưa có scoreboard.json (ca nghiệm thu → test) — R-FLOW-11 §5`, `thieu:${ma}`));
      }
      return { examined: examined + phaseMoi.size, findings, notes: [`${examined} phase có scoreboard; ${phaseMoi.size} phase từ ${String(PHASE_BAT_BUOC_TU).padStart(3, '0')} trở đi`] };
    },
  },
];
