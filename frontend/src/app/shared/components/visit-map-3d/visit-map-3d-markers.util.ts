import type { MapLandmark, MapLandmarkCategory } from './visit-map-3d.landmarks';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createCategorySvg(category: MapLandmarkCategory): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '14px';
  svg.style.height = '14px';
  svg.style.flexShrink = '0';

  const paths: Record<MapLandmarkCategory, readonly string[]> = {
    fuel: [
      'M3 22V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16',
      'M3 10h11',
      'M2 22h13',
      'M14 9h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V9l-3-3'
    ],
    police: [
      'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
      'M12 8v5',
      'M9.5 10.5h5'
    ],
    transit: [
      'M5 17V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v10',
      'M5 12h14',
      'M7 17v2',
      'M17 17v2',
      'M8 15h.01',
      'M16 15h.01'
    ],
    health: [
      'M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z',
      'M12 8v8',
      'M8 12h8'
    ],
    school: [
      'M22 10v6',
      'M2 10l10-5 10 5-10 5-10-5Z',
      'M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5'
    ],
    landmark: [
      'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z',
      'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'
    ]
  };

  for (const d of paths[category]) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }

  return svg;
}

export function createTempleMarkerElement(label: string, onSelect: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `Centrar mapa en ${label}`);
  button.style.cssText = [
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'background:transparent',
    'border:0',
    'padding:0',
    'pointer-events:auto',
    'cursor:pointer'
  ].join(';');

  const pill = document.createElement('div');
  pill.style.cssText = [
    'display:inline-flex',
    'align-items:center',
    'gap:8px',
    'padding:9px 15px',
    'border-radius:14px',
    'background:var(--surface-card)',
    'color:var(--text-primary)',
    'border:1px solid var(--border-subtle)',
    'box-shadow:0 12px 28px rgba(4,15,38,0.2)',
    'font-family:var(--font-heading)',
    'font-size:12px',
    'font-weight:700',
    'white-space:nowrap'
  ].join(';');

  const logo = document.createElement('img');
  logo.src = '/images/brand/logo.webp';
  logo.alt = 'IBSS';
  logo.width = 20;
  logo.height = 24;
  logo.style.cssText = 'height:22px;width:auto;object-fit:contain;display:block;';

  const text = document.createElement('span');
  text.textContent = label;

  const tip = document.createElement('div');
  tip.style.cssText = [
    'width:12px',
    'height:12px',
    'background:var(--surface-card)',
    'border-right:1px solid var(--border-subtle)',
    'border-bottom:1px solid var(--border-subtle)',
    'transform:rotate(45deg)',
    'margin-top:-7px'
  ].join(';');

  pill.append(logo, text);
  button.append(pill, tip);
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    onSelect();
  });

  return button;
}

export function createLandmarkMarkerElement(
  landmark: MapLandmark,
  onSelect: (landmark: MapLandmark) => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'map3d-landmark-callout';
  button.dataset['landmarkId'] = landmark.id;
  button.dataset['category'] = landmark.category;
  button.setAttribute('aria-label', `Ver referencia ${landmark.name}, ${landmark.distanceLabel}`);
  button.setAttribute('aria-pressed', 'false');

  const pill = document.createElement('span');
  pill.className = 'map3d-landmark-pin';

  const icon = createCategorySvg(landmark.category);
  const label = document.createElement('span');
  label.className = 'map3d-landmark-pin-label';
  label.textContent = landmark.shortName;

  const tip = document.createElement('span');
  tip.className = 'map3d-landmark-tip';
  tip.setAttribute('aria-hidden', 'true');

  pill.append(icon, label);
  button.append(pill, tip);
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    onSelect(landmark);
  });

  return button;
}

export function syncLandmarkMarkerStates(
  elements: ReadonlyMap<string, HTMLButtonElement>,
  selectedId: string | null
): void {
  for (const [id, el] of elements.entries()) {
    const isSelected = id === selectedId;
    el.classList.toggle('is-selected', isSelected);
    el.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  }
}
