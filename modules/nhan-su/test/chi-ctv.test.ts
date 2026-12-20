// [2026-12-18 12:15 PM khanhtd] PHASE-044 — G21 / NT-NS-011: hàm thuần bảng chi cộng tác viên — kiểm đầu bảng, số chi, lý do ghi sổ, phiếu từng người (đóng góp)
import { describe, expect, it } from 'vitest';
import { buildCtvDocs, checkCtvHead, checkCtvLines, checkCtvPosting, ctvDocNo, ctvLineDocKey, ctvTaxMethod, type CtvSource } from '../api/domain/chi-ctv.js';

const SRC: CtvSource = {
  runId: '7', period: '2027-01', branchCode: 'CN01', docDate: '2027-01-31', version: 3, title: 'Chi cộng tác viên tháng 01/2027',
  lines: [
    { employeeId: '11', employeeCode: 'CT01', employeeName: 'Cộng tác viên 1', gross: 5_000_000, pit: 500_000 },
    { employeeId: '12', employeeCode: 'CT02', employeeName: 'Cộng tác viên 2', gross: 4_999_999, pit: 0 },
  ],
};
const SET = { reasonContractor: 'NS-CTV', reasonPit: 'NS-CTV-TNCN', remitTax: 'CQT' };

describe('G21 — bảng chi cộng tác viên (hàm thuần)', () => {
  it('cách khấu trừ: cư trú → vãng lai, không cư trú → 20%; không bao giờ lũy tiến', () => {
    expect([ctvTaxMethod(true), ctvTaxMethod(false)]).toEqual(['casual', 'non_resident']);
  });

  it('đầu bảng: thiếu tên NS_CTV_TITLE, thiếu căn cứ NS_CTV_BASIS, kỳ sai NS_BL_PERIOD', () => {
    expect(checkCtvHead({ period: '2027-1', title: ' ', basis: '' }).map((f) => [f.code, f.field])).toEqual([
      ['NS_BL_PERIOD', 'period'], ['NS_CTV_TITLE', 'title'], ['NS_CTV_BASIS', 'basis'],
    ]);
    expect(checkCtvHead({ period: '2027-01', title: 'A', basis: 'HĐDV 01' })).toEqual([]);
  });

  it('NS_CTV_AMOUNT: số chi âm / không phải số → tô đúng dòng', () => {
    expect(checkCtvLines([{ amount: 1 }, { amount: -1 }, { amount: Number.NaN }, { amount: 0 }]).map((f) => f.field)).toEqual(['lines[1].amount', 'lines[2].amount']);
  });

  it('ghi sổ: thiếu lý do chi phí → chặn; có thuế mà thiếu lý do thuế / cơ quan thuế → chặn; không thuế thì không đòi', () => {
    expect(checkCtvPosting(SRC, { reasonContractor: null, reasonPit: null, remitTax: null }).map((f) => f.code))
      .toEqual(['NS_CTV_REASON_MISSING', 'NS_CTV_REASON_MISSING', 'NS_CHI_REMIT_MISSING']);
    const noTax = { ...SRC, lines: [SRC.lines[1]!] };
    expect(checkCtvPosting(noTax, { reasonContractor: 'NS-CTV', reasonPit: null, remitTax: null })).toEqual([]);
    expect(checkCtvPosting({ ...SRC, lines: [] }, SET).map((f) => f.code)).toEqual(['NS_SO_EMPTY']);
  });

  it('mỗi người một phiếu: dòng chi phí = số chi trước thuế, dòng thuế kèm cơ quan thuế; khoá / số chứng từ riêng của bảng chi', () => {
    const d = buildCtvDocs(SRC, SET);
    expect(d.map((x) => [x.docKey, x.docNo])).toEqual([
      [ctvLineDocKey('7', '11'), `${ctvDocNo('2027-01', 'CN01', '7')}-1`], [ctvLineDocKey('7', '12'), `${ctvDocNo('2027-01', 'CN01', '7')}-2`],
    ]);
    expect(d[0]!.lines.map((l) => [l.reasonCode, l.amount, l.partnerCode])).toEqual([['NS-CTV', 5_000_000, undefined], ['NS-CTV-TNCN', 500_000, 'CQT']]);
    expect(d[1]!.lines.map((l) => l.reasonCode)).toEqual(['NS-CTV']);
    expect(d[0]!).toMatchObject({ docType: 'manual_journal', docDate: '2027-01-31', branchCode: 'CN01', version: 3 });
    expect(d[0]!.description).toContain('Chi cộng tác viên, thuê ngoài');
  });
});
