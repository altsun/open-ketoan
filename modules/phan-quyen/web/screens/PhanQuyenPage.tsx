/** Phân quyền (HT12): bốn thẻ theo ảnh 01–04 — Tài khoản, Phân quyền (nhóm quyền), Ma trận quyền, Nhật ký. API Core /api/v1/roles, /api/v1/users/:id/roles (ADR-0027). */
// [2026-12-21 11:30 PM Nguyễn Văn Thủy] HT12-CHUAN — đổi tên / thứ tự thẻ theo ảnh 01–04, thêm thẻ Nhật ký thay đổi quyền (đóng góp)
import { useState } from 'react';
import { PageHeader } from '@ketoan/ui-kit';
import { SoSanhTab } from './SoSanhTab';
import { RolesTab } from './RolesTab';
import { UsersTab } from './UsersTab';
import { NhatKyTab } from './NhatKyTab';

type Tab = 'nguoi-dung' | 'vai-tro' | 'ma-tran' | 'nhat-ky';
const TABS: { key: Tab; label: string }[] = [
  { key: 'nguoi-dung', label: 'Tài khoản' },
  { key: 'vai-tro', label: 'Phân quyền' },
  { key: 'ma-tran', label: 'Ma trận quyền' },
  { key: 'nhat-ky', label: 'Nhật ký' },
];

/** Mở thẳng một thẻ / một người từ màn khác (HT01 → `?tab=nguoi-dung&user=<id>`) — đọc địa chỉ trình duyệt, không cần thư viện định tuyến. */
const urlParam = (k: string): string | null => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(k));

export function PhanQuyenPage() {
  const [tab, setTab] = useState<Tab>(() => (TABS.some((t) => t.key === urlParam('tab')) ? (urlParam('tab') as Tab) : 'vai-tro'));
  return (
    <div>
      <PageHeader title="Quản lý tài khoản và phân quyền" code="HT12" />
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      {tab === 'ma-tran' ? <SoSanhTab /> : tab === 'vai-tro' ? <RolesTab /> : tab === 'nhat-ky' ? <NhatKyTab /> : <UsersTab initialUserId={urlParam('user')} />}
    </div>
  );
}
