import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Crown, Lock, RotateCcw, Sparkles, Unlock, X } from 'lucide-react';
import { GatedFeatureKey, Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { useSubscription } from '../context/SubscriptionContext';
import {
  captureElementSnapshot,
  getSurfaceThemeColors,
  PixelMorphHandle,
  PixelSnapshot,
  runPixelCloseMorph,
  runPixelOpenMorph,
} from '../utils/pixelMorph';

interface SubscriptionModalProps {
  language: Language;
  fallbackAnchorRef?: React.RefObject<HTMLButtonElement | null>;
}

type MorphPhase = 'closed' | 'opening' | 'open' | 'closing';

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  language,
  fallbackAnchorRef,
}) => {
  const copy = UI_COPY[language];
  const {
    isSubscribed,
    freeAccessMode,
    isGated,
    isPaywallOpen,
    paywallFeature,
    paywallAnchorEl,
    paywallAnchorRect,
    setFreeAccessMode,
    unlockDemoSubscription,
    resetDemoSubscription,
    closePaywall,
  } = useSubscription();

  const [phase, setPhase] = useState<MorphPhase>('closed');
  const [modalWidth, setModalWidth] = useState(520);
  const [settledRect, setSettledRect] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const startSnapshotRef = useRef<PixelSnapshot | null>(null);
  const activeMorphRef = useRef<PixelMorphHandle | null>(null);

  const getFallbackSnapshot = useCallback((): PixelSnapshot | null => {
    const elSnap =
      captureElementSnapshot(paywallAnchorEl) ??
      captureElementSnapshot(fallbackAnchorRef?.current ?? null);
    if (elSnap) return elSnap;

    const rect =
      paywallAnchorRect ??
      fallbackAnchorRef?.current?.getBoundingClientRect() ??
      null;
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;

    const isDark = document.documentElement.classList.contains('dark');
    return {
      rect,
      borderRadius: '12px',
      backgroundColor: isDark ? 'rgb(30, 41, 59)' : 'rgb(241, 245, 249)',
      borderColor: isDark ? 'rgb(51, 65, 85)' : 'rgb(226, 232, 240)',
    };
  }, [paywallAnchorEl, paywallAnchorRect, fallbackAnchorRef]);

  const computeModalGeometry = useCallback((contentHeight: number) => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const isMobile = vw < 640;

    if (isMobile) {
      const width = vw;
      const maxSheetHeight = Math.max(320, Math.round(vh * 0.9));
      const height = Math.min(Math.max(340, contentHeight), maxSheetHeight);
      const left = 0;
      const top = Math.max(24, vh - height);
      return { left, top, width, height, isMobile: true };
    }

    const width = Math.min(540, Math.max(320, vw - 32));
    const height = Math.min(Math.max(360, contentHeight), vh - 32);
    const left = Math.round((vw - width) / 2);
    const top = Math.round(Math.max(16, (vh - height) / 2));
    return { left, top, width, height, isMobile: false };
  }, []);

  const beginShrink = useCallback(() => {
    if (phase === 'closed' || phase === 'closing') return;
    activeMorphRef.current?.cancel();
    activeMorphRef.current = null;

    const shellEl = shellRef.current;
    const targetSnap = getFallbackSnapshot() ?? startSnapshotRef.current;
    if (!shellEl || !targetSnap) {
      setPhase('closed');
      setSettledRect(null);
      closePaywall();
      return;
    }

    const fromRect = shellEl.getBoundingClientRect();
    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

    setModalWidth(fromRect.width);
    setPhase('closing');

    const morph = runPixelCloseMorph({
      shellEl,
      iconEl: iconRef.current,
      contentEl: contentRef.current,
      backdropEl: backdropRef.current,
      fromRect: {
        left: fromRect.left,
        top: fromRect.top,
        width: fromRect.width,
        height: fromRect.height,
      },
      fromTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: isMobile ? '28px 28px 0px 0px' : '28px',
        boxShadow: surface.modalShadow,
      },
      target: targetSnap,
    });
    activeMorphRef.current = morph;

    void morph.finished.then(() => {
      if (activeMorphRef.current !== morph) return;
      activeMorphRef.current = null;
      setPhase('closed');
      setSettledRect(null);
      closePaywall();
    });
  }, [phase, getFallbackSnapshot, closePaywall]);

  useEffect(() => {
    if (isPaywallOpen) {
      if (phase === 'closed' || phase === 'closing') {
        activeMorphRef.current?.cancel();
        activeMorphRef.current = null;
        startSnapshotRef.current = getFallbackSnapshot();
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
        setModalWidth(vw < 640 ? vw : Math.min(540, Math.max(320, vw - 32)));
        setSettledRect(null);
        setPhase('opening');
      }
    } else if (phase === 'opening' || phase === 'open') {
      beginShrink();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaywallOpen]);

  useLayoutEffect(() => {
    if (phase !== 'opening') return;
    const shellEl = shellRef.current;
    const contentEl = contentRef.current;
    const start = startSnapshotRef.current ?? getFallbackSnapshot();
    if (!shellEl || !contentEl) {
      setPhase('open');
      return;
    }

    const endRect = computeModalGeometry(contentEl.offsetHeight || 520);
    if (!start) {
      setSettledRect({ left: endRect.left, top: endRect.top, width: endRect.width });
      if (iconRef.current) iconRef.current.style.opacity = '0';
      if (contentEl) {
        contentEl.style.opacity = '1';
        contentEl.style.transform = 'none';
      }
      if (backdropRef.current) backdropRef.current.style.opacity = '1';
      setPhase('open');
      return;
    }

    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);

    const morph = runPixelOpenMorph({
      shellEl,
      iconEl: iconRef.current,
      contentEl,
      backdropEl: backdropRef.current,
      start,
      endRect: {
        left: endRect.left,
        top: endRect.top,
        width: endRect.width,
        height: endRect.height,
      },
      endTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: endRect.isMobile ? '28px 28px 0px 0px' : '28px',
        boxShadow: surface.modalShadow,
      },
    });
    activeMorphRef.current = morph;

    void morph.finished.then(() => {
      if (activeMorphRef.current !== morph) return;
      morph.cancel();
      activeMorphRef.current = null;
      setSettledRect({
        left: endRect.left,
        top: endRect.top,
        width: endRect.width,
      });
      if (iconRef.current) {
        iconRef.current.style.opacity = '0';
      }
      if (contentEl) {
        contentEl.style.opacity = '1';
        contentEl.style.transform = 'none';
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = '1';
      }
      setPhase('open');
    });
  }, [phase, getFallbackSnapshot, computeModalGeometry]);

  useEffect(() => {
    if (phase !== 'open') return;
    const syncCenter = () => {
      const contentEl = contentRef.current;
      if (!contentEl) return;
      const rect = computeModalGeometry(contentEl.offsetHeight || 520);
      setModalWidth(rect.width);
      setSettledRect({ left: rect.left, top: rect.top, width: rect.width });
    };
    window.addEventListener('resize', syncCenter);
    return () => window.removeEventListener('resize', syncCenter);
  }, [phase, computeModalGeometry]);

  useEffect(() => {
    if (phase === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        beginShrink();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [phase, beginShrink]);

  useEffect(() => {
    return () => {
      activeMorphRef.current?.cancel();
    };
  }, []);

  if (phase === 'closed' || typeof document === 'undefined') return null;

  const featureNameMap: Record<Exclude<GatedFeatureKey, 'plan'>, string> = {
    quiz: copy.navQuiz,
    flashcards: copy.navFlashcards,
    challenge: copy.navChallenge,
    'new-topic': copy.newTopicBtn,
    roadmap: copy.sidebarTitle,
    'ask-tutor': copy.askTutorHeading,
  };

  const triggeredFeatureLabel =
    paywallFeature && paywallFeature !== 'plan'
      ? featureNameMap[paywallFeature]
      : null;

  return createPortal(
    <div
      className="fixed inset-0 z-70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
    >
      {/* Dimming Backdrop */}
      <div
        ref={backdropRef}
        onClick={beginShrink}
        style={{ opacity: phase === 'open' ? 1 : undefined }}
        className="fixed inset-0 bg-slate-950/45 dark:bg-black/65 backdrop-blur-[3px]"
      />

      {/* Shared-Element Morphing Container Shell */}
      <div
        ref={shellRef}
        style={
          phase === 'open' && settledRect
            ? typeof window !== 'undefined' && window.innerWidth < 640
              ? {
                  position: 'fixed',
                  left: '0px',
                  right: '0px',
                  bottom: '0px',
                  width: '100%',
                  maxHeight: '90dvh',
                  overflowY: 'auto',
                  zIndex: 71,
                }
              : {
                  position: 'fixed',
                  left: `${settledRect.left}px`,
                  top: `${settledRect.top}px`,
                  width: `${settledRect.width}px`,
                  maxHeight: 'calc(100dvh - 32px)',
                  overflowY: 'auto',
                  zIndex: 71,
                }
            : {
                position: 'fixed',
                overflow: 'hidden',
                zIndex: 71,
              }
        }
        className="squircle bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-[28px] rounded-b-none sm:rounded-[28px] shadow-2xl shadow-slate-950/25 dark:shadow-black/65 origin-center"
      >
        {/* Stage 1 & 2 Centered Trigger Icon */}
        <div
          ref={iconRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{ opacity: phase === 'open' ? 0 : undefined }}
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[11px] bg-[var(--lf-accent-soft)] text-[var(--lf-accent-text)]">
            {isGated ? (
              <Lock className="w-4 h-4 stroke-[2.25]" />
            ) : (
              <Crown className="w-4 h-4 stroke-[2.25]" />
            )}
          </span>
        </div>

        {/* Fixed-Width Inner Content */}
        <div
          ref={contentRef}
          style={
            phase === 'open'
              ? { width: '100%' }
              : {
                  position: 'relative',
                  left: '50%',
                  width: `${modalWidth}px`,
                  transform: 'translateX(-50%)',
                }
          }
          className="p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-7 space-y-5"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-[14px] bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-[var(--lf-accent-text)]" />
              </div>
              <div className="min-w-0">
                <h2
                  id="subscription-modal-title"
                  className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  {copy.subModalTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                  {copy.subModalSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={beginShrink}
              aria-label={copy.close}
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[12px] lf-smooth-surface shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Contextual Trigger Banner */}
          {triggeredFeatureLabel && isGated && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[14px] bg-amber-50 dark:bg-amber-950/45 border border-amber-200/80 dark:border-amber-800/70 text-xs sm:text-sm font-medium text-amber-950 dark:text-amber-100">
              <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span className="break-words min-w-0">
                {copy.subLockedFeatureNotice(triggeredFeatureLabel)}
              </span>
            </div>
          )}

          {/* Pricing Block */}
          <div className="p-4 sm:p-5 rounded-[20px] bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--lf-accent-soft-text)] tabular-nums">
                {copy.subPriceDisplay}
              </div>
              <p className="text-xs text-[var(--lf-accent-text)] font-medium mt-0.5">
                {copy.subPriceSub}
              </p>
            </div>
            {isSubscribed && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{copy.subSubscribedBadge}</span>
              </span>
            )}
          </div>

          {/* Pro vs Free Breakdown */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {copy.subIncludedTitle}
              </h3>
              <ul className="space-y-2">
                {copy.subIncludedItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                  >
                    <span className="mt-0.5 w-4 h-4 rounded-[6px] bg-[var(--lf-accent-soft)] text-[var(--lf-accent-text)] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {copy.subAlwaysFreeTitle}
              </h3>
              <ul className="space-y-1.5">
                {copy.subAlwaysFreeItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Primary Subscribe / Reset Demo CTA */}
          <div className="space-y-2.5">
            {!isSubscribed ? (
              <button
                type="button"
                onClick={() => {
                  unlockDemoSubscription();
                  beginShrink();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] rounded-[14px] lf-smooth-surface cursor-pointer active:scale-[0.99]"
              >
                <Unlock className="w-4 h-4 shrink-0" />
                <span>{copy.subSubscribeDemoBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetDemoSubscription}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[14px] lf-smooth-surface cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{copy.subResetDemoBtn}</span>
              </button>
            )}
          </div>

          {/* Developer / Demo Toggle for Testing Locked vs Unlocked States */}
          <div className="p-3.5 sm:p-4 rounded-[18px] bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {copy.subDevSectionTitle}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {copy.subFreeAccessToggleLabel}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={freeAccessMode}
                aria-label={copy.subFreeAccessToggleLabel}
                onClick={() => setFreeAccessMode(!freeAccessMode)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
                  freeAccessMode
                    ? 'bg-emerald-600 border-emerald-600'
                    : 'bg-slate-300 dark:bg-slate-700 border-slate-300 dark:border-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    freeAccessMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {copy.subFreeAccessToggleDesc}
            </p>
            <p
              className={`text-xs font-medium leading-relaxed ${
                freeAccessMode
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {freeAccessMode ? copy.subFreeModeBanner : copy.subGatedBanner}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
