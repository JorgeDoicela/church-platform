import { NavbarItem } from './top-navbar.models';

export function collectAnchorIds(items: readonly NavbarItem[]): string[] {
  const ids: string[] = [];
  for (const item of items) {
    if (item.kind === 'anchor' && item.href.startsWith('#') && item.href.length > 1) {
      ids.push(item.href.slice(1));
    } else if (item.kind === 'group') {
      for (const child of item.children) {
        if (child.kind === 'anchor' && child.href.startsWith('#') && child.href.length > 1) {
          ids.push(child.href.slice(1));
        }
      }
    }
  }
  return ids;
}

export function readScrollY(container: HTMLElement | null): number {
  if (container) {
    return container.scrollTop;
  }
  return window.scrollY || document.documentElement.scrollTop || 0;
}

export function readScrollProgress(container: HTMLElement | null, currentY: number): number {
  const scrollHeight = container
    ? container.scrollHeight - container.clientHeight
    : document.documentElement.scrollHeight - window.innerHeight;

  if (scrollHeight <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, currentY / scrollHeight));
}
