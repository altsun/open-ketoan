/**
 * [2026-12-17 12:00 PM Nguyễn Văn Thủy] HD — tiến độ đọc bằng AI: luồng Claude giả lập (máy chủ HTTP tại chỗ) → nhật ký đúng thứ tự, xin tóm tắt suy nghĩ,
 * khoá bị cắt giữa hai mẩu vẫn nhận ra, người khác không xem được, lỗi thì báo dừng (đóng góp)
 */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { goiAi } from '../src/phan-he/mua-hang/ai/nha-cung-cap.js';
import { docTienDo, voiTienDo } from '../src/phan-he/mua-hang/ai/tien-do.js';
import { call, setupTenant } from './helpers.js';

let sv: Server; let diaChi = ''; let nhan: Record<string, unknown> = {};
const MAU = ['{"van_', 'ban": {"so":"1"}, "bang_gia": [{"stt": 1}, {"st', 't": 2}], "chinh_sach"', ': []}'];

beforeAll(async () => {
  sv = createServer((req, res) => {
    let b = ''; req.on('data', (c) => { b += c; });
    req.on('end', () => {
      nhan = JSON.parse(b) as Record<string, unknown>;
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const gui = (type: string, x: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`);
      gui('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      gui('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } });
      gui('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'Trang 1 là thông báo.\nTrang 2 có ' } });
      gui('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'bảng giá' } });
      gui('content_block_stop', { index: 0 });
      gui('content_block_start', { index: 1, content_block: { type: 'text', text: '' } });
      for (const text of MAU) gui('content_block_delta', { index: 1, delta: { type: 'text_delta', text } });
      gui('content_block_stop', { index: 1 });
      gui('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 50 } });
      gui('message_stop', {}); res.end();
    });
  });
  await new Promise<void>((r) => { sv.listen(0, '127.0.0.1', r); });
  diaChi = `http://127.0.0.1:${(sv.address() as AddressInfo).port}`;
});
afterAll(() => { sv.close(); });

describe('Tiến độ đọc bằng AI', () => {
  it('luồng Claude → nhật ký theo thứ tự, đếm dòng hàng, kết quả nguyên vẹn', async () => {
    const kq = await voiTienDo('dv', 'an', 'ma-thu-0001', (bao) => goiAi({ nhaCungCap: 'anthropic', khoa: 'x', diaChi }, { heThong: 'h', noiDung: 'n', tep: [], moHinh: 'claude-opus-5-5', mucSuyNghi: 'medium', bao }));
    expect(kq.text).toBe(MAU.join(''));
    expect(nhan.thinking).toEqual({ type: 'adaptive', display: 'summarized' });
    const td = docTienDo('dv', 'an', 'ma-thu-0001')!;
    expect(td.trangThai).toBe('xong'); expect(td.soDong).toBe(2); expect(td.kyTu).toBe(MAU.join('').length);
    expect(td.dong.map((d) => d.chu)).toEqual(['Đang gửi tệp cho AI', 'AI đã nhận tệp, đang xem từng trang', 'Trang 1 là thông báo.', 'Trang 2 có bảng giá', 'Đã xem xong, đang ghi kết quả',
      'Đang ghi: thông tin văn bản', 'Đang ghi: bảng giá', 'Đang ghi: chính sách thương mại', 'Đọc xong']);
  });

  it('mô hình đời cũ: không tự bật suy nghĩ', async () => {
    await voiTienDo('dv', 'an', 'ma-thu-0002', (bao) => goiAi({ nhaCungCap: 'anthropic', khoa: 'x', diaChi }, { heThong: 'h', noiDung: 'n', tep: [], moHinh: 'claude-opus-4-8', bao }));
    expect(nhan.thinking).toBeUndefined();
  });

  it('chỉ người bấm xem được; lỗi thì báo dừng và vẫn ném lỗi', async () => {
    await expect(voiTienDo('dv', 'an', 'ma-thu-0003', async () => { throw new Error('hỏng'); })).rejects.toThrow('hỏng');
    expect(docTienDo('dv', 'an', 'ma-thu-0003')?.trangThai).toBe('loi');
    expect(docTienDo('dv', 'binh', 'ma-thu-0003')).toBeNull();
    expect(docTienDo('dv-khac', 'an', 'ma-thu-0003')).toBeNull();
  });

  it('API: mã chưa có → null', async () => {
    const t = await setupTenant();
    const r = await call(t, 'GET', '/api/v1/ai/tien-do/chua-co-ma-nay');
    expect(r.status, JSON.stringify(r.body)).toBe(200); expect(r.body.data).toBeNull();
  });
});
