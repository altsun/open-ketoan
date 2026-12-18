/**
 * Chứng từ khấu trừ thuế TNCN (PHASE-044 G16, NT-NS-008): số liệu một chứng từ = một người × một năm × khoảng tháng, từ các bảng lương /
 * đợt thưởng đã ghi sổ có kỳ trong khoảng; số chứng từ 7 chữ số; so ảnh chụp lúc lập với số hiện tại để đánh dấu lệch. Hàm thuần.
 */
// [2026-12-18 08:44 AM khanhtd] PHASE-044 — G16 / NT-NS-008: số liệu, số chứng từ, so lệch (đóng góp)
import { roundMoney } from '@bizcity/module-sdk';
import { buildTaxList, type ListRow } from './thue-tncn.js';

export type CertFigures = { taxable: number; insurance: number; deductions: number; assessable: number; pit: number };
export type CertSource = { runId: string; period: string; kind: 'salary' | 'bonus'; pit: number };

/** Kỳ YYYY-MM đầu và cuối của khoảng tháng trong năm. */
export const certRange = (year: number, from: number, to: number) => ({
  from: `${year}-${String(from).padStart(2, '0')}`, to: `${year}-${String(to).padStart(2, '0')}`,
});

/** Số liệu chứng từ của một người từ các dòng bảng kê (đã lọc người, đã lọc khoảng tháng). Giảm trừ gia cảnh mỗi tháng lấy một lần (như bảng kê). */
export function certFigures(rows: readonly ListRow[]): { figures: CertFigures; sources: CertSource[] } {
  const lines = buildTaxList([...rows]).lines;
  const sum = (k: 'taxableIncome' | 'deductions' | 'assessable' | 'pit') => roundMoney(lines.reduce((a, l) => a + l[k], 0));
  return {
    figures: {
      taxable: sum('taxableIncome'), insurance: roundMoney(rows.reduce((a, r) => a + r.deductions.insurance, 0)),
      deductions: sum('deductions'), assessable: sum('assessable'), pit: sum('pit'),
    },
    sources: rows.map((r) => ({ runId: r.runId, period: r.period, kind: r.kind, pit: r.pit })),
  };
}

/** Số liệu đã đổi so với ảnh chụp lúc lập (tên các ô lệch); rỗng = khớp. */
export function certChanged(snap: CertFigures, now: CertFigures): (keyof CertFigures)[] {
  return (Object.keys(snap) as (keyof CertFigures)[]).filter((k) => roundMoney(snap[k]) !== roundMoney(now[k]));
}

/** Số chứng từ hiển thị: 7 chữ số. */
export const certNo = (n: number) => String(n).padStart(7, '0');

/** Hai khoảng tháng trong cùng năm có giao nhau. */
export const monthsOverlap = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from <= b.to && b.from <= a.to;
