// [2026-12-19 11:30 PM Võ Hoàng] PHASE-047 — I18N đợt 1: GocNgonNgu đặt số theo ngôn ngữ, ô chọn ngôn ngữ, nhớ trên máy (đóng góp)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '@bizcity/web-shell/i18n';
import { Money } from '@/components/ui';
import { datNgonNguSo } from '@/lib/format';
import { boChu } from './chu';
import { ChonNgonNgu, GocNgonNgu, ngonNguDaChon } from './ngonNgu';

afterEach(() => { datNgonNguSo('vi'); vi.unstubAllGlobals(); });

describe('ngôn ngữ của app', () => {
  it('GocNgonNgu: ô tiền theo ngôn ngữ đang chọn', () => {
    expect(renderToStaticMarkup(<I18nProvider initial={boChu('en')}><GocNgonNgu><Money value={1234567} /></GocNgonNgu></I18nProvider>)).toContain('1,234,567');
    expect(renderToStaticMarkup(<I18nProvider initial={boChu('vi')}><GocNgonNgu><Money value={1234567} /></GocNgonNgu></I18nProvider>)).toContain('1.234.567');
  });
  it('ô chọn: hai ngôn ngữ, tên viết bằng chính ngôn ngữ đó, nhãn theo ngôn ngữ đang chọn', () => {
    const html = renderToStaticMarkup(<I18nProvider initial={boChu('en')}><ChonNgonNgu /></I18nProvider>);
    expect(html).toContain('aria-label="Language"');
    expect(html).toContain('<option value="vi" lang="vi">Tiếng Việt</option>');
    expect(html).toContain('<option value="en" lang="en" selected="">English</option>');
  });
  it('ngôn ngữ đã chọn trên máy; chưa chọn / giá trị lạ / bộ nhớ bị chặn ⇒ tiếng Việt', () => {
    const kho = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => kho.get(k) ?? null, setItem: (k: string, v: string) => void kho.set(k, v) } });
    expect(ngonNguDaChon()).toBe('vi');
    kho.set('ketoan.ngon-ngu', 'en');
    expect(ngonNguDaChon()).toBe('en');
    kho.set('ketoan.ngon-ngu', 'fr');
    expect(ngonNguDaChon()).toBe('vi');
    vi.stubGlobal('window', { localStorage: { getItem: () => { throw new Error('chặn'); } } });
    expect(ngonNguDaChon()).toBe('vi');
  });
});
