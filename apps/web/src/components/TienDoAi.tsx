// [2026-12-17 11:45 AM Nguyễn Văn Thủy] HD — tiến độ + nhật ký trực tiếp khi AI đọc tệp, dùng chung cho hợp đồng, chính sách, hoá đơn: 4 bước, việc đang làm,
// số giây và lần cuối AI phản hồi — nhìn là biết đang chạy hay đã đứng (đóng góp)
import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { aiApi } from '@/lib/ai';
import './tien-do-ai.css';

const BUOC = [['gui', 'Gửi tệp'], ['xem', 'AI xem tài liệu'], ['viet', 'Ghi kết quả'], ['doi_chieu', 'Đối chiếu danh mục']] as const;
/** AI im lặng quá số giây này thì báo người dùng. */
const CHAM = 60;

export function TienDoAi({ ma, giay }: { /** Mã gửi kèm lượt đọc (taoMaTienDo). */ ma: string; /** Số giây màn hình tự đếm (nếu có). */ giay?: number }) {
  const q = useQuery({ queryKey: ['ai', 'tien-do', ma], queryFn: () => aiApi.tienDo(ma), enabled: Boolean(ma), refetchInterval: 1000, refetchIntervalInBackground: true, retry: false, gcTime: 0 });
  const daThay = useRef('');
  const td = q.data ?? null;
  if (td) daThay.current = ma;
  const log = useRef<HTMLDivElement>(null); const bam = useRef(true);
  // tự cuộn theo dòng mới, trừ khi người dùng đang kéo lên xem lại
  useEffect(() => { const e = log.current; if (e && bam.current) e.scrollTop = e.scrollHeight; }, [td?.dong.length, td?.dangNghi]);
  const matDau = !td && daThay.current === ma && q.isFetched;
  const o = td ? BUOC.findIndex(([k]) => k === td.giaiDoan) : 0;
  const cham = Boolean(td && td.trangThai === 'dang' && td.imLangGiay >= CHAM);
  const tt = q.isError ? 'Không hỏi được tiến độ từ máy chủ, đang thử lại'
    : matDau ? 'Máy chủ vừa khởi động lại, lượt đọc này có thể đã dừng. Bấm đọc lại'
    : !td ? 'Đang tải tệp lên máy chủ'
    : cham ? `AI chưa phản hồi thêm ${td.imLangGiay} giây, vẫn đang chờ`
    : td.giaiDoan === 'viet' ? `AI đang ghi kết quả: ${td.kyTu.toLocaleString('vi-VN')} ký tự${td.soDong ? `, ${td.soDong.toLocaleString('vi-VN')} dòng hàng` : ''}`
    : td.dong.filter((d) => d.loai === 'viec').at(-1)?.chu ?? 'Đang chạy';
  return <div className="tda" role="status">
    <div className="tda-buoc">{BUOC.map(([k, ten], i) => <div key={k} className={`tda-b ${i < o || td?.trangThai === 'xong' ? 'xong' : i === o && !matDau && td?.trangThai !== 'loi' ? 'dang' : ''}`}><i />{ten}</div>)}</div>
    <div className={`tda-tt${cham || matDau || q.isError ? ' cham' : ''}`}><span>{tt}</span><span className="muted">{td?.giay ?? giay ?? 0} giây</span></div>
    <div className="tda-log" ref={log} onScroll={(e) => { const x = e.currentTarget; bam.current = x.scrollHeight - x.scrollTop - x.clientHeight < 24; }}>
      {td?.dong.map((d, i) => <div key={`${i}-${d.giay}`} className={`tda-d ${d.loai}`}><span>{d.giay}s</span><span>{d.chu}</span></div>)}
      {td?.dangNghi && <div className="tda-d nghi"><span>{td.giay}s</span><span>{td.dangNghi}…</span></div>}
      {!td && <div className="muted">Nhật ký hiện ở đây khi máy chủ nhận đủ tệp.</div>}
    </div>
  </div>;
}
