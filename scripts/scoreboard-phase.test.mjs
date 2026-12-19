// [2026-12-19 07:34 PM Johnny Chu - Chu Hoàng Anh] PHASE-014 — S014-17: scoreboard của phase trên cây giả (không cần CSDL, không cần npm install)
//   node --test scripts/scoreboard-phase.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const LENH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'scoreboard-phase.mjs');
const chay = (root, ...a) => spawnSync(process.execPath, [LENH, '--root', root, '--phase', 'PHASE-999', ...a], { encoding: 'utf8' });

function cay({ checklist, ca, phuong_an } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-phase-'));
  const dir = path.join(root, 'docs', 'phases', 'PHASE-999-THU');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '40-MASTER-CHECKLIST.md'), checklist ?? [
    '| ID | Việc | Code | Trạng thái |', '|---|---|---|---|',
    '| S999-1 | Bước một | có | ✅ 2026-12-19 |',
    '| S999-2 | Bước hai <!-- stamp --> | có | 🟡 |',
    '| S999-3 | Bước ba | — | ☐ |',
    '| S999-4 | Bước hoãn | — | ⏸ |', '',
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'scoreboard.json'), JSON.stringify({
    contract: 'bizcity_phase_scoreboard@1', phase: 'PHASE-999',
    ca: ca ?? [
      { id: 'T1', ten: 'đúng', nhom: 'nen', viec: 'S999-1', test: { file: 'test/a.test.ts', ten: 'ca một' } },
      { id: 'T2', ten: 'lỗ', nhom: 'an-toan', test: { file: 'test/a.test.ts', ten: 'ca lỗ', it_fails: true } },
      { id: 'T3', ten: 'chưa có test', nhom: 'nghiep-vu' },
    ],
    ...(phuong_an ? { phuong_an } : {}),
  }));
  return { root, dir };
}
const baoCao = (root, tests, start = Date.UTC(2026, 11, 19, 3, 0)) => {
  const p = path.join(root, 'r.json');
  fs.writeFileSync(p, JSON.stringify({ startTime: start, testResults: [{ name: '/x/apps/api/test/a.test.ts', assertionResults: tests.map(([fullName, status]) => ({ fullName, status })) }] }));
  return p;
};
const md = (dir) => fs.readFileSync(path.join(dir, '50-SCOREBOARD.md'), 'utf8');
const ls = (dir) => fs.readFileSync(path.join(dir, 'scoreboard-lich-su.jsonl'), 'utf8').trim().split('\n');

test('chưa có báo cáo: mọi ca CHƯA CHẠY, điểm chỉ từ bước, ⏸ không vào mẫu số', () => {
  const { root, dir } = cay();
  const r = chay(root, '--write');
  assert.equal(r.status, 0, r.stderr);
  // bước (1 + 0,5 + 0) / 3 = 0,5 ⇒ 40% × 0,5 = 20
  assert.match(md(dir), /\*\*20 \/ 100\*\*/);
  assert.match(md(dir), /0 đạt · 0 đỏ · 3 chưa chạy \/ 3/);
  assert.match(md(dir), /\(\+1 ⏸\)/);
  assert.doesNotMatch(md(dir), /stamp/);
});

test('báo cáo vitest: ca xanh ĐẠT, ca it.fails xanh là ĐỎ (lỗ còn), ca không test giữ CHƯA CHẠY', () => {
  const { root, dir } = cay();
  const r = chay(root, '--report', baoCao(root, [['KHO > ca một', 'passed'], ['KHO > ca lỗ', 'passed']]), '--write');
  assert.equal(r.status, 0, r.stderr);
  const m = md(dir);
  assert.match(m, /\| T1 \| đúng \| nen \| S999-1 \| ĐẠT \|/);
  assert.match(m, /\| T2 \| lỗ .*\*\*ĐỎ\*\*.*it\.fails: lỗ còn/);
  assert.match(m, /\| T3 \|.*CHƯA CHẠY/);
  assert.match(m, /Lỗ đã chứng minh, chưa vá \| T2 \|/);
  // 40% × 0,5 + 60% × 1/3 = 40
  assert.match(m, /\*\*40 \/ 100\*\*/);
});

test('ca nền đỏ hiện là hồi quy; báo cáo không có ca thì giữ kết quả lần trước', () => {
  const { root, dir } = cay();
  chay(root, '--report', baoCao(root, [['ca một', 'passed']]), '--write');
  chay(root, '--report', baoCao(root, [['ca một', 'failed']], Date.UTC(2026, 11, 19, 4, 0)), '--write');
  assert.match(md(dir), /Ca nền hồi quy \| \*\*CÓ: T1\*\*/);
  const p = path.join(root, 'r2.json');
  fs.writeFileSync(p, JSON.stringify({ testResults: [{ name: 'test/khac.test.ts', assertionResults: [{ fullName: 'x', status: 'passed' }] }] }));
  chay(root, '--report', p, '--write');
  assert.match(md(dir), /\| T1 \|.*\*\*ĐỎ\*\*/, 'báo cáo không có T1 thì T1 giữ ĐỎ');
});

test('--check: khớp sau --write, thoát 1 khi checklist đổi; lịch sử không thêm khi số không đổi', () => {
  const { root, dir } = cay();
  chay(root, '--report', baoCao(root, [['ca một', 'passed']]), '--write');
  assert.equal(chay(root, '--check').status, 0);
  assert.equal(chay(root, '--write').status, 0);
  assert.equal(ls(dir).length, 1, 'chạy lại không đổi số thì không ghi lịch sử');
  const cl = path.join(dir, '40-MASTER-CHECKLIST.md');
  fs.writeFileSync(cl, fs.readFileSync(cl, 'utf8').replace('| S999-3 | Bước ba | — | ☐ |', '| S999-3 | Bước ba | — | ✅ |'));
  const r = chay(root, '--check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /cũ hơn dữ liệu/);
  chay(root, '--write');
  assert.equal(ls(dir).length, 2);
  assert.ok(JSON.parse(ls(dir)[1]).ket_qua.T1.kq === 'DAT');
});

test('hoàn tất chỉ khi mọi bước ✅ và mọi ca ĐẠT', () => {
  const { root, dir } = cay({
    checklist: '| S999-1 | một | có | ✅ |\n| S999-2 | hoãn | — | ⏸ |\n',
    ca: [{ id: 'T1', ten: 'đúng', test: { file: 'test/a.test.ts' } }],
  });
  chay(root, '--report', baoCao(root, [['bất kỳ', 'passed']]), '--write');
  assert.match(md(dir), /\*\*100 \/ 100\*\* · hoàn tất/);
});

test('bằng chứng không có test: cần { tep, luc }, tệp phải có thật', () => {
  const { root, dir } = cay({ ca: [{ id: 'E1', ten: 'đo tay', bang_chung: { tep: 'evidence/e1.md', luc: '2026-12-19 07:00 PM' } }] });
  chay(root, '--write');
  assert.match(md(dir), /\| E1 \|.*CHƯA CHẠY/);
  fs.mkdirSync(path.join(root, 'evidence'));
  fs.writeFileSync(path.join(root, 'evidence', 'e1.md'), 'x');
  chay(root, '--write');
  assert.match(md(dir), /\| E1 \|.*ĐẠT \| evidence\/e1\.md \| 2026-12-19 07:00 PM \|/);
  const { root: r2 } = cay({ ca: [{ id: 'E2', ten: 'x', bang_chung: 'evidence/x.md' }] });
  assert.equal(chay(r2, '--write').status, 2);
});

test('phương án: bảng tiêu chí và kịch bản đổi trọng số', () => {
  const { root, dir } = cay({ phuong_an: { chon: 'B', tieu_chi: [{ ten: 'An toàn', ts: 50, A: 4, B: 5 }, { ten: 'Đơn giản', ts: 50, A: 5, B: 3 }], kich_ban: [{ ten: 'Cửa hàng nhỏ', doi_trong_so: { 'An toàn': 20, 'Đơn giản': 80 } }] } });
  chay(root, '--write');
  const m = md(dir);
  assert.match(m, /Đang theo: \*\*B\*\*/);
  assert.match(m, /\| Trọng số gốc \| \*\*4,50\*\* \| 4,00 \|/);
  assert.match(m, /\| Cửa hàng nhỏ \| \*\*4,80\*\* \| 3,40 \|/);
});

test('sai đầu vào: thiếu contract, thiếu phase', () => {
  const { root, dir } = cay();
  fs.writeFileSync(path.join(dir, 'scoreboard.json'), JSON.stringify({ ca: [] }));
  assert.equal(chay(root).status, 2);
  assert.equal(spawnSync(process.execPath, [LENH, '--root', root, '--phase', 'PHASE-123'], { encoding: 'utf8' }).status, 2);
});
