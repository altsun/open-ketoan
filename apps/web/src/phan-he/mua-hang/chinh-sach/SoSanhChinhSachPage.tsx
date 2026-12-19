// [2026-12-12 12:30 AM Nguyễn Văn Thủy] SSCS — MH39 SO SÁNH CHÍNH SÁCH GIỮA CÁC CHI NHÁNH (yêu cầu mục 9) (đóng góp)
// [2026-12-16 Nguyễn Văn Thủy] SSCS2 — thiết kế mới MH39 (đặc tả dữ liệu từng màn): thẻ Mua hàng = ma trận chính sách NCC × chi nhánh, chọn ô → tạo đơn mua;
//   thẻ Bán hàng = so sánh hiệu quả chương trình khuyến mại theo đơn vị. Bỏ bảng ✓/— cũ (đóng góp)
import { useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { NutBang, useNutBang } from '@/components/khung';
import { ErrorBox, Loading } from '@/components/ui';
import { useMyBranches, useWorkBranchName } from '@/components/ChiNhanhLamViec';
import { errorText } from '@/lib/api';
import { useMuaHang } from '../du-lieu';
import { MaTranMua } from './so-sanh/MaTranMua';
import { BanHangKm } from './so-sanh/BanHangKm';
import './so-sanh/so-sanh.css';

export function SoSanhChinhSachPage() {
  const [the, setThe] = useState<'mua' | 'ban'>('mua');
  const { data, isLoading, error } = useMuaHang();
  const cn = useWorkBranchName(); const mine = useMyBranches();
  const capCongTy = !mine; // không gán theo chi nhánh = cấp công ty
  const tenDv = cn.name || (capCongTy ? 'Công ty' : cn.code);
  const bang = useNutBang(); const xuat = bang.xuat; // ma trận MH39: chỉ có Xuất, không có thiết lập cột
  return (
    <div className="page ss-page">
      <PageHeader title={the === 'ban' && !capCongTy ? 'So sánh chính sách giữa các cửa hàng' : 'So sánh chính sách giữa các chi nhánh'} code="MH39"
        actions={<>
          <span className="ss-dv" title="Chi nhánh đang làm việc: mặc định để mua và để xếp hạng khi bằng điểm">Đơn vị của bạn: <b>{tenDv}</b></span>
          <NutBang b={bang} cot={false} />
        </>} />
      <div className="ss-tabs" role="tablist">
        {([['mua', 'Mua hàng'], ['ban', 'Bán hàng']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={the === k} className={the === k ? 'on' : ''} onClick={() => setThe(k)}>{l}</button>)}
      </div>
      <ErrorBox error={error ? errorText(error) : null} />
      {the === 'mua'
        ? (isLoading || !data ? <Loading /> : <MaTranMua policies={data.policies} docs={data.docs} cua={cn.code} tenCua={cn.name} xuatRef={xuat} />)
        : <BanHangKm capCongTy={capCongTy} xuatRef={xuat} />}
    </div>
  );
}
