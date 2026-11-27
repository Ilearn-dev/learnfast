import React, { useState } from 'react';
import { Check, Clock, Copy, X } from 'lucide-react';
import { Language, Roadmap } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';

interface RoadmapSidebarProps {
  language: Language;
  roadmaps: Roadmap[];
  activeRoadmap: Roadmap;
  activeLessonId: string;
  dueReviewCount: number;
  onSelectRoadmap: (id: string) => void;
  onSelectLesson: (lessonId: string) => void;
  onToggleLessonComplete: (lessonId: string) => void;
  onStartDueReview: () => void;
  onCloseMobile?: () => void;
}

export const RoadmapSidebar: React.FC<RoadmapSidebarProps> = ({
  language,
  roadmaps,
  activeRoadmap,
  activeLessonId,
  dueReviewCount,
  onSelectRoadmap,
  onSelectLesson,
  onToggleLessonComplete,
  onStartDueReview,
  onCloseMobile,
}) => {
  const copy = UI_COPY[language];
  const [copiedRecord, setCopiedRecord] = useState(false);

  const completedCount = activeRoadmap.lessons.filter((l) => l.completed).length;

  const handleCopyStudyRecord = async () => {
    const lines = [
      `LearnFast Study Record — ${activeRoadmap.topic}`,
      `Goal: ${activeRoadmap.goal}`,
      `Progress: ${completedCount}/${activeRoadmap.lessons.length} lessons completed`,
      `Due for review: ${dueReviewCount}`,
      '',
      ...activeRoadmap.lessons.map(
        (l) =>
          `[${l.completed ? 'x' : ' '}] ${l.title} (${l.durationMinutes} min · Next review: ${
            l.nextReviewAt ? new Date(l.nextReviewAt).toLocaleDateString() : 'Not scheduled'
          })`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedRecord(true);
      setTimeout(() => setCopiedRecord(false), 2200);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-[28px] rounded-b-none md:rounded-[24px] p-4 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] lg:pb-6 flex flex-col gap-4 sm:gap-5 h-fit lf-smooth-surface">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {copy.sidebarTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {copy.roadmapProgress(completedCount, activeRoadmap.lessons.length)}
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={copy.close}
            className="lg:hidden w-11 h-11 min-w-[44px] min-h-[44px] -mt-1.5 -mr-1.5 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[12px] lf-smooth-surface shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Saved Roadmaps Switcher (only shown if user has > 1 topic) */}
      {roadmaps.length > 1 ? (
        <select
          id="roadmap-select"
          aria-label={copy.savedTopics}
          value={activeRoadmap.id}
          onChange={(e) => onSelectRoadmap(e.target.value)}
          className="w-full px-3 py-2.5 min-h-[44px] text-sm font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[12px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--lf-accent)]"
        >
          {roadmaps.map((rm) => (
            <option key={rm.id} value={rm.id}>
              {rm.topic}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed break-words">
          {activeRoadmap.topic}
        </p>
      )}

      {/* Lessons List */}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
        {activeRoadmap.lessons.map((lesson) => {
          const isSelected = lesson.id === activeLessonId;
          const isDue =
            lesson.nextReviewAt && new Date(lesson.nextReviewAt).getTime() <= Date.now();

          return (
            <li key={lesson.id} className="py-2 first:pt-2.5 last:pb-1">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLessonComplete(lesson.id)}
                  aria-label={
                    lesson.completed ? copy.completedLabel : copy.markComplete
                  }
                  className="w-11 h-11 min-w-[44px] min-h-[44px] -ml-2.5 flex items-center justify-center rounded-[12px] shrink-0 cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
                >
                  <span
                    className={`w-5 h-5 rounded-[8px] border flex items-center justify-center lf-smooth-surface ${
                      lesson.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectLesson(lesson.id)}
                  className={`flex-1 text-left min-w-0 min-h-[44px] rounded-[12px] px-2.5 py-2 lf-smooth-surface cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--lf-accent-soft)] text-[var(--lf-accent-soft-text)]'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div
                    className={`text-sm font-medium leading-snug break-words ${
                      isSelected
                        ? 'text-[var(--lf-accent-soft-text)] font-semibold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {lesson.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {lesson.durationMinutes} {copy.minutesUnit}
                    </span>
                    {isDue && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          {copy.dueForReview}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Due for Review Callout */}
      {dueReviewCount > 0 && (
        <button
          type="button"
          onClick={onStartDueReview}
          className="w-full min-h-[44px] rounded-[16px] border p-3 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-amber-950 dark:text-amber-100 truncate">
              {copy.dueForReview}
            </span>
          </div>
          <span className="text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/70 px-2 py-0.5 rounded-[9px] tabular-nums whitespace-nowrap shrink-0">
            {copy.dueCountLabel(dueReviewCount)} · {copy.startReview}
          </span>
        </button>
      )}

      {/* Quiet Study Record Copy Link */}
      <button
        type="button"
        onClick={handleCopyStudyRecord}
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5 shrink-0" />
        <span>{copiedRecord ? copy.copiedRecord : copy.exportRecord}</span>
      </button>
    </aside>
  );
};
