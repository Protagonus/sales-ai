import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

const resend = new Resend(process.env.RESEND_API_KEY);

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { user: null, service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { user, service: createServiceClient(), error: null };
}

function inviteEmailHtml({ workspaceName, inviteUrl }: { workspaceName: string; inviteUrl: string }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#08080b;font-family:Arial,sans-serif;color:#f5f5f7">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#08080b;padding:48px 24px">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
        <tr><td style="padding-bottom:32px">
          <table cellpadding="0" cellspacing="0"><tr>
            <td style="width:38px;height:38px;border-radius:10px;background:#22c55e;text-align:center;vertical-align:middle;font-size:20px;font-weight:700;color:#fff">S</td>
            <td style="padding-left:10px;font-size:17px;font-weight:600;color:#f5f5f7">Sales AI</td>
          </tr></table>
        </td></tr>
        <tr><td style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.09);border-radius:16px;padding:36px 32px">
          <p style="margin:0 0 6px;font-size:22px;font-weight:700;color:#f5f5f7">Você foi convidado!</p>
          <p style="margin:0 0 28px;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.58)">
            Você foi convidado para se juntar ao workspace <strong style="color:#f5f5f7">${workspaceName}</strong> no Sales AI.
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px">
            <tr><td align="center">
              <a href="${inviteUrl}" style="display:inline-block;background:#22c55e;color:#fff;text-decoration:none;padding:15px 36px;border-radius:10px;font-size:15px;font-weight:600">
                Criar minha conta &rarr;
              </a>
            </td></tr>
          </table>
          <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.28);text-align:center;word-break:break-all;font-family:monospace">${inviteUrl}</p>
        </td></tr>
        <tr><td style="padding-top:20px;text-align:center">
          <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.22)">Este link expira em 24 horas.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id: workspaceId } = await params;

  const [membersRes, authRes, analysesRes] = await Promise.all([
    service!.from('workspace_members').select('user_id, role, created_at, name').eq('workspace_id', workspaceId),
    service!.auth.admin.listUsers({ perPage: 1000 }),
    service!.from('analyses').select('user_id, overall_score, created_at')
      .eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
  ]);

  const authMap = new Map((authRes.data?.users ?? []).map(u => [u.id, { email: u.email ?? '', name: u.user_metadata?.name ?? u.user_metadata?.full_name ?? '' }]));
  const statsMap = new Map<string, { scores: number[]; lastAt: string }>();
  (analysesRes.data ?? []).forEach(a => {
    const e = statsMap.get(a.user_id) ?? { scores: [], lastAt: '' };
    e.scores.push(Number(a.overall_score));
    if (!e.lastAt || a.created_at > e.lastAt) e.lastAt = a.created_at;
    statsMap.set(a.user_id, e);
  });

  const members = (membersRes.data ?? []).map(m => {
    const auth  = authMap.get(m.user_id);
    const stats = statsMap.get(m.user_id);
    const avg   = stats && stats.scores.length > 0
      ? Math.round((stats.scores.reduce((s, v) => s + v, 0) / stats.scores.length) * 10) / 10
      : null;
    return {
      userId:     m.user_id,
      role:       m.role,
      email:      auth?.email ?? '',
      name:       auth?.name || auth?.email?.split('@')[0] || m.name || 'Usuário',
      joinedAt:   m.created_at,
      callCount:  stats?.scores.length ?? 0,
      avgScore:   avg,
      lastCallAt: stats?.lastAt ?? null,
    };
  });

  return NextResponse.json({ members });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id: workspaceId } = await params;

  const { email, role, name, mode } = await req.json();
  if (!email || !email.includes('@')) return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
  if (!['manager', 'sdr', 'closer'].includes(role)) return NextResponse.json({ error: 'Role inválido.' }, { status: 400 });

  const { data: ws } = await service!.from('workspaces').select('name').eq('id', workspaceId).single();
  if (!ws) return NextResponse.json({ error: 'Workspace não encontrado.' }, { status: 404 });

  // ── Modo direto: cria conta imediatamente com senha provisória única ─────
  if (mode === 'direct') {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: { users: allUsers } } = await service!.auth.admin.listUsers({ perPage: 1000 });
    const existing = allUsers.find(u => u.email === normalizedEmail);

    // Senha aleatória por usuário — nunca reutilizada entre contas
    const upper   = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const lower   = 'abcdefghjkmnpqrstuvwxyz';
    const digits  = '23456789';
    const pool    = upper + lower + digits;
    const rnd     = crypto.getRandomValues(new Uint8Array(12));
    const base    = Array.from(rnd).map(b => pool[b % pool.length]).join('');
    const tempPassword = upper[rnd[0] % upper.length] + base + digits[rnd[1] % digits.length] + '@';

    let userId: string;

    if (existing) {
      userId = existing.id;
      // Reseta a senha do usuário existente para a nova senha temporária
      await service!.auth.admin.updateUserById(userId, {
        password: tempPassword,
        app_metadata: { ...existing.app_metadata, must_change_password: true },
      });
    } else {
      const { data: created, error: createErr } = await service!.auth.admin.createUser({
        email:         normalizedEmail,
        password:      tempPassword,
        email_confirm: true,
        user_metadata: { name: name?.trim() || normalizedEmail.split('@')[0], role },
        app_metadata:  { must_change_password: true },
      });
      if (createErr) return NextResponse.json({ error: createErr.message }, { status: 500 });
      userId = created.user!.id;
    }

    const { error: upsertErr } = await service!.from('workspace_members').upsert(
      { workspace_id: workspaceId, user_id: userId, role },
      { onConflict: 'workspace_id,user_id' }
    );
    if (upsertErr) return NextResponse.json({ error: upsertErr.message }, { status: 500 });

    return NextResponse.json({ ok: true, tempPassword });
  }

  // ── Modo convite (padrão): envia e-mail ───────────────────────────────────
  const { data: { users: allUsers } } = await service!.auth.admin.listUsers({ perPage: 1000 });
  const existingUser = allUsers.find(u => u.email === email.trim().toLowerCase());

  if (existingUser) {
    const { data: alreadyMember } = await service!.from('workspace_members')
      .select('id').eq('user_id', existingUser.id).eq('workspace_id', workspaceId).maybeSingle();
    if (alreadyMember) return NextResponse.json({ error: 'Este e-mail já é membro do workspace.' }, { status: 409 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const { data: inviteData, error: inviteError } = await service!.auth.admin.generateLink({
    type: 'invite',
    email: email.trim().toLowerCase(),
    options: {
      redirectTo: `${appUrl}/auth/callback`,
      data: { workspace_id: workspaceId, role },
    },
  });

  let inviteUrl: string;

  if (!inviteError && inviteData?.properties?.hashed_token) {
    inviteUrl = `${appUrl}/auth/onboarding?token_hash=${inviteData.properties.hashed_token}&type=invite`;
  } else if (existingUser) {
    await service!.auth.admin.updateUserById(existingUser.id, {
      app_metadata: { ...existingUser.app_metadata, workspace_id: workspaceId },
    });
    const { data: recData, error: recError } = await service!.auth.admin.generateLink({ type: 'recovery', email });
    if (recError || !recData?.properties?.hashed_token)
      return NextResponse.json({ error: 'Não foi possível gerar o link.' }, { status: 500 });
    inviteUrl = `${appUrl}/auth/onboarding?token_hash=${recData.properties.hashed_token}&type=recovery`;
  } else {
    return NextResponse.json({ error: 'Não foi possível gerar o link de acesso.' }, { status: 500 });
  }

  const { error: emailError } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: email,
    subject: `Você foi convidado para ${ws.name} · Sales AI`,
    html: inviteEmailHtml({ workspaceName: ws.name, inviteUrl }),
  });

  if (emailError) return NextResponse.json({ error: 'Erro ao enviar e-mail.' }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id: workspaceId } = await params;

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: 'userId obrigatório.' }, { status: 400 });

  const { error: delErr } = await service!.from('workspace_members')
    .delete().eq('workspace_id', workspaceId).eq('user_id', userId);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
