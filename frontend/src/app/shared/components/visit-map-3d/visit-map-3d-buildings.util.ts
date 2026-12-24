import type { Feature, FeatureCollection, Polygon } from 'geojson';
import type { DataDrivenPropertyValueSpecification } from 'maplibre-gl';
import { createRotatedRect } from './visit-map-3d.config';
import { MapLandmark } from './visit-map-3d.landmarks';

export type LandmarkBuildingTone =
  | 'plinth'
  | 'wall'
  | 'pillar'
  | 'fuelRoof'
  | 'policeRoof'
  | 'policeBeacon'
  | 'transitRoof'
  | 'healthRoof'
  | 'healthCross'
  | 'schoolRoof'
  | 'commercialRoof'
  | 'industrialRoof';

export interface LandmarkBuildingPartProperties {
  readonly landmarkId: string;
  readonly tone: LandmarkBuildingTone;
  readonly base: number;
  readonly height: number;
}

function makePart(
  landmark: MapLandmark,
  tone: LandmarkBuildingTone,
  halfW: number,
  halfD: number,
  offsetX: number,
  offsetY: number,
  base: number,
  height: number
): Feature<Polygon, LandmarkBuildingPartProperties> {
  const [lng, lat] = landmark.coords;
  return {
    type: 'Feature',
    properties: {
      landmarkId: landmark.id,
      tone,
      base,
      height
    },
    geometry: {
      type: 'Polygon',
      coordinates: [
        createRotatedRect(lng, lat, halfW, halfD, offsetX, offsetY, landmark.orientationDeg)
      ]
    }
  };
}

function buildFuelStation(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 14, 9.5, 0, 0, 0, 0.7),
    // Oficina / minimarket trasero
    makePart(lm, 'wall', 8, 2.8, 0, -5.6, 0.7, 4.8),
    makePart(lm, 'commercialRoof', 8.4, 3.1, 0, -5.6, 4.8, 5.4),
    // Dos islas de surtidores bajo la marquesina
    makePart(lm, 'wall', 2.8, 0.85, -4.4, 1.5, 0.7, 2.3),
    makePart(lm, 'wall', 2.8, 0.85, 4.4, 1.5, 0.7, 2.3),
    // Cuatro pilares estructurales de la marquesina
    makePart(lm, 'pillar', 0.65, 0.65, -7.8, -1.6, 0.7, 6.2),
    makePart(lm, 'pillar', 0.65, 0.65, 7.8, -1.6, 0.7, 6.2),
    makePart(lm, 'pillar', 0.65, 0.65, -7.8, 4.4, 0.7, 6.2),
    makePart(lm, 'pillar', 0.65, 0.65, 7.8, 4.4, 0.7, 6.2),
    // Marquesina elevada característica de gasolinera
    makePart(lm, 'fuelRoof', 11.4, 5.8, 0, 1.4, 6.2, 8.2)
  ];
}

function buildPoliceStation(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 12, 9, 0, 0, 0, 0.9),
    makePart(lm, 'wall', 9.2, 6, 0, 0.4, 0.9, 8.8),
    makePart(lm, 'pillar', 4.6, 2.2, 0, -6.2, 0.9, 4.6),
    makePart(lm, 'policeRoof', 9.8, 6.5, 0, 0.4, 8.8, 10.4),
    // Baliza / torre institucional UPC en cubierta
    makePart(lm, 'policeBeacon', 3.4, 1.9, 0, -1.2, 10.4, 13.0)
  ];
}

function buildTransitStation(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    // Andén elevado longitudinal paralelo a la Av. Maldonado
    makePart(lm, 'plinth', 4.6, 17, 0, 0, 0, 1.4),
    makePart(lm, 'wall', 2.6, 3.6, 0, -11, 1.4, 5.6),
    makePart(lm, 'pillar', 1.1, 1.1, 0, 0, 1.4, 5.6),
    makePart(lm, 'pillar', 1.1, 1.1, 0, 10.5, 1.4, 5.6),
    // Cubierta alargada de estación Ecovía
    makePart(lm, 'transitRoof', 5.4, 16, 0, 0, 5.6, 7.4)
  ];
}

function buildHealthCenter(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 16.5, 11.5, 0, 0, 0, 1.1),
    makePart(lm, 'wall', 13.5, 8.2, 0, 0.6, 1.1, 11.4),
    makePart(lm, 'pillar', 4.8, 2.6, 0, -8.4, 1.1, 5.2),
    makePart(lm, 'healthRoof', 14.2, 8.8, 0, 0.6, 11.4, 12.6),
    // Cruz médica 3D sobre la cubierta del Centro de Salud Tipo C
    makePart(lm, 'healthCross', 4.4, 1.35, 0, 0.6, 12.6, 14.8),
    makePart(lm, 'healthCross', 1.35, 4.4, 0, 0.6, 12.6, 14.8)
  ];
}

function buildSchoolCampus(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 17, 12.5, 0, 0, 0, 0.9),
    // Ala principal
    makePart(lm, 'wall', 14.2, 4.2, 0, 5.2, 0.9, 8.2),
    makePart(lm, 'schoolRoof', 14.8, 4.7, 0, 5.2, 8.2, 9.6),
    // Ala lateral en L formando patio interior
    makePart(lm, 'wall', 4.4, 7.6, -9.8, -2.2, 0.9, 7.2),
    makePart(lm, 'schoolRoof', 4.9, 8.0, -9.8, -2.2, 7.2, 8.5)
  ];
}

function buildIndustrialFacility(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 20, 14, 0, 0, 0, 1.0),
    // Dos naves municipales paralelas
    makePart(lm, 'wall', 7.8, 10.8, -8.8, 0, 1.0, 9.2),
    makePart(lm, 'industrialRoof', 8.2, 11.2, -8.8, 0, 9.2, 10.8),
    makePart(lm, 'wall', 7.8, 10.8, 8.8, 0, 1.0, 9.2),
    makePart(lm, 'industrialRoof', 8.2, 11.2, 8.8, 0, 9.2, 10.8)
  ];
}

function buildCommercialCorner(lm: MapLandmark): Feature<Polygon, LandmarkBuildingPartProperties>[] {
  return [
    makePart(lm, 'plinth', 9.5, 7.5, 0, 0, 0, 0.8),
    makePart(lm, 'wall', 7.4, 5.4, 0, 0.4, 0.8, 7.4),
    makePart(lm, 'commercialRoof', 7.9, 5.9, 0, 0.4, 7.4, 8.8),
    // Toldo frontal comercial
    makePart(lm, 'fuelRoof', 6.8, 1.8, 0, -5.6, 3.4, 4.5)
  ];
}

export function buildLandmarksBuildingsGeoJson(
  landmarks: readonly MapLandmark[]
): FeatureCollection<Polygon, LandmarkBuildingPartProperties> {
  const features: Feature<Polygon, LandmarkBuildingPartProperties>[] = [];

  for (const landmark of landmarks) {
    switch (landmark.buildingKind) {
      case 'fuel':
        features.push(...buildFuelStation(landmark));
        break;
      case 'police':
        features.push(...buildPoliceStation(landmark));
        break;
      case 'transit':
        features.push(...buildTransitStation(landmark));
        break;
      case 'health':
        features.push(...buildHealthCenter(landmark));
        break;
      case 'school':
        features.push(...buildSchoolCampus(landmark));
        break;
      case 'industrial':
        features.push(...buildIndustrialFacility(landmark));
        break;
      case 'commercial':
        features.push(...buildCommercialCorner(landmark));
        break;
    }
  }

  return { type: 'FeatureCollection', features };
}

export function getLandmarkBuildingColorExpression(
  mode: 'light' | 'dark'
): DataDrivenPropertyValueSpecification<string> {
  if (mode === 'dark') {
    return [
      'match',
      ['get', 'tone'],
      'plinth', '#1e2f4f',
      'wall', '#2b416a',
      'pillar', '#3b578a',
      'fuelRoof', '#d9b158',
      'policeRoof', '#1f4e8c',
      'policeBeacon', '#73c6f0',
      'transitRoof', '#5bb8e8',
      'healthRoof', '#dce7f7',
      'healthCross', '#e06c75',
      'schoolRoof', '#c79a52',
      'commercialRoof', '#b88f4c',
      'industrialRoof', '#4b658f',
      '#73c6f0'
    ];
  }

  return [
    'match',
    ['get', 'tone'],
    'plinth', '#d5dce8',
    'wall', '#f2f5fa',
    'pillar', '#cbd6e6',
    'fuelRoof', '#d99838',
    'policeRoof', '#071a3f',
    'policeBeacon', '#73c6f0',
    'transitRoof', '#1f6fa8',
    'healthRoof', '#ffffff',
    'healthCross', '#c83e4d',
    'schoolRoof', '#355687',
    'commercialRoof', '#b57b3c',
    'industrialRoof', '#5b6f8c',
    '#071a3f'
  ];
}
