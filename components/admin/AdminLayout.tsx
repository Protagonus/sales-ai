'use client';

import { AdminSidebar } from './AdminSidebar';

interface AdminLayoutProps {
  userName: string;
  children: React.ReactNode;
}

export function AdminLayout({ userName, children }: AdminLayoutProps) {
  return (
    <div style={{
      display: 'flex', minHeight: '100vh',
      background: 'var(--background)',
      fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
    }}>
      <AdminSidebar userName={userName} />
      <main style={{ flex: 1, overflowY: 'auto', minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
