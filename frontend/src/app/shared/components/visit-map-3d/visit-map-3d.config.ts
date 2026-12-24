import type { Feature, FeatureCollection, Polygon } from 'geojson';

export const TEMPLE_COORDS: [number, number] = [-78.5592133, -0.3262868];

export const SOUTH_QUITO_BOUNDS: [[number, number], [number, number]] = [
  [-78.635, -0.395],
  [-78.485, -0.245]
];

export const INITIAL_MAP_CAMERA = {
  center: TEMPLE_COORDS,
  zoom: 15.9,
  pitch: 56,
  bearing: -18
} as const;

export const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
export const OVERTURE_BUILDINGS_HTTP_URL =
  'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-11-18.0/buildings.pmtiles';
export const OVERTURE_BUILDINGS_PMTILES_URL = `pmtiles://${OVERTURE_BUILDINGS_HTTP_URL}`;

export const NOISY_MAP_LAYERS: readonly string[] = [
  'highway-shield-non-us',
  'highway-shield-us-interstate',
  'road_shield_us',
  'poi_r20',
  'poi_r7',
  'poi_r1',
  'poi_transit'
];

export interface TemplePartProperties {
  readonly part: 'plinth' | 'body' | 'portico' | 'roof';
  readonly base: number;
  readonly height: number;
}

export interface MapThemePalette {
  readonly background: string;
  readonly park: string;
  readonly water: string;
  readonly majorRoad: string;
  readonly minorRoad: string;
  readonly building: string;
  readonly label: string;
  readonly labelHalo: string;
  readonly lightColor: string;
  readonly lightIntensity: number;
  readonly haloColor: string;
  readonly haloOpacity: number;
  readonly templePlinth: string;
  readonly templeBody: string;
  readonly templePortico: string;
  readonly templeRoof: string;
  readonly routeLine: string;
  readonly routeCasing: string;
}

export function getMapThemePalette(mode: 'light' | 'dark'): MapThemePalette {
  if (mode === 'dark') {
    return {
      background: '#0b1220',
      park: '#15342b',
      water: '#10243d',
      majorRoad: '#2a3d61',
      minorRoad: '#1b2944',
      building: '#1b2a47',
      label: '#dce7f7',
      labelHalo: '#0b1220',
      lightColor: '#c6e2ff',
      lightIntensity: 0.34,
      haloColor: '#73c6f0',
      haloOpacity: 0.28,
      templePlinth: '#233557',
      templeBody: '#2f4978',
      templePortico: '#3a598f',
      templeRoof: '#73c6f0',
      routeLine: '#73c6f0',
      routeCasing: '#071a3f'
    };
  }

  return {
    background: '#fcf7f3',
    park: '#a8e2a4',
    water: '#cfe5f5',
    majorRoad: '#b7c3d8',
    minorRoad: '#d2dbe9',
    building: '#f6e5da',
    label: '#2d3b52',
    labelHalo: '#fcf7f3',
    lightColor: '#fff8f2',
    lightIntensity: 0.24,
    haloColor: '#d9b158',
    haloOpacity: 0.22,
    templePlinth: '#ded4c6',
    templeBody: '#f7f1e8',
    templePortico: '#ebe3d6',
    templeRoof: '#d9b158',
    routeLine: '#071a3f',
    routeCasing: '#d9b158'
  };
}

export function createRotatedRect(
  centerLng: number,
  centerLat: number,
  halfWidthM: number,
  halfDepthM: number,
  offsetXM: number,
  offsetYM: number,
  angleDeg: number
): [number, number][] {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const metersPerDegLat = 111_320;
  const metersPerDegLng = 111_320 * Math.cos((centerLat * Math.PI) / 180);

  const corners: [number, number][] = [
    [offsetXM - halfWidthM, offsetYM - halfDepthM],
    [offsetXM + halfWidthM, offsetYM - halfDepthM],
    [offsetXM + halfWidthM, offsetYM + halfDepthM],
    [offsetXM - halfWidthM, offsetYM + halfDepthM],
    [offsetXM - halfWidthM, offsetYM - halfDepthM]
  ];

  return corners.map(([x, y]) => {
    const rx = x * cos - y * sin;
    const ry = x * sin + y * cos;
    return [centerLng + rx / metersPerDegLng, centerLat + ry / metersPerDegLat];
  });
}

export function buildTempleGeoJson(): FeatureCollection<Polygon, TemplePartProperties> {
  const [lng, lat] = TEMPLE_COORDS;
  const streetAngle = -14;

  const parts: Feature<Polygon, TemplePartProperties>[] = [
    {
      type: 'Feature',
      properties: { part: 'plinth', base: 0, height: 1.6 },
      geometry: {
        type: 'Polygon',
        coordinates: [createRotatedRect(lng, lat, 22, 16, 0, 0, streetAngle)]
      }
    },
    {
      type: 'Feature',
      properties: { part: 'body', base: 1.6, height: 12.2 },
      geometry: {
        type: 'Polygon',
        coordinates: [createRotatedRect(lng, lat, 18, 12.5, 0, 0.8, streetAngle)]
      }
    },
    {
      type: 'Feature',
      properties: { part: 'roof', base: 12.2, height: 13.8 },
      geometry: {
        type: 'Polygon',
        coordinates: [createRotatedRect(lng, lat, 19.2, 13.5, 0, 0.8, streetAngle)]
      }
    },
    {
      type: 'Feature',
      properties: { part: 'portico', base: 1.6, height: 6.2 },
      geometry: {
        type: 'Polygon',
        coordinates: [createRotatedRect(lng, lat, 7.5, 4, 0, -13, streetAngle)]
      }
    }
  ];

  return { type: 'FeatureCollection', features: parts };
}
