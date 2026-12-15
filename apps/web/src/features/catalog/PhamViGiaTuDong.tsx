// [2026-12-15 03:30 PM Võ Hoàng] NGHIEM-THU — NT-DM-028 (chốt 15/12): cài đặt chung "Phạm vi giá bán tự động" ở đầu DM14 — một giá toàn quốc (mặc định)
// hoặc giá theo chi nhánh (mỗi chi nhánh một bảng giá tự động; shop cùng chi nhánh chung giá). Đổi là ghi lại giá tự động ngay (đóng góp)
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorText } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type PhamVi = 'company' | 'branch';
interface KetQua { saved: number; scope: PhamVi; lists?: { code: string; branchCode: string; saved: number }[]; warnings?: { sku: string; unit: string; reason: string }[] }

const TEN: Record<PhamVi, string> = { company: 'Một giá toàn quốc', branch: 'Giá theo chi nhánh' };
const GIAI_THICH: Record<PhamVi, string> = {
  company: 'Một bảng giá tự động cho mọi shop: giá nhập NCC cao nhất mọi nơi (chưa có thì giá vốn bình quân cả công ty) × (1 + % lãi) × (1 + thuế).',
  branch: 'Mỗi chi nhánh (tên cấp "Chi nhánh" ở sơ đồ tổ chức) một bảng giá tự động, shop cùng chi nhánh chung giá. Giá làm gốc: giá nhập NCC khai cho chi nhánh → cấp trên → Công ty → giá vốn của chi nhánh. Giá NCC chênh trên 15% thì cảnh báo.',
};

/** Ô chọn phạm vi giá bán tự động (cài đặt chung). scope = giá trị đang lưu (đọc từ bảng tự động toàn công ty). */
export function PhamViGiaTuDong({ scope }: { scope: PhamVi }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const doi = useMutation({
    mutationFn: (s: PhamVi) => api.put<KetQua>('/api/v1/catalog/price-lists/auto-scope', { scope: s }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['price-lists'] }); void qc.invalidateQueries({ queryKey: ['price-rows'] });
      const cn = r.lists?.length ? `\nBảng giá tự động của ${r.lists.length} chi nhánh: ${r.lists.map((l) => `${l.branchCode} (${l.saved} ô đổi)`).join(', ')}.` : '';
      const cb = r.warnings?.length ? `\n${r.warnings.length} cảnh báo: ${r.warnings.slice(0, 8).map((w) => `${w.sku}/${w.unit} — ${w.reason}`).join('; ')}` : '';
      window.alert(`Đã chọn: ${TEN[r.scope]}. ${r.saved} ô giá đổi.${cn}${cb}`);
    },
  });
  const ghi = can('settings:write');
  const chon = (s: PhamVi) => {
    if (s === scope || doi.isPending) return;
    if (window.confirm(`Đổi phạm vi giá bán tự động sang "${TEN[s]}"?\n\n${GIAI_THICH[s]}\n\nMáy bán dùng giá mới ngay sau khi đổi.`)) doi.mutate(s);
  };
  return (
    <div className="alert alert-info" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }} title={ghi ? GIAI_THICH[scope] : 'Cần quyền settings:write để đổi'}>
      <b>Cài đặt chung · Phạm vi giá bán tự động:</b>
      {(['company', 'branch'] as const).map((s) => (
        <label key={s} style={{ display: 'flex', gap: 4, alignItems: 'center', cursor: ghi ? 'pointer' : 'default' }} title={GIAI_THICH[s]}>
          <input type="radio" name="pham-vi-gia-tu-dong" checked={scope === s} disabled={!ghi || doi.isPending} onChange={() => chon(s)}
            title={!ghi ? 'Cần quyền settings:write để đổi — nhờ quản trị gán quyền ở màn phân quyền' : doi.isPending ? 'Đang ghi lại giá tự động — đợi xong rồi đổi tiếp' : GIAI_THICH[s]} /> {TEN[s]}
        </label>
      ))}
      {doi.isPending && <span className="muted">Đang ghi lại giá tự động…</span>}
      {doi.error && <span className="text-danger">{errorText(doi.error)}</span>}
    </div>
  );
}
