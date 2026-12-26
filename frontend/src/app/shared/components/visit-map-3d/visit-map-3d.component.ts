import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  effect,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';
import type { Map as MapLibreMap, Marker as MapLibreMarker } from 'maplibre-gl';
import { LoaderComponent } from '../loader/loader.component';
import {
  INITIAL_MAP_CAMERA,
  OPENFREEMAP_STYLE_URL,
  OVERTURE_BUILDINGS_HTTP_URL,
  SOUTH_QUITO_BOUNDS,
  TEMPLE_COORDS
} from './visit-map-3d.config';
import { MapLandmark, SECTOR_LANDMARKS } from './visit-map-3d.landmarks';
import {
  Map3dOverlayLayout,
  VisitMap3dLandmarksPanelComponent
} from './visit-map-3d-landmarks-panel.component';
import {
  applyMap3dThemePalette,
  setupMap3dLayers,
  updateLandmarkRouteLayer
} from './visit-map-3d-layers.util';
import {
  createLandmarkMarkerElement,
  createTempleMarkerElement,
  syncLandmarkMarkerStates
} from './visit-map-3d-markers.util';

let pmtilesProtocolRegistered = false;

@Component({
  selector: 'app-visit-map-3d',
  standalone: true,
  imports: [LoaderComponent, VisitMap3dLandmarksPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './visit-map-3d.component.scss',
  template: `
    <div #mapContainer class="map3d-canvas" role="region" aria-label="Mapa 3D interactivo del sector Guamaní"></div>

    @if (loading()) {
      <div class="map3d-loading">
        <app-loader mode="block" size="md" label="Cargando mapa 3D del sector..." />
      </div>
    }

    @if (loadError()) {
      <div class="map3d-error" role="status">
        <p>{{ loadError() }}</p>
      </div>
    }

    @if (!loading() && !loadError()) {
      <app-visit-map-3d-landmarks-panel
        [landmarks]="landmarks"
        [selectedLandmark]="selectedLandmark()"
        [drawerOpen]="drawerOpen()"
        [overlayLayout]="overlayLayout()"
        (landmarkSelected)="selectLandmark($event)"
        (clearSelection)="clearSelectedLandmark()"
        (toggleDrawer)="toggleDrawer()"
        (recenterTemple)="recenter()" />

      <div class="map3d-controls" [class.is-hub]="overlayLayout() === 'hub'" aria-label="Controles del mapa 3D">
        <button type="button" class="map3d-ctrl-btn" title="Acercar" aria-label="Acercar mapa" (click)="zoomIn()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <button type="button" class="map3d-ctrl-btn" title="Alejar" aria-label="Alejar mapa" (click)="zoomOut()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <button
          type="button"
          class="map3d-ctrl-btn"
          [attr.title]="is3D() ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'"
          [attr.aria-label]="is3D() ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'"
          (click)="togglePitch()">
          {{ is3D() ? '2D' : '3D' }}
        </button>
        <button
          type="button"
          class="map3d-ctrl-btn"
          title="Centrar en el templo"
          aria-label="Centrar mapa en el templo"
          (click)="recenter()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
          </svg>
        </button>
      </div>
    }
  `
})
export class VisitMap3dComponent implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  readonly theme = input<'light' | 'dark'>('light');
  readonly label = input('Iglesia Bautista Soberano Señor');
  readonly overlayLayout = input<Map3dOverlayLayout>('landing');

  protected readonly landmarks = SECTOR_LANDMARKS;
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly is3D = signal(true);
  private readonly document = inject(DOCUMENT);
  protected readonly selectedLandmark = signal<MapLandmark | null>(null);
  protected readonly drawerOpen = signal(false);

  private map: MapLibreMap | null = null;
  private templeMarker: MapLibreMarker | null = null;
  private readonly landmarkMarkers: MapLibreMarker[] = [];
  private readonly landmarkElements = new Map<string, HTMLButtonElement>();
  private styleReady = false;
  private destroyed = false;

  constructor() {
    effect(() => {
      const currentTheme = this.theme();
      if (this.map && this.styleReady) {
        applyMap3dThemePalette(this.map, currentTheme);
      }
    });

    effect(() => {
      const active = this.selectedLandmark();
      syncLandmarkMarkerStates(this.landmarkElements, active?.id ?? null);
      if (this.map && this.styleReady) {
        updateLandmarkRouteLayer(this.map, active);
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      const [maplibregl, pmtiles] = await Promise.all([
        import('maplibre-gl'),
        import('pmtiles'),
        this.ensureMapLibreStylesheet()
      ]);
      if (this.destroyed) {
        return;
      }

      maplibregl.setWorkerUrl('/assets/maplibre/maplibre-gl-worker.mjs');
      if (!pmtilesProtocolRegistered) {
        const protocol = new pmtiles.Protocol();
        const noCacheSource = {
          getKey: () => OVERTURE_BUILDINGS_HTTP_URL,
          getBytes: async (offset: number, length: number, signal?: AbortSignal) => {
            const response = await fetch(OVERTURE_BUILDINGS_HTTP_URL, {
              headers: { Range: `bytes=${offset}-${offset + length - 1}` },
              cache: 'no-store',
              signal
            });
            if (!response.ok) {
              throw new Error(`PMTiles HTTP ${response.status}`);
            }
            return {
              data: await response.arrayBuffer(),
              etag: response.headers.get('ETag') ?? undefined,
              cacheControl: response.headers.get('Cache-Control') ?? undefined,
              expires: response.headers.get('Expires') ?? undefined
            };
          }
        };
        protocol.add(new pmtiles.PMTiles(noCacheSource));
        maplibregl.addProtocol('pmtiles', protocol.tile);
        pmtilesProtocolRegistered = true;
      }

      const map = new maplibregl.Map({
        container: this.mapContainer().nativeElement,
        style: OPENFREEMAP_STYLE_URL,
        center: INITIAL_MAP_CAMERA.center,
        zoom: INITIAL_MAP_CAMERA.zoom,
        pitch: INITIAL_MAP_CAMERA.pitch,
        bearing: INITIAL_MAP_CAMERA.bearing,
        minZoom: 13.5,
        maxZoom: 19,
        maxBounds: SOUTH_QUITO_BOUNDS,
        attributionControl: { compact: true }
      });

      this.map = map;

      map.on('style.load', () => {
        if (this.destroyed) {
          return;
        }
        setupMap3dLayers(map);
        this.styleReady = true;
        applyMap3dThemePalette(map, this.theme());
        this.mountMarkers(maplibregl, map);
        this.loading.set(false);
      });

      map.on('error', () => {
        if (this.loading()) {
          this.loading.set(false);
          this.loadError.set('No se pudo cargar el mapa 3D en este momento. Puedes usar la vista de Google Maps.');
        }
      });
    } catch {
      this.loading.set(false);
      this.loadError.set('Tu navegador no soporta WebGL para el mapa 3D. Puedes usar la vista de Google Maps.');
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.templeMarker?.remove();
    this.templeMarker = null;
    for (const marker of this.landmarkMarkers) {
      marker.remove();
    }
    this.landmarkMarkers.length = 0;
    this.landmarkElements.clear();
    this.map?.remove();
    this.map = null;
  }

  protected zoomIn(): void {
    this.map?.zoomIn({ duration: 280 });
  }

  protected zoomOut(): void {
    this.map?.zoomOut({ duration: 280 });
  }

  protected togglePitch(): void {
    if (!this.map) {
      return;
    }
    const next3D = !this.is3D();
    this.is3D.set(next3D);
    this.map.easeTo({
      pitch: next3D ? INITIAL_MAP_CAMERA.pitch : 0,
      bearing: next3D ? INITIAL_MAP_CAMERA.bearing : 0,
      duration: 500
    });
  }

  protected recenter(): void {
    this.selectedLandmark.set(null);
    this.is3D.set(true);
    this.map?.flyTo({
      center: INITIAL_MAP_CAMERA.center,
      zoom: INITIAL_MAP_CAMERA.zoom,
      pitch: INITIAL_MAP_CAMERA.pitch,
      bearing: INITIAL_MAP_CAMERA.bearing,
      duration: 650
    });
  }

  protected selectLandmark(landmark: MapLandmark): void {
    this.selectedLandmark.set(landmark);
    this.drawerOpen.set(false);

    if (!this.map) {
      return;
    }

    const minLng = Math.min(TEMPLE_COORDS[0], landmark.coords[0]);
    const maxLng = Math.max(TEMPLE_COORDS[0], landmark.coords[0]);
    const minLat = Math.min(TEMPLE_COORDS[1], landmark.coords[1]);
    const maxLat = Math.max(TEMPLE_COORDS[1], landmark.coords[1]);

    this.map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat]
      ],
      {
        padding: { top: 110, right: 90, bottom: 130, left: 90 },
        pitch: this.is3D() ? 50 : 0,
        bearing: this.is3D() ? INITIAL_MAP_CAMERA.bearing : 0,
        maxZoom: 16.5,
        duration: 750
      }
    );
  }

  protected clearSelectedLandmark(): void {
    this.selectedLandmark.set(null);
  }

  protected toggleDrawer(): void {
    this.drawerOpen.update((open) => !open);
  }

  private ensureMapLibreStylesheet(): Promise<void> {
    const id = 'maplibre-gl-stylesheet';
    const existing = this.document.getElementById(id) as HTMLLinkElement | null;
    if (existing) {
      if (existing.sheet) {
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => resolve(), { once: true });
      });
    }

    return new Promise<void>((resolve) => {
      const link = this.document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = '/assets/maplibre/maplibre-gl.css';
      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener('error', () => resolve(), { once: true });
      this.document.head.appendChild(link);
    });
  }

  private mountMarkers(maplibregl: typeof import('maplibre-gl'), map: MapLibreMap): void {
    const templeEl = createTempleMarkerElement(this.label(), () => this.recenter());
    this.templeMarker = new maplibregl.Marker({ element: templeEl, anchor: 'bottom', offset: [0, -28] })
      .setLngLat(TEMPLE_COORDS)
      .addTo(map);

    for (const landmark of this.landmarks) {
      const el = createLandmarkMarkerElement(landmark, (item) => this.selectLandmark(item));
      this.landmarkElements.set(landmark.id, el);
      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        offset: [0, landmark.markerOffsetY]
      })
        .setLngLat([landmark.coords[0], landmark.coords[1]])
        .addTo(map);
      this.landmarkMarkers.push(marker);
    }

    syncLandmarkMarkerStates(this.landmarkElements, this.selectedLandmark()?.id ?? null);
  }
}
