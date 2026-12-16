// [2026-12-14 11:00 PM Nguyễn Văn Thủy] CHUNG-TU — chân chứng từ dùng chung lấy từ phiếu mua hàng (MH): Quỹ, Kho, Mua cùng một bộ nút (đóng góp)
/**
 * CHÂN CHỨNG TỪ — một bộ nút cho mọi chứng từ, xếp như chân phiếu mua hàng:
 *   trái : công tắc "Hiển thị tài khoản" (khi có) + lời báo;
 *   phải : In · Tiện ích · Ghi · Ghi và đóng · Sửa · Ghi sổ · Bỏ ghi sổ · Xoá · Thoát.
 *
 * Hai lớp chứng từ:
 *   kinh-te : chứng từ phát sinh nghiệp vụ kinh tế (phiếu thu, chi, uỷ nhiệm chi, chuyển tiền, phiếu kho, phiếu mua…)
 *             Nháp ⇄ Ghi sổ ⇄ Bỏ ghi sổ (đảo bút toán, về nháp) · Xoá được khi còn nháp.
 *   duyet   : chứng từ không ghi sổ (đơn đặt hàng, đề nghị chi, đề nghị điều chuyển…) — chỉ Nháp ⇄ Duyệt / Bỏ duyệt, không có nút Ghi sổ.
 *
 * Trạng thái: moi (chưa lưu) · nhap · da-ghi (đã ghi sổ / đã duyệt) · da-huy.
 * Phiếu đã lưu mở ở chế độ xem (dangXem): bấm Sửa mới mở ô.
 * [2026-12-16 10:00 PM Nguyễn Văn Thủy] DIEUCHINH — lớp kinh-te: KHÔNG Bỏ ghi sổ, KHÔNG Xoá; phiếu đã ghi sổ chỉ Lập điều chỉnh (phiếu mới, số tiếp theo)
 *   hoặc Huỷ (đảo bút toán, khoá); phiếu điều chỉnh đang lập có Huỷ thao tác (bỏ, không ghi gì) (đóng góp)
 */
import type { ReactNode } from 'react';
import { NutMenu } from '@/components/NutMenu';
import './chung-tu.css';
import { useT } from '@bizcity/web-shell/i18n';

export type LopChungTu = 'kinh-te' | 'duyet';
export type TrangThaiChungTu = 'moi' | 'nhap' | 'da-ghi' | 'da-huy';
export interface MucTienIch { key: string; label: string; onClick: () => void }

/** Đổi trạng thái kho chứng từ về 4 trạng thái chung (posted / approved → da-ghi; pending / draft → nhap). */
export function trangThaiCua(status: string | undefined | null): TrangThaiChungTu {
  if (!status) return 'moi';
  if (status === 'cancelled') return 'da-huy';
  if (status === 'posted' || status === 'approved') return 'da-ghi';
  return 'nhap';
}

export const NHAN_TRANG_THAI: Record<LopChungTu, Record<TrangThaiChungTu, string>> = {
  'kinh-te': { moi: 'Mới', nhap: 'Nháp', 'da-ghi': 'Đã ghi sổ', 'da-huy': 'Đã huỷ' },
  duyet: { moi: 'Mới', nhap: 'Nháp', 'da-ghi': 'Đã duyệt', 'da-huy': 'Đã huỷ' },
};

/** Nhãn trạng thái gắn ở tiêu đề phiếu (chip nhỏ). */
export function ChipTrangThaiCt({ lop, tt }: { lop: LopChungTu; tt: TrangThaiChungTu }) {
  return <span className={`ct-chip ct-chip-${tt}`}>{NHAN_TRANG_THAI[lop][tt]}</span>;
}

export function ChanChungTu({
  lop, tt, dangXem, ban, chiXem, chanGhi, loi, hienTk, inSlot, tienIch, onGhi, onGhiDong, onSua, onGhiSo, onBoGhiSo, onXoa, onThoat, phai,
  onLapDieuChinh, onHuy, onHuyThaoTac, nhanGhiSo,
}: {
  /** DIEUCHINH — phiếu đã ghi sổ: lập phiếu điều chỉnh (kinh-te). */
  onLapDieuChinh?: () => void;
  /** DIEUCHINH — huỷ phiếu (đã ghi sổ: đảo bút toán rồi khoá). */
  onHuy?: () => void;
  /** DIEUCHINH — phiếu điều chỉnh đang lập chưa ghi: bỏ, phiếu cũ giữ nguyên (thay Thoát). */
  onHuyThaoTac?: () => void;
  /** Nhãn nút Ghi sổ (vd "Ghi sổ điều chỉnh"). */
  nhanGhiSo?: string;
  lop: LopChungTu;
  tt: TrangThaiChungTu;
  /** Phiếu đã lưu đang ở chế độ xem (ô khoá) — hiện nút Sửa. */
  dangXem?: boolean;
  /** Đang gửi máy chủ. */
  ban?: boolean;
  /** Không có quyền sửa / phiếu người khác lập: chỉ In, Tiện ích, Thoát. */
  chiXem?: string | null;
  /** Lý do chưa ghi được (ô bắt buộc trống…) — khoá Ghi / Ghi sổ, rê chuột xem. */
  chanGhi?: string | null;
  /** Lời báo / lỗi bên trái. */
  loi?: ReactNode;
  hienTk?: { value: boolean; onChange: (v: boolean) => void; title?: string };
  inSlot?: ReactNode;
  tienIch?: MucTienIch[];
  onGhi?: () => void;
  onGhiDong?: () => void;
  onSua?: () => void;
  onGhiSo?: () => void;
  onBoGhiSo?: () => void;
  onXoa?: () => void;
  onThoat: () => void;
  /** Nút riêng của loại phiếu, đứng trước Thoát. */
  phai?: ReactNode;
}) {
  // [2026-12-15 02:15 PM Johnny Chu - Chu Hoàng Anh] PHASE-047 — S047-25: chữ trơn qua t() (máy đổi bằng i18n-convert; chữ vi không đổi)
  const { t } = useT();
  const ghiSo = nhanGhiSo ?? (lop === 'kinh-te' ? 'Ghi sổ' : 'Duyệt');
  const boGhiSo = lop === 'kinh-te' ? 'Bỏ ghi sổ' : 'Bỏ duyệt';
  const sua = tt === 'moi' || (tt === 'nhap' && !dangXem);
  const coSua = !chiXem;
  return (
    <div className="ct-chan">
      {hienTk && <label className="uxc-cong-tac" data-view-ok title={hienTk.title ?? 'Hiện / ẩn các cột tài khoản trên dòng'}>
        <input type="checkbox" checked={hienTk.value} onChange={(e) => hienTk.onChange(e.target.checked)} /><span className="uxc-cong-tac-nut" />Hiển thị tài khoản</label>}
      <span className="grow">{loi}</span>
      {inSlot && <span data-view-ok>{inSlot}</span>}
      {tienIch && tienIch.length > 0 && <span data-view-ok><NutMenu className="btn" label="⋯ Tiện ích" title="Xem nhật ký, hạch toán; nhân bản…" items={tienIch} /></span>}
      {coSua && sua && onGhi && <button className="btn" disabled={ban || Boolean(chanGhi)} title={chanGhi ?? 'Lưu nháp (chưa ghi sổ) — Ctrl + S'} onClick={onGhi}>{t('ketoan:action.save')}</button>}
      {coSua && sua && onGhiDong && <button className="btn" disabled={ban || Boolean(chanGhi)} title={chanGhi ?? 'Lưu nháp rồi đóng phiếu'} onClick={onGhiDong}>Ghi và đóng</button>}
      {coSua && tt === 'nhap' && dangXem && onSua && <button className="btn" onClick={onSua} title="Mở các ô để sửa">{t('modal.edit')}</button>}
      {coSua && (tt === 'moi' || tt === 'nhap') && onGhiSo && <button className="btn btn-primary" disabled={ban || Boolean(chanGhi)}
        title={chanGhi ?? (lop === 'kinh-te' ? 'Ghi sổ: hạch toán theo ngày hạch toán của phiếu' : 'Duyệt chứng từ')} onClick={onGhiSo}>{ghiSo}</button>}
      {coSua && tt === 'da-ghi' && lop === 'kinh-te' && onLapDieuChinh && <button className="btn" disabled={ban}
        title="Mở phiếu điều chỉnh (bản sao để sửa). Ghi → nháp số mới; Ghi sổ → phiếu này đảo bút toán, chuyển Đã được điều chỉnh. Huỷ thao tác → không có gì" onClick={onLapDieuChinh}>Lập điều chỉnh</button>}
      {coSua && (tt === 'da-ghi' || tt === 'nhap') && lop === 'kinh-te' && onHuy && <button className="btn" disabled={ban} style={{ color: '#d92d20' }}
        title={tt === 'da-ghi' ? 'Huỷ chứng từ đã ghi sổ: đảo bút toán (số âm) rồi khoá' : 'Huỷ chứng từ (khoá, vẫn giữ để tra lại)'} onClick={onHuy}>Huỷ</button>}
      {coSua && tt === 'da-ghi' && lop !== 'kinh-te' && onBoGhiSo && <button className="btn" disabled={ban}
        title="Phiếu về Nháp để sửa" onClick={onBoGhiSo}>{boGhiSo}</button>}
      {coSua && tt === 'nhap' && lop !== 'kinh-te' && onXoa && <button className="btn" disabled={ban} title="Xoá phiếu nháp (phiếu đã ghi sổ: Bỏ ghi sổ trước)" onClick={onXoa}>Xoá</button>}
      {phai}
      {onHuyThaoTac ? <button className="btn" onClick={onHuyThaoTac} title="Bỏ phiếu điều chỉnh đang lập — chưa ghi gì, phiếu cũ giữ nguyên">Huỷ thao tác</button>
        : <button className="btn" onClick={onThoat}>{t('modal.exit')}</button>}
    </div>
  );
}
