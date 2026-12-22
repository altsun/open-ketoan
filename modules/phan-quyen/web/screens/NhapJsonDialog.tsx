/**
 * NHẬP NHÓM QUYỀN TỪ JSON (bizcity_quyen@1) — đọc tệp, so với hệ thống đang chạy, XEM TRƯỚC từng nhóm (tạo mới / đổi luật / giữ / bỏ qua,
 * quyền lạ), xác nhận mới ghi qua API vai trò có sẵn. Dùng lại cho Nhân bản (tệp dựng sẵn từ nhóm nguồn, mã mới).
 */
// [2026-12-21 11:10 PM Nguyễn Văn Thủy] HT12-CHUAN — P0-6: nhập JSON có xem trước, ghi qua core.roles (đóng góp)
import { useState } from 'react';
import { ErrorBox, useApi } from '@ketoan/ui-kit';
import { WriteDialog } from './WriteDialog';
import { rolePath, type MatrixPermission, type RoleDetail } from '../lib/matrix';
import { docJson, lapKeHoachNhap, type KeHoachNhom, type QuyenJson } from '../lib/json-quyen';

const VIEC_TEXT: Record<KeHoachNhom['viec'], string> = { tao: 'Tạo mới', 'cap-nhat': 'Đổi luật', giu: 'Không đổi', 'bo-qua': 'Bỏ qua' };

export function NhapJsonDialog({ preset, existing, perms, onClose, onDone, title = 'Nhập vai trò từ JSON' }: {
  preset?: QuyenJson; existing: RoleDetail[]; perms: MatrixPermission[]; onClose: () => void; onDone: () => void; title?: string;
}) {
  const api = useApi();
  const [file, setFile] = useState<QuyenJson | null>(preset ?? null);
  const [err, setErr] = useState<string | null>(null);
  const plan = file ? lapKeHoachNhap(file, existing, perms) : [];
  const lam = plan.filter((p) => p.viec === 'tao' || p.viec === 'cap-nhat');
  const tenQ = (k: string) => perms.find((p) => p.key === k)?.label ?? k;

  return (
    <WriteDialog title={title} confirmLabel={lam.length ? `Ghi ${lam.length} vai trò` : 'Không có gì để ghi'} valid={lam.length > 0}
      needPassword={plan.some((p) => p.coRuiRoCao)} onClose={onClose}
      onSubmit={async (v) => {
        for (const p of lam) {
          if (p.viec === 'tao') {
            const rules = [...p.themCho.map((permission) => ({ permission, effect: 'allow' as const })), ...p.themCam.map((permission) => ({ permission, effect: 'deny' as const }))];
            await api.post('/api/v1/roles', { code: p.ma, label: p.ten, kind: p.loai, ...(p.loai === 'restriction' ? {} : { baseRole: p.vaiNen ?? 'viewer' }), rules, reason: v.reason, ...(v.confirmPassword ? { confirmPassword: v.confirmPassword } : {}) });
          } else {
            const addRules = [...p.themCho.map((permission) => ({ permission, effect: 'allow' })), ...p.themCam.map((permission) => ({ permission, effect: 'deny' }))];
            const removeRules = p.go.map((r) => ({ ruleId: r.id, reason: v.reason }));
            await api.patch(rolePath(p.ma), { ...(addRules.length ? { addRules } : {}), ...(removeRules.length ? { removeRules } : {}), reason: v.reason, ...(v.confirmPassword ? { confirmPassword: v.confirmPassword } : {}) });
          }
        }
        onDone();
      }}>
      {!preset ? (
        <p>
          <input type="file" accept="application/json,.json" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { setErr(null); setFile(docJson(await f.text())); } catch (x) { setFile(null); setErr((x as Error).message); }
          }} />
        </p>
      ) : null}
      {err ? <ErrorBox error={err} /> : null}
      {plan.length ? (
        <table className="table" style={{ width: '100%', fontSize: 13 }}>
          <thead><tr><th style={{ textAlign: 'left' }}>Nhóm</th><th>Việc</th><th>Cho thêm</th><th>Cấm thêm</th><th>Gỡ</th><th style={{ textAlign: 'left' }}>Ghi chú</th></tr></thead>
          <tbody>
            {plan.map((p) => (
              <tr key={p.ma}>
                <td><strong>{p.ten}</strong> <code className="muted">{p.ma}</code></td>
                <td style={{ textAlign: 'center' }}>{VIEC_TEXT[p.viec]}</td>
                <td style={{ textAlign: 'center' }} title={p.themCho.map(tenQ).join('\n')}>{p.themCho.length || ''}</td>
                <td style={{ textAlign: 'center' }} title={p.themCam.map(tenQ).join('\n')}>{p.themCam.length || ''}</td>
                <td style={{ textAlign: 'center' }} title={p.go.map((g) => tenQ(g.permission)).join('\n')}>{p.go.length || ''}</td>
                <td className="muted">{[p.lyDoBoQua, p.quyenLa.length ? `${p.quyenLa.length} quyền không có ở hệ thống này, bỏ qua` : '', p.coRuiRoCao ? 'có quyền nhạy cảm' : ''].filter(Boolean).join(' · ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </WriteDialog>
  );
}
