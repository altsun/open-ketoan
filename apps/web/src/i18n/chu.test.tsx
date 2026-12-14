// [2026-12-14 09:51 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-18: chữ vi / en cùng khoá, app khoá vi, module dịch qua mặt tiền, màn không đổi
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider, useT as useTLoi } from '@bizcity/web-shell/i18n';
import { provideUiKit, useT, type UiKitImpl } from '@ketoan/ui-kit';
import { Empty, ErrorBox, Loading } from '@/components/ui';
import { installUiKit } from '@/lib/uiKitHost';
import { BO_CHU_APP, CHU_KETOAN, boChu } from './chu';

const ve = (n: ReactNode) => renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{n}</QueryClientProvider>);
function ManModule() {
  const { t, locale } = useT();
  return <p>{locale}|{t('ketoan:ledger.credit')}|{t('ketoan:answer.yes')}|{t('common.save')}|{t('ketoan:khong.co')}</p>;
}

describe('danh mục chữ', () => {
  it('vi và en cùng khoá, cùng tham số, không ô trống', () => {
    const thamSo = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    expect(Object.keys(CHU_KETOAN.en).sort()).toEqual(Object.keys(CHU_KETOAN.vi).sort());
    for (const k of Object.keys(CHU_KETOAN.vi) as (keyof typeof CHU_KETOAN.vi)[]) {
      expect(CHU_KETOAN.en[k].trim(), k).not.toBe('');
      expect(thamSo(CHU_KETOAN.en[k]), k).toEqual(thamSo(CHU_KETOAN.vi[k]));
    }
  });
  it('app khoá tiếng Việt', () => {
    expect(BO_CHU_APP.locale).toBe('vi');
  });
});

describe('useT ở @ketoan/ui-kit', () => {
  it('khung thật: module lấy chữ vi, đổi bộ chữ thì ra en, khoá lạ trả chính khoá', () => {
    installUiKit();
    expect(ve(<I18nProvider initial={BO_CHU_APP}><ManModule /></I18nProvider>)).toBe('<p>vi|Có|Có|Lưu|ketoan:khong.co</p>');
    expect(ve(<I18nProvider initial={boChu('en')}><ManModule /></I18nProvider>)).toBe('<p>en|Credit|Yes|Save|ketoan:khong.co</p>');
  });
  it('khung chưa cấp useT: trả chính khoá, không vỡ màn', () => {
    provideUiKit({} as UiKitImpl);
    expect(ve(<ManModule />)).toBe('<p>vi|ketoan:ledger.credit|ketoan:answer.yes|common.save|ketoan:khong.co</p>');
    installUiKit();
  });
});

describe('màn không đổi', () => {
  it('thành phần chung vẽ giống hệt khi có và không có provider', () => {
    const man = <><Loading /><Empty /><ErrorBox error={new Error('lỗi thử')} /></>;
    expect(ve(<I18nProvider initial={BO_CHU_APP}>{man}</I18nProvider>)).toBe(ve(man));
  });
  it('chữ khung của lõi ở bộ chữ app trùng với mặc định của lõi', () => {
    function Khung() { const { t } = useTLoi(); return <i>{t('common.cancel')}</i>; }
    expect(ve(<I18nProvider initial={BO_CHU_APP}><Khung /></I18nProvider>)).toBe(ve(<Khung />));
  });
});
