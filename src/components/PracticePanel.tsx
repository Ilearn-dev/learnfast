import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  Loader2,
  RotateCw,
  XCircle,
} from 'lucide-react';
import {
  DailyChallenge,
  Flashcard,
  GradingFeedback,
  Language,
  QuizQuestion,
} from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { fetchJson } from '../utils/apiClient';

export type PracticeMode = 'quiz' | 'flashcards' | 'challenge';

interface PracticePanelProps {
  language: Language;
  currentTopic: string;
  mode: PracticeMode;
  quizzes: QuizQuestion[];
  flashcards: Flashcard[];
  dueFlashcards: Flashcard[];
  dailyChallenge: DailyChallenge | null;
  isLoadingPractice: boolean;
  practiceError: string | null;
  isLoadingChallenge: boolean;
  challengeError: string | null;
  onRateFlashcard: (cardId: string, rating: 'hard' | 'good' | 'easy') => void;
  onRetryPractice: (target: 'quiz' | 'flashcards') => void;
  onStartDailyChallenge: () => void;
}

export const PracticePanel: React.FC<PracticePanelProps> = ({
  language,
  currentTopic,
  mode,
  quizzes,
  flashcards,
  dueFlashcards,
  dailyChallenge,
  isLoadingPractice,
  practiceError,
  isLoadingChallenge,
  challengeError,
  onRateFlashcard,
  onRetryPractice,
  onStartDailyChallenge,
}) => {
  const copy = UI_COPY[language];

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [textAnswer, setTextAnswer] = useState('');
  const [grading, setGrading] = useState<GradingFeedback | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});
  const isGradingRef = useRef(false);

  // Flashcard state
  const [cardScope, setCardScope] = useState<'lesson' | 'due'>('lesson');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const activeQuestions =
    mode === 'challenge' ? (dailyChallenge?.questions ?? []) : quizzes;
  const safeQuizIdx =
    activeQuestions.length > 0 ? Math.min(quizIndex, activeQuestions.length - 1) : 0;
  const currentQuestion = activeQuestions[safeQuizIdx];

  const activeCards =
    cardScope === 'due' && dueFlashcards.length > 0 ? dueFlashcards : flashcards;
  const safeCardIdx =
    activeCards.length > 0 ? Math.min(cardIndex, activeCards.length - 1) : 0;
  const currentCard = activeCards[safeCardIdx];

  useEffect(() => {
    setQuizIndex(0);
    setSelectedOption('');
    setTextAnswer('');
    setGrading(null);
  }, [quizzes, mode, dailyChallenge]);

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
  }, [flashcards, cardScope]);

  const masteredCount = activeQuestions.filter((q) => masteredIds[q.id]).length;

  const handleGradeQuestion = async (choiceOverride?: string) => {
    if (!currentQuestion || isGradingRef.current || Boolean(grading)) return;

    const answer =
      choiceOverride !== undefined
        ? choiceOverride
        : currentQuestion.options && currentQuestion.options.length > 0
        ? selectedOption
        : textAnswer.trim();

    if (!answer) return;

    if (currentQuestion.options && currentQuestion.options.length > 0) {
      const isRight =
        answer.trim().toLowerCase() === currentQuestion.correctAnswer.trim().toLowerCase();
      setGrading({
        verdict: isRight ? 'correct' : 'incorrect',
        whyItWorks: currentQuestion.explanation || currentQuestion.correctAnswer,
        misconception: isRight ? '' : currentQuestion.misconceptionNote || '',
        workedExample: currentQuestion.workedExample || '',
        followUpQuestion: isRight ? '' : currentQuestion.hint || '',
      });
      if (isRight) {
        setMasteredIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
      }
      return;
    }

    isGradingRef.current = true;
    setIsGrading(true);
    try {
      const data = await fetchJson<GradingFeedback>(
        '/api/learnfast/grade',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: currentQuestion.question,
            expectedAnswer: currentQuestion.correctAnswer,
            userAnswer: answer,
            lessonContext: currentQuestion.explanation,
            language,
          }),
        },
        { fallbackError: copy.errorTitle }
      );
      setGrading(data);
      if (data.verdict === 'correct') {
        setMasteredIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
      }
    } catch {
      const isExact =
        answer.trim().toLowerCase() === currentQuestion.correctAnswer.trim().toLowerCase();
      setGrading({
        verdict: isExact ? 'correct' : 'incorrect',
        whyItWorks: currentQuestion.explanation || currentQuestion.correctAnswer,
        misconception: currentQuestion.misconceptionNote || '',
        workedExample: currentQuestion.workedExample || '',
        followUpQuestion: currentQuestion.hint || '',
      });
    } finally {
      isGradingRef.current = false;
      setIsGrading(false);
    }
  };

  const handlePrevQuestion = () => {
    if (activeQuestions.length === 0) return;
    setQuizIndex((prev) => (prev - 1 + activeQuestions.length) % activeQuestions.length);
    setSelectedOption('');
    setTextAnswer('');
    setGrading(null);
  };

  const handleNextQuestion = () => {
    if (activeQuestions.length === 0) return;
    setQuizIndex((prev) => (prev + 1) % activeQuestions.length);
    setSelectedOption('');
    setTextAnswer('');
    setGrading(null);
  };

  const handleRateCard = (rating: 'hard' | 'good' | 'easy') => {
    if (!currentCard) return;
    onRateFlashcard(currentCard.id, rating);
    setIsFlipped(false);
    if (activeCards.length > 1) {
      setCardIndex((prev) => (prev + 1) % activeCards.length);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] p-4 sm:p-7 lg:p-9 space-y-5 sm:space-y-6 lf-smooth-surface">
      {/* QUIZ & DAILY CHALLENGE BODY */}
      {(mode === 'quiz' || mode === 'challenge') && (
        <>
          {mode === 'challenge' && isLoadingChallenge ? (
            <div className="py-12 sm:py-16 flex flex-col items-center justify-center text-center gap-3">
              <Loader2 className="w-6 h-6 text-[var(--lf-accent-text)] animate-spin" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {copy.loadingChallenge}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words max-w-full">
                {currentTopic}
              </p>
            </div>
          ) : mode === 'challenge' && challengeError ? (
            <div className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/50 rounded-[16px] space-y-4 text-sm text-red-900 dark:text-red-100">
              <div className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold">{copy.errorTitle}</div>
                  <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed break-words">
                    {challengeError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoadingChallenge}
                onClick={onStartDailyChallenge}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{copy.quizRetry}</span>
              </button>
            </div>
          ) : mode === 'challenge' && !dailyChallenge ? (
            <div className="py-10 sm:py-12 flex flex-col items-center justify-center text-center gap-4">
              <Flame className="w-7 h-7 text-[var(--lf-accent-text)]" />
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100 break-words max-w-full">
                {currentTopic}
              </p>
              <button
                type="button"
                disabled={isLoadingChallenge}
                onClick={onStartDailyChallenge}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span>{copy.startChallengeBtn}</span>
              </button>
            </div>
          ) : mode === 'quiz' && isLoadingPractice && quizzes.length === 0 ? (
            <div className="py-12 sm:py-16 flex flex-col items-center justify-center text-center gap-3">
              <Loader2 className="w-6 h-6 text-[var(--lf-accent-text)] animate-spin" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {copy.loadingQuiz}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words max-w-full">
                {currentTopic}
              </p>
            </div>
          ) : mode === 'quiz' && practiceError && quizzes.length === 0 ? (
            <div className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/50 rounded-[16px] space-y-4 text-sm text-red-900 dark:text-red-100">
              <div className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold">{copy.errorTitle}</div>
                  <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed break-words">
                    {practiceError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoadingPractice}
                onClick={() => onRetryPractice('quiz')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{copy.quizRetry}</span>
              </button>
            </div>
          ) : (
            <>
              {mode === 'challenge' && dailyChallenge && (
                <div className="p-4 sm:p-5 bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] rounded-[16px] space-y-2.5 lf-smooth-surface">
                  <div className="flex items-start justify-between gap-3 text-sm font-semibold text-[var(--lf-accent-soft-text)]">
                    <span className="inline-flex items-start sm:items-center gap-2 min-w-0">
                      <Flame className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0 mt-0.5 sm:mt-0" />
                      <span className="break-words">{dailyChallenge.title}</span>
                    </span>
                    <span className="text-xs tabular-nums whitespace-nowrap shrink-0">
                      {dailyChallenge.estimatedMinutes} {copy.minutesUnit}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--lf-accent-text)] break-words">
                    {dailyChallenge.focusTopic || currentTopic}
                  </p>
                  <p className="text-sm text-[var(--lf-accent-soft-text)] opacity-90 leading-relaxed break-words">
                    {dailyChallenge.miniTask}
                  </p>
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      disabled={isLoadingChallenge}
                      onClick={onStartDailyChallenge}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-[var(--lf-accent-soft-text)] bg-white dark:bg-slate-900 hover:bg-[var(--lf-accent-soft-hover)] disabled:opacity-50 rounded-[10px] lf-smooth-surface cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{copy.refreshChallenge}</span>
                    </button>
                  </div>
                </div>
              )}

              {currentQuestion ? (
                <div className="space-y-5 sm:space-y-6">
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {safeQuizIdx + 1} / {activeQuestions.length}
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {copy.quizScore(masteredCount, activeQuestions.length)}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-relaxed break-words">
                    {currentQuestion.question}
                  </h3>

                  {currentQuestion.options && currentQuestion.options.length > 0 ? (
                    <div className="space-y-3">
                      {currentQuestion.options.map((opt, idx) => {
                        const isSelected = selectedOption === opt;
                        const isCorrectOption =
                          opt.trim().toLowerCase() ===
                          currentQuestion.correctAnswer.trim().toLowerCase();

                        let btnStyle =
                          'bg-slate-50 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
                        if (grading) {
                          if (isCorrectOption) {
                            btnStyle =
                              'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100 font-medium';
                          } else if (isSelected && !isCorrectOption) {
                            btnStyle =
                              'bg-red-50 dark:bg-red-950/60 border-red-400 dark:border-red-700 text-red-950 dark:text-red-100';
                          } else {
                            btnStyle =
                              'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-500';
                          }
                        } else if (isSelected) {
                          btnStyle =
                            'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)] text-[var(--lf-accent-soft-text)] font-medium';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={Boolean(grading)}
                            onClick={() => {
                              setSelectedOption(opt);
                              void handleGradeQuestion(opt);
                            }}
                            className={`w-full text-left px-3.5 py-3 sm:px-4 sm:py-3.5 min-h-[48px] text-sm sm:text-[15px] border rounded-[14px] lf-smooth-surface flex items-start gap-2.5 sm:gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                          >
                            <span className="font-mono text-xs mt-1 text-slate-500 dark:text-slate-400 shrink-0">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="flex-1 min-w-0 break-words leading-relaxed">
                              {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleGradeQuestion();
                      }}
                      className="space-y-3"
                    >
                      <input
                        type="text"
                        value={textAnswer}
                        onChange={(e) => setTextAnswer(e.target.value)}
                        placeholder={copy.activeCheckPlaceholder}
                        disabled={Boolean(grading)}
                        className="w-full px-3.5 sm:px-4 py-3 min-h-[46px] text-sm sm:text-[15px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[var(--lf-accent)] focus:bg-white dark:focus:bg-slate-900"
                      />
                      {!grading && (
                        <button
                          type="submit"
                          disabled={!textAnswer.trim() || isGrading}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
                        >
                          {isGrading && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>{copy.quizSubmit}</span>
                        </button>
                      )}
                    </form>
                  )}

                  {grading && (
                    <div
                      className={`p-4 sm:p-5 rounded-[16px] space-y-2.5 text-sm leading-relaxed break-words ${
                        grading.verdict === 'correct'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
                          : grading.verdict === 'partial'
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100'
                          : 'bg-red-50 dark:bg-red-950/50 text-red-950 dark:text-red-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        {grading.verdict === 'correct' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        ) : grading.verdict === 'partial' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
                        )}
                        <span>
                          {grading.verdict === 'correct'
                            ? copy.verdictCorrect
                            : grading.verdict === 'partial'
                            ? copy.verdictPartial
                            : copy.verdictIncorrect}
                        </span>
                      </div>

                      <p>
                        <span className="font-semibold">{copy.whyItWorks}: </span>
                        {grading.whyItWorks}
                      </p>

                      {grading.misconception && (
                        <p>
                          <span className="font-semibold">{copy.misconceptionLabel}: </span>
                          {grading.misconception}
                        </p>
                      )}

                      {grading.workedExample && (
                        <p className="font-mono text-xs bg-white/75 dark:bg-slate-900/80 p-3 rounded-[10px] overflow-x-auto max-w-full break-words">
                          {grading.workedExample}
                        </p>
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setGrading(null);
                            setSelectedOption('');
                            setTextAnswer('');
                          }}
                          className="flex-1 sm:flex-initial inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] text-xs font-medium bg-white/85 dark:bg-slate-900 hover:bg-white dark:hover:bg-slate-800 rounded-[10px] cursor-pointer"
                        >
                          {copy.quizRetry}
                        </button>
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] rounded-[10px] lf-smooth-surface cursor-pointer"
                        >
                          <span>{copy.quizNext}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {activeQuestions.length > 1 && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={handlePrevQuestion}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>{copy.quizPrev}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{copy.quizNext}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 sm:py-12 flex flex-col items-center justify-center text-center gap-4">
                  <HelpCircle className="w-7 h-7 text-[var(--lf-accent-text)]" />
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {copy.emptyQuizText}
                  </p>
                  <button
                    type="button"
                    disabled={isLoadingPractice || isLoadingChallenge}
                    onClick={() =>
                      mode === 'challenge'
                        ? onStartDailyChallenge()
                        : onRetryPractice('quiz')
                    }
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>
                      {mode === 'challenge' ? copy.startChallengeBtn : copy.generateQuizBtn}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* FLASHCARDS BODY */}
      {mode === 'flashcards' && (
        <div className="space-y-5 sm:space-y-6">
          {dueFlashcards.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-[12px]">
                <button
                  type="button"
                  onClick={() => setCardScope('lesson')}
                  className={`px-3 py-2 min-h-[40px] rounded-[9px] font-medium cursor-pointer ${
                    cardScope === 'lesson'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {copy.navLesson} ({flashcards.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCardScope('due')}
                  className={`px-3 py-2 min-h-[40px] rounded-[9px] font-medium cursor-pointer ${
                    cardScope === 'due'
                      ? 'bg-amber-100 dark:bg-amber-900/70 text-amber-950 dark:text-amber-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {copy.dueForReview} ({dueFlashcards.length})
                </button>
              </div>
            </div>
          )}

          {isLoadingPractice && activeCards.length === 0 ? (
            <div className="py-12 sm:py-16 flex flex-col items-center justify-center text-center gap-3">
              <Loader2 className="w-6 h-6 text-[var(--lf-accent-text)] animate-spin" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {copy.loadingFlashcards}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words max-w-full">
                {currentTopic}
              </p>
            </div>
          ) : practiceError && activeCards.length === 0 ? (
            <div className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/50 rounded-[16px] space-y-4 text-sm text-red-900 dark:text-red-100">
              <div className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold">{copy.errorTitle}</div>
                  <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed break-words">
                    {practiceError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoadingPractice}
                onClick={() => onRetryPractice('flashcards')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{copy.quizRetry}</span>
              </button>
            </div>
          ) : currentCard ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="shrink-0">
                  {safeCardIdx + 1} / {activeCards.length}
                </span>
                <span className="truncate text-right">{copy.flashcardFlipHint}</span>
              </div>

              <div className="w-full overflow-visible">
                <button
                  type="button"
                  onClick={() => setIsFlipped((f) => !f)}
                  className="w-full h-60 sm:h-72 perspective-1000 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] rounded-[20px] block"
                  aria-label="Flip flashcard"
                >
                  <div
                    className={`relative w-full h-full transition-transform duration-500 lf-ease preserve-3d ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* Front */}
                    <div className="absolute inset-0 backface-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[20px] p-4 sm:p-8 flex flex-col justify-between gap-2 overflow-y-auto">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                        <span className="font-semibold text-[var(--lf-accent-text)]">
                          {copy.flashcardFront}
                        </span>
                        {currentCard.bilingualTerm && (
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-400 truncate max-w-[60%]">
                            {currentCard.bilingualTerm}
                          </span>
                        )}
                      </div>
                      <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug text-center px-1 sm:px-3 break-words my-auto">
                        {currentCard.front}
                      </p>
                      <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 shrink-0">
                        <RotateCw className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{copy.flashcardFlipHint}</span>
                      </div>
                    </div>

                    {/* Back */}
                    <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[var(--lf-accent-soft)] border border-[var(--lf-accent-border)] rounded-[20px] p-4 sm:p-8 flex flex-col justify-between gap-2 overflow-y-auto">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--lf-accent-text)] shrink-0">
                        <span className="font-semibold">{copy.flashcardBack}</span>
                        <span className="tabular-nums shrink-0">
                          {currentCard.intervalDays}d
                        </span>
                      </div>
                      <div className="space-y-2.5 text-center px-1 sm:px-2 my-auto min-w-0">
                        <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed break-words">
                          {currentCard.back}
                        </p>
                        {currentCard.example && (
                          <p className="text-xs font-mono text-[var(--lf-accent-soft-text)] bg-white/85 dark:bg-slate-900/85 px-3 py-2 rounded-[10px] inline-block max-w-full break-words">
                            {currentCard.example}
                          </p>
                        )}
                      </div>
                      <div className="text-center text-[11px] sm:text-xs text-[var(--lf-accent-text)] shrink-0">
                        {copy.nextReviewSchedule}
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {isFlipped && (
                <div className="grid grid-cols-1 min-[410px]:grid-cols-3 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleRateCard('hard')}
                    className="px-2.5 py-2.5 min-h-[44px] text-xs font-semibold text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 rounded-[12px] lf-smooth-surface whitespace-nowrap cursor-pointer"
                  >
                    {copy.rateHard}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard('good')}
                    className="px-2.5 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-soft-text)] bg-[var(--lf-accent-soft)] hover:bg-[var(--lf-accent-soft-hover)] rounded-[12px] lf-smooth-surface whitespace-nowrap cursor-pointer"
                  >
                    {copy.rateGood}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard('easy')}
                    className="px-2.5 py-2.5 min-h-[44px] text-xs font-semibold text-emerald-900 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-[12px] lf-smooth-surface whitespace-nowrap cursor-pointer"
                  >
                    {copy.rateEasy}
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCardIndex(
                        (prev) => (prev - 1 + activeCards.length) % activeCards.length
                      );
                    }}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 sm:bg-transparent dark:bg-slate-800 sm:dark:bg-transparent hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-[10px] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span>{copy.quizPrev}</span>
                  </button>
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                    {currentCard.lessonTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCardIndex((prev) => (prev + 1) % activeCards.length);
                    }}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 sm:bg-transparent dark:bg-slate-800 sm:dark:bg-transparent hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-[10px] cursor-pointer"
                  >
                    <span>{copy.quizNext}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
                <p className="sm:hidden text-center text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentCard.lessonTitle}
                </p>
              </div>
            </>
          ) : (
            <div className="py-10 sm:py-12 flex flex-col items-center justify-center text-center gap-4">
              <BookOpen className="w-7 h-7 text-[var(--lf-accent-text)]" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {copy.emptyFlashcardsText}
              </p>
              <button
                type="button"
                disabled={isLoadingPractice}
                onClick={() => onRetryPractice('flashcards')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-50 rounded-[12px] lf-smooth-surface cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{copy.generateFlashcardsBtn}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
