import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import { TEMPLE_COORDS } from './visit-map-3d.config';

export type MapLandmarkCategory = 'fuel' | 'police' | 'transit' | 'health' | 'school' | 'landmark';
export type LandmarkBuildingKind = 'fuel' | 'police' | 'transit' | 'health' | 'school' | 'industrial' | 'commercial';

export interface MapLandmark {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly category: MapLandmarkCategory;
  readonly categoryLabel: string;
  readonly buildingKind: LandmarkBuildingKind;
  readonly orientationDeg: number;
  readonly markerOffsetY: number;
  readonly coords: readonly [number, number];
  readonly distanceLabel: string;
  readonly streetHint: string;
  readonly arrivalTip: string;
  /** Waypoints intermedios [lng, lat] para trazar una guía alineada a las vías principales hacia el templo. */
  readonly routeWaypoints?: readonly (readonly [number, number])[];
  readonly featured: boolean;
}

/**
 * Referencias reales verificadas con OpenStreetMap / Nominatim del sector Guamaní - Cornejo (Quito, Ecuador)
 * alrededor del Templo Principal (-0.3262868, -78.5592133).
 */
export const SECTOR_LANDMARKS: readonly MapLandmark[] = [
  {
    id: 'gasolinera-mariscal-sucre',
    name: 'Gasolinera Petroecuador',
    shortName: 'Gasolinera Petroecuador',
    category: 'fuel',
    categoryLabel: 'Gasolinera',
    buildingKind: 'fuel',
    orientationDeg: 11,
    markerOffsetY: -20,
    coords: [-78.5561, -0.326716],
    distanceLabel: '350 m · 1 min en auto',
    streetHint: 'Av. Mariscal Sucre y Leopoldo Chávez',
    arrivalTip:
      'Referencia principal sobre la Av. Mariscal Sucre. Desde la gasolinera ingresa hacia el oeste por la calle Leopoldo Chávez hasta la esquina con Francisco Campos.',
    routeWaypoints: [
      [-78.5561, -0.326716],
      [-78.55625, -0.32615],
      [-78.5588, -0.32655],
      TEMPLE_COORDS
    ],
    featured: true
  },
  {
    id: 'reten-policial-guamani',
    name: 'Retén Policial de Guamaní (UPC)',
    shortName: 'Retén de Guamaní',
    category: 'police',
    categoryLabel: 'Retén policial',
    buildingKind: 'police',
    orientationDeg: -14,
    markerOffsetY: -26,
    coords: [-78.554946, -0.331862],
    distanceLabel: '780 m · 3 min en auto',
    streetHint: 'Av. Mariscal Sucre · Sector Plazoleta de Guamaní',
    arrivalTip:
      'Punto policial conocido en Guamaní. Sube hacia el norte por la Av. Mariscal Sucre hasta la Gasolinera Petroecuador y gira a la izquierda en Leopoldo Chávez.',
    routeWaypoints: [
      [-78.554946, -0.331862],
      [-78.5556, -0.3291],
      [-78.5561, -0.326716],
      [-78.5588, -0.32655],
      TEMPLE_COORDS
    ],
    featured: true
  },
  {
    id: 'escuela-maria-isabel-ruilova',
    name: 'Escuela María Isabel Ruilova',
    shortName: 'Esc. M. Isabel Ruilova',
    category: 'school',
    categoryLabel: 'Educación',
    buildingKind: 'school',
    orientationDeg: -18,
    markerOffsetY: -22,
    coords: [-78.562262, -0.324191],
    distanceLabel: '410 m · 2 min en auto',
    streetHint: 'Sector Guamaní · Al noroeste de Cornejo',
    arrivalTip:
      'A pocas cuadras del templo si bajas desde la zona alta de Guamaní o El Paraíso. Continúa hacia el sureste hasta la calle Francisco Campos.',
    routeWaypoints: [
      [-78.562262, -0.324191],
      [-78.5605, -0.3256],
      TEMPLE_COORDS
    ],
    featured: true
  },
  {
    id: 'palacio-del-bolon',
    name: 'El Palacio del Bolón',
    shortName: 'El Palacio del Bolón',
    category: 'landmark',
    categoryLabel: 'Referencia comercial',
    buildingKind: 'commercial',
    orientationDeg: -14,
    markerOffsetY: -20,
    coords: [-78.55548, -0.32334],
    distanceLabel: '520 m · 2 min en auto',
    streetHint: 'Av. Mariscal Sucre y Cnel. Pedro Concha',
    arrivalTip:
      'Esquina comercial conocida sobre la Av. Mariscal Sucre. Baja hacia el sur hasta Leopoldo Chávez (Gasolinera Petroecuador) y gira a la derecha hacia el templo.',
    routeWaypoints: [
      [-78.55548, -0.32334],
      [-78.5561, -0.326716],
      [-78.5588, -0.32655],
      TEMPLE_COORDS
    ],
    featured: false
  },
  {
    id: 'ecovia-caupicho',
    name: 'Parada Ecovía Caupicho',
    shortName: 'Ecovía Caupicho',
    category: 'transit',
    categoryLabel: 'Transporte público',
    buildingKind: 'transit',
    orientationDeg: -8,
    markerOffsetY: -20,
    coords: [-78.550333, -0.32603],
    distanceLabel: '990 m · 4 min en auto',
    streetHint: 'Av. Pedro Vicente Maldonado · Corredor Ecovía Sur',
    arrivalTip:
      'Parada del corredor Ecovía Sur (San José de Guamaní - Caupicho). Cruza hacia el oeste buscando la Av. Mariscal Sucre e ingresa por Leopoldo Chávez.',
    routeWaypoints: [
      [-78.550333, -0.32603],
      [-78.5535, -0.3264],
      [-78.5561, -0.326716],
      [-78.5588, -0.32655],
      TEMPLE_COORDS
    ],
    featured: true
  },
  {
    id: 'centro-salud-guamani',
    name: 'Centro de Salud Guamaní Tipo C',
    shortName: 'Centro de Salud Tipo C',
    category: 'health',
    categoryLabel: 'Salud',
    buildingKind: 'health',
    orientationDeg: -8,
    markerOffsetY: -28,
    coords: [-78.549384, -0.324212],
    distanceLabel: '1.1 km · 4 min en auto',
    streetHint: 'Sector Nueva Aurora II · Este de Av. Maldonado',
    arrivalTip:
      'Referencia pública de atención 24 horas al este de la Av. Maldonado. Cruza hacia el oeste por el ingreso de Guamaní hasta la Av. Mariscal Sucre y Leopoldo Chávez.',
    routeWaypoints: [
      [-78.549384, -0.324212],
      [-78.550333, -0.32603],
      [-78.5561, -0.326716],
      TEMPLE_COORDS
    ],
    featured: false
  },
  {
    id: 'camal-metropolitano',
    name: 'Camal Metropolitano del Sur',
    shortName: 'Camal Metropolitano',
    category: 'landmark',
    categoryLabel: 'Referencia sectorial',
    buildingKind: 'industrial',
    orientationDeg: -22,
    markerOffsetY: -24,
    coords: [-78.565064, -0.320202],
    distanceLabel: '940 m · 4 min en auto',
    streetHint: 'Sector Edesa / La Ecuatoriana · Norte de Guamaní',
    arrivalTip:
      'Hito conocido al norte del sector. Desciende hacia el sur en dirección a Guamaní - Cornejo hasta conectar con Leopoldo Chávez y Francisco Campos.',
    routeWaypoints: [
      [-78.565064, -0.320202],
      [-78.5618, -0.3235],
      [-78.5596, -0.3251],
      TEMPLE_COORDS
    ],
    featured: false
  },
  {
    id: 'ecovia-santo-tomas',
    name: 'Parada Ecovía Santo Tomás · Teojama',
    shortName: 'Ecovía Santo Tomás',
    category: 'transit',
    categoryLabel: 'Transporte público',
    buildingKind: 'transit',
    orientationDeg: -8,
    markerOffsetY: -20,
    coords: [-78.550455, -0.332055],
    distanceLabel: '1.1 km · 4 min en auto',
    streetHint: 'Av. Pedro Vicente Maldonado y S55A · Diagonal a Teojama',
    arrivalTip:
      'Ubicada diagonal a Teojama Comercial en el corredor sur. Sube hacia el noroeste conectando con el Retén de Guamaní y la Av. Mariscal Sucre.',
    routeWaypoints: [
      [-78.550455, -0.332055],
      [-78.554946, -0.331862],
      [-78.5561, -0.326716],
      TEMPLE_COORDS
    ],
    featured: false
  }
];

export function buildLandmarkRouteGeoJson(
  landmark: MapLandmark | null
): FeatureCollection<LineString> {
  if (!landmark) {
    return { type: 'FeatureCollection', features: [] };
  }

  const coordinates: [number, number][] = landmark.routeWaypoints
    ? landmark.routeWaypoints.map(([lng, lat]) => [lng, lat])
    : [
        [landmark.coords[0], landmark.coords[1]],
        [TEMPLE_COORDS[0], TEMPLE_COORDS[1]]
      ];

  const feature: Feature<LineString> = {
    type: 'Feature',
    properties: { landmarkId: landmark.id },
    geometry: {
      type: 'LineString',
      coordinates
    }
  };

  return { type: 'FeatureCollection', features: [feature] };
}

export function buildLandmarksPointsGeoJson(
  landmarks: readonly MapLandmark[]
): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: landmarks.map((landmark) => ({
      type: 'Feature',
      properties: {
        id: landmark.id,
        category: landmark.category
      },
      geometry: {
        type: 'Point',
        coordinates: [landmark.coords[0], landmark.coords[1]]
      }
    }))
  };
}
