export function parseTranscript(raw: string): string {
  let text = raw.replace(/\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*/g, '');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.replace(/^WEBVTT\n/i, '');
  text = text.replace(/^\d+\n/gm, '');
  text = text.replace(/^([A-Za-zÀ-ú\s]+):\s/gm, '[$1]: ');
  return text.trim();
}

export function validateTranscript(text: string): { valid: boolean; error?: string } {
  if (text.length < 500) {
    return { valid: false, error: 'Transcrição muito curta. Mínimo de 500 caracteres.' };
  }
  if (text.length > 400000) {
    return { valid: false, error: 'Transcrição muito longa. Máximo de ~4 horas de call.' };
  }
  return { valid: true };
}
