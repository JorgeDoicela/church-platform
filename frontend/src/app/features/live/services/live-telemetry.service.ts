import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { LivePlatform } from '../models/live.models';

export type EngagementEventType =
  | 'PageView'
  | 'Play'
  | 'Heartbeat'
  | 'PlatformSwitch'
  | 'ExternalClick'
  | 'Share'
  | 'CalendarAdd'
  | 'CtaClick';

interface RecordEventPayload {
  readonly eventType: EngagementEventType;
  readonly platform?: LivePlatform | null;
  readonly utmSource?: string | null;
  readonly utmCampaign?: string | null;
  readonly referrerHost?: string | null;
}

@Injectable({ providedIn: 'root' })
export class LiveTelemetryService {
  private readonly http = inject(HttpClient);
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private activeBroadcastId: string | null = null;
  private activePlatform: LivePlatform | null = null;

  trackEvent(broadcastId: string, eventType: EngagementEventType, platform: LivePlatform | null = null): void {
    const context = this.readAttributionContext();
    const payload: RecordEventPayload = {
      eventType,
      platform,
      utmSource: context.utmSource,
      utmCampaign: context.utmCampaign,
      referrerHost: context.referrerHost
    };

    this.http
      .post<void>(`${environment.apiBaseUrl}/public/broadcasts/${broadcastId}/events`, payload)
      .subscribe({
        error: () => {
          // Telemetry failures must never disrupt the viewer experience
        }
      });
  }

  startHeartbeat(broadcastId: string, platform: LivePlatform | null = null): void {
    this.stopHeartbeat();
    this.activeBroadcastId = broadcastId;
    this.activePlatform = platform;

    this.heartbeatTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (this.activeBroadcastId) {
        this.trackEvent(this.activeBroadcastId, 'Heartbeat', this.activePlatform);
      }
    }, 60_000);
  }

  updateActivePlatform(platform: LivePlatform): void {
    this.activePlatform = platform;
  }

  stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.activeBroadcastId = null;
    this.activePlatform = null;
  }

  private readAttributionContext(): {
    utmSource: string | null;
    utmCampaign: string | null;
    referrerHost: string | null;
  } {
    if (typeof window === 'undefined') {
      return { utmSource: null, utmCampaign: null, referrerHost: null };
    }

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim() || null;
    const utmCampaign = params.get('utm_campaign')?.trim() || null;

    let referrerHost: string | null = null;
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.hostname !== window.location.hostname) {
          referrerHost = refUrl.hostname;
        }
      } catch {
        referrerHost = null;
      }
    }

    return { utmSource, utmCampaign, referrerHost };
  }
}
