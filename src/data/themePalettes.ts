import { LessonSegmentId, ThemeColorId } from '../types/learnfast';

export interface ThemePaletteMeta {
  id: ThemeColorId;
  nameEn: string;
  nameKa: string;
  // Tri-tone swatch preview colors (Material You circle: top, bottom-left, bottom-right)
  swatchTop: string;
  swatchLeft: string;
  swatchRight: string;
  diagram: {
    light: {
      activeFill: string;
      activeStroke: string;
      activeSub: string;
      activeFg: string;
      primaryFill: string;
      primaryStroke: string;
      primaryTitle: string;
      primarySub: string;
    };
    dark: {
      activeFill: string;
      activeStroke: string;
      activeSub: string;
      activeFg: string;
      primaryFill: string;
      primaryStroke: string;
      primaryTitle: string;
      primarySub: string;
    };
  };
}

export const THEME_PALETTES: ThemePaletteMeta[] = [
  {
    id: 'ocean',
    nameEn: 'Ocean Blue',
    nameKa: 'ოკეანის ლურჯი',
    swatchTop: '#0369A1',
    swatchLeft: '#BAE6FD',
    swatchRight: '#0C4A6E',
    diagram: {
      light: {
        activeFill: '#0369A1',
        activeStroke: '#075985',
        activeSub: '#E0F2FE',
        activeFg: '#FFFFFF',
        primaryFill: '#F0F9FF',
        primaryStroke: '#0284C7',
        primaryTitle: '#0C4A6E',
        primarySub: '#0369A1',
      },
      dark: {
        activeFill: '#0284C7',
        activeStroke: '#38BDF8',
        activeSub: '#E0F2FE',
        activeFg: '#FFFFFF',
        primaryFill: '#0C2D48',
        primaryStroke: '#38BDF8',
        primaryTitle: '#E0F2FE',
        primarySub: '#7DD3FC',
      },
    },
  },
  {
    id: 'emerald',
    nameEn: 'Emerald Sage',
    nameKa: 'ზურმუხტისფერი',
    swatchTop: '#047857',
    swatchLeft: '#A7F3D0',
    swatchRight: '#064E3B',
    diagram: {
      light: {
        activeFill: '#047857',
        activeStroke: '#065F46',
        activeSub: '#D1FAE5',
        activeFg: '#FFFFFF',
        primaryFill: '#ECFDF5',
        primaryStroke: '#059669',
        primaryTitle: '#064E3B',
        primarySub: '#047857',
      },
      dark: {
        activeFill: '#059669',
        activeStroke: '#34D399',
        activeSub: '#D1FAE5',
        activeFg: '#FFFFFF',
        primaryFill: '#062E22',
        primaryStroke: '#34D399',
        primaryTitle: '#D1FAE5',
        primarySub: '#6EE7B7',
      },
    },
  },
  {
    id: 'violet',
    nameEn: 'Royal Violet',
    nameKa: 'სამეფო იისფერი',
    swatchTop: '#6D28D9',
    swatchLeft: '#DDD6FE',
    swatchRight: '#4C1D95',
    diagram: {
      light: {
        activeFill: '#6D28D9',
        activeStroke: '#5B21B6',
        activeSub: '#EDE9FE',
        activeFg: '#FFFFFF',
        primaryFill: '#F5F3FF',
        primaryStroke: '#7C3AED',
        primaryTitle: '#4C1D95',
        primarySub: '#6D28D9',
      },
      dark: {
        activeFill: '#7C3AED',
        activeStroke: '#A78BFA',
        activeSub: '#EDE9FE',
        activeFg: '#FFFFFF',
        primaryFill: '#241447',
        primaryStroke: '#A78BFA',
        primaryTitle: '#EDE9FE',
        primarySub: '#C4B5FD',
      },
    },
  },
  {
    id: 'amber',
    nameEn: 'Warm Terracotta',
    nameKa: 'თბილი ტერაკოტა',
    swatchTop: '#B45309',
    swatchLeft: '#FDE68A',
    swatchRight: '#78350F',
    diagram: {
      light: {
        activeFill: '#B45309',
        activeStroke: '#92400E',
        activeSub: '#FEF3C7',
        activeFg: '#FFFFFF',
        primaryFill: '#FFFBEB',
        primaryStroke: '#D97706',
        primaryTitle: '#78350F',
        primarySub: '#B45309',
      },
      dark: {
        activeFill: '#D97706',
        activeStroke: '#FBBF24',
        activeSub: '#FEF3C7',
        activeFg: '#FFFFFF',
        primaryFill: '#331F07',
        primaryStroke: '#FBBF24',
        primaryTitle: '#FEF3C7',
        primarySub: '#FCD34D',
      },
    },
  },
  {
    id: 'rose',
    nameEn: 'Rose Coral',
    nameKa: 'ვარდისფერი მარჯანი',
    swatchTop: '#BE123C',
    swatchLeft: '#FECDD3',
    swatchRight: '#881337',
    diagram: {
      light: {
        activeFill: '#BE123C',
        activeStroke: '#9F1239',
        activeSub: '#FFE4E6',
        activeFg: '#FFFFFF',
        primaryFill: '#FFF1F2',
        primaryStroke: '#E11D48',
        primaryTitle: '#881337',
        primarySub: '#BE123C',
      },
      dark: {
        activeFill: '#E11D48',
        activeStroke: '#FB7185',
        activeSub: '#FFE4E6',
        activeFg: '#FFFFFF',
        primaryFill: '#3B0D1B',
        primaryStroke: '#FB7185',
        primaryTitle: '#FFE4E6',
        primarySub: '#FDA4AF',
      },
    },
  },
  {
    id: 'slate',
    nameEn: 'Monochrome Slate',
    nameKa: 'მონოქრომული ფიქალი',
    swatchTop: '#334155',
    swatchLeft: '#CBD5E1',
    swatchRight: '#0F172A',
    diagram: {
      light: {
        activeFill: '#1E293B',
        activeStroke: '#0F172A',
        activeSub: '#E2E8F0',
        activeFg: '#FFFFFF',
        primaryFill: '#F1F5F9',
        primaryStroke: '#475569',
        primaryTitle: '#0F172A',
        primarySub: '#334155',
      },
      dark: {
        activeFill: '#E2E8F0',
        activeStroke: '#F8FAFC',
        activeSub: '#334155',
        activeFg: '#0F172A',
        primaryFill: '#1E293B',
        primaryStroke: '#94A3B8',
        primaryTitle: '#F8FAFC',
        primarySub: '#CBD5E1',
      },
    },
  },
];

export const DEFAULT_THEME_COLOR: ThemeColorId = 'ocean';

export function isValidThemeColor(val: unknown): val is ThemeColorId {
  return THEME_PALETTES.some((p) => p.id === val);
}

export function getThemePaletteMeta(id: ThemeColorId): ThemePaletteMeta {
  return THEME_PALETTES.find((p) => p.id === id) ?? THEME_PALETTES[0];
}

export const DEFAULT_SEGMENT_ORDER: LessonSegmentId[] = [
  'diagram',
  'objective',
  'explanation',
  'examples',
  'common-mistake',
  'active-check',
  'ask-tutor',
];

export function normalizeSegmentOrder(raw: unknown): LessonSegmentId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_SEGMENT_ORDER];
  const validSet = new Set<LessonSegmentId>(DEFAULT_SEGMENT_ORDER);
  const seen = new Set<LessonSegmentId>();
  const result: LessonSegmentId[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && validSet.has(item as LessonSegmentId) && !seen.has(item as LessonSegmentId)) {
      seen.add(item as LessonSegmentId);
      result.push(item as LessonSegmentId);
    }
  }
  for (const def of DEFAULT_SEGMENT_ORDER) {
    if (!seen.has(def)) result.push(def);
  }
  return result;
}
