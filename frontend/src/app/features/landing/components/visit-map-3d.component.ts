import { isPlatformBrowser } from '@angular/common';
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
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  INITIAL_MAP_CAMERA,
  NOISY_MAP_LAYERS,
  OPENFREEMAP_STYLE_URL,
  OVERTURE_BUILDINGS_HTTP_URL,
  OVERTURE_BUILDINGS_PMTILES_URL,
  SOUTH_QUITO_BOUNDS,
  TEMPLE_COORDS,
  buildTempleGeoJson,
  getMapThemePalette
} from './visit-map-3d.config';

let pmtilesProtocolRegistered = false;

@Component({
  selector: 'app-visit-map-3d',
  standalone: true,
  imports: [LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
      position: relative;
      width: 100%;
      height: 100%;
    }

    .map3d-canvas {
      width: 100%;
      height: 100%;
      min-height: 540px;
      position: relative;
    }

    .map3d-canvas :where(.maplibregl-canvas-container, .maplibregl-canvas) {
      width: 100%;
      height: 100%;
      outline: none;
    }

    .map3d-canvas .maplibregl-ctrl-attrib {
      font-size: 0.68rem;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      background: var(--glass-surface-bg);
      color: var(--text-secondary);
      margin: 0 var(--space-3) var(--space-3) 0;
    }

    .map3d-canvas .maplibregl-ctrl-attrib a {
      color: inherit;
    }

    .map3d-loading,
    .map3d-error {
      position: absolute;
      inset: 0;
      z-index: 3;
      display: grid;
      place-items: center;
      background: var(--surface-canvas);
      padding: var(--space-6);
      text-align: center;
    }

    .map3d-error p {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }

    .map3d-controls {
      position: absolute;
      right: var(--space-4);
      bottom: var(--space-8);
      z-index: 4;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .map3d-ctrl-btn {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--glass-surface-bg);
      backdrop-filter: blur(var(--glass-surface-blur));
      -webkit-backdrop-filter: blur(var(--glass-surface-blur));
      color: var(--text-primary);
      box-shadow: var(--shadow-sm);
      display: grid;
      place-items: center;
      cursor: pointer;
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      transition: background-color var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);
    }

    .map3d-ctrl-btn:hover {
      background: var(--surface-card);
      border-color: var(--accent-primary);
      color: var(--accent-primary);
    }

    .map3d-ctrl-btn svg {
      width: 17px;
      height: 17px;
    }

    @media (max-width: 640px) {
      .map3d-canvas {
        min-height: 500px;
      }

      .map3d-controls {
        right: var(--space-3);
        bottom: var(--space-6);
      }
    }
  `],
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
      <div class="map3d-controls" aria-label="Controles del mapa 3D">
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

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly is3D = signal(true);

  private map: MapLibreMap | null = null;
  private marker: MapLibreMarker | null = null;
  private styleReady = false;
  private destroyed = false;

  constructor() {
    effect(() => {
      const currentTheme = this.theme();
      if (this.map && this.styleReady) {
        this.applyThemePalette(this.map, currentTheme);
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
        import('pmtiles')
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
        this.setup3DLayers(map);
        this.styleReady = true;
        this.applyThemePalette(map, this.theme());
        this.mountTempleMarker(maplibregl, map);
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
    this.marker?.remove();
    this.marker = null;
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
    this.is3D.set(true);
    this.map?.flyTo({
      center: INITIAL_MAP_CAMERA.center,
      zoom: INITIAL_MAP_CAMERA.zoom,
      pitch: INITIAL_MAP_CAMERA.pitch,
      bearing: INITIAL_MAP_CAMERA.bearing,
      duration: 650
    });
  }

  private setup3DLayers(map: MapLibreMap): void {
    for (const layerId of NOISY_MAP_LAYERS) {
      if (map.getLayer(layerId)) {
        map.removeLayer(layerId);
      }
    }

    const layers = map.getStyle().layers ?? [];
    const firstSymbolLayer = layers.find((layer) => layer.type === 'symbol')?.id;

    if (!map.getSource('overture-buildings')) {
      map.addSource('overture-buildings', {
        type: 'vector',
        url: OVERTURE_BUILDINGS_PMTILES_URL,
        attribution: '© Overture Maps Foundation'
      });

      map.addLayer(
        {
          id: 'ibss-buildings-3d',
          source: 'overture-buildings',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#f6e5da',
            'fill-extrusion-height': [
              'min',
              ['coalesce', ['get', 'height'], ['*', ['coalesce', ['get', 'num_floors'], 2], 2.8], 5.8],
              22
            ],
            'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
            'fill-extrusion-opacity': 0.94,
            'fill-extrusion-vertical-gradient': false
          }
        },
        firstSymbolLayer
      );
    }

    if (!map.getSource('ibss-temple-point')) {
      map.addSource('ibss-temple-point', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: TEMPLE_COORDS } }
      });

      map.addLayer(
        {
          id: 'ibss-temple-halo',
          type: 'circle',
          source: 'ibss-temple-point',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 18, 17, 46, 19, 72],
            'circle-color': '#d9b158',
            'circle-opacity': 0.22,
            'circle-blur': 0.65,
            'circle-pitch-alignment': 'map'
          }
        },
        'ibss-buildings-3d'
      );
    }

    if (!map.getSource('ibss-temple-source')) {
      map.addSource('ibss-temple-source', {
        type: 'geojson',
        data: buildTempleGeoJson()
      });

      map.addLayer(
        {
          id: 'ibss-temple-3d',
          type: 'fill-extrusion',
          source: 'ibss-temple-source',
          paint: {
            'fill-extrusion-color': '#d9b158',
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': ['get', 'base'],
            'fill-extrusion-opacity': 0.99,
            'fill-extrusion-vertical-gradient': false
          }
        },
        firstSymbolLayer
      );
    }
  }

  private applyThemePalette(map: MapLibreMap, mode: 'light' | 'dark'): void {
    const palette = getMapThemePalette(mode);

    map.setLight({
      anchor: 'viewport',
      color: palette.lightColor,
      intensity: palette.lightIntensity,
      position: [1.35, 200, 42]
    });

    map.setSky({
      'sky-color': palette.background,
      'horizon-color': palette.background,
      'fog-color': palette.background,
      'fog-ground-blend': 0.52,
      'horizon-fog-blend': 0.85,
      'sky-horizon-blend': 0.85
    });

    for (const layer of map.getStyle().layers ?? []) {
      const id = layer.id.toLowerCase();
      try {
        if (layer.type === 'background') {
          map.setPaintProperty(layer.id, 'background-color', palette.background);
        } else if (layer.type === 'fill') {
          if (id.includes('park') || id.includes('grass') || id.includes('green') || id.includes('wood') || id.includes('landcover')) {
            map.setPaintProperty(layer.id, 'fill-color', palette.park);
          } else if (id.includes('water') || id.includes('river')) {
            map.setPaintProperty(layer.id, 'fill-color', palette.water);
          } else if (id.includes('building')) {
            map.setPaintProperty(layer.id, 'fill-opacity', 0);
          }
        } else if (layer.type === 'line') {
          if (id.includes('motorway') || id.includes('trunk') || id.includes('primary') || id.includes('secondary')) {
            map.setPaintProperty(layer.id, 'line-color', palette.majorRoad);
          } else if (id.includes('road') || id.includes('highway') || id.includes('street') || id.includes('minor') || id.includes('service')) {
            map.setPaintProperty(layer.id, 'line-color', palette.minorRoad);
          } else if (id.includes('water') || id.includes('river')) {
            map.setPaintProperty(layer.id, 'line-color', palette.water);
          }
        } else if (layer.type === 'symbol') {
          map.setPaintProperty(layer.id, 'text-color', palette.label);
          map.setPaintProperty(layer.id, 'text-halo-color', palette.labelHalo);
          map.setPaintProperty(layer.id, 'text-halo-width', 1.8);
          if (id.includes('minor') || id.includes('service')) {
            map.setLayerZoomRange(layer.id, 17, 24);
          }
        }
      } catch {
        // Ignore layers whose spec does not support a property
      }
    }

    if (map.getLayer('ibss-buildings-3d')) {
      map.setPaintProperty('ibss-buildings-3d', 'fill-extrusion-color', palette.building);
    }

    if (map.getLayer('ibss-temple-halo')) {
      map.setPaintProperty('ibss-temple-halo', 'circle-color', palette.haloColor);
      map.setPaintProperty('ibss-temple-halo', 'circle-opacity', palette.haloOpacity);
    }

    if (map.getLayer('ibss-temple-3d')) {
      map.setPaintProperty('ibss-temple-3d', 'fill-extrusion-color', [
        'match',
        ['get', 'part'],
        'plinth', palette.templePlinth,
        'body', palette.templeBody,
        'portico', palette.templePortico,
        'roof', palette.templeRoof,
        palette.templeRoof
      ]);
    }
  }

  private mountTempleMarker(maplibregl: typeof import('maplibre-gl'), map: MapLibreMap): void {
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer';

    const pill = document.createElement('div');
    pill.style.cssText = [
      'display:inline-flex', 'align-items:center', 'gap:8px', 'padding:9px 15px',
      'border-radius:14px', 'background:var(--surface-card)', 'color:var(--text-primary)',
      'border:1px solid var(--border-subtle)', 'box-shadow:0 12px 28px rgba(4,15,38,0.2)',
      'font-family:var(--font-heading)', 'font-size:12px', 'font-weight:700', 'white-space:nowrap'
    ].join(';');

    const logo = document.createElement('img');
    logo.src = '/images/brand/logo.webp';
    logo.alt = 'IBSS';
    logo.width = 20;
    logo.height = 24;
    logo.style.cssText = 'height:22px;width:auto;object-fit:contain;display:block;';

    const text = document.createElement('span');
    text.textContent = this.label();

    const tip = document.createElement('div');
    tip.style.cssText = [
      'width:12px', 'height:12px', 'background:var(--surface-card)',
      'border-right:1px solid var(--border-subtle)', 'border-bottom:1px solid var(--border-subtle)',
      'transform:rotate(45deg)', 'margin-top:-7px'
    ].join(';');

    pill.append(logo, text);
    el.append(pill, tip);
    el.addEventListener('click', () => this.recenter());

    this.marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -28] })
      .setLngLat(TEMPLE_COORDS)
      .addTo(map);
  }
}
