# Módulo Visítanos UI (`/visitanos`)

Feature pública independiente con carga diferida (*lazy loading*) ubicada en [frontend/src/app/features/visit](../../frontend/src/app/features/visit), dedicada a guiar a los visitantes con horarios, mapa dual 2D/3D, rutas de llegada, guía de primera visita y preguntas frecuentes.

## 1. Arquitectura y Aislamiento

- **Ruta pública:** `/visitanos` cargada mediante `VISIT_ROUTES` ([visit.routes.ts](../../frontend/src/app/features/visit/visit.routes.ts)) registrada en [app.routes.ts](../../frontend/src/app/app.routes.ts).
- **Reutilización sin acoplamiento entre features:** [VisitMap3dComponent](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.component.ts) y [visit-map-3d.config.ts](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.config.ts) residen en `frontend/src/app/shared/components/visit-map-3d/` para ser consumidos de forma independiente tanto por `features/landing` como por `features/visit`.

## 2. Componentes y Archivos Implementados

| Componente / Archivo | Responsabilidad |
| :--- | :--- |
| [visit.page.ts](../../frontend/src/app/features/visit/pages/visit.page.ts) | Página contenedora (`Smart`): orquesta `TopNavbarComponent`, cálculo de próxima reunión, copia al portapapeles y descarga de recordatorios `.ics`. |
| [visit-hero.component.ts](../../frontend/src/app/features/visit/components/visit-hero.component.ts) | Encabezado fotográfico con CTAs directos a Google Maps, Waze, copia de dirección y tarjeta glass con la próxima reunión calculada dinámicamente. |
| [visit-schedules.component.ts](../../frontend/src/app/features/visit/components/visit-schedules.component.ts) | Grilla de horarios semanales (Domingos 8:00 AM y 11:00 AM, Miércoles 7:30 PM), resaltando automáticamente la próxima reunión con exportación `.ics`. |
| [visit-map-hub.component.ts](../../frontend/src/app/features/visit/components/visit-map-hub.component.ts) | Mapa dual con selector Google Maps / Mapa 3D (`@defer (on viewport)`), coordenadas GPS copiables, referencias locales y guía paso a paso filtrable por medio de transporte (`En auto o taxi`, `Transporte público`, `Referencias locales`). |
| [visit-first-time-guide.component.ts](../../frontend/src/app/features/visit/components/visit-first-time-guide.component.ts) | Tarjetas orientadoras para primera visita (duración, vestimenta, familias, Biblia). |
| [visit-faq.component.ts](../../frontend/src/app/features/visit/components/visit-faq.component.ts) | Acordeón accesible de preguntas frecuentes (FAQ) para nuevos visitantes. |
| [visit.content.ts](../../frontend/src/app/features/visit/data/visit.content.ts) y [visit.models.ts](../../frontend/src/app/features/visit/models/visit.models.ts) | Contenido estructurado e interfaces TypeScript estrictas de horarios, rutas y preguntas frecuentes. |

## 3. Utilidades y Pruebas

- [visit-schedule.util.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.ts) (`findNextServiceOccurrence`, `buildServiceCalendarIcs`) validado mediante pruebas unitarias Vitest en [visit-schedule.util.spec.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.spec.ts).
