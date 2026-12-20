// Nạp ca DC-001 vào API THỬ rồi chụp màn thật theo từng vai. Chỉ dùng với CSDL thử, đơn vị "demo" mới tạo. Dữ liệu giả lập.
// node nap-moi-truong-thu.mjs <http://127.0.0.1:4161>
import { randomUUID } from 'node:crypto';
const API = process.argv[2] ?? 'http://127.0.0.1:4161';
if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error('Chỉ chạy với API trên máy');
let token = '';
const goi = async (m, p, b) => { const r = await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), 'idempotency-key': randomUUID() }, body: b ? JSON.stringify(b) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${m} ${p} ${r.status} ${JSON.stringify(j).slice(0, 400)}`); return j.data; };
const thu = async (ten, f) => { try { const r = await f(); console.log('✓', ten); return r; } catch (e) { console.log('✗', ten, String(e.message).slice(0, 300)); } };
const MK = 'ChuoiThu@123';
const d = await goi('POST', '/api/v1/auth/login', { tenantCode: 'demo', email: 'admin@ketoan.local', password: 'Admin@123' }); token = d.token ?? d.accessToken;
await thu('chế độ ghi sổ ngay', () => goi('PUT', '/api/v1/settings/posting-modes', { purchase: 'auto', transfer: 'auto', cash_transfer: 'auto', sale: 'auto', customer_payment: 'auto' }));
for (const [code, name, parentCode, levelLabel, taxCode] of [['ABC', 'Công ty ABC', null, 'Công ty', '0100000001'], ['MB', 'Miền Bắc', 'ABC', 'Miền'], ['MT', 'Miền Trung', 'ABC', 'Miền'], ['PT', 'CN Phú Thọ', 'MB', 'Chi nhánh', '0100000001-005'], ['NA', 'CN Nghệ An', 'MT', 'Chi nhánh', '0100000001-014'], ['HT', 'CN Hà Tĩnh', 'MT', 'Chi nhánh', '0100000001-020'], ['SD', 'CH Sơn Dương', 'PT', 'Cửa hàng'], ['TD', 'CH Tam Dương', 'PT', 'Cửa hàng'], ['VI', 'CH Vinh', 'NA', 'Cửa hàng']])
  await thu(`đơn vị ${code}`, () => goi('POST', '/api/v1/co-cau/units', { code, name, parentCode, levelLabel, ...(taxCode ? { taxCode } : {}), validFrom: '2026-01-01' }));
for (const [code, b, name] of [['K106', 'PT', 'Kho 106'], ['K109', 'PT', 'Kho 109'], ['K101', 'SD', 'Kho 101'], ['KVI', 'VI', 'Kho CH Vinh'], ['KHT', 'HT', 'Kho Hà Tĩnh']]) await thu(`kho ${code}`, () => goi('POST', '/api/v1/warehouses', { code, branchCode: b, name, isDefault: !/109/.test(code) }));
await thu('nhập 500 hộp', () => goi('POST', '/api/v1/documents', { docType: 'purchase', docKey: 'THU-NM', branchCode: 'PT', docNo: 'NM-001', docDate: '2026-11-02', partner: { code: 'NCC-01', name: 'NCC thử' }, lines: [{ lineKey: '1', sku: 'SUA-HOP', name: 'Sữa hộp thử', unit: 'Hộp', qty: 500, lotNo: 'L2611-07', expDate: '2027-12-31', amountBeforeTax: 50000000, taxCode: 'V08', taxAmount: 0 }], totals: { beforeTax: 50000000, tax: 0, total: 50000000 } }));
const L = (q) => [{ lineKey: 'a', sku: 'SUA-HOP', name: 'Sữa hộp thử', unit: 'Hộp', qty: q }];
const p0 = await thu('phiếu tháng 11 còn treo 5', () => goi('POST', '/api/v1/kho/transfers', { docDate: '2026-11-25', fromBranchCode: 'PT', toBranchCode: 'SD', lines: L(5) }));
const p1 = await thu('phiếu 100', () => goi('POST', '/api/v1/kho/transfers', { docDate: '2026-12-18', fromBranchCode: 'PT', toBranchCode: 'SD', lines: L(100) }));
if (p1) await thu('nhận 98', () => goi('POST', `/api/v1/kho/transfers/${p1.id}/receive`, { receivedDate: '2026-12-18', lines: [{ lineKey: 'a', receivedQty: 98 }], note: 'Thiếu 2 hộp' }));
await thu('giá vốn 11', () => goi('POST', '/api/v1/inventory/costing', { period: '2026-11' }));
await thu('giá vốn 12', () => goi('POST', '/api/v1/inventory/costing', { period: '2026-12' }));
const bs = await goi('GET', '/api/v1/branches'); const id = Object.fromEntries(bs.map((b) => [b.code, String(b.id)]));
for (const [email, fullName, role, cn] of [['lan@abc.local', 'Lan (kho CH Sơn Dương)', 'accountant', 'SD'], ['binh@abc.local', 'Bình (kho 106)', 'accountant', 'PT']])
  await thu(`người ${email}`, async () => { const u = await goi('POST', '/api/v1/users', { email, fullName, role: 'viewer', password: MK }); await goi('POST', `/api/v1/users/${u.id}/roles`, { role, scopeType: 'branch', scopeId: id[cn], reason: 'Dữ liệu thử' }); });
await thu('bật giới hạn chi nhánh', () => goi('PUT', '/api/v1/settings/values/bizcity.authz.branch_scope', { value: 'on', reason: 'Chụp hiện trạng' }));
