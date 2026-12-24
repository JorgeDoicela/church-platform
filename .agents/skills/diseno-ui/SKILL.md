---
name: diseno-ui
description: Estándares de diseño UI/UX, identidad visual institucional (#071a3f, #73c6f0, #d9b158, #ffffff) con estética editorial limpia, botones pill, tarjetas blancas, accesibilidad WCAG AA y patrones de componentes para el frontend Angular 21 de Church Platform. Activar en toda tarea que cree o modifique interfaces, estilos, vistas de ministerios o componentes en shared/ y features/.
---
# Sistema de Diseño UI/UX — Church Platform

Esta skill define la identidad visual, los tokens CSS y los patrones de interfaz de **Church Platform** (Angular 21, SCSS nativo sin frameworks CSS externos). Combina una **estética editorial luminosa, orgánica y amigable** (espacio en blanco generoso, botones e iconos circulares/pill, badges pill suaves y tarjetas con esquinas ampliamente redondeadas y sombra difusa) con la **paleta oficial de la iglesia**.

---

## 1. Paleta Oficial del Sistema

Toda la plataforma utiliza exactamente estos cuatro colores base y sus derivaciones neutras para fondos, bordes y contraste:

| Rol | Código HEX | HSL | Uso principal | Regla de contraste (WCAG AA) |
| :--- | :--- | :--- | :--- | :--- |
| **Primario (Azul Marino)** | `#071a3f` | `hsl(220, 80%, 14%)` | Botones primarios pill, títulos de sección, sidebar, banners, bordes outline y texto sobre celeste/dorado | Contraste `16.7:1` sobre `#ffffff`. |
| **Secundario (Celeste)** | `#73c6f0` | `hsl(200, 81%, 70%)` | Acento activo en sidebar/modo oscuro, barras de progreso, indicadores informativos y badges suaves | Contraste `8.8:1` sobre `#071a3f`. Prohibido como texto pequeño sobre `#ffffff`; usar con texto `#071a3f` o sobre fondos oscuros. |
| **Acento Cálido (Dorado)** | `#d9b158` | `hsl(41, 63%, 60%)` | Badges destacados, llamadas a la acción especiales, énfasis de estado/prioridad y detalles institucionales | Contraste `8.4:1` sobre `#071a3f`. Prohibido como texto pequeño sobre `#ffffff`; usar con texto `#071a3f` o sobre fondos oscuros. |
| **Base (Blanco Puro)** | `#ffffff` | `hsl(0, 0%, 100%)` | Tarjetas, barra superior, formularios, modales y texto sobre `#071a3f` | Superficie principal de lectura. |

---

## 2. Principios de Identidad Visual

1. **Estética Luminosa y Editorial:** Predominio de blanco puro (`#ffffff`) sobre un lienzo azul-gris muy suave (`#f4f7fb`), generando descanso visual y jerarquía inmediata.
2. **Geometría Amigable, Suave y Orgánica (Prohibido el aspecto "caja cuadrada"):**
   - **Botones interactivos (`.btn*`):** Siempre formato **pill** (`border-radius: var(--radius-pill)`), con padding horizontal generoso (`0.55rem 1.4rem`) exclusivamente para acciones clicables reales.
   - **Tarjetas estándar (`.card`):** Esquinas generosamente redondeadas (`var(--radius-lg)` = `20px`), fondo `#ffffff`, borde muy sutil y sombra difusa suave.
   - **Tarjetas destacadas, fotográficas y contenedores inmersivos:** Esquinas amplias (`var(--radius-xl)` = `28px`) para bloques de alto impacto visual (tarjetas fotográficas, prédica destacada, panel de mapa, tarjeta de acceso).
   - **Controles e ítems internos (`.input`, `.list-row`, navegación móvil/sidebar, alertas):** Esquinas suaves (`var(--radius-md)` = `14px`).
   - **Armonía concéntrica:** Todo elemento anidado dentro de una tarjeta redondeada debe usar un radio menor o `var(--radius-pill)` para mantener continuidad visual.
3. **Cero Emojis en la Interfaz:** No utilizar emojis como iconos de navegación, botones, estados o encabezados. Emplear texto claro o iconos SVG limpios de trazo uniforme (`stroke-width: 1.5`) sin envoltorios decorativos.
4. **Jerarquía en Menos de 3 Segundos:** Combinar títulos en `#071a3f` con subtítulos en mayúsculas espaciadas (*eyebrows*) limpios y párrafos con interlineado generoso (`1.6`).
5. **Cero Líneas Decorativas de Acento:** Queda estrictamente prohibido añadir bordes o franjas decorativas de color llamativo (como `border-top`, `border-bottom` o `border-left` en dorado `--brand-gold` u otros colores de acento) para separar secciones, footers, banners o tarjetas. Las transiciones entre secciones se resuelven mediante contraste limpio de superficies (`--surface-card`, `--surface-canvas`, `--brand-navy`) y espaciado generoso.
6. **Prohibido Puntos Decorativos y Envoltorios/Cápsulas alrededor de Palabras o Iconos SVG:**
   - **Cero puntos decorativos (`dot`):** Queda estrictamente prohibido colocar círculos o puntos de color (`6px`–`10px`) delante de palabras, etiquetas, eyebrows o avisos informativos (ej. `● PRÓXIMA REUNIÓN...`).
   - **Cero cápsulas o marcos rodeando palabras informativas:** Queda estrictamente prohibido encerrar subtítulos, eyebrows, avisos, horarios, pasajes o texto no interactivo dentro de pills, bordes o cajas glass decorativas. Presentar ese texto limpio en tipografía directa (`.eyebrow` / kicker en mayúsculas con contraste adecuado).
   - **Cero cápsulas o marcos rodeando iconos SVG:** Queda estrictamente prohibido envolver iconos SVG decorativos o informativos dentro de círculos, cuadrados redondeados o cápsulas con borde/fondo (como `.glass-icon` o cajas de icono). Los iconos SVG se renderizan limpios y directos, respetando únicamente su tamaño y color del sistema. El formato pill con fondo o borde se reserva exclusivamente para **botones interactivos reales** (`.btn*`).

---

## 3. Arquitectura de Estilos Globales y Design Tokens (`frontend/src/styles/`)

Todos los estilos compartidos viven centralizados y sincronizados en parciales SCSS dentro de `frontend/src/styles/` importados por `frontend/src/styles.scss`:

| Archivo | Responsabilidad |
| :--- | :--- |
| `_fonts.scss` | Carga local de `Montserrat Variable`, `Inter Variable` y `@font-face` de `Shelley Script` |
| `_tokens.scss` | **Única fuente de verdad** para colores de marca, superficies claro/oscuro, tipografía, espaciados, radios y sombras |
| `_base.scss` | Reset, tipografía base (`h1`–`h6`, `.eyebrow`, `.text-muted`, `.mono`, `.font-heading`, `.font-script`) y `:focus-visible` |
| `_components.scss` | Clases globales sincronizadas: `.card`, `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-gold`, `.btn-outline-light`, `.btn-sm`, `.form-stack`, `.field`, `.input`, `.checkbox-row`, `.tabs`/`.tab`, `.progress-track`/`.progress-fill`, `.alert-error`, `.empty-state-box`, `.list-row`, `.surface-glass`, `.surface-glass-dark`, `.surface-glass-card` |
| `_layout.scss` | Primitivas globales responsivas: `.stack-sm`, `.stack`, `.stack-lg`, `.grid-2`, `.grid-3`, `.grid-4` y layout público reutilizable (`.public-section`, `.public-section-white`, `.public-section-tinted`, `.public-container`, `.public-container-wide`, `.public-section-header`, `.public-eyebrow`, `.public-heading`, `.public-subtitle`) |

> Los componentes solo declaran estilos locales cuando necesitan un layout único de esa vista; prohibido duplicar estilos de botones, cards, inputs, badges, tabs o grillas dentro de componentes.

Queda prohibido usar colores arbitrarios o `!important` dentro de componentes. Todo estilo debe consumir los tokens oficiales:

| Categoría | Token CSS | Valor Modo Claro | Uso |
| :--- | :--- | :--- | :--- |
| Marca base | `--brand-navy`, `--brand-sky`, `--brand-gold`, `--brand-white` | `#071a3f`, `#73c6f0`, `#d9b158`, `#ffffff` | Colores canónicos de identidad |
| Lienzo global | `--surface-canvas` | `#f4f7fb` | Fondo de páginas y bandas alternas |
| Superficie tarjeta | `--surface-card` | `#ffffff` | Tarjetas, formularios, modales, topbar |
| Superficie elevada | `--surface-elevated` | `#eaf0f8` | Hover suave de filas, tracks de progreso |
| Navegación lateral | `--surface-sidebar` | `#071a3f` | Sidebar y banners institucionales |
| Bordes | `--border-subtle` / `--border-strong` | `#dce4ef` / `#bcc9dc` | Separadores, inputs, divisiones |
| Texto principal | `--text-primary` | `#071a3f` | Títulos, etiquetas, texto principal |
| Texto secundario | `--text-secondary` | `#4a5970` | Párrafos descriptivos, metadatos, fechas |
| Acento primario | `--accent-primary` / `--accent-primary-hover` | `#071a3f` / `#0d295e` | Botón primario pill, títulos de sección, foco |
| Acento celeste | `--accent-sky` / `--accent-soft` | `#73c6f0` / `#e8f6fd` | Enlaces en oscuro, estados activos, relleno suave |
| Acento dorado | `--accent-gold` / `--accent-gold-soft` | `#d9b158` / `#fbf4e4` | Destacados, badges cálidos, alertas de énfasis |
| Tipografía | `--font-heading`, `--font-sans`, `--font-script`, `--font-mono` | `'Montserrat Variable'`, `'Inter Variable'`, `'Shelley Script'`, `monospace` | Encabezados/botones, cuerpo/formularios, acentos ceremoniales y datos técnicos |
| Radios | `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-pill` | `8px`, `14px`, `20px`, `28px`, `9999px` | Elementos compactos, inputs/filas, tarjetas, contenedores destacados y botones/badges/iconos circulares |
| Sombras | `--shadow-sm`, `--shadow-md` | Difusas en base `#071a3f` (6%-10% opacidad) | Elevación sutil de tarjetas y paneles |
| Glassmorphism | `--glass-bg`, `--glass-bg-hover`, `--glass-border`, `--glass-blur`, `--glass-surface-bg`, `--glass-surface-blur` | `rgba(255,255,255,0.14)`, `blur(8px)` / `color-mix(--surface-card, 92%)`, `blur(12px)` | Superficies translúcidas sobre fotografías, banners oscuros y paneles flotantes |
| Layout público | `--public-container-max`, `--public-container-wide`, `--public-section-y`, `--public-section-x` | `1580px`, `1720px`, `clamp(3.5rem, 6vw, 5.5rem)`, `clamp(1.25rem, 2.5vw, 2.5rem)` | Contenedores y espaciado horizontal/vertical compartidos por todas las páginas públicas |

### Modo Oscuro (`[data-theme='dark']`)
Se construye sobre `#071a3f` y un fondo más profundo (`#041029`), usando `#73c6f0` como acento interactivo principal, `#d9b158` como acento cálido destacado y `#ffffff` para texto principal.

---

## 4. Patrones de Componentes Visuales

### 4.1 Botones (Siempre formato Pill)
- **Primario (`.btn-primary`):** Fondo `#071a3f`, texto `#ffffff`, `border-radius: var(--radius-pill)`, hover `#0d295e`. En modo oscuro: fondo `#73c6f0`, texto `#071a3f`.
- **Secundario Outline (`.btn-secondary`):** Uso exclusivo sobre fondos claros (`#ffffff` / `#f4f7fb`). Fondo transparente, borde `1px solid var(--accent-primary)`, texto `var(--accent-primary)`, `border-radius: var(--radius-pill)`, hover `var(--accent-soft)`. **Prohibido usar `.btn-secondary` sobre fondos oscuros (`#071a3f`) o fotografías.**
- **Destacado Dorado (`.btn-gold`):** Fondo `#d9b158`, texto `#071a3f`, `border-radius: var(--radius-pill)` para acciones especiales o destacadas.
- **Sobre fondos oscuros o imágenes (`.btn-outline-light`):** Obligatorio en el sidebar (`--surface-sidebar`), banners `#071a3f` o portadas fotográficas. Borde `1px solid rgba(255, 255, 255, 0.72)`, texto `#ffffff` y hover `rgba(255, 255, 255, 0.14)`. Enlaces activos sobre fondo `#071a3f` utilizan `--brand-sky` (`#73c6f0`).

### 4.2 Encabezados, Tipografía y Tarjetas
- **Montserrat (`--font-heading`):** Obligatoria en `h1`–`h6`, títulos de sección, navegación, botones pill y eyebrows en mayúsculas.
- **Inter (`--font-sans`):** Obligatoria en cuerpo de texto, párrafos, formularios, tablas, descripciones y metadatos.
- **Shelley Script (`--font-script` / `.font-script`):** Uso estrictamente puntual para citas bíblicas, frases destacadas, invitaciones o acentos ceremoniales. Prohibido en botones, etiquetas de formulario, tablas o párrafos extensos.
- **Título de sección principal:** Color `--accent-primary` (`#071a3f` en claro, `#73c6f0` en oscuro), `font-size: 1.65rem`, `font-weight: 700`, `letter-spacing: -0.02em`.
- **Eyebrow / Subtítulo:** Mayúsculas, `font-size: 0.75rem`, `font-weight: 700`, `letter-spacing: 0.08em`.
- **Tarjeta Destacada (Split 2 columnas):** Radio amplio (`--radius-xl`), columna izquierda con badge pill (`#071a3f` texto `#ffffff` o `#d9b158` texto `#071a3f`) + fecha + título + resumen + botones pill; columna derecha con media 16:9, botón Play circular y sombra `--shadow-md`.
- **Grilla de Tarjetas (3 columnas):** Radio generoso (`--radius-lg`), imagen superior 16:9, cuerpo limpio, divisor inferior sutil y pie con metadatos + acción textual (`Ver detalle →`).
- **Componentes obligatorios en `shared/components/`:** `<app-top-navbar>`, `<app-page-header>`, `<app-scroll-area>`, `<app-status-badge>`, `<app-empty-state>`, `<app-error-banner>`, `<app-loader>`.
  - `<app-loader>` (barras armónicas pill): soporta `mode` (`'inline' | 'block' | 'container' | 'fullscreen'`), `size` (`'xs' | 'sm' | 'md' | 'lg'`), `tone` (`'brand' | 'primary' | 'light' | 'inherit'`), `label`, `sublabel`, `backdrop` y `card`. Usar `size="xs" tone="inherit"` dentro de botones, `mode="block"` en secciones, `mode="container"` sobre tarjetas/tablas con `position: relative`, y `mode="fullscreen" size="lg"` para cargas globales.

### 4.3 Superficies Glass (Glassmorphism)
- **Superficie glass sobre foto o fondo oscuro (`.surface-glass` / `.surface-glass-dark`):** Usa `--glass-bg`, `--glass-border` y `backdrop-filter: blur(var(--glass-blur))` con texto/iconos en `#ffffff`. Uso permitido únicamente en **controles interactivos reales** (botones `.btn-glass-dark`, flechas de carrusel) o paneles funcionales flotantes (dock de cuenta regresiva). **Prohibido** usarla para rodear texto informativo estático o iconos SVG decorativos.
- **Tarjeta flotante glass (`.surface-glass-card`):** Usa `--glass-surface-bg` (`color-mix` al 92% de `--surface-card`) y `--glass-surface-blur` (`12px`) con borde `--border-subtle` y `--shadow-md`. Indicada para paneles superpuestos sobre mapas o medios donde el texto debe mantener contraste WCAG AA tanto en modo claro como en modo oscuro.
- **Criterio de moderación y contraste:** Usar superficies glass de forma selectiva y solo donde aporten legibilidad o jerarquía real sobre medios complejos (fotografías con *scrim* oscuro, banners `--brand-navy` o mapas). **No abusar del efecto** ni aplicarlo en tarjetas estándar, formularios, tablas o fondos claros planos, donde resta contraste y recarga la estética editorial limpia.

---

## 5. Arquitectura de Componentes y Accesibilidad (WCAG AA)

1. **Separación Smart / Dumb:** `pages/` orquesta estado con Signals y permisos RBAC; `components/` y `shared/components/` solo usan `input()` y `output()`.
2. **Límite de 400 Líneas:** Dividir cualquier componente que supere las 400 líneas.
3. **Ciclo de Vida Completo:** Toda vista gestiona `loading`, `empty`, `error` y `success`.
4. **Accesibilidad:** Contraste mínimo `4.5:1`, `<label for="...">` en todos los campos, `:focus-visible` visible, roles ARIA (`alert`, `status`, `tablist`, `tab`, `progressbar`) y feedback inmediato en botones durante envíos.
