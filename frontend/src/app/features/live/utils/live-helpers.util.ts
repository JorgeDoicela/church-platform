const ALLOWED_EMBED_HOSTS: ReadonlySet<string> = new Set([
  'www.youtube-nocookie.com',
  'www.youtube.com',
  'www.facebook.com',
  'web.facebook.com',
  'www.tiktok.com',
  'player.vimeo.com'
]);

export function isAllowedEmbedUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || !rawUrl.trim()) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function buildCalendarIcsContent(event: {
  id: string;
  title: string;
  description: string;
  startUtcIso: string;
  durationMinutes?: number;
  url: string;
}): string {
  const start = new Date(event.startUtcIso);
  const end = new Date(start.getTime() + (event.durationMinutes ?? 90) * 60_000);
  const now = new Date();

  const fmt = (d: Date): string =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const escapeText = (value: string): string =>
    value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Iglesia Bautista Soberano Senor//Church Platform//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@ibss.church`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description || 'Transmisión en vivo — Iglesia Bautista Soberano Señor')}\\n${event.url}`,
    `URL:${event.url}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}
