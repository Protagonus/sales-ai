'use client';

import { usePathname } from 'next/navigation';
import { logout } from '@/app/actions/auth';

const MUTED  = 'var(--muted-foreground)';
const GREEN  = 'var(--primary)';
const BORDER = 'var(--border)';

const NAV_ITEMS = [
  { href: '/admin',             label: 'Overview',     icon: '⬡' },
  { href: '/admin/workspaces',  label: 'Workspaces',   icon: '⊞' },
  { href: '/admin/users',       label: 'Usuários',     icon: '⊙' },
];

interface AdminSidebarProps {
  userName: string;
}

export function AdminSidebar({ userName }: AdminSidebarProps) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  }

  return (
    <aside style={{
      width: 220, minHeight: '100vh', display: 'flex', flexDirection: 'column',
      background: '#111113', borderRight: `1px solid ${BORDER}`,
      position: 'sticky', top: 0, height: '100vh',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8, background: GREEN,
            display: 'grid', placeItems: 'center', color: '#fff', fontSize: 13, fontWeight: 700,
          }}>S</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground)', lineHeight: 1.2 }}>Sales AI</div>
            <div style={{ fontSize: 10, color: MUTED, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Admin</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(item => (
          <a
            key={item.href}
            href={item.href}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 10, textDecoration: 'none',
              fontSize: 13, fontWeight: 500,
              background: isActive(item.href) ? 'rgba(34,197,94,0.1)' : 'transparent',
              border: isActive(item.href) ? '1px solid rgba(34,197,94,0.2)' : '1px solid transparent',
              color: isActive(item.href) ? GREEN : MUTED,
              transition: 'all 0.15s',
            }}
          >
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            {item.label}
          </a>
        ))}
      </nav>

      {/* User + Logout */}
      <div style={{ padding: '14px 10px', borderTop: `1px solid ${BORDER}` }}>
        <div style={{ padding: '6px 12px', marginBottom: 4 }}>
          <p style={{ fontSize: 11, color: MUTED, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {userName}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            style={{
              width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)',
              background: 'transparent', color: MUTED, fontSize: 12, fontWeight: 500,
              cursor: 'pointer', textAlign: 'left',
            }}
          >
            Sair
          </button>
        </form>
      </div>
    </aside>
  );
}
