// [2026-12-16 Nguyễn Văn Thủy] CSTM — ô tiền dùng chung: có ký hiệu ₫, tự chấm phần nghìn khi gõ, hiểu cách gõ nhanh (đóng góp)
//   500k / 500n = 500.000 · 1,5tr / 1.5m = 1.500.000 · 2 tỷ / 2b = 2.000.000.000; gõ xong hiện lại số đầy đủ
import { useState } from 'react';
import './chinh-sach.css';
import { num } from '@/lib/format';

const HE_SO: [RegExp, number][] = [[/(t[yỷ]|b)$/i, 1e9], [/(tr|tri[eệ]u|m)$/i, 1e6], [/(k|n|ngh[iì]n)$/i, 1e3]];

/** Đọc chuỗi tiền người dùng gõ → số đồng (null = trống). */
export function docTien(raw: string): number | null {
  let t = raw.trim().toLowerCase().replace(/\s+/g, '').replace(/đ|₫|vnd$/g, '');
  if (!t) return null;
  let k = 1;
  for (const [re, x] of HE_SO) if (re.test(t)) { k = x; t = t.replace(re, ''); break; }
  // Có đơn vị rút gọn: dấu , hoặc . là phần thập phân (1,5tr). Không có: . , là phân cách nghìn.
  const so = k > 1 ? Number(t.replace(',', '.')) : Number(t.replace(/[.,]/g, ''));
  return Number.isFinite(so) ? Math.round(so * k) : null;
}
const chamNghin = (n: number) => num(n);

export function OTien({ value, onChange, width = 150, placeholder, title }: { value: number | null | undefined; onChange: (n: number | undefined) => void; width?: number | string; placeholder?: string; title?: string }) {
  const [go, setGo] = useState<string | null>(null);
  const hien = value === null || value === undefined ? '' : chamNghin(value);
  const rutGon = go !== null && /[a-zỷịệì]/i.test(go);
  return <span className="o-tien" style={{ width }} title={title ?? 'Gõ số tiền; gõ nhanh 500k, 1,5tr, 2 tỷ'}>
    <input className="input num" inputMode="decimal" placeholder={placeholder} value={go ?? hien} style={{ paddingRight: 24, width: "100%", minWidth: 0, textOverflow: "clip" }}
      onFocus={() => setGo(hien)} onBlur={() => setGo(null)}
      onChange={(e) => {
        const raw = e.target.value; const n = docTien(raw);
        // gõ số thường: chấm phần nghìn ngay khi gõ; đang gõ chữ rút gọn (k, tr, tỷ) thì giữ nguyên cho gõ tiếp
        setGo(/[a-zỷịệì]/i.test(raw) || n === null ? raw : chamNghin(n));
        onChange(n ?? undefined);
      }} />
    <span className="o-tien-dv">₫</span>
    {rutGon && value ? <span className="o-tien-goi">= {chamNghin(value)} ₫</span> : null}
  </span>;
}
