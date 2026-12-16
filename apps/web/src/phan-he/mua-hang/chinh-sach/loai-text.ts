// [2026-12-16 Nguyễn Văn Thủy] CSTM — chữ ngắn dùng chung cho mọi bảng chính sách (tách khỏi màn để không nhập vòng) (đóng góp)
import { CS_INFO, POLICY_LABEL, csOf, type Policy } from '@bizcity/mua-hang-domain';
import { dmy } from '../chung';

/** Loại chính sách hiển thị: chính sách thương mại theo CS, loại có sẵn theo tên loại. */
export const loaiText = (p: Policy) => (p.kind === 'trade_support' ? CS_INFO[csOf(p)].name : POLICY_LABEL[p.kind]);
export const hieuLuc = (p: Pick<Policy, 'validFrom' | 'validTo'>) => (p.validTo ? `${p.validFrom ? dmy(p.validFrom) : '…'} – ${dmy(p.validTo)}` : p.validFrom ? `Từ ${dmy(p.validFrom)}` : 'Không thời hạn');
