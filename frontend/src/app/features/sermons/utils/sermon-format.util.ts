export const DEFAULT_SERMON_COVER = '/images/landing/community/15-biblia-pulpito-coliseo.webp';

const ALLOWED_EMBED_HOSTS = new Set<string>([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
  'www.facebook.com',
  'facebook.com'
]);

export function isAllowedSermonEmbedUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return false;
    }

    return ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function formatSermonDate(dateOnly: string | null | undefined): string {
  if (!dateOnly) {
    return 'Reciente';
  }

  const parts = dateOnly.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return dateOnly;
  }

  const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
    .format(localDate)
    .toUpperCase();
}

export function formatSermonDuration(seconds: number | null | undefined): string | null {
  if (!seconds || seconds <= 0) {
    return null;
  }

  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} h ${mins} min` : `${hours} h`;
}

export function getSpeakerInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return 'IB';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export interface SermonNoteBlock {
  readonly kind: 'heading' | 'subheading' | 'bullet' | 'quote' | 'paragraph';
  readonly text: string;
}

export function parseSermonNotes(markdown: string | null | undefined): readonly SermonNoteBlock[] {
  if (!markdown || !markdown.trim()) {
    return [];
  }

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: SermonNoteBlock[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push({ kind: 'subheading', text: line.slice(3).trim() });
    } else if (line.startsWith('# ')) {
      blocks.push({ kind: 'heading', text: line.slice(2).trim() });
    } else if (line.startsWith('### ')) {
      blocks.push({ kind: 'subheading', text: line.slice(4).trim() });
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      blocks.push({ kind: 'bullet', text: line.slice(2).trim() });
    } else if (line.startsWith('> ')) {
      blocks.push({ kind: 'quote', text: line.slice(2).trim() });
    } else {
      blocks.push({ kind: 'paragraph', text: line });
    }
  }

  return blocks;
}
