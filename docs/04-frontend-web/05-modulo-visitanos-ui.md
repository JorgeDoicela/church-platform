# Módulo Visítanos UI (`/visitanos`)

Feature pública independiente con carga diferida (*lazy loading*) ubicada en `frontend/src/app/features/visit/`, dedicada a guiar a los visitantes con horarios, mapa dual 2D/3D, rutas de llegada y preguntas frecuentes.

## 1. Arquitectura y Aislamiento

- **Ruta pública:** `/visitanos` cargada mediante `VISIT_ROUTES` en [app.routes.ts](../../frontend/src/app/app.routes.ts).
- **Reutilización sin acoplamiento entre features:** `VisitMap3dComponent` reside en `frontend/src/app/shared/components/visit-map-3d/` para ser consumido de forma independiente tanto por `features/landing` como por `features/visit`.

## 2. Componentes Implementados

| Componente | Responsabilidad |
| :--- | :--- |
| `VisitPageComponent` | Página contenedora (`Smart`): orquesta navbar, cálculo de próxima reunión, copia al portapapeles y descarga de recordatorios `.ics`. |
| `VisitHeroComponent` | Encabezado fotográfico con CTAs directos a Google Maps, Waze, copia de dirección y tarjeta glass con la próxima reunión calculada dinámicamente. |
| `VisitSchedulesComponent` | Grilla de horarios semanales (Domingos 8:00 AM y 11:00 AM, Miércoles 7:30 PM), resaltando automáticamente la próxima reunión con exportación `.ics`. |
| `VisitMapHubComponent` | Mapa dual con selector Google Maps / Mapa 3D (`@defer (on viewport)`), coordenadas GPS copiables, referencias locales y guía paso a paso filtrable por medio de transporte (`En auto o taxi`, `Transporte público`, `Referencias locales`). |
| `VisitFirstTimeGuideComponent` | Tarjetas orientadoras para primera visita (duración, vestimenta, familias, Biblia) y acordeón accesible de preguntas frecuentes (FAQ). |

## 3. Utilidades y Pruebas

- `visit-schedule.util.ts` (`findNextServiceOccurrence`, `buildServiceCalendarIcs`) validado mediante pruebas unitarias en `visit-schedule.util.spec.ts`.
