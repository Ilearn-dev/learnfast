import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, FileText, Paperclip, Plus, X } from 'lucide-react';
import { AttachedMaterial, Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import {
  captureElementSnapshot,
  getSurfaceThemeColors,
  PixelMorphHandle,
  PixelSnapshot,
  runPixelCloseMorph,
  runPixelOpenMorph,
} from '../utils/pixelMorph';

interface NewTopicLaunchModalProps {
  isOpen: boolean;
  language: Language;
  getAnchorEl: () => HTMLElement | null;
  getAnchorRect: () => DOMRect | null;
  onClose: () => void;
  onSubmitIntake: (text: string, attachment: AttachedMaterial | null) => void;
}

type MorphPhase = 'closed' | 'opening' | 'open' | 'closing';

const MAX_FILE_BYTES = 8 * 1024 * 1024;

export const NewTopicLaunchModal: React.FC<NewTopicLaunchModalProps> = ({
  isOpen,
  language,
  getAnchorEl,
  getAnchorRect,
  onClose,
  onSubmitIntake,
}) => {
  const copy = UI_COPY[language];
  const [phase, setPhase] = useState<MorphPhase>('closed');
  const [modalWidth, setModalWidth] = useState(720);
  const [settledRect, setSettledRect] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);

  const [inputText, setInputText] = useState('');
  const [attachment, setAttachment] = useState<AttachedMaterial | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const startSnapshotRef = useRef<PixelSnapshot | null>(null);
  const activeMorphRef = useRef<PixelMorphHandle | null>(null);
  const pendingSubmitRef = useRef<{
    text: string;
    attachment: AttachedMaterial | null;
  } | null>(null);

  const getFallbackSnapshot = useCallback((): PixelSnapshot | null => {
    const elSnap = captureElementSnapshot(getAnchorEl());
    if (elSnap) return elSnap;
    const rect = getAnchorRect();
    if (!rect) return null;
    const isDark = document.documentElement.classList.contains('dark');
    return {
      rect,
      borderRadius: '12px',
      backgroundColor: isDark ? 'rgba(12, 74, 110, 0.42)' : 'rgb(240, 249, 255)',
      borderColor: isDark ? 'rgb(7, 89, 133)' : 'rgb(186, 230, 253)',
    };
  }, [getAnchorEl, getAnchorRect]);

  const computeModalGeometry = useCallback((contentHeight: number) => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const isMobile = vw < 640;

    if (isMobile) {
      const width = vw;
      const maxSheetHeight = Math.max(300, Math.round(vh * 0.9));
      const height = Math.min(Math.max(300, contentHeight), maxSheetHeight);
      const left = 0;
      const top = Math.max(24, vh - height);
      return { left, top, width, height, isMobile: true };
    }

    const width = Math.min(720, Math.max(320, vw - 32));
    const height = Math.min(Math.max(280, contentHeight), vh - 32);
    const left = Math.round((vw - width) / 2);
    const top = Math.round(Math.max(16, (vh - height) / 2));
    return { left, top, width, height, isMobile: false };
  }, []);

  const beginShrink = useCallback(
    (pendingSubmission?: { text: string; attachment: AttachedMaterial | null }) => {
      if (phase === 'closed' || phase === 'closing') return;
      activeMorphRef.current?.cancel();
      activeMorphRef.current = null;

      pendingSubmitRef.current = pendingSubmission ?? null;

      const shellEl = shellRef.current;
      const targetSnap = getFallbackSnapshot() ?? startSnapshotRef.current;
      if (!shellEl || !targetSnap) {
        setPhase('closed');
        onClose();
        if (pendingSubmission) {
          onSubmitIntake(pendingSubmission.text, pendingSubmission.attachment);
        }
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
        const submitPayload = pendingSubmitRef.current;
        pendingSubmitRef.current = null;
        setPhase('closed');
        setSettledRect(null);
        onClose();
        if (submitPayload) {
          onSubmitIntake(submitPayload.text, submitPayload.attachment);
        }
      });
    },
    [phase, getFallbackSnapshot, onClose, onSubmitIntake]
  );

  useEffect(() => {
    if (isOpen) {
      if (phase === 'closed' || phase === 'closing') {
        activeMorphRef.current?.cancel();
        activeMorphRef.current = null;
        pendingSubmitRef.current = null;
        startSnapshotRef.current = getFallbackSnapshot();
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
        setModalWidth(vw < 640 ? vw : Math.min(720, Math.max(320, vw - 32)));
        setSettledRect(null);
        setInputText('');
        setAttachment(null);
        setFileError(null);
        setPhase('opening');
      }
    } else if (phase === 'opening' || phase === 'open') {
      beginShrink();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Stage 1 (0–80ms Pop) + Stage 2 (80–380ms Expand & Icon-to-Content Crossfade)
  useLayoutEffect(() => {
    if (phase !== 'opening') return;
    const shellEl = shellRef.current;
    const contentEl = contentRef.current;
    const start = startSnapshotRef.current ?? getFallbackSnapshot();
    if (!shellEl || !contentEl || !start) {
      setPhase('open');
      return;
    }

    const endRect = computeModalGeometry(contentEl.offsetHeight);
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
        contentEl.style.transform = 'translateX(-50%) scale(1)';
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = '1';
      }
      setPhase('open');
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 30);
    });
  }, [phase, getFallbackSnapshot, computeModalGeometry]);

  // Recenter / re-anchor smoothly on viewport resize
  useEffect(() => {
    if (phase !== 'open') return;
    const syncCenter = () => {
      const contentEl = contentRef.current;
      if (!contentEl) return;
      const rect = computeModalGeometry(contentEl.offsetHeight || 420);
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError(null);

    if (file.size > MAX_FILE_BYTES) {
      setFileError(copy.fileReadError);
      return;
    }

    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isText =
      file.type.startsWith('text/') ||
      lower.endsWith('.txt') ||
      lower.endsWith('.md') ||
      lower.endsWith('.csv') ||
      lower.endsWith('.json');

    if (!isPdf && !isText) {
      setFileError(copy.fileReadError);
      return;
    }

    try {
      if (isPdf) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = typeof reader.result === 'string' ? reader.result : '';
            const commaIdx = res.indexOf(',');
            resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
          };
          reader.onerror = () => reject(new Error('Failed to read PDF'));
          reader.readAsDataURL(file);
        });
        setAttachment({
          fileName: file.name,
          mimeType: 'application/pdf',
          base64Data,
        });
      } else {
        const textContent = await file.text();
        setAttachment({
          fileName: file.name,
          mimeType: file.type || 'text/plain',
          textContent,
        });
      }
    } catch {
      setFileError(copy.fileReadError);
    }
  };

  const triggerSubmit = (textToSubmit: string, fileToSubmit: AttachedMaterial | null) => {
    beginShrink({ text: textToSubmit, attachment: fileToSubmit });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !attachment) || phase === 'closing') return;
    triggerSubmit(inputText.trim(), attachment);
  };

  if (phase === 'closed' || typeof document === 'undefined') return null;

  const canSubmit = Boolean(inputText.trim() || attachment) && phase !== 'closing';

  return createPortal(
    <div
      className="fixed inset-0 z-60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-topic-modal-title"
    >
      {/* Dimming Backdrop */}
      <div
        ref={backdropRef}
        onClick={() => beginShrink()}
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
                  zIndex: 61,
                }
              : {
                  position: 'fixed',
                  left: `${settledRect.left}px`,
                  top: `${settledRect.top}px`,
                  width: `${settledRect.width}px`,
                  maxHeight: 'calc(100dvh - 32px)',
                  overflowY: 'auto',
                  zIndex: 61,
                }
            : {
                position: 'fixed',
                overflow: 'hidden',
                zIndex: 61,
              }
        }
        className="squircle bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-[28px] rounded-b-none sm:rounded-[28px] shadow-2xl shadow-slate-950/25 dark:shadow-black/65 origin-center"
      >
        {/* Stage 1 & 2 Centered Trigger Icon (+) */}
        <div
          ref={iconRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{ opacity: phase === 'open' ? 0 : undefined }}
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[11px] bg-[var(--lf-accent-soft)] text-[var(--lf-accent-text)]">
            <Plus className="w-5 h-5 stroke-[2.25]" />
          </span>
        </div>

        {/* Fixed-Width Inner Content (Zero Text Squishing During Morph) */}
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
          className="p-5 sm:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-8 space-y-4 sm:space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h2
                id="new-topic-modal-title"
                className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
              >
                {copy.newTopicBtn}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {copy.startHeadline}
              </p>
            </div>
            <button
              type="button"
              onClick={() => beginShrink()}
              aria-label={copy.closeNewTopic}
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[12px] lf-smooth-surface shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              ref={textareaRef}
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                  e.preventDefault();
                  triggerSubmit(inputText.trim(), attachment);
                }
              }}
              placeholder={copy.startPlaceholder}
              aria-label={copy.startPlaceholder}
              className="w-full resize-none bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[18px] p-3.5 sm:p-4 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[var(--lf-accent)] focus:bg-white dark:focus:bg-slate-900 lf-smooth-surface leading-relaxed"
            />

            {attachment && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] rounded-[14px] text-xs font-medium text-[var(--lf-accent-soft-text)]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0" />
                  <span className="truncate">{attachment.fileName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  aria-label="Remove attached file"
                  className="w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--lf-accent-text)] hover:bg-[var(--lf-accent-soft-hover)] rounded-[8px] cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {fileError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-400">{fileError}</p>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Paperclip className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0" />
                  <span>{copy.attachFileBtn}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => beginShrink()}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 sm:bg-transparent dark:bg-slate-800 sm:dark:bg-transparent hover:bg-slate-200 sm:hover:bg-slate-100 dark:hover:bg-slate-700 sm:dark:hover:bg-slate-800 rounded-[12px] lf-smooth-surface cursor-pointer"
                >
                  {copy.closeNewTopic}
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-45 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{copy.startLearningBtn}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </form>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
              {copy.startSuggestionsLabel}:
            </span>
            {copy.startSuggestions.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={phase === 'closing'}
                onClick={() => triggerSubmit(topic, null)}
                className="px-3 py-1.5 min-h-[32px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-[10px] lf-smooth-surface whitespace-nowrap cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
