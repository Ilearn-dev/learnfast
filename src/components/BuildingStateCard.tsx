import React, { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';

interface BuildingStateCardProps {
  language: Language;
  topicLabel: string;
  mode: 'topic' | 'material';
}

export const BuildingStateCard: React.FC<BuildingStateCardProps> = ({
  language,
  topicLabel,
  mode,
}) => {
  const copy = UI_COPY[language];
  const stages =
    mode === 'material' ? copy.buildingStagesMaterial : copy.buildingStagesTopic;

  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    setActiveStage(0);
    const t1 = window.setTimeout(() => setActiveStage(1), 1600);
    const t2 = window.setTimeout(() => setActiveStage(2), 3400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [mode, topicLabel]);

  const progressPct = activeStage === 0 ? 32 : activeStage === 1 ? 66 : 92;

  return (
    <div className="min-h-[calc(100dvh-9rem)] flex flex-col items-center justify-center px-3.5 sm:px-4 py-6 sm:py-10">
      <div className="w-full max-w-[560px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] sm:rounded-[28px] p-6 sm:p-10 space-y-6 sm:space-y-7 lf-smooth-surface">
        <div className="space-y-1.5 text-center">
          <p className="text-xs font-semibold text-[var(--lf-accent-text)] truncate">
            {topicLabel}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {copy.buildingTitle}
          </h1>
        </div>

        {/* Smooth Progress Bar */}
        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-[8px] overflow-hidden">
          <div
            className="h-full bg-[var(--lf-accent)] rounded-[8px] transition-all duration-700 lf-ease"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Animated Stage List */}
        <ul className="space-y-3.5">
          {stages.map((label, idx) => {
            const isDone = idx < activeStage;
            const isCurrent = idx === activeStage;
            return (
              <li
                key={label}
                className={`flex items-center gap-3 px-4 py-3 rounded-[14px] lf-smooth-surface ${
                  isCurrent
                    ? 'bg-[var(--lf-accent-soft)] text-[var(--lf-accent-soft-text)] font-semibold'
                    : isDone
                    ? 'bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span className="w-6 h-6 rounded-[9px] flex items-center justify-center shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                  ) : isCurrent ? (
                    <Loader2 className="w-3.5 h-3.5 text-[var(--lf-accent-text)] animate-spin" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-[3px] bg-slate-300 dark:bg-slate-700" />
                  )}
                </span>
                <span className="text-sm">{label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
