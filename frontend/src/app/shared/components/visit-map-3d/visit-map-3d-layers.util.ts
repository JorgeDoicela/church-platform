import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import {
  NOISY_MAP_LAYERS,
  OVERTURE_BUILDINGS_PMTILES_URL,
  TEMPLE_COORDS,
  buildTempleGeoJson,
  getMapThemePalette
} from './visit-map-3d.config';
import {
  MapLandmark,
  SECTOR_LANDMARKS,
  buildLandmarkRouteGeoJson,
  buildLandmarksPointsGeoJson
} from './visit-map-3d.landmarks';
import {
  buildLandmarksBuildingsGeoJson,
  getLandmarkBuildingColorExpression
} from './visit-map-3d-buildings.util';

export const LANDMARK_ROUTE_SOURCE_ID = 'ibss-landmark-route';

export function setupMap3dLayers(map: MapLibreMap): void {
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

  if (!map.getSource(LANDMARK_ROUTE_SOURCE_ID)) {
    map.addSource(LANDMARK_ROUTE_SOURCE_ID, {
      type: 'geojson',
      data: buildLandmarkRouteGeoJson(null)
    });

    map.addLayer(
      {
        id: 'ibss-landmark-route-casing',
        type: 'line',
        source: LANDMARK_ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#d9b158',
          'line-width': 7,
          'line-opacity': 0.35
        }
      },
      'ibss-buildings-3d'
    );

    map.addLayer(
      {
        id: 'ibss-landmark-route',
        type: 'line',
        source: LANDMARK_ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#071a3f',
          'line-width': 3.5,
          'line-dasharray': [2.2, 1.8],
          'line-opacity': 0.92
        }
      },
      'ibss-buildings-3d'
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

  if (!map.getSource('ibss-landmarks-points')) {
    map.addSource('ibss-landmarks-points', {
      type: 'geojson',
      data: buildLandmarksPointsGeoJson(SECTOR_LANDMARKS)
    });

    map.addLayer(
      {
        id: 'ibss-landmarks-halo',
        type: 'circle',
        source: 'ibss-landmarks-points',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 12, 17, 30, 19, 48],
          'circle-color': '#73c6f0',
          'circle-opacity': 0.22,
          'circle-blur': 0.7,
          'circle-pitch-alignment': 'map'
        }
      },
      'ibss-buildings-3d'
    );
  }

  if (!map.getSource('ibss-landmarks-buildings')) {
    map.addSource('ibss-landmarks-buildings', {
      type: 'geojson',
      data: buildLandmarksBuildingsGeoJson(SECTOR_LANDMARKS)
    });

    map.addLayer(
      {
        id: 'ibss-landmarks-3d',
        type: 'fill-extrusion',
        source: 'ibss-landmarks-buildings',
        paint: {
          'fill-extrusion-color': '#071a3f',
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': 0.98,
          'fill-extrusion-vertical-gradient': false
        }
      },
      firstSymbolLayer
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

export function updateLandmarkRouteLayer(map: MapLibreMap, landmark: MapLandmark | null): void {
  const source = map.getSource(LANDMARK_ROUTE_SOURCE_ID) as GeoJSONSource | undefined;
  if (source) {
    source.setData(buildLandmarkRouteGeoJson(landmark));
  }
}

export function applyMap3dThemePalette(map: MapLibreMap, mode: 'light' | 'dark'): void {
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
    if (id.startsWith('ibss-')) {
      continue;
    }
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

  if (map.getLayer('ibss-landmark-route')) {
    map.setPaintProperty('ibss-landmark-route', 'line-color', palette.routeLine);
  }

  if (map.getLayer('ibss-landmark-route-casing')) {
    map.setPaintProperty('ibss-landmark-route-casing', 'line-color', palette.routeCasing);
  }

  if (map.getLayer('ibss-temple-halo')) {
    map.setPaintProperty('ibss-temple-halo', 'circle-color', palette.haloColor);
    map.setPaintProperty('ibss-temple-halo', 'circle-opacity', palette.haloOpacity);
  }

  if (map.getLayer('ibss-landmarks-halo')) {
    map.setPaintProperty('ibss-landmarks-halo', 'circle-color', mode === 'dark' ? '#73c6f0' : '#071a3f');
    map.setPaintProperty('ibss-landmarks-halo', 'circle-opacity', mode === 'dark' ? 0.24 : 0.14);
  }

  if (map.getLayer('ibss-landmarks-3d')) {
    map.setPaintProperty(
      'ibss-landmarks-3d',
      'fill-extrusion-color',
      getLandmarkBuildingColorExpression(mode)
    );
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
