// [2026-11-18 Nguyễn Văn Thủy] bảng chính sách của một NCC / một hợp đồng — dùng chung cho khung hợp đồng (tách từ hồ sơ NCC) (đóng góp)
import { useState, type ReactNode } from 'react';
import { POLICY_LABEL, type Policy, type PolicyKind } from '@bizcity/mua-hang-domain';
// [2026-12-14 11:17 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-19: điều kiện so bằng mã, chữ lấy ở bảng chữ
import { TEN_TRANG_THAI, badgeTrangThai, trangThaiCs } from './trang-thai';
import { Link, useNavigate } from 'react-router-dom';
import { NutThemCs, duongChiTietCs } from './NutThemCs';
import { duongTaoDon, taoDonDuoc } from './don-dat';
import { KIND_HINT } from './quyTac';
import { scopeBranches } from '@bizcity/mua-hang-domain';
import { ruleText } from './quyTac';
import { today } from '../du-lieu';
import { dmy } from '../chung';
import { BangNho } from '@/components/khung';

/** Nhóm loại chính sách theo thẻ của khung hợp đồng. */
/** Mọi loại khai được trong hợp đồng / ngoài hợp đồng. */
export const CONTRACT_KINDS: PolicyKind[] = ['trade_discount', 'item_discount', 'qty_tier', 'payment_discount', 'promo_gift', 'gift_budget', 'period_rebate', 'target_rebate', 'stage_rebate', 'supply_target', 'payment_term', 'credit_limit', 'lot_tracking', 'trade_support'];
export const POLICY_GROUPS = {
  'chiet-khau': ['trade_discount', 'item_discount', 'qty_tier', 'payment_discount', 'promo_gift', 'gift_budget'],
  thuong: ['period_rebate', 'target_rebate', 'stage_rebate', 'supply_target', 'trade_support'],
  'dieu-khoan': ['payment_term', 'credit_limit', 'lot_tracking'],
} satisfies Record<string, PolicyKind[]>;

export function PolicyBlock({ hint, policies, kinds, onAdd, onEdit, onScan }: { onScan?: () => void;  hint?: ReactNode; policies: Policy[]; kinds: PolicyKind[]; onAdd: (k: PolicyKind, kinds: PolicyKind[], rule?: Record<string, unknown>) => void; onEdit: (p: Policy) => void }) {
  const [find, setFind] = useState('');
  // [2026-11-30 03:00 AM Nguyễn Văn Thủy] GĐ14 tài liệu 31 §2.1: nhiều chính sách — lọc theo loại + tình trạng (mặc định còn hiệu lực) (đóng góp)
  const [loai, setLoai] = useState<PolicyKind | ''>('');
  const [conHl, setConHl] = useState(true);
  const all = policies.filter((p) => kinds.includes(p.kind));
  const now0 = today();
  const het = (p: Policy) => !p.isActive || Boolean(p.validTo && p.validTo < now0);
  const soLoai = kinds.map((k) => [k, all.filter((p) => p.kind === k).length] as const).filter(([, n]) => n > 0);
  const rows = all.filter((p) => (!loai || p.kind === loai) && (!conHl || !het(p))).filter((p) => !find || `${POLICY_LABEL[p.kind]} ${ruleText(p)} ${p.code} ${p.name} ${p.scope.sku ?? ''}`.toLowerCase().includes(find.toLowerCase())).sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const now = today();
  const trangThai = (p: Policy) => trangThaiCs(p, now);
  const navigate = useNavigate();
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        {/* Nhiều loại: một ô "+ Thêm chính sách" chọn loại (gọn); ít loại: mỗi loại một nút. */}
        <NutThemCs nho kinds={kinds} hint={KIND_HINT} onPick={(k, rule) => onAdd(k, kinds, rule)} onScan={onScan} />
        {hint && <span className="muted" style={{ fontSize: 12 }}>{hint}</span>}
      </div>
      {all.length > 0 && <div className="row" style={{ gap: 6, marginBottom: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        {soLoai.length > 1 && <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{[['', `Tất cả (${all.length})`] as const, ...soLoai.map(([k, n]) => [k, `${POLICY_LABEL[k]} (${n})`] as const)].map(([k, l]) => <button key={k || 'all'} type="button" className={`btn btn-xs ${loai === k ? 'btn-primary' : ''}`} onClick={() => setLoai(k)}>{l}</button>)}</div>}
        {all.some(het) && <label className="checkbox" style={{ fontSize: 12 }} title="Bỏ chọn để xem cả chính sách đã tắt / hết hiệu lực"><input type="checkbox" checked={conHl} onChange={(e) => setConHl(e.target.checked)} /> Chỉ chính sách còn hiệu lực</label>}
        {all.length > 5 && <input className="input" style={{ width: 240 }} placeholder="Tìm: nội dung, mã" value={find} onChange={(e) => setFind(e.target.value)} />}
        <span className="muted" style={{ fontSize: 12 }}>{rows.length} / {all.length} chính sách</span></div>}
      <div className="scroll-box" style={{ maxHeight: 460 }}>
      {/* // [2026-12-14 08:05 PM Võ Hoàng] PHASE-047 — S047-16: bảng thô → bảng chung (R-VF-2, SC-UI-4); chữ từng ô giữ nguyên (đóng góp) */}
      <BangNho rows={rows} rowKey={(p) => String(p.id)} onRowDoubleClick={(p) => navigate(duongChiTietCs(p))} rowClassName={(p) => (trangThai(p) === 'active' ? '' : 'muted')}
        emptyText={all.length ? 'Không có chính sách khớp bộ lọc.' : 'Chưa thiết lập — bấm "+ Thêm chính sách" bên trên.'} columns={[
        { key: 'stt', header: 'STT', noFilter: true, value: (p) => rows.indexOf(p) + 1 },
        { key: 'kind', header: 'Loại', value: (p) => POLICY_LABEL[p.kind] },
        { key: 'rule', header: 'Nội dung', value: (p) => ruleText(p), render: (p) => <span style={{ fontSize: 12.5 }}>{ruleText(p)}</span> },
        { key: 'scope', header: 'Phạm vi', value: (p) => [p.scope.sku && `Mã ${p.scope.sku}`, scopeBranches(p.scope).join(', '), p.scope.brandCode && `Nhãn ${p.scope.brandCode}`].filter(Boolean).join(' · ') || 'Mọi mã, mọi chi nhánh' },
        { key: 'validFrom', header: 'Hiệu lực', value: (p) => `${dmy(p.validFrom) || '—'} → ${dmy(p.validTo) || '…'}` },
        { key: 'st', header: 'Trạng thái', value: (p) => TEN_TRANG_THAI[trangThai(p)], render: (p) => { const st = trangThai(p); return <span className={`cstm-tt ${badgeTrangThai(st)}`}>{TEN_TRANG_THAI[st]}</span>; } },
        { key: 'code', header: 'Mã', className: 'mono', render: (p) => <Link style={{ fontSize: 11 }} to={duongChiTietCs(p)} title="Mở chi tiết chính sách">{p.code}</Link> },
        { key: 'createdBy', header: 'Người tạo · ngày giờ', value: (p) => `${p.createdBy || '—'} · ${p.createdAt ? new Date(p.createdAt).toLocaleString('vi-VN', { hour12: false }) : ''}`, render: (p) => <span style={{ fontSize: 11.5 }}>{p.createdBy || '—'} · {p.createdAt ? new Date(p.createdAt).toLocaleString('vi-VN', { hour12: false }) : ''}</span> },
        { key: 'updatedBy', header: 'Sửa lần cuối', value: (p) => `${p.updatedBy || '—'} · ${p.updatedAt ? new Date(p.updatedAt).toLocaleString('vi-VN', { hour12: false }) : ''}`, render: (p) => <span style={{ fontSize: 11.5 }}>{p.updatedBy || '—'} · {p.updatedAt ? new Date(p.updatedAt).toLocaleString('vi-VN', { hour12: false }) : ''}</span> },
        { key: 'nut', header: '', noFilter: true, noSort: true, noExport: true, render: (p) => <span className="cs-nut-dong">{taoDonDuoc(p) && <Link className="cstm-link" to={duongTaoDon(p)} title="Lập đơn đặt hàng điền sẵn theo chính sách">Đặt hàng</Link>}{p.docStatus !== 'pending' && <button className="cstm-link" onClick={() => onEdit(p)}>Sửa</button>}</span> },
      ]} />
      </div>
    </div>
  );
}

