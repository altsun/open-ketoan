// [2026-12-16 Nguyễn Văn Thủy] CSTM — chọn hàng áp mức hỗ trợ từ danh mục của mình (nhóm hàng DM11 hoặc mã hàng), không gõ tay (đóng góp)
//   chọn mã → tên + ĐVT tự điền; chọn nhóm → tên nhóm. "Lấy sản lượng bán ra" lọc báo cáo bán hàng theo đúng nhóm / mã này.
import { useMemo } from 'react';
import { ItemPicker } from '@/components/pickers';
import { useNhomHang } from '@/components/CayNhomHang';
import { purchaseApi } from '../du-lieu';
import { ChonTim } from './ChonTim';

export interface HangCs { nhom?: string; sku?: string; label?: string; unit?: string }

export function ChonHangCs({ v, onChange, brands }: { v: HangCs; onChange: (x: HangCs) => void; brands?: string[] }) {
  const nhomQ = useNhomHang();
  const nhom = useMemo(() => (nhomQ.data ?? []).filter((x) => x.isActive), [nhomQ.data]);
  const tenNhom = (c: string) => nhom.find((x) => x.code === c)?.name ?? c;
  return <div className="cstm-chon-hang">
    <ChonTim className="input" value={v.nhom ?? ''} onChange={(e) => { const c = e.target.value; onChange({ ...v, nhom: c || undefined, ...(c && !v.sku ? { label: tenNhom(c) } : {}) }); }} title="Nhóm hàng (danh mục hàng hoá, dịch vụ)">
      <option value="">— nhóm hàng —</option>
      {nhom.map((x) => <option key={x.code} value={x.code}>{x.code} {x.name}</option>)}
    </ChonTim>
    <ItemPicker value={v.sku ?? ''} brands={brands} placeholder="hoặc một mã hàng" onChange={(sku) => {
      if (!sku) { onChange({ ...v, sku: undefined, label: v.nhom ? tenNhom(v.nhom) : v.label }); return; }
      onChange({ ...v, sku });
      void purchaseApi.lookupProducts([sku]).then((r) => { const it = r[0]; if (it) onChange({ ...v, sku, label: it.name, unit: v.unit || it.unit }); }).catch(() => undefined); // nuot-loi: chỉ để điền sẵn tên / ĐVT, không thấy mã thì giữ nguyên
    }} />
  </div>;
}
