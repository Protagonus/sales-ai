import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

const resend = new Resend(process.env.RESEND_API_KEY);

function inviteEmailHtml({ workspaceName, inviteUrl }: { workspaceName: string; inviteUrl: string }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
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
          <p style="margin:0 0 6px;font-size:22px;font-weight:700;color:#f5f5f7">Voce foi convidado!</p>
          <p style="margin:0 0 28px;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.58)">
            Voce foi convidado para se juntar ao workspace <strong style="color:#f5f5f7">${workspaceName}</strong> no Sales AI — a plataforma de analise de performance de vendas.
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px">
            <tr><td align="center">
              <a href="${inviteUrl}" style="display:inline-block;background:#22c55e;color:#fff;text-decoration:none;padding:15px 36px;border-radius:10px;font-size:15px;font-weight:600">
                Criar minha conta &rarr;
              </a>
            </td></tr>
          </table>
          <p style="margin:0 0 10px;font-size:12px;color:rgba(255,255,255,0.3);text-align:center">Ou copie e cole no navegador:</p>
          <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.28);text-align:center;word-break:break-all;font-family:monospace">${inviteUrl}</p>
        </td></tr>

        <tr><td style="padding-top:20px;text-align:center">
          <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.22);line-height:1.6">
            Este link expira em 24 horas.<br>Se voce nao esperava este convite, ignore este e-mail.
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const service = createServiceClient();

  const { data: managerMember } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!managerMember || managerMember.role !== 'manager') {
    return NextResponse.json({ error: 'Sem permissão' }, { status: 403 });
  }

  const body = await req.json() as { email?: string };
  const email = body.email?.trim().toLowerCase();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
  }

  // Checa se já é membro
  const { data: usersResp } = await service.auth.admin.listUsers({ perPage: 1000 });
  const existingUser = usersResp?.users.find(u => u.email === email);

  if (existingUser) {
    const { data: alreadyMember } = await service
      .from('workspace_members')
      .select('id')
      .eq('user_id', existingUser.id)
      .eq('workspace_id', managerMember.workspace_id)
      .maybeSingle();

    if (alreadyMember) {
      return NextResponse.json({ error: 'Este e-mail já é membro do workspace.' }, { status: 409 });
    }
  }

  const { data: ws } = await service
    .from('workspaces')
    .select('name')
    .eq('id', managerMember.workspace_id)
    .single();

  const workspaceName = ws?.name ?? 'Sales AI';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  // Gera hashed_token — link aponta direto para /auth/onboarding (sem passar pelo Supabase redirect)
  // O token é verificado server-side no momento do submit, evitando problemas de sessão no browser.
  // redirectTo garante que SE o Supabase enviar email próprio, o link vai para
  // /auth/callback (que encaminha para /auth/onboarding), não para a home page.
  const { data: inviteData, error: inviteError } = await service.auth.admin.generateLink({
    type: 'invite',
    email,
    options: {
      redirectTo: `${appUrl}/auth/callback`,
      data: { workspace_id: managerMember.workspace_id },
    },
  });

  let inviteUrl: string;

  if (!inviteError && inviteData?.properties?.hashed_token) {
    inviteUrl = `${appUrl}/auth/onboarding?token_hash=${inviteData.properties.hashed_token}&type=invite`;
  } else {
    // Usuário já tem conta ativa — usa recovery
    if (!existingUser) {
      return NextResponse.json({ error: 'Não foi possível gerar o link de acesso.' }, { status: 500 });
    }

    await service.auth.admin.updateUserById(existingUser.id, {
      app_metadata: {
        ...existingUser.app_metadata,
        workspace_id: managerMember.workspace_id,
      },
    });

    const { data: recData, error: recError } = await service.auth.admin.generateLink({
      type: 'recovery',
      email,
    });

    if (recError || !recData?.properties?.hashed_token) {
      return NextResponse.json({ error: 'Não foi possível gerar o link de acesso.' }, { status: 500 });
    }

    inviteUrl = `${appUrl}/auth/onboarding?token_hash=${recData.properties.hashed_token}&type=recovery`;
  }

  const { error: emailError } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: email,
    subject: `Você foi convidado para ${workspaceName} · Sales AI`,
    html: inviteEmailHtml({ workspaceName, inviteUrl }),
  });

  if (emailError) {
    console.error('[invite] resend error:', emailError);
    return NextResponse.json({ error: 'Não foi possível enviar o e-mail. Tente novamente.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
