import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { LivePlatform, PublicBroadcast, PublicPlatformLink } from '../models/live.models';
import { SafeEmbedUrlPipe } from '../pipes/safe-embed-url.pipe';

@Component({
  selector: 'app-live-player',
  standalone: true,
  imports: [SafeEmbedUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="player-shell">
      <div class="player-toolbar">
        <div class="platform-switcher" role="tablist" aria-label="Seleccionar plataforma de transmisión">
          @for (link of broadcast().platformLinks; track link.id) {
            <button
              type="button"
              role="tab"
              class="platform-pill"
              [class.active]="selectedPlatform() === link.platform"
              [attr.aria-selected]="selectedPlatform() === link.platform"
              (click)="selectPlatform(link.platform)">
              {{ link.platform }}
            </button>
          }
        </div>

        <div class="toolbar-actions">
          @if (canShowYouTubeChat()) {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              (click)="chatVisible.set(!chatVisible())">
              {{ chatVisible() ? 'Ocultar chat' : 'Chat en vivo' }}
            </button>
          }
          @if (activeLink(); as link) {
            <a
              class="btn btn-secondary btn-sm"
              [href]="link.originalUrl"
              target="_blank"
              rel="noopener noreferrer"
              (click)="externalOpened.emit(link.platform)">
              Abrir en {{ link.platform }}
            </a>
          }
        </div>
      </div>

      <div class="stage-grid" [class.with-chat]="chatVisible() && canShowYouTubeChat()">
        <div class="video-frame-wrap">
          @if (activeLink(); as link) {
            @if (link.supportsEmbed && resolvedEmbedUrl(); as embedUrl) {
              @if (embedUrl | safeEmbedUrl; as safeUrl) {
                <iframe
                  class="video-iframe"
                  [src]="safeUrl"
                  [title]="broadcast().title + ' — ' + link.platform"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen></iframe>
              }
            } @else {
              <div class="native-card">
                <span class="badge badge-gold">{{ link.platform }} EN VIVO</span>
                <h3 class="native-title">Transmisión disponible en la aplicación oficial de {{ link.platform }}</h3>
                <p class="native-copy">
                  {{ link.platform }} restringe la incrustación directa de transmisiones en vivo en sitios externos.
                  Abre la transmisión directamente en su aplicación para participar en tiempo real.
                </p>
                <div class="native-actions">
                  <a
                    class="btn btn-gold"
                    [href]="link.originalUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    (click)="externalOpened.emit(link.platform)">
                    Ir al Live en {{ link.platform }}
                  </a>
                  <button type="button" class="btn btn-outline-light" (click)="copyDirectUrl(link.originalUrl)">
                    {{ copied() ? 'Enlace copiado' : 'Copiar enlace' }}
                  </button>
                </div>
              </div>
            }
          } @else {
            <div class="native-card">
              <h3 class="native-title">Sin enlace de transmisión configurado</h3>
              <p class="native-copy">Pronto habilitaremos el enlace para esta transmisión.</p>
            </div>
          }
        </div>

        @if (chatVisible() && canShowYouTubeChat() && youTubeChatUrl(); as chatUrl) {
          @if (chatUrl | safeEmbedUrl; as safeChat) {
            <aside class="chat-panel" aria-label="Chat en vivo de YouTube">
              <iframe
                class="chat-iframe"
                [src]="safeChat"
                title="Chat en vivo de YouTube"
                referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </aside>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .player-shell {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .player-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .platform-switcher,
    .toolbar-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }

    .platform-pill {
      padding: 0.45rem 1.1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-strong);
      background-color: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-heading);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease;
    }

    .platform-pill:hover {
      background-color: var(--surface-elevated);
    }

    .platform-pill.active {
      background-color: var(--accent-primary);
      color: var(--brand-white);
      border-color: var(--accent-primary);
    }

    .stage-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-4);
    }

    .stage-grid.with-chat {
      grid-template-columns: minmax(0, 1fr) 360px;
    }

    .video-frame-wrap {
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--brand-navy);
      box-shadow: var(--shadow-md);
    }

    .video-iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }

    .native-card {
      width: 100%;
      height: 100%;
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      gap: var(--space-4);
      background-color: var(--brand-navy);
      color: var(--brand-white);
    }

    .native-title {
      margin: 0;
      color: var(--brand-white);
      font-size: clamp(1.15rem, 2.2vw, 1.65rem);
      max-width: 28ch;
    }

    .native-copy {
      margin: 0;
      color: rgba(255, 255, 255, 0.82);
      max-width: 52ch;
      line-height: 1.6;
    }

    .native-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }

    .chat-panel {
      border-radius: var(--radius-lg);
      overflow: hidden;
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      min-height: 460px;
    }

    .chat-iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }

    @media (max-width: 1024px) {
      .stage-grid.with-chat {
        grid-template-columns: 1fr;
      }

      .chat-panel {
        height: 420px;
      }
    }
  `]
})
export class LivePlayerComponent {
  readonly broadcast = input.required<PublicBroadcast>();
  readonly startSeconds = input<number | null>(null);

  readonly platformChanged = output<LivePlatform>();
  readonly externalOpened = output<LivePlatform>();

  protected readonly selectedPlatform = signal<LivePlatform | null>(null);
  protected readonly chatVisible = signal(false);
  protected readonly copied = signal(false);

  protected readonly activeLink = computed<PublicPlatformLink | null>(() => {
    const links = this.broadcast().platformLinks;
    if (links.length === 0) return null;

    const chosen = this.selectedPlatform();
    if (chosen) {
      const match = links.find((l) => l.platform === chosen);
      if (match) return match;
    }

    return links.find((l) => l.isPrimary) ?? links[0];
  });

  protected readonly resolvedEmbedUrl = computed<string | null>(() => {
    const link = this.activeLink();
    if (!link?.embedUrl) return null;

    const start = this.startSeconds();
    if (link.platform === 'YouTube' && start !== null && start > 0) {
      const sep = link.embedUrl.includes('?') ? '&' : '?';
      return `${link.embedUrl}${sep}start=${Math.floor(start)}&autoplay=1`;
    }

    return link.embedUrl;
  });

  protected readonly canShowYouTubeChat = computed(() => {
    const link = this.activeLink();
    return (
      this.broadcast().status === 'Live' &&
      link !== null &&
      link.platform === 'YouTube' &&
      link.chatEnabled &&
      Boolean(link.externalVideoId)
    );
  });

  protected readonly youTubeChatUrl = computed<string | null>(() => {
    const link = this.activeLink();
    if (!link?.externalVideoId || typeof window === 'undefined') {
      return null;
    }
    const domain = encodeURIComponent(window.location.hostname);
    return `https://www.youtube.com/live_chat?v=${encodeURIComponent(link.externalVideoId)}&embed_domain=${domain}`;
  });

  constructor() {
    effect(() => {
      const links = this.broadcast().platformLinks;
      const primary = links.find((l) => l.isPrimary) ?? links[0] ?? null;
      this.selectedPlatform.set(primary?.platform ?? null);
      this.chatVisible.set(false);
    });
  }

  protected selectPlatform(platform: LivePlatform): void {
    this.selectedPlatform.set(platform);
    this.platformChanged.emit(platform);
  }

  protected copyDirectUrl(url: string): void {
    void navigator.clipboard?.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
