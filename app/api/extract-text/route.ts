import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 });
    }

    // Limite de 10 MB para evitar abuso de CPU/memória
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Arquivo muito grande. Máximo de 10 MB.' }, { status: 413 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'pdf') {
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await pdfParse(buffer);
      const text = result.text?.trim();
      if (!text) {
        return NextResponse.json(
          { error: 'Não foi possível extrair texto do PDF. Verifique se o arquivo não é uma imagem escaneada.' },
          { status: 422 }
        );
      }
      return NextResponse.json({ text });
    }

    return NextResponse.json({ error: 'Formato não suportado.' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Erro ao processar arquivo: ${message}` }, { status: 500 });
  }
}
