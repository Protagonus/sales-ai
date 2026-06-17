'use client';

import { AdminKPICard } from './AdminKPICard';

const GLASS: React.CSSProperties = {
  background:     'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border:         '1px solid rgba(255,255,255,0.08)',
  borderRadius:   16,
};

const MUTED = 'var(--muted-foreground)';
const TEXT  = 'var(--foreground)';

interface TopWorkspace {
  id: string;
  name: string;
  analysisCount: number;
  memberCount: number;
}

interface OverviewClientProps {
  totalWorkspaces:   number;
  suspendedCount:    number;
  totalUsers:        number;
  totalAnalyses:     number;
  todayAnalyses:     number;
  errorCount:        number;
  topWorkspaces:     TopWorkspace[];
  workspaceNames:    Record<string, string>;
}

function fmt(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

function errorRate(errors: number, total: number) {
  if (total === 0) return '0%';
  return `${((errors / total) * 100).toFixed(1)}%`;
}

export function OverviewClient({
  totalWorkspaces, suspendedCount, totalUsers,
  totalAnalyses, todayAnalyses, errorCount,
  topWorkspaces,
}: OverviewClientProps) {
  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: TEXT, margin: '0 0 4px' }}>Overview</h1>
        <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>Visão geral da plataforma</p>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 36 }}>
        <AdminKPICard label="Workspaces" value={totalWorkspaces} sub={suspendedCount > 0 ? `${suspendedCount} suspenso${suspendedCount > 1 ? 's' : ''}` : 'todos ativos'} accent="green" />
        <AdminKPICard label="Usuários" value={totalUsers} accent="neutral" />
        <AdminKPICard label="Análises totais" value={fmt(totalAnalyses)} accent="neutral" />
        <AdminKPICard label="Análises hoje" value={todayAnalyses} accent={todayAnalyses > 0 ? 'green' : 'neutral'} />
        <AdminKPICard label="Taxa de erro" value={errorRate(errorCount, totalAnalyses)} accent={errorCount > 0 ? 'red' : 'green'} sub={`${errorCount} com erro`} />
      </div>

      {/* Top Workspaces */}
      <div style={{ ...GLASS, overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: TEXT, margin: 0 }}>Workspaces mais ativos (últimos 7 dias)</h2>
        </div>
        {topWorkspaces.length === 0 ? (
          <div style={{ padding: '40px 24px', textAlign: 'center', color: MUTED, fontSize: 13 }}>
            Nenhuma análise nos últimos 7 dias.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                {['Workspace', 'Análises (7d)', 'Membros'].map(h => (
                  <th key={h} style={{ padding: '10px 24px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topWorkspaces.map((ws, i) => (
                <tr key={ws.id} style={{ borderBottom: i < topWorkspaces.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                  <td style={{ padding: '14px 24px' }}>
                    <a href={`/admin/workspaces/${ws.id}`} style={{ color: TEXT, fontSize: 14, fontWeight: 500, textDecoration: 'none' }}>
                      {ws.name}
                    </a>
                  </td>
                  <td style={{ padding: '14px 24px', fontSize: 14, color: 'var(--primary)', fontWeight: 600 }}>
                    {ws.analysisCount}
                  </td>
                  <td style={{ padding: '14px 24px', fontSize: 13, color: MUTED }}>
                    {ws.memberCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
