#!/usr/bin/env node
// [2026-12-19 07:33 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-17 (FLOW-11, R-FLOW-11 §5): scoreboard của phase sinh từ scoreboard.json + checklist + báo cáo test
// [2026-12-19 07:47 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-18: lõi dựng bảng chuyển sang tests/conformance/checks/flow/scoreboard.lib.mjs (dùng chung với SC-FLOW-5); tệp này chỉ đọc / ghi đĩa
/**
 * Scoreboard của một phase (R-FLOW-11, docs/rules/RULE-FLOW.md §5).
 *
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028                      in tóm tắt, không ghi
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028 --report r.json --write
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028 --check             thoát 1 nếu 50-SCOREBOARD.md cũ hơn dữ liệu (SC-FLOW-5 kiểm cùng điều này)
 *
 * Nguồn:
 *   - `scoreboard.json` trong thư mục phase: CHỈ ánh xạ ca nghiệm thu → test / bằng chứng (contract bizcity_phase_scoreboard@1);
 *   - `40-MASTER-CHECKLIST.md`: ô trạng thái của việc con (✅ = 1 · 🟡 = 0,5 · ☐ / ⛔ = 0 · ⏸ không tính);
 *   - `--report`: báo cáo `vitest run --reporter=json --outputFile=<tệp>`. Ca không có trong báo cáo giữ kết quả lần trước
 *     (đọc ở dòng cuối `scoreboard-lich-su.jsonl`); chưa từng có kết quả = CHƯA CHẠY, tính 0, không bao giờ thành ĐẠT.
 * Ca viết `it.fails` (`test.it_fails: true`): test xanh nghĩa là lỗ còn ⇒ ĐỎ.
 * Ghi: `50-SCOREBOARD.md` (không sửa tay) + một dòng `scoreboard-lich-su.jsonl` khi điểm hoặc kết quả đổi.
 * `--root <thư mục>` chỉ dùng cho test.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync, appendFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boLichSu, dungScoreboard, gio, ketQuaTuVitest, kiemScoreboardJson } from '../tests/conformance/checks/flow/scoreboard.lib.mjs';

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const co = (k) => process.argv.includes(k);
const loi = (msg, code = 2) => { console.error(`scoreboard-phase: ${msg}`); process.exit(code); };

const goc = path.resolve(arg('--root') ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const ma = arg('--phase');
if (!ma || !/^PHASE-\d{3}$/.test(ma)) loi('cần --phase PHASE-xxx');
const thuMucPhases = path.join(goc, 'docs', 'phases');
const ten = readdirSync(thuMucPhases).find((d) => d === ma || d.startsWith(`${ma}-`));
if (!ten) loi(`không thấy thư mục ${ma} trong docs/phases`);
const dir = path.join(thuMucPhases, ten);
const tJson = path.join(dir, 'scoreboard.json');
if (!existsSync(tJson)) loi(`${ten}/scoreboard.json chưa có`);
const rel = (p) => path.relative(goc, p).replaceAll('\\', '/');

let D;
try { D = JSON.parse(readFileSync(tJson, 'utf8')); kiemScoreboardJson(D); } catch (e) { loi(e.message); }
const tLs = path.join(dir, 'scoreboard-lich-su.jsonl');
const lichSu = existsSync(tLs) ? readFileSync(tLs, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) : [];
const tCl = path.join(dir, '40-MASTER-CHECKLIST.md');
const checklist = existsSync(tCl) ? readFileSync(tCl, 'utf8') : '';

const tRep = arg('--report');
let moi = {};
let lanChay = null;
if (tRep) {
  if (co('--check')) loi('--check không nhận --report: chạy --write với báo cáo mới');
  const pRep = path.resolve(tRep);
  if (!existsSync(pRep)) loi(`không thấy báo cáo ${tRep}`);
  const r = JSON.parse(readFileSync(pRep, 'utf8'));
  lanChay = arg('--lan-chay') ?? gio(r.startTime ? new Date(r.startTime) : statSync(pRep).mtime);
  try { moi = ketQuaTuVitest(D, r, { tenBaoCao: path.basename(pRep), lanChay }); } catch (e) { loi(`--report: ${e.message}`); }
}

const { md, dongMoi, tom } = dungScoreboard({ ma, D, checklist, lichSu, moi, lanChay, coTep: (p) => existsSync(path.join(goc, p)), bayGio: gio(new Date()) });
const tMd = path.join(dir, '50-SCOREBOARD.md');
if (co('--check')) {
  const hien = existsSync(tMd) ? readFileSync(tMd, 'utf8') : '';
  if (boLichSu(hien) !== boLichSu(md)) { console.error(`${rel(tMd)} cũ hơn dữ liệu: node scripts/scoreboard-phase.mjs --phase ${ma} --write`); process.exit(1); }
  console.log(`scoreboard khớp dữ liệu · ${tom}`);
} else if (co('--write')) {
  writeFileSync(tMd, md);
  if (dongMoi) appendFileSync(tLs, JSON.stringify(dongMoi) + '\n');
  console.log(`đã ghi ${rel(tMd)} · ${tom} · ${dongMoi ? 'thêm một dòng lịch sử' : 'lịch sử không đổi'}`);
} else {
  console.log(`${tom}\n(chưa ghi: thêm --write)`);
}
