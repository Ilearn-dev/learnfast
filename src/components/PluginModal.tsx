import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Language } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { fetchJson } from '../utils/apiClient';

interface PluginModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

interface PluginSpecPayload {
  manifest: Record<string, unknown>;
  skillMarkdown: string;
}

export const PluginModal: React.FC<PluginModalProps> = ({ isOpen, onClose, language }) => {
  const copy = UI_COPY[language];
  const [data, setData] = useState<PluginSpecPayload | null>(null);

  useEffect(() => {
    if (!isOpen || data) return;
    fetchJson<PluginSpecPayload>('/api/plugin')
      .then((json) => setData(json))
      .catch(() => setData(null));
  }, [isOpen, data]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plugin-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] max-w-3xl w-full max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="plugin-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              {copy.pluginTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
              {copy.pluginSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[12px] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-6 overflow-y-auto space-y-5 sm:space-y-6 text-sm text-slate-700 dark:text-slate-300">
          {data ? (
            <>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Plugin Manifest (plugin.json)
                </h3>
                <pre className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[16px] text-xs font-mono overflow-x-auto text-slate-800 dark:text-slate-200">
                  {JSON.stringify(data.manifest, null, 2)}
                </pre>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Active Tutor Rules (SKILL.md)
                </h3>
                <pre className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[16px] text-xs font-mono whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">
                  {data.skillMarkdown}
                </pre>
              </div>
            </>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">
              Loading embedded plugin specification...
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
