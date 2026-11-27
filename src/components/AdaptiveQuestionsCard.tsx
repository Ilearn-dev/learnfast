import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, RotateCw, XCircle } from 'lucide-react';
import { IntakeAnswer, IntakeQuestion, Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';

interface AdaptiveQuestionsCardProps {
  language: Language;
  topic: string;
  introNote: string;
  questions: IntakeQuestion[];
  isLoadingQuestions: boolean;
  error: string | null;
  onRetryQuestions: () => void;
  onBack: () => void;
  onGeneratePlan: (answers: IntakeAnswer[]) => void;
}

export const AdaptiveQuestionsCard: React.FC<AdaptiveQuestionsCardProps> = ({
  language,
  topic,
  introNote,
  questions,
  isLoadingQuestions,
  error,
  onRetryQuestions,
  onBack,
  onGeneratePlan,
}) => {
  const copy = UI_COPY[language];
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});

  const handleSelectOption = (questionId: string, option: string) => {
    setSelectedMap((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const answers: IntakeAnswer[] = questions.map((q) => ({
      question: q.question,
      answer: selectedMap[q.id]?.trim() || q.options?.[0] || 'Not specified',
    }));
    onGeneratePlan(answers);
  };

  const hasAtLeastOneAnswer = questions.some((q) => Boolean(selectedMap[q.id]?.trim()));

  return (
    <div className="min-h-[calc(100dvh-9rem)] flex flex-col items-center justify-center px-3.5 sm:px-4 py-6 sm:py-10">
      <div className="w-full max-w-[720px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] sm:rounded-[28px] p-5 sm:p-9 space-y-6 sm:space-y-7 transition-colors">
        {/* Top Row: Back + Topic Context */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 -ml-2.5 min-h-[44px] text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-[10px] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{copy.backBtn}</span>
          </button>
          <span className="text-xs font-semibold text-[var(--lf-accent-text)] truncate max-w-[60%] sm:max-w-[260px]">
            {topic}
          </span>
        </div>

        {isLoadingQuestions ? (
          <div className="py-12 sm:py-14 flex flex-col items-center justify-center text-center gap-3">
            <Loader2 className="w-6 h-6 text-[var(--lf-accent-text)] animate-spin" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {copy.questionsLoading(topic)}
            </p>
          </div>
        ) : error ? (
          <div className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/50 rounded-[16px] space-y-4 text-sm text-red-900 dark:text-red-100">
            <div className="flex items-start gap-2.5">
              <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <div className="font-semibold">{copy.errorTitle}</div>
                <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed break-words">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryQuestions}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] rounded-[12px] lf-smooth-surface cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{copy.quizRetry}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-7">
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                {copy.questionsTitle}
              </h1>
              {introNote && (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                  {introNote}
                </p>
              )}
            </div>

            <div className="space-y-6">
              {questions.map((q, qIdx) => {
                const currentVal = selectedMap[q.id] || '';
                const hasOptions = Array.isArray(q.options) && q.options.length > 0;

                return (
                  <div
                    key={q.id}
                    className="space-y-3 pt-5 first:pt-0 border-t first:border-t-0 border-slate-100 dark:border-slate-800"
                  >
                    <label className="block text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug break-words">
                      <span className="text-[var(--lf-accent-text)] font-mono text-xs mr-2 tabular-nums">
                        0{qIdx + 1}
                      </span>
                      {q.question}
                    </label>

                    {hasOptions && q.type !== 'short-answer' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const isSelected = currentVal === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectOption(q.id, opt)}
                              className={`text-left px-4 py-2.5 min-h-[44px] text-sm rounded-[12px] border lf-smooth-surface break-words cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)] text-[var(--lf-accent-soft-text)] font-semibold'
                                  : 'bg-slate-50 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={currentVal}
                        onChange={(e) => handleSelectOption(q.id, e.target.value)}
                        placeholder={q.placeholder || copy.customAnswerPlaceholder}
                        className="w-full px-4 py-2.5 min-h-[44px] text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[var(--lf-accent)] focus:bg-white dark:focus:bg-slate-900 lf-smooth-surface"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={!hasAtLeastOneAnswer && questions.length > 0}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-45 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{copy.generatePlanBtn}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
