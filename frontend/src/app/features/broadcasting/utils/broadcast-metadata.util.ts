export interface ParsedChapter {
  readonly seconds: number;
  readonly title: string;
}

export interface ParsedCta {
  readonly label: string;
  readonly url: string;
  readonly style: 'primary' | 'secondary' | 'gold';
}

export function chaptersJsonToText(json: string): string {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return '';
    return parsed
      .filter((x): x is ParsedChapter =>
        typeof x === 'object' && x !== null && typeof (x as ParsedChapter).seconds === 'number' && typeof (x as ParsedChapter).title === 'string'
      )
      .sort((a, b) => a.seconds - b.seconds)
      .map((c) => `${formatSeconds(c.seconds)} ${c.title}`)
      .join('\n');
  } catch {
    return '';
  }
}

export function textToChaptersJson(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const chapters: ParsedChapter[] = [];

  for (const line of lines) {
    const match = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/);
    if (!match) continue;
    const seconds = parseTimestamp(match[1]);
    if (seconds !== null) {
      chapters.push({ seconds, title: match[2].trim() });
    }
  }

  return JSON.stringify(chapters.sort((a, b) => a.seconds - b.seconds));
}

export function ctasJsonToText(json: string): string {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return '';
    return parsed
      .filter((x): x is ParsedCta =>
        typeof x === 'object' && x !== null && typeof (x as ParsedCta).label === 'string' && typeof (x as ParsedCta).url === 'string'
      )
      .map((c) => `${c.label} | ${c.url}`)
      .join('\n');
  } catch {
    return '';
  }
}

export function textToCtasJson(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const ctas: ParsedCta[] = [];

  for (const line of lines) {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2 || !parts[0] || !parts[1].startsWith('https://')) continue;
    ctas.push({ label: parts[0], url: parts[1], style: 'primary' });
  }

  return JSON.stringify(ctas);
}

function parseTimestamp(raw: string): number | null {
  const parts = raw.split(':').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function formatSeconds(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
