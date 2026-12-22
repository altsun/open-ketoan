// [2026-12-22 03:55 PM Võ Hoàng] S047-19 — lát A: so kết quả mới (theo mã) với cách tính theo chữ trước khi sửa; dịch nhãn không đổi kết quả (đóng góp)
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@bizcity/web-shell/i18n';
import { MemoryRouter } from 'react-router-dom';
import { boChu } from '@/i18n/chu';
import { datOLoc, type OLocBc } from './BaoCaoThe';
import { boMucTrung } from './ChinhSachPage';
import { gonTien, phuDaHachToan } from './TongQuanCs';
import { RuleEditor } from './quyTac';

describe('S047-19 lát A — chính sách mua', () => {
  it('BaoCaoThe: ô lọc ghi vào đúng trường như cách đọc nhãn cũ, nhãn đổi (tiếng Anh) vẫn đúng', () => {
    // cách cũ: suy trường từ nhãn đang hiện
    const cu = (k: string) => (k === 'Tính chất kế toán' ? 'kt' : k === 'Nhóm chính sách' ? 'nhom' : k === 'Tình trạng' ? 'tt' : 'loai');
    const o: [OLocBc, string, string][] = [['kt', 'Tính chất kế toán', 'Accounting nature'], ['nhom', 'Nhóm chính sách', 'Policy group'], ['tt', 'Tình trạng', 'Status'], ['loai', 'Loại chính sách (chi tiết)', 'Policy type (detail)']];
    for (const [khoa, vi, en] of o) {
      expect(datOLoc(khoa, 'X')).toEqual({ [cu(vi)]: 'X' });
      // cách cũ với nhãn tiếng Anh rơi hết vào 'loai' — lỗi mà việc này bỏ
      if (khoa !== 'loai') expect(cu(en)).toBe('loai');
    }
  });

  it('ChinhSachPage: menu ▾ của dòng giống hệt cách lọc theo nhãn cũ ở mọi tổ hợp quyền', () => {
    const cu = (chinh: { label: string }, them: { label: string }[]) => them.filter((x) => x.label !== chinh.label && !(chinh.label === 'Xem' && x.label === 'Xem chi tiết'));
    for (const datDuoc of [true, false]) for (const suaDuoc of [true, false]) for (const them0 of [true, false]) {
      const chinh = datDuoc ? { id: 'dat', label: 'Đặt hàng' } : suaDuoc ? { id: 'sua', label: 'Sửa' } : { id: 'xem', label: 'Xem' };
      const them = [{ id: 'xem', label: 'Xem chi tiết' }, ...(suaDuoc ? [{ id: 'sua', label: 'Sửa' }] : []), ...(them0 ? [{ id: 'nhan-ban', label: 'Nhân bản' }] : []), { id: 'theo-doi', label: 'Theo dõi thực hiện' }];
      expect(boMucTrung(chinh, them).map((x) => x.id), JSON.stringify({ datDuoc, suaDuoc, them0 })).toEqual(cu(chinh, them).map((x) => x.id));
      // nhãn dịch sang tiếng Anh: kết quả theo mã không đổi
      const en = (x: { id: string; label: string }) => ({ ...x, label: `${x.label} (en)` });
      expect(boMucTrung(en(chinh), them.map(en)).map((x) => x.id)).toEqual(cu(chinh, them).map((x) => x.id));
    }
  });

  it('TongQuanCs: dòng phụ ô Đã hạch toán giống hệt cách lọc theo câu cũ', () => {
    const cu = (t: { dk: number; ht: number; htDk: number }, g: (n: number) => string) => [t.dk ? `${Math.round((t.htDk / t.dk) * 100)}% dự kiến` : 'Chưa có dự kiến', t.ht - t.htDk > 0 ? `${g(t.ht - t.htDk)} chưa có dự kiến` : ''].filter((x, i, a) => x && !(i === 1 && a[0] === 'Chưa có dự kiến')).join(' · ');
    for (const dk of [0, 1000, 3_000_000]) for (const ht of [0, 500, 2_000_000, 5_000_000]) for (const htDk of [0, 500, 2_000_000]) {
      if (htDk > ht) continue;
      const t = { dk, ht, htDk };
      expect(phuDaHachToan(t), JSON.stringify(t)).toBe(cu(t, gonTien));
    }
  });

  it('quyTac: ô tiền không lặp đơn vị "đ"; ghi chú chưa VAT theo ngôn ngữ', () => {
    const ve = (locale: 'vi' | 'en', kind: string, rule: Record<string, unknown>) => renderToStaticMarkup(
      h(MemoryRouter, null, h(QueryClientProvider, { client: new QueryClient() }, h(I18nProvider, { locale, initial: boChu(locale) },
        h(RuleEditor, { kind: kind as never, rule, onChange: () => undefined })))));
    const vi = ve('vi', 'trade_support', { cs: 'CS09', amount: 900_000 });
    expect(vi).toContain(', chưa VAT');
    expect(ve('en', 'trade_support', { cs: 'CS09', amount: 900_000 })).toContain(', excl. VAT');
    const ck = ve('vi', 'trade_discount', { amount: 100_000 });
    expect(ck).not.toMatch(/<span class="muted">đ<\/span>/);
  });
});
