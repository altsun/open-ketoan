// [2026-12-19 07:44 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-18: lõi scoreboard của phase (R-FLOW-11), hàm thuần dùng chung cho lệnh và SC-FLOW-5
/**
 * Hàm thuần (không đọc đĩa, không gọi git). Dùng chung cho:
 *   - scripts/scoreboard-phase.mjs      đọc đĩa, ghi / kiểm 50-SCOREBOARD.md + scoreboard-lich-su.jsonl
 *   - SC-FLOW-5 (scoreboard.check.mjs)  đọc qua ctx.repo, dựng lại trong bộ nhớ
 * Khuôn: docs/rules/RULE-FLOW.md §5.
 */

export const SCOREBOARD_CONTRACT = 'bizcity_phase_scoreboard@1';
export const SCOREBOARD_JSON_RE = /^docs\/phases\/(PHASE-\d{3})[^/]*\/scoreboard\.json$/;
/** Phase mở sau R-FLOW-11 phải có scoreboard (SC-FLOW-5). */
export const PHASE_BAT_BUOC_TU = 49;
const NHAN = { DAT: 'ĐẠT', DO: '**ĐỎ**', CHUA: 'CHƯA CHẠY' };

export const gio = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(h)}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};

/** scoreboard.json đã parse → ném Error nếu sai khuôn. */
export function kiemScoreboardJson(D) {
  if (!D || D.contract !== SCOREBOARD_CONTRACT) throw new Error(`scoreboard.json phải có contract "${SCOREBOARD_CONTRACT}"`);
  if (!Array.isArray(D.ca)) throw new Error('scoreboard.json thiếu mảng "ca"');
  const ids = new Set();
  for (const c of D.ca) {
    if (!c.id || !c.ten) throw new Error('mỗi ca cần id và ten');
    if (ids.has(c.id)) throw new Error(`trùng ca ${c.id}`);
    ids.add(c.id);
    if (c.bang_chung && !c.test?.file && (typeof c.bang_chung !== 'object' || !c.bang_chung.tep || !c.bang_chung.luc)) {
      throw new Error(`ca ${c.id}: bang_chung cần { tep, luc }`);
    }
  }
}

/** Ô trạng thái của 40-MASTER-CHECKLIST.md: ✅ = 1 · 🟡 = 0,5 · ☐ / ⛔ = 0 · ⏸ = null (không tính). */
export function docBuoc(checklist) {
  const buoc = [];
  for (const dong of String(checklist ?? '').split(/\r?\n/)) {
    const m = /^\|\s*(S\d{3}-[0-9A-Za-z.-]+)\s*\|(.*)\|\s*$/.exec(dong);
    if (!m) continue;
    const o = m[2].split('|');
    const tt = o[o.length - 1];
    const s = /⏸/.test(tt) ? null : /✅/.test(tt) ? 1 : /🟡/.test(tt) ? 0.5 : 0;
    const viec = o[0].replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
    buoc.push({ id: m[1], viec: viec.length > 110 ? `${viec.slice(0, 107)}…` : viec, s, kyHieu: s === null ? '⏸' : s === 1 ? '✅' : s === 0.5 ? '🟡' : /⛔/.test(tt) ? '⛔' : '☐' });
  }
  return buoc;
}

/**
 * Báo cáo `vitest --reporter=json` → { id: { kq, bc, luc } } cho các ca có test khớp. Ca không có trong báo cáo: không có khoá.
 * Ca viết `it.fails` (`test.it_fails`): test xanh nghĩa là lỗ còn ⇒ ĐỎ.
 */
export function ketQuaTuVitest(D, r, { tenBaoCao, lanChay }) {
  if (!Array.isArray(r?.testResults)) throw new Error('báo cáo phải là vitest --reporter=json');
  const tests = [];
  for (const f of r.testResults) for (const a of f.assertionResults ?? []) {
    if (['pending', 'skipped', 'todo', 'disabled'].includes(a.status)) continue;
    tests.push({ file: String(f.name ?? '').replaceAll('\\', '/'), ten: a.fullName ?? a.title ?? '', ok: a.status === 'passed' });
  }
  const out = {};
  for (const c of D.ca) {
    if (!c.test?.file) continue;
    const khop = tests.filter((t) => t.file.endsWith(c.test.file) && (!c.test.ten || t.ten.includes(c.test.ten)));
    if (!khop.length) continue;
    const ok = khop.every((t) => t.ok);
    out[c.id] = { kq: c.test.it_fails ? 'DO' : ok ? 'DAT' : 'DO', bc: `${tenBaoCao}: ${khop.length} test${c.test.it_fails ? ' (it.fails: lỗ còn)' : ''}`, luc: lanChay };
  }
  return out;
}

/**
 * Dựng scoreboard.
 * @param {object} a
 * @param {string} a.ma           PHASE-xxx
 * @param {object} a.D            scoreboard.json (đã kiemScoreboardJson)
 * @param {string} a.checklist    nội dung 40-MASTER-CHECKLIST.md ('' nếu chưa có)
 * @param {object[]} a.lichSu     các dòng scoreboard-lich-su.jsonl đã parse
 * @param {object} [a.moi]        kết quả mới { id: { kq, bc, luc } } (từ ketQuaTuVitest)
 * @param {string|null} [a.lanChay] giờ chạy test của `moi`
 * @param {(tep: string) => boolean} a.coTep  tệp bằng chứng có thật không
 * @param {string} a.bayGio       giờ sinh (chỉ vào mục Lịch sử)
 * @returns {{ md: string, ban: object, khac: boolean, dongMoi: object|null, tom: string }}
 */
export function dungScoreboard({ ma, D, checklist, lichSu, moi = {}, lanChay = null, coTep, bayGio }) {
  const buoc = docBuoc(checklist);
  const truoc = lichSu.at(-1)?.ket_qua ?? {};
  const kq = new Map();
  for (const c of D.ca) kq.set(c.id, moi[c.id] ?? truoc[c.id] ?? { kq: 'CHUA', bc: '', luc: '' });
  for (const c of D.ca) {
    const b = c.bang_chung;
    if (!b || c.test?.file) continue;
    if (coTep(b.tep)) kq.set(c.id, { kq: b.ket_qua === 'DO' ? 'DO' : 'DAT', bc: b.tep, luc: b.luc });
  }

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
  const dongMoi = khac ? { luc: bayGio, ...ban } : null;
  const ls = dongMoi ? [...lichSu, dongMoi] : lichSu;
  L.push('## Lịch sử', '', '| Lúc sinh | Test chạy lúc | Điểm | Ca đạt / đỏ / chưa |', '|---|---|---|---|');
  for (const h of ls.slice(-10)) L.push(`| ${h.luc} | ${h.lan_chay_test ?? '—'} | ${h.diem} | ${h.ca.dat} / ${h.ca.do} / ${h.ca.chua} |`);
  const tom = `${ma} · điểm ${diem}/100 · ca ${dem('DAT')} đạt, ${dem('DO')} đỏ, ${dem('CHUA')} chưa chạy · bước ${tinhBuoc.filter((b) => b.s === 1).length}/${tinhBuoc.length}`;
  return { md: L.join('\n') + '\n', ban, khac, dongMoi, tom };
}

/** So hai bản 50-SCOREBOARD.md, bỏ mục Lịch sử (có giờ sinh). */
export const boLichSu = (s) => String(s ?? '').replace(/\r\n/g, '\n').replace(/## Lịch sử[\s\S]*$/, '');
