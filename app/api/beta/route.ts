import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { nome, email, whatsapp } = await req.json();

    if (!nome || !email || !whatsapp) {
      return NextResponse.json({ error: 'Campos obrigatórios' }, { status: 400 });
    }

    const supabase = createServiceClient();

    const { error } = await supabase
      .from('beta_leads')
      .insert({ nome, email, whatsapp });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[beta]', err);
    return NextResponse.json({ error: 'Erro ao salvar.' }, { status: 500 });
  }
}
