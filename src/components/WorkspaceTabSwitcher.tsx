import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Flame, Lock } from 'lucide-react';
import { Language, ThemeColorId, WorkspaceTab } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { prefersReducedMotion } from '../utils/pixelMorph';

interface WorkspaceTabSwitcherProps {
  language: Language;
  theme: 'light' | 'dark';
  themeColor: ThemeColorId;
  activeTab: WorkspaceTab;
  isGated: boolean;
  onSelectTab: (tab: WorkspaceTab, originEl?: HTMLButtonElement | null) => void;
}

type Rgb = [number, number, number];

interface TabColorSpec {
  start: Rgb;
  end: Rgb;
  glow: Rgb;
  textHex: string;
}

const LESSON_THEME_COLORS: Record<ThemeColorId, { light: TabColorSpec; dark: TabColorSpec }> = {
  ocean: {
    light: { start: [3, 105, 161], end: [2, 132, 199], glow: [2, 132, 199], textHex: '#ffffff' },
    dark: { start: [2, 132, 199], end: [14, 165, 233], glow: [56, 189, 248], textHex: '#ffffff' },
  },
  emerald: {
    light: { start: [4, 120, 87], end: [5, 150, 105], glow: [16, 185, 129], textHex: '#ffffff' },
    dark: { start: [5, 150, 105], end: [16, 185, 129], glow: [52, 211, 153], textHex: '#ffffff' },
  },
  violet: {
    light: { start: [109, 40, 217], end: [124, 58, 237], glow: [139, 92, 246], textHex: '#ffffff' },
    dark: { start: [124, 58, 237], end: [139, 92, 246], glow: [167, 139, 250], textHex: '#ffffff' },
  },
  amber: {
    light: { start: [180, 83, 9], end: [217, 119, 6], glow: [217, 119, 6], textHex: '#ffffff' },
    dark: { start: [217, 119, 6], end: [245, 158, 11], glow: [251, 191, 36], textHex: '#ffffff' },
  },
  rose: {
    light: { start: [190, 18, 60], end: [225, 29, 72], glow: [225, 29, 72], textHex: '#ffffff' },
    dark: { start: [225, 29, 72], end: [244, 63, 94], glow: [251, 113, 133], textHex: '#ffffff' },
  },
  slate: {
    light: { start: [30, 41, 59], end: [51, 65, 85], glow: [71, 85, 105], textHex: '#ffffff' },
    dark: { start: [226, 232, 240], end: [241, 245, 249], glow: [203, 213, 225], textHex: '#0f172a' },
  },
};

function getTabColorSpec(
  tab: WorkspaceTab,
  themeColor: ThemeColorId,
  theme: 'light' | 'dark'
): TabColorSpec {
  const isDark = theme === 'dark';

  if (tab === 'lesson') {
    return LESSON_THEME_COLORS[themeColor][theme];
  }

  if (tab === 'quiz') {
    // Distinct Emerald / Teal hue (shifts to bright Cyan-Teal if primary theme is already Emerald)
    if (themeColor === 'emerald') {
      return isDark
        ? { start: [8, 145, 178], end: [20, 184, 166], glow: [45, 212, 191], textHex: '#ffffff' }
        : { start: [14, 116, 144], end: [13, 148, 136], glow: [20, 184, 166], textHex: '#ffffff' };
    }
    return isDark
      ? { start: [5, 150, 105], end: [20, 184, 166], glow: [45, 212, 191], textHex: '#ffffff' }
      : { start: [4, 120, 87], end: [13, 148, 136], glow: [16, 185, 129], textHex: '#ffffff' };
  }

  if (tab === 'flashcards') {
    // Distinct Indigo / Violet hue (shifts to Cobalt-Blue if primary theme is already Violet)
    if (themeColor === 'violet') {
      return isDark
        ? { start: [79, 70, 229], end: [59, 130, 246], glow: [96, 165, 250], textHex: '#ffffff' }
        : { start: [67, 56, 202], end: [37, 99, 235], glow: [79, 70, 229], textHex: '#ffffff' };
    }
    return isDark
      ? { start: [99, 102, 241], end: [168, 85, 247], glow: [167, 139, 250], textHex: '#ffffff' }
      : { start: [79, 70, 229], end: [124, 58, 237], glow: [124, 58, 237], textHex: '#ffffff' };
  }

  // 'challenge': High-energy Amber / Coral hue (shifts to Rose-Coral if primary theme is already Amber)
  if (themeColor === 'amber') {
    return isDark
      ? { start: [225, 29, 72], end: [249, 115, 22], glow: [251, 113, 133], textHex: '#ffffff' }
      : { start: [190, 18, 60], end: [234, 88, 12], glow: [244, 63, 94], textHex: '#ffffff' };
  }
  return isDark
    ? { start: [234, 88, 12], end: [245, 158, 11], glow: [251, 146, 60], textHex: '#ffffff' }
    : { start: [217, 119, 6], end: [234, 88, 12], glow: [245, 158, 11], textHex: '#ffffff' };
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(lerpNum(a[0], b[0], t)),
    Math.round(lerpNum(a[1], b[1], t)),
    Math.round(lerpNum(a[2], b[2], t)),
  ];
}

function rgbStr(c: Rgb): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

interface Spring1D {
  pos: number;
  vel: number;
  target: number;
  stiffness: number;
  damping: number;
}

function stepSpring(s: Spring1D, dt: number): boolean {
  const force = (s.target - s.pos) * s.stiffness;
  const accel = force - s.vel * s.damping;
  s.vel += accel * dt;
  s.pos += s.vel * dt;
  const settled = Math.abs(s.target - s.pos) < 0.12 && Math.abs(s.vel) < 0.8;
  if (settled) {
    s.pos = s.target;
    s.vel = 0;
  }
  return settled;
}

const TAB_ORDER: WorkspaceTab[] = ['lesson', 'quiz', 'flashcards', 'challenge'];

export const WorkspaceTabSwitcher: React.FC<WorkspaceTabSwitcherProps> = ({
  language,
  theme,
  themeColor,
  activeTab,
  isGated,
  onSelectTab,
}) => {
  const copy = UI_COPY[language];
  const listRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<WorkspaceTab, HTMLButtonElement | null>>({
    lesson: null,
    quiz: null,
    flashcards: null,
    challenge: null,
  });

  // Physics state stored in refs for zero-re-render 60fps animation
  const hasInitializedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const leftSpringRef = useRef<Spring1D>({
    pos: 0,
    vel: 0,
    target: 0,
    stiffness: 360,
    damping: 24,
  });
  const rightSpringRef = useRef<Spring1D>({
    pos: 0,
    vel: 0,
    target: 0,
    stiffness: 360,
    damping: 24,
  });
  const topSpringRef = useRef<Spring1D>({
    pos: 0,
    vel: 0,
    target: 0,
    stiffness: 340,
    damping: 26,
  });
  const heightSpringRef = useRef<Spring1D>({
    pos: 38,
    vel: 0,
    target: 38,
    stiffness: 340,
    damping: 26,
  });

  const targetMetricsRef = useRef({ left: 0, top: 0, width: 0, height: 38 });
  const colorBlendRef = useRef<{
    from: TabColorSpec;
    to: TabColorSpec;
    currentStart: Rgb;
    currentEnd: Rgb;
    currentGlow: Rgb;
    progress: number;
  }>({
    from: getTabColorSpec(activeTab, themeColor, theme),
    to: getTabColorSpec(activeTab, themeColor, theme),
    currentStart: getTabColorSpec(activeTab, themeColor, theme).start,
    currentEnd: getTabColorSpec(activeTab, themeColor, theme).end,
    currentGlow: getTabColorSpec(activeTab, themeColor, theme).glow,
    progress: 1,
  });

  const paintPill = useCallback(
    (
      left: number,
      top: number,
      width: number,
      height: number,
      scaleY: number,
      startColor: Rgb,
      midColor: Rgb,
      endColor: Rgb,
      glowColor: Rgb,
      isMovingRight: boolean
    ) => {
      const pill = pillRef.current;
      if (!pill) return;

      const safeWidth = Math.max(12, width);
      const isDark = theme === 'dark';
      const glowAlpha = isDark ? 0.36 : 0.28;
      const angle = isMovingRight ? '105deg' : '255deg';

      pill.style.opacity = '1';
      pill.style.width = `${safeWidth.toFixed(2)}px`;
      pill.style.height = `${Math.max(24, height).toFixed(2)}px`;
      pill.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(
        2
      )}px, 0) scaleY(${scaleY.toFixed(4)})`;
      pill.style.background = `linear-gradient(${angle}, ${rgbStr(startColor)} 0%, ${rgbStr(
        midColor
      )} 52%, ${rgbStr(endColor)} 100%)`;
      pill.style.boxShadow = `0 8px 20px -6px rgba(${glowColor[0]}, ${glowColor[1]}, ${glowColor[2]}, ${glowAlpha}), inset 0 1px 1px rgba(255, 255, 255, 0.28)`;
    },
    [theme]
  );

  const measureTab = useCallback((tab: WorkspaceTab) => {
    const btn = tabRefs.current[tab];
    if (!btn) return null;
    return {
      left: btn.offsetLeft,
      top: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
    };
  }, []);

  const syncImmediate = useCallback(
    (tab: WorkspaceTab, colorSpec: TabColorSpec) => {
      const m = measureTab(tab);
      if (!m) return;

      targetMetricsRef.current = m;
      leftSpringRef.current.pos = m.left;
      leftSpringRef.current.target = m.left;
      leftSpringRef.current.vel = 0;

      rightSpringRef.current.pos = m.left + m.width;
      rightSpringRef.current.target = m.left + m.width;
      rightSpringRef.current.vel = 0;

      topSpringRef.current.pos = m.top;
      topSpringRef.current.target = m.top;
      topSpringRef.current.vel = 0;

      heightSpringRef.current.pos = m.height;
      heightSpringRef.current.target = m.height;
      heightSpringRef.current.vel = 0;

      colorBlendRef.current = {
        from: colorSpec,
        to: colorSpec,
        currentStart: colorSpec.start,
        currentEnd: colorSpec.end,
        currentGlow: colorSpec.glow,
        progress: 1,
      };

      const mid = lerpRgb(colorSpec.start, colorSpec.end, 0.5);
      paintPill(
        m.left,
        m.top,
        m.width,
        m.height,
        1,
        colorSpec.start,
        mid,
        colorSpec.end,
        colorSpec.glow,
        true
      );
    },
    [measureTab, paintPill]
  );

  const startLiquidAnimation = useCallback(
    (nextTab: WorkspaceTab, nextColor: TabColorSpec) => {
      const m = measureTab(nextTab);
      if (!m) return;

      if (prefersReducedMotion()) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        syncImmediate(nextTab, nextColor);
        return;
      }

      const prevMetrics = targetMetricsRef.current;
      targetMetricsRef.current = m;

      const curCenter = (leftSpringRef.current.pos + rightSpringRef.current.pos) / 2;
      const nextCenter = m.left + m.width / 2;
      const movingRight = nextCenter >= curCenter;
      const sameRow = Math.abs(m.top - topSpringRef.current.pos) < 10;

      // Jelly-Stretch Asymmetric Dual-Edge Springs:
      // Leading edge shoots ahead fast (stiffer, crisp overshoot); trailing edge stretches behind then snaps in!
      if (sameRow) {
        if (movingRight) {
          rightSpringRef.current.stiffness = 460;
          rightSpringRef.current.damping = 21;
          leftSpringRef.current.stiffness = 225;
          leftSpringRef.current.damping = 17.5;
        } else {
          leftSpringRef.current.stiffness = 460;
          leftSpringRef.current.damping = 21;
          rightSpringRef.current.stiffness = 225;
          rightSpringRef.current.damping = 17.5;
        }
      } else {
        // Multi-row wrap transition
        leftSpringRef.current.stiffness = 340;
        leftSpringRef.current.damping = 22;
        rightSpringRef.current.stiffness = 340;
        rightSpringRef.current.damping = 22;
      }

      leftSpringRef.current.target = m.left;
      rightSpringRef.current.target = m.left + m.width;
      topSpringRef.current.target = m.top;
      heightSpringRef.current.target = m.height;

      // Capture exact current mid-flight colors so rapid tab switching blends seamlessly
      const blend = colorBlendRef.current;
      colorBlendRef.current = {
        from: {
          start: blend.currentStart,
          end: blend.currentEnd,
          glow: blend.currentGlow,
          textHex: nextColor.textHex,
        },
        to: nextColor,
        currentStart: blend.currentStart,
        currentEnd: blend.currentEnd,
        currentGlow: blend.currentGlow,
        progress: prevMetrics.left === m.left && prevMetrics.width === m.width ? 1 : 0,
      };

      if (rafRef.current) return; // loop already running, it will pick up updated targets smoothly

      lastTimeRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.004, (now - lastTimeRef.current) / 1000));
        lastTimeRef.current = now;

        const lDone = stepSpring(leftSpringRef.current, dt);
        const rDone = stepSpring(rightSpringRef.current, dt);
        const tDone = stepSpring(topSpringRef.current, dt);
        const hDone = stepSpring(heightSpringRef.current, dt);

        const curLeft = Math.min(leftSpringRef.current.pos, rightSpringRef.current.pos - 16);
        const curRight = Math.max(rightSpringRef.current.pos, curLeft + 16);
        const curWidth = curRight - curLeft;

        // Subtle volume-conserving liquid squash when stretched wider than resting width
        const targetW = Math.max(24, targetMetricsRef.current.width);
        const stretchFactor = curWidth / targetW;
        const squashOffset =
          stretchFactor > 1
            ? Math.min(0.09, (stretchFactor - 1) * 0.14)
            : -Math.min(0.04, (1 - stretchFactor) * 0.14);
        const scaleY = 1 - squashOffset;

        // Advance smooth color cross-blend (~340ms liquid color mix)
        const cb = colorBlendRef.current;
        if (cb.progress < 1) {
          cb.progress = Math.min(1, cb.progress + dt * 3.1);
        }
        // Ease-out mix so colors visually blend early across the stretched bridge
        const mixT = 1 - Math.pow(1 - cb.progress, 2);
        const leadMixT = Math.min(1, mixT * 1.32);
        const trailMixT = Math.max(0, mixT * 0.85);

        const startRgb = movingRight
          ? lerpRgb(cb.from.start, cb.to.start, trailMixT)
          : lerpRgb(cb.from.start, cb.to.start, leadMixT);
        const endRgb = movingRight
          ? lerpRgb(cb.from.end, cb.to.end, leadMixT)
          : lerpRgb(cb.from.end, cb.to.end, trailMixT);
        const midRgb = lerpRgb(cb.from.start, cb.to.end, mixT);
        const glowRgb = lerpRgb(cb.from.glow, cb.to.glow, mixT);

        cb.currentStart = lerpRgb(cb.from.start, cb.to.start, mixT);
        cb.currentEnd = lerpRgb(cb.from.end, cb.to.end, mixT);
        cb.currentGlow = glowRgb;

        paintPill(
          curLeft,
          topSpringRef.current.pos,
          curWidth,
          heightSpringRef.current.pos,
          scaleY,
          startRgb,
          midRgb,
          endRgb,
          glowRgb,
          movingRight
        );

        if (lDone && rDone && tDone && hDone && cb.progress >= 1) {
          rafRef.current = null;
          paintPill(
            targetMetricsRef.current.left,
            targetMetricsRef.current.top,
            targetMetricsRef.current.width,
            targetMetricsRef.current.height,
            1,
            cb.to.start,
            lerpRgb(cb.to.start, cb.to.end, 0.5),
            cb.to.end,
            cb.to.glow,
            movingRight
          );
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [measureTab, paintPill, syncImmediate]
  );

  // Trigger jelly-stretch when activeTab, themeColor, or light/dark theme changes
  useLayoutEffect(() => {
    const colorSpec = getTabColorSpec(activeTab, themeColor, theme);
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      syncImmediate(activeTab, colorSpec);
      return;
    }
    startLiquidAnimation(activeTab, colorSpec);
  }, [activeTab, themeColor, theme, syncImmediate, startLiquidAnimation]);

  // Keep pill aligned cleanly on language changes (EN <-> KA) or window/container resizes
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return;

    const handleResize = () => {
      const m = measureTab(activeTab);
      if (!m) return;
      // Snap cleanly if resize happens while idle; update target if mid-flight
      if (rafRef.current) {
        targetMetricsRef.current = m;
        leftSpringRef.current.target = m.left;
        rightSpringRef.current.target = m.left + m.width;
        topSpringRef.current.target = m.top;
        heightSpringRef.current.target = m.height;
      } else {
        syncImmediate(activeTab, getTabColorSpec(activeTab, themeColor, theme));
      }
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(listEl);
    TAB_ORDER.forEach((t) => {
      const btn = tabRefs.current[t];
      if (btn) observer.observe(btn);
    });

    return () => observer.disconnect();
  }, [activeTab, language, themeColor, theme, isGated, measureTab, syncImmediate]);

  const prevLangRef = useRef<Language>(language);
  const prevGatedRef = useRef<boolean>(isGated);

  // Re-measure cleanly right after language text or lock-badge updates
  useLayoutEffect(() => {
    if (
      !hasInitializedRef.current ||
      (prevLangRef.current === language && prevGatedRef.current === isGated)
    ) {
      return;
    }
    prevLangRef.current = language;
    prevGatedRef.current = isGated;
    const colorSpec = getTabColorSpec(activeTab, themeColor, theme);
    if (!rafRef.current) {
      syncImmediate(activeTab, colorSpec);
    } else {
      const m = measureTab(activeTab);
      if (m) {
        targetMetricsRef.current = m;
        leftSpringRef.current.target = m.left;
        rightSpringRef.current.target = m.left + m.width;
        topSpringRef.current.target = m.top;
        heightSpringRef.current.target = m.height;
      }
    }
  }, [language, isGated, activeTab, themeColor, theme, measureTab, syncImmediate]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Gently keep active tab visible inside horizontal scroll bar on narrow phones
  useEffect(() => {
    const btn = tabRefs.current[activeTab];
    if (!btn) return;
    btn.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  }, [activeTab]);

  const labels: Record<WorkspaceTab, string> = {
    lesson: copy.navLesson,
    quiz: copy.navQuiz,
    flashcards: copy.navFlashcards,
    challenge: copy.navChallenge,
  };

  return (
    <div className="flex items-center justify-start max-w-full">
      <div className="max-w-full overflow-x-auto no-scrollbar bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[18px] lf-smooth-surface">
        <div
          ref={listRef}
          role="tablist"
          aria-label="Workspace sections"
          className="relative inline-flex flex-nowrap items-center gap-1 sm:gap-1.5 p-1.5 min-w-max"
        >
          {/* Single Floating Liquid Jelly Indicator Pill */}
          <div
            ref={pillRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute top-0 left-0 z-0 rounded-[12px] will-change-transform origin-center"
          />

          {TAB_ORDER.map((tab) => {
            const isActive = activeTab === tab;
            const isTabLocked = isGated && tab !== 'lesson';
            const activeSpec = getTabColorSpec(tab, themeColor, theme);

            return (
              <button
                key={tab}
                ref={(el) => {
                  tabRefs.current[tab] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-disabled={isTabLocked || undefined}
                onClick={(e) => onSelectTab(tab, e.currentTarget)}
                style={isActive ? { color: activeSpec.textHex } : undefined}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] sm:min-h-[40px] text-xs sm:text-sm font-semibold rounded-[12px] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
                  isActive
                    ? ''
                    : isTabLocked
                    ? 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100/75 dark:hover:bg-slate-800/70'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/75 dark:hover:bg-slate-800/70'
                }`}
              >
                {isTabLocked ? (
                  <Lock className="w-3.5 h-3.5 shrink-0 opacity-80" />
                ) : (
                  tab === 'challenge' && (
                    <Flame
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                        isActive ? 'scale-110' : ''
                      }`}
                    />
                  )
                )}
                <span>{labels[tab]}</span>
                {isTabLocked && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-semibold leading-none rounded-[6px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 tabular-nums">
                    {copy.proBadgeShort}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
