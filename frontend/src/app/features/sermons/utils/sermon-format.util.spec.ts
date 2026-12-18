import {
  formatSermonDate,
  formatSermonDuration,
  getSpeakerInitials,
  isAllowedSermonEmbedUrl,
  parseSermonNotes
} from './sermon-format.util';

describe('sermon-format.util', () => {
  it('allows only HTTPS embed URLs from trusted platforms', () => {
    expect(isAllowedSermonEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0')).toBe(true);
    expect(isAllowedSermonEmbedUrl('https://player.vimeo.com/video/123456789')).toBe(true);
    expect(isAllowedSermonEmbedUrl('https://www.facebook.com/plugins/video.php?href=test')).toBe(true);

    expect(isAllowedSermonEmbedUrl('http://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(false);
    expect(isAllowedSermonEmbedUrl('https://evil.example.com/embed/123')).toBe(false);
    expect(isAllowedSermonEmbedUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedSermonEmbedUrl(null)).toBe(false);
  });

  it('formats durations into minutes or hours + minutes', () => {
    expect(formatSermonDuration(null)).toBeNull();
    expect(formatSermonDuration(0)).toBeNull();
    expect(formatSermonDuration(2700)).toBe('45 min');
    expect(formatSermonDuration(3600)).toBe('1 h');
    expect(formatSermonDuration(4320)).toBe('1 h 12 min');
  });

  it('computes speaker initials safely', () => {
    expect(getSpeakerInitials('Juan Pérez')).toBe('JP');
    expect(getSpeakerInitials('Pastor')).toBe('PA');
    expect(getSpeakerInitials('   ')).toBe('IB');
  });

  it('formats YYYY-MM-DD dates consistently', () => {
    expect(formatSermonDate('2026-12-07')).toContain('2026');
    expect(formatSermonDate(null)).toBe('Reciente');
  });

  it('parses markdown notes into structured safe blocks', () => {
    const blocks = parseSermonNotes('# Título\n## Subtítulo\n- Punto 1\n> Cita\nPárrafo normal');
    expect(blocks).toEqual([
      { kind: 'heading', text: 'Título' },
      { kind: 'subheading', text: 'Subtítulo' },
      { kind: 'bullet', text: 'Punto 1' },
      { kind: 'quote', text: 'Cita' },
      { kind: 'paragraph', text: 'Párrafo normal' }
    ]);
  });
});
