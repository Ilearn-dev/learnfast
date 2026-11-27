import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  GripVertical,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  DepthLevel,
  GradingFeedback,
  Language,
  Lesson,
  LessonSegmentId,
  LessonTierContent,
  ThemeColorId,
} from '../types/learnfast';
import { DEPTH_LEVELS, UI_COPY } from '../data/i18n';
import { DEFAULT_SEGMENT_ORDER } from '../data/themePalettes';
import { VisualDiagram } from './VisualDiagram';
import { fetchJson } from '../utils/apiClient';

interface LessonWorkspaceProps {
  language: Language;
  theme: 'light' | 'dark';
  themeColor: ThemeColorId;
  topic: string;
  lesson: Lesson;
  depth: DepthLevel;
  tierContent: LessonTierContent | undefined;
  isLoadingTier: boolean;
  hasNextLesson: boolean;
  isEditMode: boolean;
  isGated: boolean;
  segmentOrder: LessonSegmentId[];
  onChangeSegmentOrder: (nextOrder: LessonSegmentId[]) => void;
  onResetSegmentOrder: () => void;
  onClearError?: () => void;
  onSelectDepth: (depth: DepthLevel) => void;
  onNextLesson: () => void;
  onToggleComplete: () => void;
  onLockedAskTutor: (originEl?: HTMLButtonElement | null) => void;
}

export const LessonWorkspace: React.FC<LessonWorkspaceProps> = ({
  language,
  theme,
  themeColor,
  topic,
  lesson,
  depth,
  tierContent,
  isLoadingTier,
  hasNextLesson,
  isEditMode,
  isGated,
  segmentOrder,
  onChangeSegmentOrder,
  onResetSegmentOrder,
  onClearError,
  onSelectDepth,
  onNextLesson,
  onToggleComplete,
  onLockedAskTutor,
}) => {
  const copy = UI_COPY[language];

  // Active check state
  const [activeCheckInput, setActiveCheckInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSample, setShowSample] = useState(false);
  const [isGradingActiveCheck, setIsGradingActiveCheck] = useState(false);
  const [activeCheckGrade, setActiveCheckGrade] = useState<GradingFeedback | null>(null);
  const [activeCheckError, setActiveCheckError] = useState<string | null>(null);

  // Follow-up tutor Q&A state
  const [showAskTutor, setShowAskTutor] = useState(false);
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [isAskingTutor, setIsAskingTutor] = useState(false);

  // Drag-and-drop + FLIP animation state
  const [draggingId, setDraggingId] = useState<LessonSegmentId | null>(null);
  const [dragOverId, setDragOverId] = useState<LessonSegmentId | null>(null);
  const segmentRefs = useRef<Map<LessonSegmentId, HTMLDivElement | null>>(new Map());
  const prevRectsRef = useRef<Map<LessonSegmentId, DOMRect>>(new Map());
  const shouldAnimateFlipRef = useRef(false);

  useEffect(() => {
    setActiveCheckError(null);
    setActiveCheckGrade(null);
    setActiveCheckInput('');
    setShowHint(false);
    setShowSample(false);
    setTutorAnswer(null);
  }, [lesson.id]);

  const setSegmentRef = useCallback(
    (id: LessonSegmentId) => (el: HTMLDivElement | null) => {
      if (el) {
        segmentRefs.current.set(id, el);
      } else {
        segmentRefs.current.delete(id);
      }
    },
    []
  );

  const captureRectsBeforeReorder = useCallback(() => {
    const map = new Map<LessonSegmentId, DOMRect>();
    segmentRefs.current.forEach((el, id) => {
      if (el) {
        map.set(id, el.getBoundingClientRect());
      }
    });
    prevRectsRef.current = map;
    shouldAnimateFlipRef.current = true;
  }, []);

  useLayoutEffect(() => {
    if (!shouldAnimateFlipRef.current) return;
    shouldAnimateFlipRef.current = false;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const prevRects = prevRectsRef.current;
    const animatedEls: HTMLDivElement[] = [];

    segmentOrder.forEach((id) => {
      const el = segmentRefs.current.get(id);
      const prev = prevRects.get(id);
      if (!el || !prev) return;
      const next = el.getBoundingClientRect();
      const deltaY = prev.top - next.top;
      const deltaX = prev.left - next.left;
      if (Math.abs(deltaY) < 1 && Math.abs(deltaX) < 1) return;

      el.style.transition = 'none';
      el.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0)`;
      animatedEls.push(el);
    });

    if (animatedEls.length === 0) return;

    // Force reflow so browser registers inverted positions before transitioning to 0
    void document.body.offsetHeight;

    requestAnimationFrame(() => {
      animatedEls.forEach((el) => {
        el.style.transition = 'transform 460ms cubic-bezier(0.65, 0, 0.35, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
        const cleanup = (ev: TransitionEvent) => {
          if (ev.propertyName !== 'transform') return;
          el.style.transition = '';
          el.style.transform = '';
          el.removeEventListener('transitionend', cleanup);
        };
        el.addEventListener('transitionend', cleanup);
      });
    });
  }, [segmentOrder]);

  const moveSegmentToIndex = (id: LessonSegmentId, targetIndex: number) => {
    const currentIndex = segmentOrder.indexOf(id);
    if (currentIndex < 0 || currentIndex === targetIndex) return;
    captureRectsBeforeReorder();
    const updated = [...segmentOrder];
    const [moved] = updated.splice(currentIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onChangeSegmentOrder(updated);
  };

  const handleResetOrder = () => {
    captureRectsBeforeReorder();
    onResetSegmentOrder();
  };

  const isDefaultOrder = segmentOrder.every(
    (id, idx) => id === DEFAULT_SEGMENT_ORDER[idx]
  );

  const handleCheckActiveReasoning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tierContent || !activeCheckInput.trim() || isGradingActiveCheck) return;
    setIsGradingActiveCheck(true);
    setActiveCheckError(null);
    onClearError?.();
    try {
      const data = await fetchJson<GradingFeedback>(
        '/api/learnfast/grade',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: tierContent.activeCheck.prompt,
            expectedAnswer: tierContent.activeCheck.sampleAnswer,
            userAnswer: activeCheckInput.trim(),
            lessonContext: `${topic} — ${lesson.title}`,
            language,
          }),
        },
        { fallbackError: copy.errorTitle }
      );
      setActiveCheckError(null);
      setActiveCheckGrade(data);
    } catch (err: unknown) {
      setActiveCheckError(err instanceof Error ? err.message : copy.errorTitle);
    } finally {
      setIsGradingActiveCheck(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorQuestion.trim() || isAskingTutor) return;
    setIsAskingTutor(true);
    onClearError?.();
    try {
      const data = await fetchJson<{ answer: string }>(
        '/api/learnfast/ask',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: tutorQuestion.trim(),
            topic,
            lessonTitle: lesson.title,
            depth,
            language,
          }),
        },
        { fallbackError: copy.errorTitle }
      );
      setTutorAnswer(data.answer);
    } catch (err: unknown) {
      setTutorAnswer(err instanceof Error ? err.message : copy.errorTitle);
    } finally {
      setIsAskingTutor(false);
    }
  };

  const renderSegmentBody = (segmentId: LessonSegmentId) => {
    if (!tierContent) return null;

    switch (segmentId) {
      case 'diagram':
        return (
          <VisualDiagram
            diagram={tierContent.diagram}
            language={language}
            theme={theme}
            themeColor={themeColor}
          />
        );

      case 'objective':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 space-y-2.5 lf-smooth-surface">
            <h2 className="text-xs font-semibold text-[var(--lf-accent-text)]">
              {copy.objectiveHeading}
            </h2>
            <p className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              {tierContent.objective}
            </p>
          </div>
        );

      case 'explanation':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 space-y-5 lf-smooth-surface">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.explanationHeading}
            </h2>
            <ol className="space-y-4">
              {tierContent.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 sm:gap-3.5 text-[15px] sm:text-[17px] text-slate-700 dark:text-slate-300 leading-[1.7] sm:leading-[1.75]"
                >
                  <span className="mt-1 w-6 h-6 rounded-[9px] bg-[var(--lf-accent-soft)] text-[var(--lf-accent-soft-text)] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 break-words">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        );

      case 'examples':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 space-y-4 lf-smooth-surface">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.examplesHeading}
            </h2>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {tierContent.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950/70 rounded-[16px] space-y-2 border border-slate-200/60 dark:border-slate-800/80 min-w-0"
                >
                  <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                    {ex.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                    {ex.content}
                  </p>
                  {ex.codeOrFormula && (
                    <pre className="p-3 bg-white dark:bg-slate-900 rounded-[12px] text-xs font-mono text-slate-900 dark:text-slate-100 overflow-x-auto max-w-full border border-slate-200/70 dark:border-slate-800">
                      {ex.codeOrFormula}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case 'common-mistake':
        return (
          <div className="p-5 sm:p-8 bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/70 rounded-[22px] sm:rounded-[24px] space-y-2.5 lf-smooth-surface">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>{copy.commonMistakeHeading}</span>
            </div>
            <p className="text-sm sm:text-[15px] text-amber-950/90 dark:text-amber-100/90 leading-relaxed">
              {tierContent.commonMistake}
            </p>
          </div>
        );

      case 'active-check':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 space-y-4 lf-smooth-surface">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.activeCheckHeading}
            </h2>
            <p className="text-[15px] sm:text-base text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
              {tierContent.activeCheck.prompt}
            </p>

            <form onSubmit={handleCheckActiveReasoning} className="space-y-3">
              <textarea
                rows={2}
                value={activeCheckInput}
                onChange={(e) => setActiveCheckInput(e.target.value)}
                placeholder={copy.activeCheckPlaceholder}
                className="w-full px-4 py-3 text-[15px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[14px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[var(--lf-accent)] focus:bg-white dark:focus:bg-slate-900 lf-smooth-surface"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={!activeCheckInput.trim() || isGradingActiveCheck}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isGradingActiveCheck && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{copy.checkAnswerBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{copy.showHintBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSample((s) => !s)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{copy.revealSampleBtn}</span>
                </button>
              </div>
            </form>

            {showHint && (
              <p className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-[12px] text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {tierContent.activeCheck.hint}
              </p>
            )}

            {showSample && (
              <p className="p-3.5 bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] rounded-[12px] text-sm text-[var(--lf-accent-soft-text)] leading-relaxed">
                {tierContent.activeCheck.sampleAnswer}
              </p>
            )}

            {activeCheckError && (
              <p className="text-xs text-red-700 dark:text-red-400 font-medium">
                {activeCheckError}
              </p>
            )}

            {activeCheckGrade && (
              <div
                className={`p-4 rounded-[16px] space-y-2 text-sm ${
                  activeCheckGrade.verdict === 'correct'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
                    : activeCheckGrade.verdict === 'partial'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100'
                    : 'bg-red-50 dark:bg-red-950/50 text-red-950 dark:text-red-100'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {activeCheckGrade.verdict === 'correct' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  ) : activeCheckGrade.verdict === 'partial' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
                  )}
                  <span>
                    {activeCheckGrade.verdict === 'correct'
                      ? copy.verdictCorrect
                      : activeCheckGrade.verdict === 'partial'
                      ? copy.verdictPartial
                      : copy.verdictIncorrect}
                  </span>
                </div>
                <p className="leading-relaxed">{activeCheckGrade.whyItWorks}</p>
                {activeCheckGrade.misconception && (
                  <p className="text-xs leading-relaxed opacity-90">
                    <span className="font-semibold">{copy.misconceptionLabel}: </span>
                    {activeCheckGrade.misconception}
                  </p>
                )}
                {activeCheckGrade.followUpQuestion && (
                  <p className="text-xs leading-relaxed opacity-90">
                    <span className="font-semibold">{copy.followUpLabel}: </span>
                    {activeCheckGrade.followUpQuestion}
                  </p>
                )}
              </div>
            )}
          </div>
        );

      case 'ask-tutor':
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 lf-smooth-surface">
            {isGated ? (
              <button
                type="button"
                onClick={(e) => onLockedAskTutor(e.currentTarget)}
                className="w-full sm:w-auto inline-flex flex-wrap items-center justify-between sm:justify-start gap-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>{copy.askTutorToggle}</span>
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-semibold leading-none rounded-[6px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums">
                  {copy.proBadgeShort}
                </span>
              </button>
            ) : !showAskTutor && !isEditMode ? (
              <button
                type="button"
                onClick={() => setShowAskTutor(true)}
                className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[var(--lf-accent-text)] hover:underline cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{copy.askTutorToggle}</span>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--lf-accent-text)]" />
                    {copy.askTutorHeading}
                  </span>
                  {showAskTutor && (
                    <button
                      type="button"
                      onClick={() => setShowAskTutor(false)}
                      className="min-h-[36px] px-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {copy.close}
                    </button>
                  )}
                </div>
                <form onSubmit={handleAskTutor} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={tutorQuestion}
                    onChange={(e) => setTutorQuestion(e.target.value)}
                    placeholder={copy.askTutorPlaceholder}
                    className="flex-1 px-3.5 py-2.5 min-h-[44px] text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[var(--lf-accent)] focus:bg-white dark:focus:bg-slate-900 lf-smooth-surface"
                  />
                  <button
                    type="submit"
                    disabled={!tutorQuestion.trim() || isAskingTutor}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] text-sm font-medium text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isAskingTutor ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{copy.askTutorBtn}</span>
                  </button>
                </form>
                {tutorAnswer && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-[16px] text-[15px] text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {tutorAnswer}
                  </div>
                )}
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Lesson Header + Compact Difficulty Dropdown (Stacked cleanly on mobile) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-5 sm:p-8 space-y-3 lf-smooth-surface">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums min-w-0">
            <span className="font-semibold text-[var(--lf-accent-text)] break-words">{topic}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {lesson.durationMinutes} {copy.minutesUnit}
            </span>
          </div>

          <div className="relative inline-flex items-center w-full sm:w-auto shrink-0">
            <label htmlFor="lesson-depth-select" className="sr-only">
              {copy.depthHeading}
            </label>
            <select
              id="lesson-depth-select"
              aria-label={copy.depthHeading}
              value={depth}
              onChange={(e) => {
                setActiveCheckGrade(null);
                setShowHint(false);
                setShowSample(false);
                onSelectDepth(e.target.value as DepthLevel);
              }}
              className="w-full sm:w-auto appearance-none pl-3.5 pr-9 py-2 min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-[12px] lf-smooth-surface cursor-pointer focus:outline-none focus:border-[var(--lf-accent)]"
            >
              {DEPTH_LEVELS.map((tier) => (
                <option key={tier.id} value={tier.id}>
                  {language === 'en' ? tier.en : tier.ka}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-3" />
          </div>
        </div>

        <h1 className="text-xl sm:text-[30px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug [text-wrap:balance]">
          {lesson.title}
        </h1>
        <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          {lesson.objectiveSummary}
        </p>
      </section>

      {/* Edit Mode Toolbar */}
      {isEditMode && tierContent && !isLoadingTier && (
        <div className="lf-smooth-surface flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] rounded-[18px]">
          <p className="text-xs sm:text-sm font-medium text-[var(--lf-accent-soft-text)]">
            {copy.editModeHint}
          </p>
          <button
            type="button"
            onClick={handleResetOrder}
            disabled={isDefaultOrder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[var(--lf-accent-soft-text)] bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-900 border border-[var(--lf-accent-border)] disabled:opacity-45 rounded-[10px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{copy.resetLayoutBtn}</span>
          </button>
        </div>
      )}

      {/* Loading or Reorderable Lesson Segments */}
      {isLoadingTier ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] p-12 flex flex-col items-center justify-center text-center gap-3">
          <Loader2 className="w-6 h-6 text-[var(--lf-accent-text)] animate-spin" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {copy.loadingTier}
          </p>
        </div>
      ) : tierContent ? (
        <>
          <div className="space-y-6">
            {segmentOrder.map((segmentId, index) => {
              const isDragging = draggingId === segmentId;
              const isDragTarget =
                dragOverId === segmentId && draggingId !== null && draggingId !== segmentId;

              return (
                <div
                  key={segmentId}
                  ref={setSegmentRef(segmentId)}
                  draggable={isEditMode}
                  onDragStart={(e) => {
                    if (!isEditMode) return;
                    setDraggingId(segmentId);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', segmentId);
                  }}
                  onDragOver={(e) => {
                    if (!isEditMode || !draggingId) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== segmentId) {
                      setDragOverId(segmentId);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverId === segmentId) {
                      setDragOverId(null);
                    }
                  }}
                  onDrop={(e) => {
                    if (!isEditMode) return;
                    e.preventDefault();
                    const sourceId =
                      (e.dataTransfer.getData('text/plain') as LessonSegmentId) || draggingId;
                    setDraggingId(null);
                    setDragOverId(null);
                    if (sourceId && sourceId !== segmentId) {
                      const targetIndex = segmentOrder.indexOf(segmentId);
                      if (targetIndex >= 0) {
                        moveSegmentToIndex(sourceId, targetIndex);
                      }
                    }
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  className={`relative rounded-[26px] transition-[box-shadow,opacity,border-color] duration-300 lf-ease ${
                    isEditMode
                      ? isDragTarget
                        ? 'p-2.5 ring-2 ring-[var(--lf-accent)] bg-[var(--lf-accent-soft)]'
                        : isDragging
                        ? 'p-2.5 opacity-60 ring-1 ring-dashed ring-[var(--lf-accent-border)]'
                        : 'p-2.5 border border-dashed border-[var(--lf-accent-border)] bg-white/45 dark:bg-slate-900/45 hover:bg-white/80 dark:hover:bg-slate-900/80 cursor-grab active:cursor-grabbing'
                      : ''
                  }`}
                >
                  {isEditMode && (
                    <div className="flex items-center justify-between gap-3 px-2.5 pb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0" />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {copy.segmentLabels[segmentId]}
                        </span>
                      </div>

                      <div
                        className="relative inline-flex items-center shrink-0"
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <label
                          htmlFor={`seg-order-${segmentId}`}
                          className="sr-only"
                        >
                          {copy.segmentPositionLabel}
                        </label>
                        <select
                          id={`seg-order-${segmentId}`}
                          value={index}
                          onChange={(e) =>
                            moveSegmentToIndex(segmentId, Number(e.target.value))
                          }
                          aria-label={`${copy.segmentLabels[segmentId]} — ${copy.segmentPositionLabel}`}
                          className="appearance-none pl-3 pr-7 py-1 min-h-[30px] text-xs font-semibold tabular-nums text-[var(--lf-accent-soft-text)] bg-[var(--lf-accent-soft)] hover:bg-[var(--lf-accent-soft-hover)] border border-[var(--lf-accent-border)] rounded-[10px] lf-smooth-surface cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent-ring)]"
                        >
                          {segmentOrder.map((_, posIdx) => (
                            <option key={posIdx} value={posIdx}>
                              {copy.formatOrdinal(posIdx + 1)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3 h-3 text-[var(--lf-accent-text)] pointer-events-none absolute right-2" />
                      </div>
                    </div>
                  )}

                  {renderSegmentBody(segmentId)}
                </div>
              );
            })}
          </div>

          {/* Lesson Completion & Next Step Footer */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] px-5 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 lf-smooth-surface">
            <button
              type="button"
              onClick={onToggleComplete}
              className={`w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-[12px] border lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer ${
                lesson.completed
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {lesson.completed ? copy.completedLabel : copy.markComplete}
            </button>

            {hasNextLesson && (
              <button
                type="button"
                onClick={onNextLesson}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{copy.nextLessonBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};
