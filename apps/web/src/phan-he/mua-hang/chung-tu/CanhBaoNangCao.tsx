/**
 * [2026-12-16 Nguyễn Văn Thủy] TROLY — thẻ "Cảnh báo nâng cao" của Trợ lý mua hàng (đóng góp)
 * Nhìn rộng hơn phiếu đang lập: chính sách thương mại của NCC áp cho chi nhánh này mà phiếu không tự tính
 * (khai trương, trưng bày, mặt kệ, PG…), chính sách đang hiệu lực chưa vào phiếu, sắp hết hạn, sắp có hiệu lực, chưa chọn hợp đồng.
 * Chỉ nhắc — không chặn ghi.
 */
import { Link } from 'react-router-dom';
import { CS_INFO, chuaDuyet, csOf, scopeBranches, type Policy } from '@bizcity/mua-hang-domain';

export interface MucNangCao { key: string; muc: 'ht' | 'chua-ap' | 'het' | 'sap' | 'hd'; ten: string; phu: string; ma?: string }

const NHOM: { k: MucNangCao['muc']; t: string; tone: 'warn' | 'info' | 'bad' }[] = [
  { k: 'hd', t: 'Hợp đồng', tone: 'bad' },
  { k: 'ht', t: 'Hỗ trợ thương mại cần theo dõi', tone: 'warn' },
  { k: 'chua-ap', t: 'Đang hiệu lực, chưa vào phiếu', tone: 'warn' },
  { k: 'het', t: 'Sắp hết hạn', tone: 'info' },
  { k: 'sap', t: 'Sắp có hiệu lực', tone: 'info' },
];
const KHONG_AP_PHIEU = new Set(['credit_limit', 'payment_term', 'lot_tracking', 'gift_budget', 'supply_target']);
const ngay = (d?: string) => (d ? d.split('-').reverse().join('/') : '');
const cachNgay = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Các mục cảnh báo nâng cao cho phiếu (đếm cho số trên tab). */
export function mucNangCao(o: { policies: Policy[]; partnerCode: string; branchCode?: string; date: string; contractCode?: string; daAp: string[]; coHopDong: boolean }): MucNangCao[] {
  const out: MucNangCao[] = [];
  if (!o.partnerCode) return out;
  if (!o.contractCode && o.coHopDong) out.push({ key: 'hd', muc: 'hd', ten: 'Phiếu chưa chọn hợp đồng', phu: 'NCC có hợp đồng đang hiệu lực — chọn ở đầu phiếu để so giá, áp chiết khấu theo hợp đồng' });
  const daAp = new Set(o.daAp);
  for (const p of o.policies) {
    if (chuaDuyet(p) || !p.isActive) continue;
    if (p.scope.partnerCode !== o.partnerCode && !(p.familyCodes ?? []).includes(o.partnerCode)) continue;
    const cn = scopeBranches(p.scope);
    if (cn.length && o.branchCode && !cn.includes(o.branchCode)) continue;
    const loai = CS_INFO[csOf(p)]?.name ?? '';
    const han = p.validTo ? `đến ${ngay(p.validTo)}` : 'không thời hạn';
    const dangHl = (!p.validFrom || p.validFrom <= o.date) && (!p.validTo || p.validTo >= o.date);
    if (!dangHl) {
      if (p.validFrom && p.validFrom > o.date && cachNgay(o.date, p.validFrom) <= 15) out.push({ key: `sap-${p.code}`, muc: 'sap', ten: p.name, phu: `${loai} · áp từ ${ngay(p.validFrom)} (còn ${cachNgay(o.date, p.validFrom)} ngày) — cân nhắc dời ngày đặt`, ma: p.code });
      continue;
    }
    if (p.kind === 'trade_support') out.push({ key: `ht-${p.code}`, muc: 'ht', ten: p.name, phu: `${loai} · ${han} — không tự vào phiếu, theo dõi ở Thực hiện & đối chiếu`, ma: p.code });
    else if (!KHONG_AP_PHIEU.has(p.kind) && !daAp.has(p.code)) out.push({ key: `ca-${p.code}`, muc: 'chua-ap', ten: p.name, phu: `${loai} · ${han} — phiếu chưa đạt điều kiện hoặc chưa có mặt hàng của chính sách`, ma: p.code });
    if (p.validTo && cachNgay(o.date, p.validTo) <= 7) out.push({ key: `het-${p.code}`, muc: 'het', ten: p.name, phu: `${loai} · hết hạn ${ngay(p.validTo)} (còn ${cachNgay(o.date, p.validTo)} ngày)`, ma: p.code });
  }
  return out;
}

export function CanhBaoNangCao({ ds }: { ds: MucNangCao[] }) {
  if (!ds.length) return <div className="rail-empty">Không có cảnh báo nâng cao cho phiếu này.</div>;
  return <div className="tl-nc">
    {NHOM.map((n) => {
      const xs = ds.filter((x) => x.muc === n.k);
      if (!xs.length) return null;
      return <div key={n.k} className="mh-panel">
        <h4>{n.t} <span className={`badge badge-${n.tone === 'bad' ? 'bad' : n.tone === 'warn' ? 'warn' : 'gray'}`}>{xs.length}</span></h4>
        {xs.map((x) => <div key={x.key} className={`tl-nc-muc ${n.tone}`}>
          {x.ma ? <Link to={`/mua-hang/chinh-sach/chi-tiet?ma=${encodeURIComponent(x.ma)}`} data-view-ok>{x.ten}</Link> : <b>{x.ten}</b>}
          <small>{x.phu}</small>
        </div>)}
      </div>;
    })}
  </div>;
}
