// [2026-12-17 09:30 PM kiennt] NT-KHO-017 — ô quét / tra mã trên biên bản kiểm kê: mã hàng, mã vạch, mã hàng NCC, tên (đóng góp)
/**
 * Ô quét cạnh "+ Thêm dòng". Máy quét gõ mã rồi Enter:
 *   - khớp đúng một mặt hàng (mã hàng → mã vạch → mã hàng NCC) → onPick, ô trống lại để quét tiếp;
 *   - khớp nhiều mặt hàng / không khớp tuyệt đối nhưng có gợi ý → mở danh sách để chọn (↑ ↓ Enter hoặc bấm);
 *   - không thấy → báo lỗi, bôi đen mã để quét lại.
 * Gõ tay (≥ 2 ký tự) → gợi ý theo mã / tên không dấu / mã vạch sau một nhịp ngắn.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { errorText } from '@/lib/api';
import { kkApi, type KkHang } from './api';

const VIA: Record<KkHang['via'], string> = { sku: 'mã hàng', barcode: 'mã vạch', ncc: 'mã hàng NCC', name: '' };

export function OQuetMa({ disabled, onPick, inputRef, onMsg }: {
  disabled?: boolean;
  onPick: (h: KkHang) => void;
  inputRef: RefObject<HTMLInputElement>;
  /** Báo lỗi / gợi ý lên dòng thông báo của biên bản ('' = xoá). */
  onMsg: (m: { err?: string; msg?: string }) => void;
}) {
  const [text, setText] = useState('');
  const [list, setList] = useState<KkHang[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const seq = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const dsCua = useRef(''); // danh sách đang mở là kết quả của chữ nào

  useEffect(() => () => window.clearTimeout(timer.current), []);
  const moDs = (q: string, rows: KkHang[]) => {
    dsCua.current = q.trim();
    const r = inputRef.current?.getBoundingClientRect();
    if (r) setPos({ left: r.left, top: r.bottom, width: Math.max(r.width, 420) });
    setList(rows); setActive(0); setOpen(rows.length > 0);
  };
  const xong = (h: KkHang) => { seq.current++; window.clearTimeout(timer.current); setText(''); setOpen(false); setList([]); onPick(h); };
  const tra = async (q: string) => {
    const n = ++seq.current;
    const d = await kkApi.traMa(q);
    return n === seq.current ? d : null; // kết quả của lần gõ cũ — bỏ
  };

  const goiY = (q: string) => {
    window.clearTimeout(timer.current);
    if (q.trim().length < 2) { seq.current++; setOpen(false); return; }
    timer.current = window.setTimeout(() => {
      void tra(q).then((d) => { if (d) moDs(q, [...d.exact, ...d.goiY.filter((g) => !d.exact.some((e) => e.sku === g.sku))]); }).catch(() => { /* nuot-loi: gợi ý khi đang gõ — lỗi thì Enter sẽ báo */ });
    }, 250);
  };

  const enter = async () => {
    const q = text.trim();
    if (!q) return;
    window.clearTimeout(timer.current);
    try {
      const d = await tra(q);
      if (!d) return;
      if (d.exact.length === 1) { xong(d.exact[0]!); return; }
      // Không khớp đúng một mặt hàng, danh sách gợi ý của chính chữ này đang mở → lấy dòng đang sáng (↑ ↓ để đổi).
      if (open && list[active] && dsCua.current === q) { xong(list[active]!); return; }
      if (d.exact.length > 1) { moDs(q, d.exact); onMsg({ msg: `Mã ${q} trùng ở ${d.exact.length} mặt hàng — chọn một trong danh sách.` }); return; }
      if (d.goiY.length) { moDs(q, d.goiY); onMsg({ msg: `Không có mặt hàng mang đúng mã ${q} — chọn trong gợi ý.` }); return; }
      setOpen(false);
      onMsg({ err: `Không tìm thấy mặt hàng có mã / mã vạch / mã hàng NCC "${q}".` });
      inputRef.current?.select();
    } catch (e) { onMsg({ err: errorText(e) }); }
  };

  return (
    <>
      <input ref={inputRef} className="input kk-quet" type="search" autoComplete="off" data-lpignore="true" data-form-type="other" spellCheck={false}
        role="combobox" aria-expanded={open} disabled={disabled} value={text}
        placeholder="Quét / gõ mã vạch, mã NCC, mã hàng, tên"
        title={disabled ? 'Chọn chi nhánh trước' : 'Quét mã vạch (hoặc gõ mã rồi Enter): hàng chưa có trên biên bản → thêm dòng; đã có → nhảy tới dòng đó. Gõ tên không dấu để tìm.'}
        onChange={(e) => { setText(e.target.value); goiY(e.target.value); }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && open) { e.preventDefault(); setActive((a) => Math.min(a + 1, list.length - 1)); }
          else if (e.key === 'ArrowUp' && open) { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); void enter(); } else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
        }} />
      {open && pos && createPortal(
        <div className="picker-drop" role="listbox" style={{ left: pos.left, top: pos.top + 2, width: pos.width }} onMouseDown={(e) => e.preventDefault()}>
          {list.map((h, i) => (
            <div key={h.sku} role="option" aria-selected={i === active} className={`picker-opt ${i === active ? 'active' : ''}`}
              onMouseEnter={() => setActive(i)} onClick={() => xong(h)}>
              <span className="mono picker-code">{h.sku}</span>
              <span className="picker-label">{h.name}</span>
              <span className="picker-hint">{[h.unit, VIA[h.via] && `khớp ${VIA[h.via]}`].filter(Boolean).join(' · ')}</span>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
