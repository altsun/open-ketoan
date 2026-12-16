// [2026-12-15 03:30 PM Võ Hoàng] NGHIEM-THU — NT-DM-028 (chốt 15/12): cài đặt chung "Phạm vi giá bán tự động" ở đầu DM14 — một giá toàn quốc (mặc định)
// hoặc giá theo chi nhánh (mỗi chi nhánh một bảng giá tự động; shop cùng chi nhánh chung giá). Đổi là ghi lại giá tự động ngay (đóng góp)
// [2026-12-16 09:30 AM Võ Hoàng] NGHIEM-THU — NT-DM-028 (góp ý 16/12): bỏ window.confirm / window.alert — hỏi bằng hoiXacNhan, kết quả bằng hộp KetQuaGiaTuDong;
//   chữ qua t() (từ điển ketoan, khoá price.scope.*) (đóng góp)
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useT } from '@bizcity/web-shell/i18n';
import { api, errorText } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hoiXacNhan } from '@/components/khung';
import { KetQuaGiaTuDong, type KetQuaGia, type PhamViGia } from './KetQuaGiaTuDong';

/** Ô chọn phạm vi giá bán tự động (cài đặt chung). scope = giá trị đang lưu (đọc từ bảng tự động toàn công ty). */
export function PhamViGiaTuDong({ scope }: { scope: PhamViGia }) {
  const { t } = useT();
  const { can } = useAuth();
  const qc = useQueryClient();
  const [ketQua, setKetQua] = useState<KetQuaGia | null>(null);
  const doi = useMutation({
    mutationFn: (s: PhamViGia) => api.put<KetQuaGia>('/api/v1/catalog/price-lists/auto-scope', { scope: s }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['price-lists'] }); void qc.invalidateQueries({ queryKey: ['price-rows'] });
      setKetQua(r);
    },
  });
  const ghi = can('settings:write');
  const ten = (s: PhamViGia) => t(`ketoan:price.scope.${s}`);
  const giai = (s: PhamViGia) => t(`ketoan:price.scope.${s}_help`);
  const chon = async (s: PhamViGia) => {
    if (s === scope || doi.isPending) return;
    const ok = await hoiXacNhan({
      tieuDe: t('ketoan:price.scope.confirm_title'),
      noiDung: <><p style={{ marginTop: 0 }}>{t('ketoan:price.scope.confirm_body', { scope: ten(s) })}</p><p className="muted" style={{ marginBottom: 0 }}>{giai(s)}</p></>,
      dongY: t('ketoan:price.scope.confirm_btn'),
    });
    if (ok) doi.mutate(s);
  };
  return (
    <>
      <div className="alert alert-info" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }} title={ghi ? giai(scope) : t('ketoan:price.scope.need_perm')}>
        <b>{t('ketoan:price.scope.label')}</b>
        {(['company', 'branch'] as const).map((s) => (
          <label key={s} style={{ display: 'flex', gap: 4, alignItems: 'center', cursor: ghi ? 'pointer' : 'default' }} title={giai(s)}>
            <input type="radio" name="pham-vi-gia-tu-dong" checked={scope === s} disabled={!ghi || doi.isPending} onChange={() => void chon(s)}
              title={!ghi ? t('ketoan:price.scope.need_perm') : doi.isPending ? t('ketoan:price.scope.pending') : giai(s)} /> {ten(s)}
          </label>
        ))}
        {doi.isPending && <span className="muted">{t('ketoan:price.scope.saving')}</span>}
        {doi.error && <span className="text-danger">{errorText(doi.error)}</span>}
      </div>
      {ketQua && <KetQuaGiaTuDong ketQua={ketQua} tieuDe={t('ketoan:price.result.title_scope')} onClose={() => setKetQua(null)} />}
    </>
  );
}
