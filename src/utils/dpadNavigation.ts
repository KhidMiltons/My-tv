export type DpadDirection = 'up' | 'down' | 'left' | 'right';

export interface SpatialRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SpatialCandidate {
  id: number;
  rect: SpatialRect;
}

function getCenter(r: SpatialRect) {
  return {
    x: (r.left + r.right) / 2,
    y: (r.top + r.bottom) / 2,
  };
}

function getOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

/**
 * Pure spatial navigation selector tuned for 10-foot TV Leanback D-pad grids.
 * Strongly favors aligned candidates sharing perpendicular overlap while avoiding
 * diagonal jumps that feel erratic on wide dashboard cards.
 */
export function findNextFocusable(
  current: SpatialRect,
  candidates: SpatialCandidate[],
  direction: DpadDirection,
): number | null {
  const origin = getCenter(current);
  let bestId: number | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const target = getCenter(candidate.rect);
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;

    let primaryDist = 0;
    let secondaryDist = 0;
    let overlap = 0;

    if (direction === 'right') {
      if (dx <= 4) continue;
      primaryDist = Math.max(0, candidate.rect.left - current.right);
      if (primaryDist === 0) primaryDist = dx * 0.5;
      secondaryDist = Math.abs(dy);
      overlap = getOverlap(current.top, current.bottom, candidate.rect.top, candidate.rect.bottom);
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      primaryDist = Math.max(0, current.left - candidate.rect.right);
      if (primaryDist === 0) primaryDist = Math.abs(dx) * 0.5;
      secondaryDist = Math.abs(dy);
      overlap = getOverlap(current.top, current.bottom, candidate.rect.top, candidate.rect.bottom);
    } else if (direction === 'down') {
      if (dy <= 4) continue;
      primaryDist = Math.max(0, candidate.rect.top - current.bottom);
      if (primaryDist === 0) primaryDist = dy * 0.5;
      secondaryDist = Math.abs(dx);
      overlap = getOverlap(current.left, current.right, candidate.rect.left, candidate.rect.right);
    } else {
      if (dy >= -4) continue;
      primaryDist = Math.max(0, current.top - candidate.rect.bottom);
      if (primaryDist === 0) primaryDist = Math.abs(dy) * 0.5;
      secondaryDist = Math.abs(dx);
      overlap = getOverlap(current.left, current.right, candidate.rect.left, candidate.rect.right);
    }

    // Penalize non-overlapping off-axis targets more heavily so D-pad rows/columns stay predictable.
    const overlapBonus = overlap > 0 ? Math.min(secondaryDist * 0.45, 90) : 0;
    const weight = overlap > 0 ? 1.4 : 2.8;
    const score = primaryDist + secondaryDist * weight - overlapBonus;

    if (score < bestScore) {
      bestScore = score;
      bestId = candidate.id;
    }
  }

  return bestId;
}

/**
 * Picks a sensible initial focus target when entering D-pad navigation mode
 * (prefers top-most, then left-most visible element).
 */
export function findInitialCandidate(candidates: SpatialCandidate[]): number | null {
  if (candidates.length === 0) return null;
  let best = candidates[0];
  let bestScore = best.rect.top * 2 + best.rect.left;

  for (let i = 1; i < candidates.length; i++) {
    const c = candidates[i];
    const score = c.rect.top * 2 + c.rect.left;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best.id;
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex="0"]',
].join(', ');

/**
 * Collects interactive elements inside the topmost open dialog (excluding the remote
 * helper itself) or across the main document when no modal is open.
 */
export function collectFocusableElements(doc: Document = document): HTMLElement[] {
  const dialogs = Array.from(doc.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(
    (el) => !el.hasAttribute('data-remote-overlay') && el.offsetParent !== null,
  );
  const scope: ParentNode = dialogs.length > 0 ? dialogs[dialogs.length - 1] : doc;

  const nodes = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => {
    if (el.closest('[data-remote-overlay="true"]')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

export function getAccessibleLabel(el: HTMLElement | null): string {
  if (!el) return 'Nothing selected';
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  const parts: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const val = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (val) parts.push(val);
    node = walker.nextNode();
  }
  const text = parts.join(' ').trim();
  if (text) return text.length > 32 ? `${text.slice(0, 31)}…` : text;
  if (el instanceof HTMLInputElement) return el.placeholder || el.type || 'Input';
  return el.tagName.toLowerCase();
}
