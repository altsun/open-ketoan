/** PHASE-044 G16 (NT-NS-008) — số liệu chứng từ khấu trừ thuế TNCN, so lệch, số chứng từ, giao tháng, bản in. Số tính tay ở chú thích. */
// [2026-12-18 08:50 AM khanhtd] PHASE-044 — G16 / NT-NS-008: test hàm thuần chứng từ khấu trừ (đóng góp)
import { describe, expect, it } from 'vitest';
import { certChanged, certFigures, certNo, certRange, monthsOverlap } from '../api/domain/chung-tu-kt.js';
import type { ListRow } from '../api/domain/thue-tncn.js';
import { chungTuKhauTru } from '../web/in-ctkt';
import type { PitCert } from '../web/lib';

const row = (period: string, kind: 'salary' | 'bonus', taxable: number, ins: number, pit: number): ListRow => ({
  employeeId: '1', employeeCode: 'NV1', employeeName: 'Nhân viên thử', taxCode: null, runId: `${period}-${kind}`, period, kind, taxMethod: 'progressive',
  taxableIncome: taxable, deductions: { self: 15_500_000, dependents: 0, insurance: ins }, pit,
});

// Tháng 1 lương TNCT 30.000.000 (BH 3.150.000, thuế 600.000); tháng 2 lương như tháng 1 + thưởng TNCT 10.000.000 (thuế 1.000.000).
// TNCT = 70.000.000; BH = 6.300.000; giảm trừ = 15.500.000 × 2 tháng (tháng 2 tính một lần) + 6.300.000 = 37.300.000;
// TNTT = 70.000.000 − 37.300.000 = 32.700.000; thuế = 600.000 + 600.000 + 1.000.000 = 2.200.000.
const ROWS = [row('2027-01', 'salary', 30_000_000, 3_150_000, 600_000), row('2027-02', 'salary', 30_000_000, 3_150_000, 600_000), row('2027-02', 'bonus', 10_000_000, 0, 1_000_000)];

describe('chứng từ khấu trừ thuế TNCN', () => {
  it('số liệu một người × khoảng tháng: giảm trừ gia cảnh mỗi tháng một lần', () => {
    const { figures, sources } = certFigures(ROWS);
    expect(figures).toEqual({ taxable: 70_000_000, insurance: 6_300_000, deductions: 37_300_000, assessable: 32_700_000, pit: 2_200_000 });
    expect(sources.map((s) => [s.period, s.kind, s.pit])).toEqual([['2027-01', 'salary', 600_000], ['2027-02', 'salary', 600_000], ['2027-02', 'bonus', 1_000_000]]);
  });

  it('so lệch, số 7 chữ số, khoảng tháng, giao tháng', () => {
    const snap = certFigures(ROWS).figures;
    expect(certChanged(snap, snap)).toEqual([]);
    expect(certChanged(snap, certFigures(ROWS.slice(0, 2)).figures)).toEqual(['taxable', 'assessable', 'pit']);
    expect([certNo(1), certNo(1234567)]).toEqual(['0000001', '1234567']);
    expect(certRange(2027, 1, 12)).toEqual({ from: '2027-01', to: '2027-12' });
    expect([monthsOverlap({ from: 1, to: 3 }, { from: 3, to: 5 }), monthsOverlap({ from: 1, to: 2 }, { from: 3, to: 12 })]).toEqual([true, false]);
  });

  it('bản in: ký hiệu, số, ba phần, số thuế; đã huỷ in dòng ĐÃ HUỶ', () => {
    const c: PitCert = {
      id: '1', employeeId: '1', year: 2027, fromMonth: 1, toMonth: 2, symbol: 'CT/27E', number: 1, no: '0000001', issueDate: '2027-03-05',
      snapshot: { payer: { name: 'Công ty thử', taxCode: '0100000000', address: '' }, employee: { code: 'NV1', name: 'Nhân viên thử', taxCode: null, idNumber: null, resident: true },
        figures: certFigures(ROWS).figures, sources: [] },
      status: 'active', replacesId: null, replacesNo: null, cancelledReason: null, cancelledAt: null, createdBy: 'u', createdAt: '', version: 1, changed: [], stale: false,
    };
    const html = chungTuKhauTru(c);
    for (const s of ['CT/27E', '0000001', 'THÔNG TIN TỔ CHỨC TRẢ THU NHẬP', 'THÔNG TIN NGƯỜI NỘP THUẾ', 'tháng 1 đến tháng 2 năm 2027', '2.200.000', 'Cư trú']) expect(html).toContain(s);
    expect(html).not.toContain('ĐÃ HUỶ');
    expect(chungTuKhauTru({ ...c, status: 'cancelled', cancelledReason: 'Sai tháng' })).toContain('ĐÃ HUỶ — Sai tháng');
  });
});
