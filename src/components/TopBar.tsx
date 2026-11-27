import React from 'react';
import {
  Check,
  Crown,
  Globe,
  Lock,
  Moon,
  PanelRight,
  PanelRightClose,
  Pencil,
  Plus,
  Sun,
} from 'lucide-react';
import { Language, ThemeColorId } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { ThemePalettePicker } from './ThemePalettePicker';

interface TopBarProps {
  language: Language;
  theme: 'light' | 'dark';
  themeColor: ThemeColorId;
  showWorkspaceControls: boolean;
  isSidebarOpen: boolean;
  isEditMode: boolean;
  isGated: boolean;
  isSubscribed: boolean;
  freeAccessMode: boolean;
  newTopicBtnRef?: React.RefObject<HTMLButtonElement | null>;
  roadmapBtnRef?: React.RefObject<HTMLButtonElement | null>;
  planBtnRef?: React.RefObject<HTMLButtonElement | null>;
  onToggleSidebar: (originEl?: HTMLButtonElement | null, originRect?: DOMRect | null) => void;
  onToggleEditMode: () => void;
  onNewTopic: (originEl?: HTMLButtonElement | null, originRect?: DOMRect | null) => void;
  onOpenSubscription: (originEl?: HTMLButtonElement | null, originRect?: DOMRect | null) => void;
  onBrandClick: () => void;
  onToggleTheme: () => void;
  onSelectThemeColor: (id: ThemeColorId) => void;
  onToggleLanguage: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  language,
  theme,
  themeColor,
  showWorkspaceControls,
  isSidebarOpen,
  isEditMode,
  isGated,
  isSubscribed,
  freeAccessMode,
  newTopicBtnRef,
  roadmapBtnRef,
  planBtnRef,
  onToggleSidebar,
  onToggleEditMode,
  onNewTopic,
  onOpenSubscription,
  onBrandClick,
  onToggleTheme,
  onSelectThemeColor,
  onToggleLanguage,
}) => {
  const copy = UI_COPY[language];

  const planBadgeText = isGated
    ? copy.planBtnLocked
    : isSubscribed
    ? copy.planBtnPro
    : copy.planBtnFreeDemo;

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 lf-smooth-surface">
      <div className="w-full px-3 sm:px-6 lg:px-8 py-2 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 md:gap-4">
        {/* Left Zone: Brand Wordmark + New Topic */}
        <div className="order-1 flex items-center gap-2 sm:gap-3.5 min-w-0">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onBrandClick();
            }}
            className="inline-flex items-center min-h-[44px] px-1 text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] rounded-[10px]"
          >
            {copy.brand}
          </a>

          {showWorkspaceControls && (
            <button
              ref={newTopicBtnRef}
              type="button"
              onClick={(e) =>
                onNewTopic(e.currentTarget, e.currentTarget.getBoundingClientRect())
              }
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-w-[44px] min-h-[44px] text-xs sm:text-sm font-semibold rounded-[12px] border lf-smooth-surface active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                isGated
                  ? 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                  : 'text-[var(--lf-accent-soft-text)] bg-[var(--lf-accent-soft)] hover:bg-[var(--lf-accent-soft-hover)] border-[var(--lf-accent-border)]'
              }`}
            >
              {isGated ? (
                <Lock className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
              ) : (
                <Plus className="w-4 h-4 shrink-0 text-[var(--lf-accent-text)]" />
              )}
              <span>{copy.newTopicBtn}</span>
              {isGated && (
                <span className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-semibold leading-none rounded-[6px] bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums">
                  {copy.proBadgeShort}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Right Primary Zone (Row 1 right on mobile, far-right on md+): Learning Roadmap Toggle */}
        {showWorkspaceControls && (
          <div className="order-2 md:order-3 flex items-center shrink-0">
            <button
              ref={roadmapBtnRef}
              type="button"
              onClick={(e) =>
                onToggleSidebar(e.currentTarget, e.currentTarget.getBoundingClientRect())
              }
              aria-expanded={isSidebarOpen}
              aria-label={copy.toggleSidebar}
              title={copy.toggleSidebar}
              className={`relative inline-flex items-center justify-center gap-2 px-3 sm:px-3.5 min-w-[44px] min-h-[44px] rounded-[12px] border lf-smooth-surface active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
                isSidebarOpen && !isGated
                  ? 'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)] text-[var(--lf-accent-soft-text)]'
                  : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
              }`}
            >
              {isGated ? (
                <Lock className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
              ) : isSidebarOpen ? (
                <PanelRightClose className="w-4 h-4 shrink-0 text-[var(--lf-accent-text)]" />
              ) : (
                <PanelRight className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden lg:inline text-xs sm:text-sm font-medium">
                {copy.sidebarTitle}
              </span>
              {isGated && (
                <span className="hidden lg:inline-flex px-1.5 py-0.5 text-[10px] font-semibold leading-none rounded-[6px] bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums">
                  {copy.proBadgeShort}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Controls Cluster (Row 2 full-width in mobile workspace, single-row on Start/Desktop): Edit, Palette, Theme, Plan/Demo, Language */}
        <div
          className={`order-3 md:order-2 flex items-center gap-2 md:ml-auto ${
            showWorkspaceControls
              ? 'w-full md:w-auto justify-between md:justify-end pt-1.5 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800/80'
              : 'w-auto justify-end'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {showWorkspaceControls && (
              <button
                type="button"
                onClick={onToggleEditMode}
                aria-pressed={isEditMode}
                aria-label={isEditMode ? copy.doneEditingBtn : copy.editLayoutBtn}
                title={isEditMode ? copy.doneEditingBtn : copy.editLayoutBtn}
                className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] rounded-[12px] border lf-smooth-surface active:scale-95 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
                  isEditMode
                    ? 'px-3.5 bg-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] border-transparent text-[var(--lf-accent-fg)] text-xs sm:text-sm font-semibold'
                    : 'w-11 text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                }`}
              >
                {isEditMode ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5] shrink-0" />
                    <span className="whitespace-nowrap">{copy.doneEditingBtn}</span>
                  </>
                ) : (
                  <Pencil className="w-4 h-4 shrink-0" />
                )}
              </button>
            )}

            {/* Pixel Material You Color Palette Picker (Always Free) */}
            <ThemePalettePicker
              language={language}
              themeColor={themeColor}
              onSelectThemeColor={onSelectThemeColor}
            />

            {/* Light / Dark Mode Toggle (Always Free) */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? copy.themeLight : copy.themeDark}
              title={theme === 'dark' ? copy.themeLight : copy.themeDark}
              className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-[12px] lf-smooth-surface active:scale-95 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {/* Subscription Plan & Free Demo Access Toggle */}
            <button
              ref={planBtnRef}
              type="button"
              onClick={(e) =>
                onOpenSubscription(e.currentTarget, e.currentTarget.getBoundingClientRect())
              }
              aria-label={copy.planBtnAria}
              title={`${planBadgeText} — ${copy.planBtnAria}`}
              className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-2.5 xl:px-3 rounded-[12px] border lf-smooth-surface active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)] ${
                isGated
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                  : freeAccessMode && !isSubscribed
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                  : 'bg-[var(--lf-accent-soft)] border-[var(--lf-accent-border)] text-[var(--lf-accent-soft-text)] hover:bg-[var(--lf-accent-soft-hover)]'
              }`}
            >
              {isGated ? (
                <Lock className="w-4 h-4 shrink-0" />
              ) : (
                <Crown className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden xl:inline text-xs font-semibold tabular-nums">
                {planBadgeText}
              </span>
            </button>
          </div>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Toggle language between English and Georgian"
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 min-w-[44px] min-h-[44px] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-[12px] lf-smooth-surface active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lf-accent-ring)]"
          >
            <Globe className="w-4 h-4 text-[var(--lf-accent-text)] shrink-0" />
            <span>{copy.langToggleLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
