// Chụp sáu màn không gian làm việc (bản BA và bản sạch), đo tràn chữ ở hai cỡ màn. Dùng lại bộ chụp của van-hanh-chuoi.
// node chup-man.mjs <thư mục playwright> [w01,w02…] [--khong-chup]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chup } from '../../van-hanh-chuoi/bang-chung/chup-man.mjs';
const TOI = '2026-12-19 18:00', MAI = '2026-12-21 09:00', NGHI = [{ t: 'ws.doi', a: { ghe: 'UQ-01' }, ng: 'ha', n: '2026-12-19 10:00' }];
const THIEU = [{ t: 'bb.duyet', a: { so: 'CK2600128' }, ng: 'mai' }], GIAO = [{ t: 'ws.ketCa', a: { may: 'Máy kho 106', 'gn_N-02': 'dung' }, ng: 'binh' }];
const MAU = [{ t: 'ws.mau', a: { vt: 'cht', khoi: ['viec', 'do', 'ca', 'hang'] }, ng: 'minh' }];
// [tên ảnh, địa chỉ, vai, thao tác dựng sẵn, lúc]
export const CANH = [
  ['w01', 'w01', 'ha'], ['w01-ktt', 'w01', 'minh'], ['w01-quan-ly', 'w01', 'mai'], ['w01-kho', 'w01', 'lan'], ['w01-thu-ngan', 'w01', 'an'], ['w01-het-uy-quyen', 'w01', 'ha', NGHI, TOI], ['w01-khong-quyen', 'w01', 'dung'],
  ['w02', 'w02?ghe=UQ-01', 'ha'], ['w02-chuyen-kho', 'w02', 'binh', [], MAI], ['w02-chua-toi', 'w02?ghe=PC-05', 'binh'],
  ['w03', 'w03', 'binh', [], MAI], ['w03-doi-goc', 'w03', 'lan', THIEU], ['w03-ky-khoa', 'w03', 'ha'],
  ['w04', 'w04?so=CK2600128', 'lan'], ['w04-ke-toan', 'w04?so=CK2600128&the=bt', 'nga'], ['w04-cho-duyet', 'w04?so=CK2600142', 'binh'], ['w04-duyet', 'w04?so=CK2600142', 'mai'], ['w04-khong-quyen', 'w04?so=CK2600142', 'yen'],
  ['w05', 'w05?vt=cht', 'minh', MAU], ['w05-thu-kho', 'w05?vt=thu_kho', 'minh'], ['w05-nhan-vien', 'w05', 'nga'],
  ['w06', 'w06', 'binh', [], MAI], ['w06-nguoi-sau', 'w06', 'dung', [...GIAO, { t: 'ws.vaoCa', a: { may: 'Máy kho 106' }, ng: 'dung' }], MAI], ['w06-nhat-ky', 'w06', 'minh', GIAO, MAI],
].map(([a, b, c, ev = [], n = '2026-12-19 10:00']) => [a, b, c, ev.map((x) => ({ n, ...x })), n]);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await chup(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CANH, 'okt-mockup-khong-gian-1');
