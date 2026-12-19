#!/usr/bin/env node
// [2026-12-19 07:33 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-17 (FLOW-11, R-FLOW-11 §5): scoreboard của phase sinh từ scoreboard.json + checklist + báo cáo test
/**
 * Scoreboard của một phase (R-FLOW-11, docs/rules/RULE-FLOW.md §5).
 *
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028                      in tóm tắt, không ghi
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028 --report r.json --write
 *   node scripts/scoreboard-phase.mjs --phase PHASE-028 --check             thoát 1 nếu 50-SCOREBOARD.md cũ hơn dữ liệu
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

const CONTRACT = 'bizcity_phase_scoreboard@1';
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
const D = JSON.parse(readFileSync(tJson, 'utf8'));
if (D.contract !== CONTRACT) loi(`scoreboard.json phải có contract "${CONTRACT}"`);
if (!Array.isArray(D.ca)) loi('scoreboard.json thiếu mảng "ca"');
const ids = new Set();
for (const c of D.ca) {
  if (!c.id || !c.ten) loi('mỗi ca cần id và ten');
  if (ids.has(c.id)) loi(`trùng ca ${c.id}`);
  ids.add(c.id);
}

const gio = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(h)}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
const rel = (p) => path.relative(goc, p).replaceAll('\\', '/');

// ---- 1. Bước: ô trạng thái của checklist ----
const tCl = path.join(dir, '40-MASTER-CHECKLIST.md');
const buoc = [];
if (existsSync(tCl)) {
  for (const dong of readFileSync(tCl, 'utf8').split(/\r?\n/)) {
    const m = /^\|\s*(S\d{3}-[0-9A-Za-z.-]+)\s*\|(.*)\|\s*$/.exec(dong);
    if (!m) continue;
    const o = m[2].split('|');
    const tt = o[o.length - 1];
    const s = /⏸/.test(tt) ? null : /✅/.test(tt) ? 1 : /🟡/.test(tt) ? 0.5 : 0;
    const viec = o[0].replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
    buoc.push({ id: m[1], viec: viec.length > 110 ? `${viec.slice(0, 107)}…` : viec, s, kyHieu: s === null ? '⏸' : s === 1 ? '✅' : s === 0.5 ? '🟡' : /⛔/.test(tt) ? '⛔' : '☐' });
  }
}

// ---- 2. Kết quả ca ----
const tLs = path.join(dir, 'scoreboard-lich-su.jsonl');
const lichSu = existsSync(tLs) ? readFileSync(tLs, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) : [];
const truoc = lichSu.at(-1)?.ket_qua ?? {};
const kq = new Map(); // id → { kq: 'DAT'|'DO'|'CHUA', bc, luc }
for (const c of D.ca) kq.set(c.id, truoc[c.id] ?? { kq: 'CHUA', bc: '', luc: '' });

const tRep = arg('--report');
let lanChay = null;
if (tRep) {
  const pRep = path.resolve(tRep);
  if (!existsSync(pRep)) loi(`không thấy báo cáo ${tRep}`);
  const r = JSON.parse(readFileSync(pRep, 'utf8'));
  if (!Array.isArray(r.testResults)) loi('--report phải là báo cáo vitest --reporter=json');
  lanChay = arg('--lan-chay') ?? gio(r.startTime ? new Date(r.startTime) : statSync(pRep).mtime);
  const tests = [];
  for (const f of r.testResults) for (const a of f.assertionResults ?? []) {
    if (['pending', 'skipped', 'todo', 'disabled'].includes(a.status)) continue;
    tests.push({ file: String(f.name ?? '').replaceAll('\\', '/'), ten: a.fullName ?? a.title ?? '', ok: a.status === 'passed' });
  }
  const tenBc = path.basename(pRep);
  for (const c of D.ca) {
    if (!c.test?.file) continue;
    const khop = tests.filter((t) => t.file.endsWith(c.test.file) && (!c.test.ten || t.ten.includes(c.test.ten)));
    if (!khop.length) continue;
    const ok = khop.every((t) => t.ok);
    kq.set(c.id, { kq: c.test.it_fails ? 'DO' : ok ? 'DAT' : 'DO', bc: `${tenBc}: ${khop.length} test${c.test.it_fails ? ' (it.fails: lỗ còn)' : ''}`, luc: lanChay });
  }
}
for (const c of D.ca) {
  const b = c.bang_chung;
  if (!b || c.test?.file) continue;
  if (typeof b !== 'object' || !b.tep || !b.luc) loi(`ca ${c.id}: bang_chung cần { tep, luc }`);
  if (existsSync(path.join(goc, b.tep))) kq.set(c.id, { kq: b.ket_qua === 'DO' ? 'DO' : 'DAT', bc: b.tep, luc: b.luc });
}

// ---- 3. Điểm ----
const tinhBuoc = buoc.filter((b) => b.s !== null);
const fBuoc = tinhBuoc.length ? tinhBuoc.reduce((s, b) => s + b.s, 0) / tinhBuoc.length : 0;
const ds = D.ca.map((c) => ({ ...c, ...kq.get(c.id) }));
const dem = (k) => ds.filter((c) => c.kq === k).length;
const fCa = ds.length ? dem('DAT') / ds.length : 0;
const diem = Math.round(100 * (0.4 * fBuoc + 0.6 * fCa));
const hoanTat = tinhBuoc.every((b) => b.s === 1) && ds.length > 0 && dem('DAT') === ds.length;
const lo = ds.filter((c) => c.kq === 'DO');
const nenDo = ds.filter((c) => c.nhom === 'nen' && c.kq === 'DO');
const buocTiep = tinhBuoc.find((b) => b.s !== 1);
const caTiep = ds.find((c) => c.kq !== 'DAT');

// ---- 4. Markdown ----
const NHAN = { DAT: 'ĐẠT', DO: '**ĐỎ**', CHUA: 'CHƯA CHẠY' };
const so = (x) => x.toFixed(2).replace('.', ',');
const L = [];
L.push(`# ${ma} · 50 — Scoreboard`, '');
L.push('<!-- [2026-12-19 07:33 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — tệp sinh (R-FLOW-11): node scripts/scoreboard-phase.mjs --write; không sửa tay -->');
  L.push(`<!-- Tệp SINH TỰ ĐỘNG: node scripts/scoreboard-phase.mjs --phase ${ma} --write (R-FLOW-11). Không sửa tay: sửa scoreboard.json / checklist rồi chạy lại. -->`, '');
L.push('Điểm = 40% bước (checklist: ✅ = 1 · 🟡 = 0,5 · ☐ / ⛔ = 0 · ⏸ không tính) + 60% ca nghiệm thu (CHƯA CHẠY tính 0).', '');
L.push('## Tổng quan', '', '| Chỉ số | Giá trị |', '|---|---|');
L.push(`| Điểm | **${diem} / 100**${hoanTat ? ' · hoàn tất' : ''} |`);
L.push(`| Bước | ${tinhBuoc.filter((b) => b.s === 1).length} ✅ · ${tinhBuoc.filter((b) => b.s === 0.5).length} 🟡 · ${tinhBuoc.filter((b) => b.s === 0).length} chưa / ${tinhBuoc.length}${buoc.length > tinhBuoc.length ? ` (+${buoc.length - tinhBuoc.length} ⏸)` : ''} |`);
L.push(`| Ca nghiệm thu | ${dem('DAT')} đạt · ${dem('DO')} đỏ · ${dem('CHUA')} chưa chạy / ${ds.length} |`);
L.push(`| Lỗ đã chứng minh, chưa vá | ${lo.map((c) => c.id).join(', ') || '—'} |`);
L.push(`| Ca nền hồi quy | ${nenDo.length ? `**CÓ: ${nenDo.map((c) => c.id).join(', ')}**` : 'không'} |`);
L.push(`| Việc tiếp | ${buocTiep ? `${buocTiep.id} ${buocTiep.viec}` : caTiep ? `${caTiep.id} ${caTiep.ten}` : '—'} |`, '');
L.push('## Bước (theo checklist)', '', '| Việc | Nội dung | Trạng thái |', '|---|---|---|');
for (const b of buoc) L.push(`| ${b.id} | ${b.viec.replaceAll('|', '\\|')} | ${b.kyHieu} |`);
L.push('');
L.push('## Ca nghiệm thu', '', '| Ca | Nội dung | Nhóm | Việc | Kết quả | Bằng chứng | Lúc chạy |', '|---|---|---|---|---|---|---|');
for (const c of ds) L.push(`| ${c.id} | ${c.ten} | ${c.nhom ?? '—'} | ${c.viec ?? '—'} | ${NHAN[c.kq]} | ${c.bc || (c.test?.file ? `\`${c.test.file}\`` : '—')} | ${c.luc || '—'} |`);
L.push('');
const pa = D.phuong_an;
if (pa?.tieu_chi?.length) {
  const cot = Object.keys(pa.tieu_chi[0]).filter((k) => k !== 'ten' && k !== 'ts');
  const tinh = (p, doi = {}) => pa.tieu_chi.reduce((s, t) => s + (doi[t.ten] ?? t.ts) * t[p], 0) / pa.tieu_chi.reduce((s, t) => s + (doi[t.ten] ?? t.ts), 0);
  L.push('## Phương án', '', `Đang theo: **${pa.chon ?? '—'}**.`, '');
  L.push(`| Tiêu chí | Trọng số | ${cot.join(' | ')} |`, `|---|---|${cot.map(() => '---|').join('')}`);
  for (const t of pa.tieu_chi) L.push(`| ${t.ten} | ${t.ts}% | ${cot.map((p) => t[p]).join(' | ')} |`);
  L.push('');
  const kb = [{ ten: 'Trọng số gốc', doi_trong_so: {} }, ...(pa.kich_ban ?? [])];
  L.push(`| Kịch bản | ${cot.join(' | ')} |`, `|---|${cot.map(() => '---|').join('')}`);
  for (const k of kb) {
    const d = cot.map((p) => tinh(p, k.doi_trong_so ?? {}));
    const max = Math.max(...d);
    L.push(`| ${k.ten} | ${d.map((x) => (x === max ? `**${so(x)}**` : so(x))).join(' | ')} |`);
  }
  L.push('');
}
const ketQua = Object.fromEntries(ds.map((c) => [c.id, { kq: c.kq, bc: c.bc, luc: c.luc }]));
const ban = { lan_chay_test: lanChay ?? lichSu.at(-1)?.lan_chay_test ?? null, diem, ca: { dat: dem('DAT'), do: dem('DO'), chua: dem('CHUA') }, ket_qua: ketQua };
const khac = !lichSu.length || JSON.stringify({ ...lichSu.at(-1), luc: undefined }) !== JSON.stringify({ luc: undefined, ...ban });
const ls = khac ? [...lichSu, { luc: gio(new Date()), ...ban }] : lichSu;
L.push('## Lịch sử', '', '| Lúc sinh | Test chạy lúc | Điểm | Ca đạt / đỏ / chưa |', '|---|---|---|---|');
for (const h of ls.slice(-10)) L.push(`| ${h.luc} | ${h.lan_chay_test ?? '—'} | ${h.diem} | ${h.ca.dat} / ${h.ca.do} / ${h.ca.chua} |`);
const md = L.join('\n') + '\n';

// ---- 5. Ghi / kiểm ----
const tMd = path.join(dir, '50-SCOREBOARD.md');
const tom = `${ma} · điểm ${diem}/100 · ca ${dem('DAT')} đạt, ${dem('DO')} đỏ, ${dem('CHUA')} chưa chạy · bước ${tinhBuoc.filter((b) => b.s === 1).length}/${tinhBuoc.length}`;
if (co('--check')) {
  if (tRep) loi('--check không nhận --report: chạy --write với báo cáo mới');
  const bo = (s) => s.replace(/## Lịch sử[\s\S]*$/, '');
  const hien = existsSync(tMd) ? readFileSync(tMd, 'utf8') : '';
  if (bo(hien) !== bo(md)) { console.error(`${rel(tMd)} cũ hơn dữ liệu: node scripts/scoreboard-phase.mjs --phase ${ma} --write`); process.exit(1); }
  console.log(`scoreboard khớp dữ liệu · ${tom}`);
} else if (co('--write')) {
  writeFileSync(tMd, md);
  if (khac) appendFileSync(tLs, JSON.stringify({ luc: ls.at(-1).luc, ...ban }) + '\n');
  console.log(`đã ghi ${rel(tMd)} · ${tom} · ${khac ? 'thêm một dòng lịch sử' : 'lịch sử không đổi'}`);
} else {
  console.log(`${tom}\n(chưa ghi: thêm --write)`);
}
