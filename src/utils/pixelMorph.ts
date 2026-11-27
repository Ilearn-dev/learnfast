export interface PixelSnapshot {
  rect: DOMRect;
  borderRadius: string;
  backgroundColor: string;
  borderColor: string;
}

export interface PixelCardTheme {
  backgroundColor: string;
  borderColor: string;
  borderRadius: string;
  boxShadow: string;
}

export const PIXEL_DECEL_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
export const PIXEL_OPEN_DURATION_MS = 380;
export const PIXEL_CLOSE_DURATION_MS = 320;
const STAGE_1_POP_OFFSET = 80 / PIXEL_OPEN_DURATION_MS; // ~0.2105 (0ms–80ms Stage 1 Pop)

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getSurfaceThemeColors(isDark: boolean): {
  cardBg: string;
  cardBorder: string;
  modalShadow: string;
  popoverShadow: string;
} {
  return isDark
    ? {
        cardBg: 'rgb(15, 23, 42)', // slate-900
        cardBorder: 'rgb(30, 41, 59)', // slate-800
        modalShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
        popoverShadow: '0 20px 48px rgba(0, 0, 0, 0.52)',
      }
    : {
        cardBg: 'rgb(255, 255, 255)',
        cardBorder: 'rgb(226, 232, 240)', // slate-200
        modalShadow: '0 24px 60px rgba(15, 23, 42, 0.22)',
        popoverShadow: '0 18px 42px rgba(15, 23, 42, 0.14)',
      };
}

export function captureElementSnapshot(el: HTMLElement | null): PixelSnapshot | null {
  if (!el || typeof window === 'undefined') return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const cs = window.getComputedStyle(el);
  const rawRadius = parseFloat(cs.borderTopLeftRadius);
  const radiusPx = Number.isFinite(rawRadius) ? `${rawRadius}px` : '12px';

  return {
    rect,
    borderRadius: radiusPx,
    backgroundColor: cs.backgroundColor || 'rgb(241, 245, 249)',
    borderColor: cs.borderTopColor || 'rgb(226, 232, 240)',
  };
}

export interface PixelMorphHandle {
  cancel: () => void;
  finished: Promise<void>;
}

interface RunOpenOptions {
  shellEl: HTMLElement;
  iconEl: HTMLElement | null;
  contentEl: HTMLElement | null;
  backdropEl?: HTMLElement | null;
  start: PixelSnapshot;
  endRect: { left: number; top: number; width: number; height: number };
  endTheme: PixelCardTheme;
  durationMs?: number;
}

export function runPixelOpenMorph({
  shellEl,
  iconEl,
  contentEl,
  backdropEl,
  start,
  endRect,
  endTheme,
  durationMs = PIXEL_OPEN_DURATION_MS,
}: RunOpenOptions): PixelMorphHandle {
  if (prefersReducedMotion()) {
    shellEl.style.left = `${endRect.left}px`;
    shellEl.style.top = `${endRect.top}px`;
    shellEl.style.width = `${endRect.width}px`;
    shellEl.style.height = `${endRect.height}px`;
    shellEl.style.borderRadius = endTheme.borderRadius;
    shellEl.style.backgroundColor = endTheme.backgroundColor;
    shellEl.style.borderColor = endTheme.borderColor;
    shellEl.style.boxShadow = endTheme.boxShadow;
    shellEl.style.transform = 'scale(1)';
    if (iconEl) {
      iconEl.style.opacity = '0';
    }
    if (contentEl) {
      contentEl.style.opacity = '1';
      contentEl.style.transform = 'translateX(-50%) scale(1)';
    }
    if (backdropEl) {
      backdropEl.style.opacity = '1';
    }
    return { cancel: () => {}, finished: Promise.resolve() };
  }

  const animations: Animation[] = [];

  // Stage 1 (0–80ms): Pop at exact button rect (scale 1 -> 1.06)
  // Stage 2 (80–380ms): Expand bounds + radius + bg cleanly into target panel with Material deceleration
  const shellAnim = shellEl.animate(
    [
      {
        offset: 0,
        left: `${start.rect.left}px`,
        top: `${start.rect.top}px`,
        width: `${start.rect.width}px`,
        height: `${start.rect.height}px`,
        borderRadius: start.borderRadius,
        backgroundColor: start.backgroundColor,
        borderColor: start.borderColor,
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
        transform: 'scale(1)',
        easing: PIXEL_DECEL_EASING,
      },
      {
        offset: STAGE_1_POP_OFFSET,
        left: `${start.rect.left}px`,
        top: `${start.rect.top}px`,
        width: `${start.rect.width}px`,
        height: `${start.rect.height}px`,
        borderRadius: start.borderRadius,
        backgroundColor: start.backgroundColor,
        borderColor: start.borderColor,
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.16)',
        transform: 'scale(1.06)',
        easing: PIXEL_DECEL_EASING,
      },
      {
        offset: 1,
        left: `${endRect.left}px`,
        top: `${endRect.top}px`,
        width: `${endRect.width}px`,
        height: `${endRect.height}px`,
        borderRadius: endTheme.borderRadius,
        backgroundColor: endTheme.backgroundColor,
        borderColor: endTheme.borderColor,
        boxShadow: endTheme.boxShadow,
        transform: 'scale(1)',
      },
    ],
    { duration: durationMs, fill: 'forwards' }
  );
  animations.push(shellAnim);

  // Icon-to-content crossfade: keep centered icon visible for first ~40% of expansion, then scale & fade out
  if (iconEl) {
    const iconAnim = iconEl.animate(
      [
        { offset: 0, opacity: 1, transform: 'scale(1)', easing: PIXEL_DECEL_EASING },
        {
          offset: STAGE_1_POP_OFFSET,
          opacity: 1,
          transform: 'scale(1.06)',
          easing: PIXEL_DECEL_EASING,
        },
        { offset: 0.42, opacity: 0.92, transform: 'scale(1.22)', easing: PIXEL_DECEL_EASING },
        { offset: 0.58, opacity: 0, transform: 'scale(1.42)' },
        { offset: 1, opacity: 0, transform: 'scale(1.42)' },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(iconAnim);
  }

  // Content layer (fixed at final width): hidden during icon phase, then fades cleanly in inside expanded shell
  if (contentEl) {
    const contentAnim = contentEl.animate(
      [
        { offset: 0, opacity: 0, transform: 'translateX(-50%) scale(0.93)' },
        {
          offset: 0.40,
          opacity: 0,
          transform: 'translateX(-50%) scale(0.93)',
          easing: PIXEL_DECEL_EASING,
        },
        { offset: 0.88, opacity: 1, transform: 'translateX(-50%) scale(1)' },
        { offset: 1, opacity: 1, transform: 'translateX(-50%) scale(1)' },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(contentAnim);
  }

  if (backdropEl) {
    const bdAnim = backdropEl.animate(
      [
        { offset: 0, opacity: 0, easing: PIXEL_DECEL_EASING },
        { offset: 1, opacity: 1 },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(bdAnim);
  }

  const finished = Promise.all(
    animations.map((a) => a.finished.catch(() => undefined))
  ).then(() => undefined);

  return {
    cancel: () => {
      animations.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // ignore
        }
      });
    },
    finished,
  };
}

interface RunCloseOptions {
  shellEl: HTMLElement;
  iconEl: HTMLElement | null;
  contentEl: HTMLElement | null;
  backdropEl?: HTMLElement | null;
  fromRect: { left: number; top: number; width: number; height: number };
  fromTheme: PixelCardTheme;
  target: PixelSnapshot;
  durationMs?: number;
}

export function runPixelCloseMorph({
  shellEl,
  iconEl,
  contentEl,
  backdropEl,
  fromRect,
  fromTheme,
  target,
  durationMs = PIXEL_CLOSE_DURATION_MS,
}: RunCloseOptions): PixelMorphHandle {
  if (prefersReducedMotion()) {
    return { cancel: () => {}, finished: Promise.resolve() };
  }

  const animations: Animation[] = [];

  // Stage 3: Fold container smoothly back down into exact trigger button coordinates
  const shellAnim = shellEl.animate(
    [
      {
        offset: 0,
        left: `${fromRect.left}px`,
        top: `${fromRect.top}px`,
        width: `${fromRect.width}px`,
        height: `${fromRect.height}px`,
        borderRadius: fromTheme.borderRadius,
        backgroundColor: fromTheme.backgroundColor,
        borderColor: fromTheme.borderColor,
        boxShadow: fromTheme.boxShadow,
        transform: 'scale(1)',
        easing: PIXEL_DECEL_EASING,
      },
      {
        offset: 0.88,
        left: `${target.rect.left}px`,
        top: `${target.rect.top}px`,
        width: `${target.rect.width}px`,
        height: `${target.rect.height}px`,
        borderRadius: target.borderRadius,
        backgroundColor: target.backgroundColor,
        borderColor: target.borderColor,
        boxShadow: '0 6px 16px rgba(15, 23, 42, 0.14)',
        transform: 'scale(1.03)',
        easing: PIXEL_DECEL_EASING,
      },
      {
        offset: 1,
        left: `${target.rect.left}px`,
        top: `${target.rect.top}px`,
        width: `${target.rect.width}px`,
        height: `${target.rect.height}px`,
        borderRadius: target.borderRadius,
        backgroundColor: target.backgroundColor,
        borderColor: target.borderColor,
        boxShadow: '0 0 0 rgba(15, 23, 42, 0)',
        transform: 'scale(1)',
      },
    ],
    { duration: durationMs, fill: 'forwards' }
  );
  animations.push(shellAnim);

  // Fade inner content out quickly during the first 35%
  if (contentEl) {
    const contentAnim = contentEl.animate(
      [
        { offset: 0, opacity: 1, transform: 'translateX(-50%) scale(1)', easing: PIXEL_DECEL_EASING },
        { offset: 0.36, opacity: 0, transform: 'translateX(-50%) scale(0.94)' },
        { offset: 1, opacity: 0, transform: 'translateX(-50%) scale(0.94)' },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(contentAnim);
  }

  // Crossfade back into the button icon just before landing
  if (iconEl) {
    const iconAnim = iconEl.animate(
      [
        { offset: 0, opacity: 0, transform: 'scale(1.36)' },
        { offset: 0.44, opacity: 0, transform: 'scale(1.30)', easing: PIXEL_DECEL_EASING },
        { offset: 0.84, opacity: 1, transform: 'scale(1.02)', easing: PIXEL_DECEL_EASING },
        { offset: 1, opacity: 1, transform: 'scale(1)' },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(iconAnim);
  }

  if (backdropEl) {
    const bdAnim = backdropEl.animate(
      [
        { offset: 0, opacity: 1, easing: PIXEL_DECEL_EASING },
        { offset: 1, opacity: 0 },
      ],
      { duration: durationMs, fill: 'forwards' }
    );
    animations.push(bdAnim);
  }

  const finished = Promise.all(
    animations.map((a) => a.finished.catch(() => undefined))
  ).then(() => undefined);

  return {
    cancel: () => {
      animations.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // ignore
        }
      });
    },
    finished,
  };
}
