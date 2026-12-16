// [2026-12-16 Nguyễn Văn Thủy] CSTM — ô chọn GÕ TÌM thay cho <select> ở mọi màn chính sách (người dùng chốt: mọi ô chọn phải gõ tìm được).
//   Viết giống <select>: con là các <option value>nhãn</option> (có thể trong <optgroup>), onChange nhận { target: { value } } như sự kiện của select,
//   nên đổi <select className="select input"> → <ChonTim> không phải sửa phần xử lý. Ô giá trị rỗng ('' = Tất cả / không) hiện thành chữ gợi ý (đóng góp)
import { Children, isValidElement, useMemo, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { CodePicker, plain, type PickOption } from '@/components/pickers';

type OptProps = { value?: string | number; children?: ReactNode; disabled?: boolean; label?: string };
const chu = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(chu).join('') : isValidElement(n) ? chu((n.props as { children?: ReactNode }).children) : '');

function gom(children: ReactNode, nhom = ''): { o: PickOption; nhan: string; tat: boolean }[] {
  const out: { o: PickOption; nhan: string; tat: boolean }[] = [];
  Children.toArray(children).forEach((c) => {
    if (!isValidElement(c)) return;
    const el = c as ReactElement<OptProps>;
    if (el.type === 'optgroup') { out.push(...gom(el.props.children, el.props.label ?? '')); return; }
    if (el.type === 'option') {
      const text = chu(el.props.children).trim();
      const v = el.props.value === undefined ? text : String(el.props.value);
      // Nhãn dạng "CS09 · Trưng bày" / "KT01 – …": bỏ mã đứng đầu (ô đã hiện mã riêng) cho khỏi lặp
      const ten = v && text.startsWith(v) ? text.slice(v.length).replace(/^\s*[·\-–:]\s*/, '').trim() || text : text;
      out.push({ o: { code: v, name: ten, ...(nhom ? { hint: nhom } : {}) }, nhan: text, tat: Boolean(el.props.disabled) });
      return;
    }
    out.push(...gom((el.props as { children?: ReactNode }).children, nhom)); // Fragment / mảng lồng
  });
  return out;
}

export function ChonTim({ value, onChange, children, disabled, style, className, placeholder, title }: {
  value: string | number | undefined | null; onChange: (e: { target: { value: string } }) => void; children: ReactNode;
  disabled?: boolean; style?: CSSProperties; className?: string; placeholder?: string; title?: string;
}) {
  const ds = useMemo(() => gom(children), [children]);
  const rong = ds.find((x) => x.o.code === '');
  const items = useMemo(() => ds.filter((x) => x.o.code !== '' && !x.tat).map((x) => x.o), [ds]);
  const v = value === undefined || value === null ? '' : String(value);
  // Ô hiện đủ nhãn như ô chọn cũ ("KT04 – Hỗ trợ chi phí", "tháng"); danh sách xổ: mã + tên, gõ không dấu vẫn tìm ra
  const nhan = useMemo(() => new Map(ds.map((x) => [x.o.code, x.nhan])), [ds]);
  const [q, setQ] = useState('');
  const loc = useMemo(() => {
    const w = plain(q).split(/\s+/).filter(Boolean);
    if (!w.length || q.trim() === v || q.trim() === nhan.get(v)) return items;
    return items.filter((o) => { const t = plain(`${o.code} ${o.name} ${o.hint ?? ''}`); return w.every((x) => t.includes(x)); });
  }, [items, q, v, nhan]);
  return <div className="chon-tim" title={title} style={{ minWidth: 0, ...style }}>
    <CodePicker value={v} options={loc} nameOf={(c) => nhan.get(c)} onSearch={setQ} strict nameFirst hideName={false} disabled={disabled}
      className={className?.replace(/\bselect\b/g, '').trim() || 'input'}
      placeholder={placeholder ?? rong?.o.name ?? 'Gõ để tìm…'} onChange={(x) => onChange({ target: { value: x ?? '' } })} />
  </div>;
}

/** Ô chọn tháng (YYYY-MM) chữ Việt: 12 tháng trước → 12 tháng sau, gõ "12/2026" là ra. */
export function OThang({ value, onChange, width = 160 }: { value: string; onChange: (v: string) => void; width?: number | string }) {
  const ds = useMemo(() => {
    const d = new Date(); const out: string[] = [];
    for (let i = 12; i >= -12; i--) out.push(new Date(Date.UTC(d.getFullYear(), d.getMonth() + i, 1)).toISOString().slice(0, 7));
    return value && !out.includes(value) ? [value, ...out] : out;
  }, [value]);
  return <ChonTim className="input" style={{ width }} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Chọn tháng">{ds.map((k) => <option key={k} value={k}>{`Tháng ${k.slice(5)}/${k.slice(0, 4)}`}</option>)}</ChonTim>;
}
