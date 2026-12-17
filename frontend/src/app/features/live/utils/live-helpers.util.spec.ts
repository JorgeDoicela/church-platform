import { describe, expect, it } from 'vitest';
import { buildCalendarIcsContent, isAllowedEmbedUrl } from './live-helpers.util';

describe('live-helpers.util', () => {
  it('permite orígenes oficiales en HTTPS para embeds', () => {
    expect(isAllowedEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(true);
    expect(isAllowedEmbedUrl('https://www.youtube.com/live_chat?v=dQw4w9WgXcQ&embed_domain=ibss.doicela.dev')).toBe(true);
    expect(isAllowedEmbedUrl('https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffb.watch%2Fabc')).toBe(true);
    expect(isAllowedEmbedUrl('https://www.tiktok.com/embed/v2/7345678901234567890')).toBe(true);
    expect(isAllowedEmbedUrl('https://player.vimeo.com/video/123456789')).toBe(true);
  });

  it('rechaza URLs inseguras, HTTP plano o dominios no autorizados', () => {
    expect(isAllowedEmbedUrl('http://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(false);
    expect(isAllowedEmbedUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedEmbedUrl('https://evil.example.com/embed/123')).toBe(false);
    expect(isAllowedEmbedUrl('')).toBe(false);
    expect(isAllowedEmbedUrl(null)).toBe(false);
  });

  it('genera un archivo iCalendar (.ics) válido con UID y fechas UTC', () => {
    const ics = buildCalendarIcsContent({
      id: 'bc-100',
      title: 'Culto Dominical, Adoración',
      description: 'Transmisión en vivo',
      startUtcIso: '2026-12-20T16:00:00.000Z',
      durationMinutes: 90,
      url: 'https://ibss.doicela.dev/en-vivo/culto-dominical'
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('UID:bc-100@ibss.church');
    expect(ics).toContain('DTSTART:20261220T160000Z');
    expect(ics).toContain('DTEND:20261220T173000Z');
    expect(ics).toContain('SUMMARY:Culto Dominical\\, Adoración');
    expect(ics).toContain('END:VCALENDAR');
  });
});
