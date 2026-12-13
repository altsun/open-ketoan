// [2026-12-13 Nguyễn Văn Thủy] UXMH — thanh cuộn ngang nổi cho bảng rộng: dính đáy vùng nhìn thấy (sticky bottom) khi đáy bảng còn khuất,
//   kéo là cuộn bảng; không bắt người dùng lăn xuống cuối bảng mới thấy thanh cuộn (đóng góp)
import { useEffect, useRef, useState, type RefObject } from 'react';

export function CuonNgangNoi({ hop }: { hop: RefObject<HTMLDivElement | null> }) {
  const thanh = useRef<HTMLDivElement>(null);
  const [rong, setRong] = useState(0);
  const [can, setCan] = useState(false);
  useEffect(() => {
    const h = hop.current;
    if (!h) return;
    const doi = () => { setRong(h.scrollWidth); setCan(h.scrollWidth > h.clientWidth + 1); };
    doi();
    const ro = new ResizeObserver(doi);
    ro.observe(h);
    const t = h.querySelector('table'); if (t) ro.observe(t);
    const theo = () => { if (thanh.current && Math.abs(thanh.current.scrollLeft - h.scrollLeft) > 1) thanh.current.scrollLeft = h.scrollLeft; };
    h.addEventListener('scroll', theo, { passive: true });
    return () => { ro.disconnect(); h.removeEventListener('scroll', theo); };
  }, [hop]);
  if (!can) return null;
  return (
    <div ref={thanh} className="cuon-ngang-noi" aria-hidden
      onScroll={(e) => { const h = hop.current; if (h && Math.abs(h.scrollLeft - e.currentTarget.scrollLeft) > 1) h.scrollLeft = e.currentTarget.scrollLeft; }}>
      <div style={{ width: rong, height: 1 }} />
    </div>
  );
}
