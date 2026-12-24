import { describe, expect, it } from 'vitest';
import { SOUTH_QUITO_BOUNDS, TEMPLE_COORDS } from './visit-map-3d.config';
import {
  SECTOR_LANDMARKS,
  buildLandmarkRouteGeoJson,
  buildLandmarksPointsGeoJson
} from './visit-map-3d.landmarks';
import { buildLandmarksBuildingsGeoJson } from './visit-map-3d-buildings.util';

describe('visit-map-3d landmarks', () => {
  it('contiene referencias clave solicitadas dentro de los límites del sur de Quito', () => {
    const ids = SECTOR_LANDMARKS.map((item) => item.id);
    expect(new Set(ids).size).toBe(SECTOR_LANDMARKS.length);
    expect(ids).toContain('gasolinera-mariscal-sucre');
    expect(ids).toContain('reten-policial-guamani');

    const [[minLng, minLat], [maxLng, maxLat]] = SOUTH_QUITO_BOUNDS;
    for (const landmark of SECTOR_LANDMARKS) {
      const [lng, lat] = landmark.coords;
      expect(lng).toBeGreaterThanOrEqual(minLng);
      expect(lng).toBeLessThanOrEqual(maxLng);
      expect(lat).toBeGreaterThanOrEqual(minLat);
      expect(lat).toBeLessThanOrEqual(maxLat);
      expect(landmark.streetHint.trim().length).toBeGreaterThan(0);
      expect(landmark.arrivalTip.trim().length).toBeGreaterThan(0);
    }
  });

  it('construye la ruta GeoJSON desde una referencia hacia el templo y queda vacía sin selección', () => {
    const empty = buildLandmarkRouteGeoJson(null);
    expect(empty.features).toHaveLength(0);

    const gasStation = SECTOR_LANDMARKS.find((item) => item.id === 'gasolinera-mariscal-sucre');
    expect(gasStation).toBeDefined();

    const route = buildLandmarkRouteGeoJson(gasStation!);
    expect(route.features).toHaveLength(1);
    const coords = route.features[0].geometry.coordinates;
    expect(coords[0]).toEqual([gasStation!.coords[0], gasStation!.coords[1]]);
    expect(coords[coords.length - 1]).toEqual(TEMPLE_COORDS);
  });

  it('genera puntos GeoJSON consistentes para todas las referencias', () => {
    const points = buildLandmarksPointsGeoJson(SECTOR_LANDMARKS);
    expect(points.features).toHaveLength(SECTOR_LANDMARKS.length);
  });

  it('construye edificaciones 3D válidas para cada referencia del sector', () => {
    const buildings = buildLandmarksBuildingsGeoJson(SECTOR_LANDMARKS);
    const representedIds = new Set(buildings.features.map((f) => f.properties.landmarkId));

    for (const landmark of SECTOR_LANDMARKS) {
      expect(representedIds.has(landmark.id)).toBe(true);
    }

    for (const feature of buildings.features) {
      expect(feature.properties.height).toBeGreaterThan(feature.properties.base);
      const ring = feature.geometry.coordinates[0];
      expect(ring).toHaveLength(5);
      expect(ring[0]).toEqual(ring[4]);
    }
  });
});
