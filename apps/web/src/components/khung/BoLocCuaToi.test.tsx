// [2026-12-16 10:17 AM Võ Hoàng] PHASE-047 MH-17 — test bộ chuyển call của "Bộ lọc của tôi": chạy cùng mô hình bộ lọc đã lưu của lõi (đóng góp)
import { describe, expect, it } from 'vitest';
import { currentView, savedViewsOf, sharedViewsOff, withView, withoutView } from '@bizcity/web-shell/saved-views-model';
import { boLocCall, type KhoBoLoc } from './BoLocCuaToi';
import { chuoiBoLoc, MH11_META } from '@/phan-he/mua-hang/chung-tu/mh11Url';

const khoGia = (dau: Record<string, string> = {}): KhoBoLoc & { m: Record<string, string> } => {
  const m = { ...dau };
  return { m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } };
};
const KHOA = 'views.mua-hang.chung-tu';
const doc = (call: ReturnType<typeof boLocCall>) => call('core.me.meta.list', { prefix: KHOA }).then((r) => (r as { values: Record<string, unknown> }).values[KHOA]);

describe('MH-17 — Bộ lọc của tôi (SavedViews của lõi qua boLocCall)', () => {
  it('lưu, đọc lại, nhận ra bộ lọc đang áp, xoá — đúng luồng SavedViews gọi', async () => {
    const kho = khoGia();
    const call = boLocCall('ketoan.views.t1.u1', kho);
    expect(await doc(call)).toBeUndefined();
    const s = chuoiBoLoc({ search: '', from: '2026-12-01', to: '2026-12-31', branchCodes: 'CN01', whCodes: '', status: 'draft', partner: '' });
    const r = withView(await doc(call), MH11_META.key, 'Nháp tháng 12', s);
    if ('error' in r) throw new Error(r.error);
    await call('core.me.meta.set', { key: KHOA, value: r.value });
    const views = savedViewsOf(await doc(call), MH11_META.key);
    expect(views.map((v) => v.name)).toEqual(['Nháp tháng 12']);
    // Cùng bộ lọc, thứ tự tham số khác ⇒ vẫn nhận ra (★ Bộ lọc của tôi: <tên>)
    expect(currentView(views, '?f.status.eq=draft&f.branch.in=CN01&f.doc_date.lte=2026-12-31&f.doc_date.gte=2026-12-01', MH11_META)?.name).toBe('Nháp tháng 12');
    await call('core.me.meta.set', { key: KHOA, value: withoutView(await doc(call), MH11_META.key, 'Nháp tháng 12') });
    expect(savedViewsOf(await doc(call), MH11_META.key)).toEqual([]);
  });
  it('mỗi người dùng một khối; khối khác trong kho không bị ghi đè', async () => {
    const kho = khoGia({ 'ketoan.grid.mh11': '{"hidden":["note"]}' });
    await boLocCall('ketoan.views.t1.u1', kho)('core.me.meta.set', { key: KHOA, value: { x: 1 } });
    expect(await doc(boLocCall('ketoan.views.t1.u2', kho))).toBeUndefined();
    expect(kho.m['ketoan.grid.mh11']).toBe('{"hidden":["note"]}');
  });
  it('chỉ trả khoá đúng tiền tố', async () => {
    const call = boLocCall('g', khoGia({ g: JSON.stringify({ [KHOA]: 1, 'views.ke-toan.x': 2 }) }));
    expect(await call('core.me.meta.list', { prefix: KHOA })).toEqual({ values: { [KHOA]: 1 } });
  });
  it('bộ lọc dùng chung chưa có máy chủ ⇒ NOT_FOUND không status, lõi ẩn phần dùng chung', async () => {
    const e = await boLocCall('g', khoGia())('core.views.shared.list', { screen: 'x' }).catch((x: unknown) => x);
    expect(sharedViewsOff(e)).toBe(true);
  });
  it('kho hỏng ⇒ lỗi (lõi hiện "không đọc được"), không nuốt; thiếu khoá khi ghi ⇒ lỗi', async () => {
    await expect(boLocCall('g', khoGia({ g: '{hong' }))('core.me.meta.list', { prefix: KHOA })).rejects.toThrow();
    await expect(boLocCall('g', khoGia())('core.me.meta.set', { value: 1 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
