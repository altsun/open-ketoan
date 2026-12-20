// [2026-12-17 02:42 PM khanhtd] PHASE-044 — G11 / NT-NS-005: test thuần so C12-TS với số trích (đóng góp)
import { describe, expect, it } from 'vitest';
import { checkC12Amounts, compareC12 } from '../api/domain/c12.js';

const pay = { bhxh: 2_565_000, bhyt: 450_000, bhtn: 300_000 };

describe('compareC12 — đối chiếu C12-TS (NT-NS-005)', () => {
  it('chưa nhập C12 → none, không có chênh', () => {
    const r = compareC12(null, pay, false);
    expect([r.status, r.funds.map((f) => f.diff)]).toEqual(['none', [null, null, null]]);
  });
  it('khớp tới đồng → matched', () => {
    expect(compareC12({ ...pay }, pay, false).status).toBe('matched');
  });
  it('lệch một quỹ → mismatch, chênh = C12 − bảng lương; đã chấp nhận → accepted', () => {
    const r = compareC12({ ...pay, bhxh: 2_640_000 }, pay, false);
    expect([r.status, r.funds.map((f) => f.diff)]).toEqual(['mismatch', [75_000, 0, 0]]);
    expect(compareC12({ ...pay, bhxh: 2_640_000 }, pay, true).status).toBe('accepted');
  });
  it('lệch 1 đồng cũng là lệch; số lẻ xu so đúng', () => {
    expect(compareC12({ ...pay, bhtn: 299_999 }, pay, false).status).toBe('mismatch');
    expect(compareC12({ bhxh: 0.1 + 0.2, bhyt: 0, bhtn: 0 }, { bhxh: 0.3, bhyt: 0, bhtn: 0 }, false).status).toBe('matched');
  });
});

describe('checkC12Amounts', () => {
  it('bắt buộc ba quỹ, không âm, tối đa 2 số lẻ; số cuối kỳ tuỳ chọn', () => {
    expect(checkC12Amounts({ ...pay })).toEqual([]);
    expect(checkC12Amounts({ ...pay, bhyt: undefined }).map((x) => x.field)).toEqual(['bhyt']);
    expect(checkC12Amounts({ ...pay, bhxh: -1 }).map((x) => x.field)).toEqual(['bhxh']);
    expect(checkC12Amounts({ ...pay, closingDue: 1.234 }).map((x) => x.field)).toEqual(['closingDue']);
  });
});
