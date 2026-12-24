import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnqueueExternalDownloadRequest } from '../models/communications.models';
import { SocialVideoDownloaderPanelComponent } from './social-video-downloader-panel.component';

describe('SocialVideoDownloaderPanelComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [SocialVideoDownloaderPanelComponent]
    });
    const fixture = TestBed.createComponent(SocialVideoDownloaderPanelComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('detecta enlaces de YouTube y Facebook y advierte sobre dominios no soportados', () => {
    const fixture = setup();
    const host = fixture.nativeElement as HTMLElement;
    const urlInput = host.querySelector<HTMLInputElement>('#social-source-url')!;

    urlInput.value = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.textContent).toContain('YouTube detectado');

    urlInput.value = 'https://fb.watch/abc123/';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.textContent).toContain('Facebook detectado');

    urlInput.value = 'https://ejemplo.com/video.mp4';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.querySelector('.field-hint-danger')?.textContent).toContain('YouTube');
  });

  it('emite inspectUrl y submitDownload con formato y calidad seleccionados', () => {
    const fixture = setup();
    const host = fixture.nativeElement as HTMLElement;
    const inspected: string[] = [];
    const submitted: EnqueueExternalDownloadRequest[] = [];

    fixture.componentInstance.inspectUrl.subscribe((url) => inspected.push(url));
    fixture.componentInstance.submitDownload.subscribe((req) => submitted.push(req));

    const urlInput = host.querySelector<HTMLInputElement>('#social-source-url')!;
    urlInput.value = 'https://youtu.be/dQw4w9WgXcQ';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    host.querySelector<HTMLButtonElement>('.inspect-btn')!.click();
    expect(inspected).toEqual(['https://youtu.be/dQw4w9WgXcQ']);

    const mp3Pill = Array.from(host.querySelectorAll<HTMLButtonElement>('.option-pill')).find((b) =>
      b.textContent?.includes('MP3')
    )!;
    mp3Pill.click();
    fixture.detectChanges();

    const nameInput = host.querySelector<HTMLInputElement>('#social-output-name')!;
    nameInput.value = 'predica-domingo';
    nameInput.dispatchEvent(new Event('input'));

    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(submitted).toEqual([
      {
        mediaProjectId: null,
        sourceUrl: 'https://youtu.be/dQw4w9WgXcQ',
        outputFileName: 'predica-domingo.mp3',
        mode: 'AudioMp3',
        quality: 'P1080',
        mediaTitle: null
      }
    ]);
  });
});
