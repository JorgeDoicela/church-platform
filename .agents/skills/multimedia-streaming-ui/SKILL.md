---
name: multimedia-streaming-ui
description: Estándares de diseño UI/UX para vistas y componentes multimedia (video, sermones, transmisiones en vivo, series, replays, audio, reproductores y galerías fotográficas) siguiendo patrones de plataformas de streaming (Apple TV+, Netflix, Max, YouTube, Spotify) adaptados a la identidad visual de Church Platform. Activar en toda tarea que cree o modifique interfaces con contenido audiovisual o fotográfico en el frontend Angular 21.
---
# Patrones UI/UX para Multimedia y Streaming — Church Platform

Esta skill define los estándares de diseño, composición, interacción y rendimiento para toda interfaz multimedia en **Church Platform** (Angular 21, SCSS nativo, tokens de `diseno-ui`). Complementa a `diseno-ui`: mientras `diseno-ui` fija la paleta, tipografía y tokens base, esta skill rige cómo se presenta y reproduce contenido audiovisual y fotográfico siguiendo los estándares de plataformas de streaming de producción (Apple TV+, Netflix, Max, YouTube, Spotify).

---

## 1. Principios Fundamentales (Cero Tarjetas Genéricas)

1. **El contenido visual es el protagonista:** En catálogos multimedia (sermones, series, transmisiones, galerías), el contenido audiovisual abre la vista. Evitar encabezados textuales redundantes de gran altura encima del hero principal cuando no hay filtros activos.
2. **Cero obstrucción del arte:** Prohibido colocar botones Play grandes u opacos tapando el centro de miniaturas que contienen tipografía, rostros o composición clave. Ubicar la acción de reproducción en los controles del bloque editorial, en esquinas despejadas o como respuesta sutil al hover.
3. **Cero puntos decorativos y cero envoltorios alrededor de palabras o iconos SVG:**
   - Prohibido colocar puntos de color (`dot`) delante de textos, etiquetas o encabezados informativos.
   - Prohibido encerrar palabras informativas (eyebrows, horarios, pasajes, avisos) o iconos SVG decorativos dentro de pills, cápsulas o bordes decorativos. Presentar el texto limpio en tipografía directa y los metadatos en **una sola línea escaneable** separada por espacio o barra/punto tipográfico sutil, sin saturar las esquinas con badges.
4. **Jerarquía cinematográfica en 3 niveles:**
   - **Nivel 1 (Contexto):** Kicker minimalista en mayúsculas espaciadas (`SERMÓN DESTACADO · NOMBRE DE SERIE`).
   - **Nivel 2 (Impacto):** Título principal contundente (`clamp(2rem, 4vw, 3.35rem)`, `font-weight: 800`, `line-height: 1.07`) + línea única de metadatos + sinopsis acotada a 2–3 líneas (`max-width: 54ch`).
   - **Nivel 3 (Acción):** Máximo 2 CTAs diferenciados: acción primaria de reproducción de alto contraste (`#ffffff` con texto `--brand-navy` y hover `--brand-gold`, o `.btn-gold`) + acción secundaria translúcida (`.btn-glass-dark`).
5. **Coherencia con `diseno-ui`:** Consumir exclusivamente los tokens oficiales (`--brand-navy`, `--brand-navy-rgb`, `--brand-sky`, `--brand-gold`, `--brand-white`, `--scrim-rgb`, `--glass-dark-*`, `--radius-*`). Prohibido introducir colores arbitrarios, líneas decorativas doradas o `!important`.

---

## 2. Patrones por Tipo de Interfaz Multimedia

### 2.1 Hero Billboard Full-Bleed (Catálogos de Video, Sermones y Series)
- **Geometría:** Ancho completo del viewport (`width: 100%`) sin marco de tarjeta flotante, arrancando directamente debajo del `<app-top-navbar>`, con altura proporcional `min-height: clamp(500px, 68vh, 680px)` en escritorio.
- **Fondo y Scrim Multicapa:**
  - Imagen a sangre (`object-fit: cover; object-position: center 25%`) con crossfade suave (`opacity` + ligera escala) al cambiar de elemento.
  - Scrim de 3 capas sobre `--brand-navy-rgb`: degradado lateral izquierdo (contraste `>= 10:1` detrás del texto dejando la derecha clara), degradado inferior de anclaje y vignette superior sutil para la transición con el navbar.
- **Rail Selector de Miniaturas (cuando hay 2 a 4 destacados):**
  - Ubicado en la esquina inferior derecha en escritorio (ancho completo debajo de las acciones en tablet/móvil).
  - Miniaturas `16:9` con título truncado a 2 líneas, controles `<` / `>`, borde activo iluminado y barra de progreso inferior en `--brand-gold`.
  - Auto-avance configurable (7–8 s) que **se pausa obligatoriamente** en `mouseenter`, `focusin` y se desactiva bajo `prefers-reduced-motion: reduce`.
- **Comportamiento con Filtros Activos:** Cuando el usuario busca o filtra por serie, predicador, libro o etiqueta, el billboard colapsa a una cabecera compacta para mostrar los resultados inmediatamente sin scroll innecesario.

### 2.2 Grillas y Rieles de Miniaturas (Episodios, Replays, Catálogo)
- **Relaciones de aspecto estrictas (prohibido mezclar en una misma fila):**
  - Video, sermones y transmisiones: `aspect-ratio: 16 / 9`.
  - Portadas de audio, podcasts o álbumes: `aspect-ratio: 1 / 1`.
  - Galerías fotográficas editoriales: `aspect-ratio: 4 / 3` o `3 / 2`.
- **Superposiciones mínimas sobre miniatura:**
  - Evitar puntos decorativos y cápsulas rodeando texto o iconos sobre la imagen. Mostrar únicamente metadatos esenciales de forma limpia (ej. duración discreta o indicador de texto `EN VIVO` cuando la emisión esté activa).
  - Si existe progreso de reproducción guardado, mostrar una barra fina (`3px`) pegada al borde inferior de la miniatura.
- **Interacción Hover sin CLS:** Escala sutil de la imagen (`1.03`–`1.045`) dentro de `overflow: hidden` y elevación suave de sombra; nunca alterar dimensiones externas de la tarjeta.

### 2.3 Vistas de Reproducción (Detalle de Sermón y Transmisión en Vivo)
- **Prioridad *Above the Fold*:** El reproductor `16:9` ocupa el protagonismo inmediato en la parte superior con fondo oscuro (`--brand-navy` / `--surface-sidebar`) para reducir distracción periférica.
- **Controles Contextuales Inmediatos:** Selector de plataforma (YouTube, Facebook, TikTok, Vimeo), marcas de tiempo / capítulos clicables que actualizan `seekSeconds`, botón de compartir y acceso directo a notas de estudio o guía descargable.
- **Seguridad en Embeds:** Validar estrictamente protocolo `https:` y lista blanca de dominios permitidos (`ALLOWED_EMBED_HOSTS`) antes de invocar `DomSanitizer.bypassSecurityTrustResourceUrl`. Prohibido renderizar URLs externas sin validación.

### 2.4 Galerías Fotográficas y Medios Estáticos
- **Encuadre consciente:** Usar `object-fit: cover` con `object-position` adecuado (`center 20%`–`30%` en personas/escenarios para no cortar rostros).
- **Visor / Lightbox:** Fondo oscuro translúcido, navegación completa por teclado (`ArrowLeft`, `ArrowRight`, `Escape`), contador de posición y pie descriptivo limpio sin sobrecargar la fotografía.

### 2.5 Reproducción de Audio (cuando aplique)
- Barra compacta y predecible con portada `1:1`, título, predicador, línea de tiempo accesible (`role="slider"`), saltos de ±15 s y selector de velocidad (`1x`, `1.25x`, `1.5x`, `2x`).

---

## 3. Reglas de Rendimiento, Arquitectura y Accesibilidad

1. **Una sola imagen por elemento en el DOM:** Prohibido duplicar `<img>` (uno para escritorio y otro oculto para móvil). Resolver las variaciones responsivas mediante CSS sobre el mismo nodo.
2. **Prioridad de carga (LCP):**
   - `fetchpriority="high"` únicamente en la imagen activa inicial del Billboard o reproductor principal.
   - `loading="lazy"` y `decoding="async"` en todas las miniaturas secundarias, grillas y rails.
   - Preferir formatos ligeros (`webp`) y proveer siempre un fallback visual (`DEFAULT_SERMON_COVER` o superficie `--brand-navy`) si la URL es nula o falla.
3. **Cero Layout Shift (CLS = 0):** Todos los contenedores multimedia y sus skeletons de carga deben declarar `aspect-ratio` explícito antes de que la imagen o iframe cargue.
4. **Modularización y Presupuesto CSS (`< 4.00 kB`):**
   - Separar subcomponentes Dumb (`input()` / `output()`): por ejemplo, extraer el rail de miniaturas (`SermonBillboardRailComponent`), la barra de capítulos o el selector de plataformas para mantener cada archivo `< 400` líneas y cada hoja de estilos dentro del presupuesto de `4.00 kB` de Angular (`ng build` sin warnings).
5. **Accesibilidad (WCAG AA/AAA):**
   - Contraste mínimo `4.5:1` en todo texto sobre fotografía mediante scrims calibrados.
   - Roles ARIA adecuados en carruseles y selectores (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-label` descriptivos en controles de icono).
   - Imágenes puramente decorativas de fondo con `alt=""` y contenedor `aria-hidden="true"`.
   - Respetar `@media (prefers-reduced-motion: reduce)` desactivando transiciones largas, zooms y auto-avance.

---

## 4. Checklist de Auditoría antes de Entregar una Vista Multimedia

- [ ] La pieza visual principal luce limpia sin botones Play tapando el centro del arte o texto de la miniatura.
- [ ] No hay cabeceras redundantes encima del Hero Billboard cuando no existen filtros activos.
- [ ] No hay puntos decorativos ni cápsulas/marcos rodeando palabras informativas o iconos SVG.
- [ ] Las relaciones de aspecto (`16:9`, `1:1`, `4:3`) son consistentes y tienen skeletons equivalentes (CLS = 0).
- [ ] No se duplican `<img>` en el DOM para móvil/escritorio y se aplica `fetchpriority`/`loading="lazy"` correctamente.
- [ ] Carruseles y auto-avances se pausan en hover/focus y respetan `prefers-reduced-motion`.
- [ ] Los embeds externos pasan por validación de protocolo `https:` y lista blanca de hosts.
- [ ] `npx tsc --noEmit` y `npm run build` terminan sin errores ni advertencias de presupuesto CSS en los componentes creados o modificados.
