import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Palette } from 'lucide-react';
import { Language, ThemeColorId } from '../types/learnfast';
import { THEME_PALETTES } from '../data/themePalettes';
import { UI_COPY } from '../data/i18n';
import {
  captureElementSnapshot,
  getSurfaceThemeColors,
  PixelMorphHandle,
  PixelSnapshot,
  runPixelCloseMorph,
  runPixelOpenMorph,
} from '../utils/pixelMorph';

interface ThemePalettePickerProps {
  language: Language;
  themeColor: ThemeColorId;
  onSelectThemeColor: (id: ThemeColorId) => void;
}

type MorphPhase = 'closed' | 'opening' | 'open' | 'closing';

export const ThemePalettePicker: React.FC<ThemePalettePickerProps> = ({
  language,
  themeColor,
  onSelectThemeColor,
}) => {
  const copy = UI_COPY[language];
  const [phase, setPhase] = useState<MorphPhase>('closed');
  const [cardWidth, setCardWidth] = useState(320);
  const [settledPos, setSettledPos] = useState<{ left: number; top: number; width: number } | null>(
    null
  );

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const startSnapshotRef = useRef<PixelSnapshot | null>(null);
  const activeMorphRef = useRef<PixelMorphHandle | null>(null);

  const computePopoverRect = useCallback((btnRect: DOMRect, height: number) => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const width = Math.min(320, Math.max(256, vw - 24));
    const left = Math.max(12, Math.min(vw - width - 12, btnRect.right - width));
    const top = Math.min(vh - height - 12, btnRect.bottom + 10);
    return { left, top: Math.max(12, top), width, height };
  }, []);

  const handleOpen = useCallback(() => {
    activeMorphRef.current?.cancel();
    activeMorphRef.current = null;
    const snap = captureElementSnapshot(buttonRef.current);
    startSnapshotRef.current = snap;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    setCardWidth(Math.min(320, Math.max(256, vw - 24)));
    setSettledPos(null);
    setPhase('opening');
  }, []);

  const handleClose = useCallback(() => {
    if (phase === 'closed' || phase === 'closing') return;
    activeMorphRef.current?.cancel();
    activeMorphRef.current = null;

    const shellEl = shellRef.current;
    const targetSnap = captureElementSnapshot(buttonRef.current) ?? startSnapshotRef.current;
    if (!shellEl || !targetSnap) {
      setPhase('closed');
      return;
    }

    const fromRect = shellEl.getBoundingClientRect();
    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);

    setPhase('closing');

    const morph = runPixelCloseMorph({
      shellEl,
      iconEl: iconRef.current,
      contentEl: contentRef.current,
      fromRect: {
        left: fromRect.left,
        top: fromRect.top,
        width: fromRect.width,
        height: fromRect.height,
      },
      fromTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: '22px',
        boxShadow: surface.popoverShadow,
      },
      target: targetSnap,
    });
    activeMorphRef.current = morph;

    void morph.finished.then(() => {
      if (activeMorphRef.current === morph) {
        activeMorphRef.current = null;
        setPhase('closed');
        setSettledPos(null);
      }
    });
  }, [phase]);

  // Run Stage 1 (Pop) + Stage 2 (Expand & Icon-to-Content Crossfade) synchronously before first paint
  useLayoutEffect(() => {
    if (phase !== 'opening') return;
    const shellEl = shellRef.current;
    const contentEl = contentRef.current;
    const start =
      startSnapshotRef.current ?? captureElementSnapshot(buttonRef.current);
    if (!shellEl || !contentEl || !start) {
      setPhase('open');
      return;
    }

    const targetHeight = Math.max(240, contentEl.offsetHeight);
    const endRect = computePopoverRect(start.rect, targetHeight);
    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);

    const morph = runPixelOpenMorph({
      shellEl,
      iconEl: iconRef.current,
      contentEl,
      start,
      endRect,
      endTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: '22px',
        boxShadow: surface.popoverShadow,
      },
    });
    activeMorphRef.current = morph;

    void morph.finished.then(() => {
      if (activeMorphRef.current !== morph) return;
      morph.cancel();
      activeMorphRef.current = null;
      setSettledPos({
        left: endRect.left,
        top: endRect.top,
        width: endRect.width,
      });
      if (iconRef.current) {
        iconRef.current.style.opacity = '0';
      }
      if (contentEl) {
        contentEl.style.opacity = '1';
        contentEl.style.transform = 'translateX(-50%) scale(1)';
      }
      setPhase('open');
    });
  }, [phase, computePopoverRect]);

  // Keep open popover aligned if the window resizes
  useEffect(() => {
    if (phase !== 'open') return;
    const syncPosition = () => {
      const btnRect = buttonRef.current?.getBoundingClientRect();
      const contentEl = contentRef.current;
      if (!btnRect || !contentEl) return;
      const rect = computePopoverRect(btnRect, contentEl.offsetHeight || 280);
      setCardWidth(rect.width);
      setSettledPos({ left: rect.left, top: rect.top, width: rect.width });
    };
    window.addEventListener('resize', syncPosition);
    return () => window.removeEventListener('resize', syncPosition);
  }, [phase, computePopoverRect]);

  // Outside click and Escape dismiss -> Stage 3 Shrink back into Palette icon
  useEffect(() => {
    if (phase === 'closed') return;
    const handlePointerDown = (e: MouseEvent) => {
      const targetNode = e.target as Node;
      if (
        shellRef.current?.contains(targetNode) ||
        buttonRef.current?.contains(targetNode)
      ) {
        return;
      }
      handleClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, handleClose]);

  useEffect(() => {
    return () => {
      activeMorphRef.current?.cancel();
    };
  }, []);

  const handleToggle = () => {
    if (phase === 'closed' || phase === 'closing') {
      handleOpen();
    } else {
      handleClose();
    }
  };

  const isExpandedState = phase === 'opening' || phase === 'open';

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isExpandedState}
        aria-haspopup="dialog"
        aria-label={copy.themeColorBtn}
        title={copy.themeColorBtn}
        className={`inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-[12px] border lf-smooth-surface shrink-0 cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
          isExpandedState
            ? 'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)] text-[var(--lf-accent-text)]'
            : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
        }`}
      >
        <Palette className="w-4 h-4 text-[var(--lf-accent-text)]" />
      </button>

      {phase !== 'closed' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={shellRef}
            role="dialog"
            aria-label={copy.themeColorTitle}
            style={
              phase === 'open' && settledPos
                ? {
                    position: 'fixed',
                    left: `${settledPos.left}px`,
                    top: `${settledPos.top}px`,
                    width: `${settledPos.width}px`,
                    maxHeight: 'calc(100dvh - 80px)',
                    overflowY: 'auto',
                    borderRadius: '22px',
                    zIndex: 60,
                  }
                : {
                    position: 'fixed',
                    zIndex: 60,
                  }
            }
            className="squircle overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/15 dark:shadow-black/50 origin-center"
          >
            {/* Stage 1 & 2 Centered Trigger Icon Clone */}
            <div
              ref={iconRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              style={{ opacity: phase === 'open' ? 0 : undefined }}
            >
              <Palette className="w-4 h-4 text-[var(--lf-accent-text)]" />
            </div>

            {/* Fixed-Width Inner Content (Zero Text Squishing During Morph) */}
            <div
              ref={contentRef}
              style={
                phase === 'open'
                  ? { width: `${cardWidth}px` }
                  : {
                      position: 'relative',
                      left: '50%',
                      width: `${cardWidth}px`,
                      transform: 'translateX(-50%)',
                    }
              }
              className="p-4"
            >
              <div className="mb-3.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {copy.themeColorTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {copy.themeColorSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {THEME_PALETTES.map((palette) => {
                  const isSelected = palette.id === themeColor;
                  const label = language === 'en' ? palette.nameEn : palette.nameKa;

                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => onSelectThemeColor(palette.id)}
                      aria-pressed={isSelected}
                      className={`group flex flex-col items-center gap-2 p-2.5 rounded-[16px] border lf-smooth-surface cursor-pointer text-center ${
                        isSelected
                          ? 'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)]'
                          : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="relative w-11 h-11 rounded-full overflow-hidden shadow-inner ring-1 ring-black/10 dark:ring-white/10 transition-transform duration-200 group-hover:scale-105">
                        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
                          <path d="M 0,20 A 20,20 0 0,1 40,20 Z" fill={palette.swatchTop} />
                          <path d="M 0,20 L 20,20 L 20,40 A 20,20 0 0,1 0,20 Z" fill={palette.swatchLeft} />
                          <path d="M 20,20 L 40,20 A 20,20 0 0,1 20,40 Z" fill={palette.swatchRight} />
                        </svg>
                        {isSelected && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-sm">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          </span>
                        )}
                      </div>

                      <span
                        className={`text-[11px] leading-tight line-clamp-2 ${
                          isSelected
                            ? 'font-semibold text-[var(--lf-accent-soft-text)]'
                            : 'font-medium text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
