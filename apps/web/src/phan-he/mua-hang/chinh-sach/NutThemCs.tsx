// [2026-12-16 Nguyễn Văn Thủy] CSTM — một kiểu thao tác cho chính sách ở mọi nơi (MH04, hợp đồng, ngoài hợp đồng):
//   thêm = nút "+ Thêm chính sách" chọn loại (chia nhóm, có nhận diện từ bản scan) · xem = trang chi tiết · sửa = form (đóng góp)
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { CS_INFO, POLICY_LABEL, type CsCode, type Policy, type PolicyKind } from '@bizcity/mua-hang-domain';
import { TEMPLATES } from './quyTac';
import './chinh-sach.css';

/** Đường tới trang chi tiết chính sách — mọi danh sách mở chính sách đều tới đây. */
export const duongChiTietCs = (p: Pick<Policy, 'id'>) => `/mua-hang/chinh-sach/chi-tiet?id=${encodeURIComponent(p.id)}`;

type Muc = { k: PolicyKind; ten: string; rule?: Record<string, unknown> };
/** Hỗ trợ thương mại: mỗi loại CS là một mục riêng (trưng bày, mặt kệ, marketing…) — không bắt người dùng tìm trong form. */
const HO_TRO: CsCode[] = ['CS09', 'CS10', 'CS11', 'CS12', 'CS13', 'CS06'];
export const mauCs = (cs: CsCode) => TEMPLATES.trade_support?.find((t) => t.rule.cs === cs)?.rule ?? { cs, cadence: 'month' };
const NHOM: [string, PolicyKind[]][] = [
  ['Chiết khấu, giảm giá', ['trade_discount', 'item_discount', 'qty_tier', 'payment_discount']],
  ['Khuyến mại, hàng tặng', ['promo_gift', 'gift_budget']],
  ['Thưởng', ['period_rebate', 'target_rebate', 'stage_rebate', 'supply_target']],
  ['Hỗ trợ thương mại', ['trade_support']],
  ['Điều khoản', ['payment_term', 'credit_limit', 'lot_tracking']],
];

/** Nút "+ Thêm chính sách" → danh sách loại chia nhóm. Danh sách nổi (fixed) bám theo nút — không bị khung cha cắt;
 *  thiếu chỗ phía dưới thì mở lên trên; trang cuộn / đổi cỡ thì tính lại vị trí. */
export function NutThemCs({ kinds, onPick, onScan, nho, hint, nhan = '+ Thêm chính sách' }: { kinds: PolicyKind[]; onPick: (k: PolicyKind, rule?: Record<string, unknown>) => void; /** Có: mục đầu "Nhận diện từ bản scan". */ onScan?: () => void; nho?: boolean; hint?: Partial<Record<PolicyKind, string>>; nhan?: string }) {
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const [vt, setVt] = useState<CSSProperties>({ visibility: 'hidden' });
  const tinh = () => {
    if (!nut.current) return;
    const b = nut.current.getBoundingClientRect();
    const duoi = window.innerHeight - b.bottom - 12; const tren = b.top - 12;
    const len = duoi < 300 && tren > duoi;
    setVt({ position: 'fixed', left: Math.max(8, Math.min(b.left, window.innerWidth - 340)), ...(len ? { bottom: window.innerHeight - b.top + 4 } : { top: b.bottom + 4 }), maxHeight: Math.max(200, Math.min(520, len ? tren : duoi)), zIndex: 1000 });
  };
  useLayoutEffect(() => { if (mo) tinh(); }, [mo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!mo) return;
    window.addEventListener('scroll', tinh, true); window.addEventListener('resize', tinh);
    return () => { window.removeEventListener('scroll', tinh, true); window.removeEventListener('resize', tinh); };
  }, [mo]); // eslint-disable-line react-hooks/exhaustive-deps
  const nhom = NHOM.map(([ten, ks]) => [ten, ks.filter((k) => kinds.includes(k)).flatMap((k): Muc[] => (k === 'trade_support' ? HO_TRO.map((cs) => ({ k, ten: CS_INFO[cs].name, rule: mauCs(cs) })) : [{ k, ten: POLICY_LABEL[k] }]))] as const).filter(([, ms]) => ms.length);
  const khac = kinds.filter((k) => !NHOM.some(([, ks]) => ks.includes(k)));
  const chon = (m: Muc) => { setMo(false); onPick(m.k, m.rule); };
  return <div className="cstm-drop" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setMo(false); }}>
    <button ref={nut} type="button" className={`btn btn-primary cstm-them${nho ? ' btn-sm' : ''}`} onClick={() => setMo(!mo)}>{nhan}</button>
    {mo && <div className="cstm-drop-list cstm-drop-nhom" style={vt}>
      {onScan && <button type="button" className="cstm-drop-scan" onClick={() => { setMo(false); onScan(); }}>⇪ Nhận diện từ bản scan / ảnh thông báo NCC</button>}
      {nhom.map(([ten, ms]) => <div key={ten}>
        <div className="cstm-drop-nhom-ten">{ten}</div>
        {ms.map((m) => <button type="button" key={`${m.k}-${m.ten}`} title={m.rule ? undefined : hint?.[m.k]} onClick={() => chon(m)}>{m.ten}</button>)}
      </div>)}
      {khac.length > 0 && <div><div className="cstm-drop-nhom-ten">Khác</div>{khac.map((k) => <button type="button" key={k} onClick={() => chon({ k, ten: POLICY_LABEL[k] })}>{POLICY_LABEL[k]}</button>)}</div>}
    </div>}
  </div>;
}
