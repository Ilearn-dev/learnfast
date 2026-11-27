import React, { useRef, useState } from 'react';
import { ArrowRight, BookOpen, FileText, Lock, Paperclip, X } from 'lucide-react';
import { AttachedMaterial, Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';

interface StartScreenProps {
  language: Language;
  initialText?: string;
  hasPreviousSession: boolean;
  previousTopic?: string;
  isGated?: boolean;
  onResumePrevious: () => void;
  onSubmitIntake: (text: string, attachment: AttachedMaterial | null) => void;
  onLockedStart?: (originEl?: HTMLButtonElement | null) => void;
}

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export const StartScreen: React.FC<StartScreenProps> = ({
  language,
  initialText = '',
  hasPreviousSession,
  previousTopic,
  isGated = false,
  onResumePrevious,
  onSubmitIntake,
  onLockedStart,
}) => {
  const copy = UI_COPY[language];
  const [inputText, setInputText] = useState(initialText);
  const [attachment, setAttachment] = useState<AttachedMaterial | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGated) {
      onLockedStart?.(submitBtnRef.current);
      return;
    }
    if (!inputText.trim() && !attachment) return;
    onSubmitIntake(inputText.trim(), attachment);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (isGated) {
        onLockedStart?.(submitBtnRef.current);
        return;
      }
      if (inputText.trim() || attachment) {
        onSubmitIntake(inputText.trim(), attachment);
      }
    }
  };

  const canSubmit = Boolean(inputText.trim() || attachment);

  return (
    <div className="min-h-[calc(100dvh-9rem)] flex flex-col items-center justify-center px-3.5 sm:px-4 py-6 sm:py-10">
      <div className="w-full max-w-[720px] space-y-5 sm:space-y-6">
        {/* Centered Hero Heading */}
        <div className="text-center space-y-2.5 sm:space-y-3 px-1 sm:px-2">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
            {copy.startHeadline}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mx-auto">
            {copy.startSubtitle}
          </p>
        </div>

        {/* Minimalist Single Input Hero Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] sm:rounded-[28px] p-4 sm:p-7 space-y-4 sm:space-y-5 lf-smooth-surface"
        >
          <textarea
            rows={4}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={copy.startPlaceholder}
            autoFocus
            aria-label={copy.startPlaceholder}
            className="w-full resize-none bg-transparent text-base sm:text-[17px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none leading-relaxed"
          />

          {/* Attached File Preview */}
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

          {/* Action Bar Inside Input Card */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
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
                onClick={(e) => {
                  if (isGated) {
                    onLockedStart?.(e.currentTarget);
                    return;
                  }
                  fileInputRef.current?.click();
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGated ? (
                  <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                ) : (
                  <Paperclip className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0" />
                )}
                <span>{copy.attachFileBtn}</span>
              </button>
            </div>

            <button
              ref={submitBtnRef}
              type="submit"
              disabled={!isGated && !canSubmit}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[var(--lf-accent-fg)] bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] disabled:opacity-45 rounded-[12px] lf-smooth-surface whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              {isGated && <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span>{copy.startLearningBtn}</span>
              {isGated ? (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold leading-none rounded-[6px] bg-white/20 text-white border border-white/25 tabular-nums">
                  {copy.proBadgeShort}
                </span>
              ) : (
                <ArrowRight className="w-4 h-4 shrink-0" />
              )}
            </button>
          </div>
        </form>

        {/* Quick Topic Starters & Always-Free Lesson Entry */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
              {copy.startSuggestionsLabel}:
            </span>
            {copy.startSuggestions.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={(e) => {
                  if (isGated) {
                    onLockedStart?.(e.currentTarget);
                    return;
                  }
                  onSubmitIntake(topic, null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-[11px] transition-colors whitespace-nowrap cursor-pointer"
              >
                {isGated && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                <span>{topic}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onResumePrevious}
            className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-[var(--lf-accent-text)] bg-[var(--lf-accent-soft)] hover:bg-[var(--lf-accent-soft-hover)] border border-[var(--lf-accent-border)] rounded-[12px] lf-smooth-surface cursor-pointer text-center"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>
              {hasPreviousSession && previousTopic
                ? `${copy.resumeSessionLabel}: ${previousTopic}`
                : copy.exploreFreeLessonBtn}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

