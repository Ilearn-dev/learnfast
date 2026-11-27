import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, PanelRight, X } from 'lucide-react';
import {
  AttachedMaterial,
  DailyChallenge,
  DepthLevel,
  Flashcard,
  FlowStep,
  IntakeAnswer,
  IntakeQuestion,
  Language,
  Lesson,
  LessonSegmentId,
  LessonTierContent,
  QuizQuestion,
  Roadmap,
  ThemeColorId,
  WorkspaceTab,
} from './types/learnfast';
import { STARTER_ROADMAPS } from './data/starterCurriculum';
import { UI_COPY } from './data/i18n';
import {
  DEFAULT_SEGMENT_ORDER,
  DEFAULT_THEME_COLOR,
  isValidThemeColor,
  normalizeSegmentOrder,
} from './data/themePalettes';
import { TopBar } from './components/TopBar';
import { StartScreen } from './components/StartScreen';
import { NewTopicLaunchModal } from './components/NewTopicLaunchModal';
import { AdaptiveQuestionsCard } from './components/AdaptiveQuestionsCard';
import { BuildingStateCard } from './components/BuildingStateCard';
import { RoadmapSidebar } from './components/RoadmapSidebar';
import { LessonWorkspace } from './components/LessonWorkspace';
import { PracticePanel } from './components/PracticePanel';
import { PluginModal } from './components/PluginModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { WorkspaceTabSwitcher } from './components/WorkspaceTabSwitcher';
import { useSubscription } from './context/SubscriptionContext';
import {
  fetchJson,
  sanitizeFlashcards,
  sanitizeQuizQuestions,
} from './utils/apiClient';
import {
  captureElementSnapshot,
  getSurfaceThemeColors,
  PixelMorphHandle,
  PixelSnapshot,
  runPixelCloseMorph,
  runPixelOpenMorph,
} from './utils/pixelMorph';

const STORAGE_KEY = 'learnfast_state_v1';
const THEME_STORAGE_KEY = 'learnfast_theme';
const THEME_COLOR_STORAGE_KEY = 'learnfast_theme_color';
const SEGMENT_ORDER_STORAGE_KEY = 'learnfast_segment_order_v1';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function getInitialThemeColor(): ThemeColorId {
  try {
    const saved = localStorage.getItem(THEME_COLOR_STORAGE_KEY);
    if (isValidThemeColor(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_THEME_COLOR;
}

function getInitialSegmentOrder(): LessonSegmentId[] {
  try {
    const saved = localStorage.getItem(SEGMENT_ORDER_STORAGE_KEY);
    if (saved) {
      return normalizeSegmentOrder(JSON.parse(saved));
    }
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_SEGMENT_ORDER];
}

interface PersistedState {
  language: Language;
  depth: DepthLevel;
  roadmaps: Roadmap[];
  activeRoadmapId: string;
  activeLessonId: string;
  hasCustomSession?: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.roadmaps && parsed.roadmaps.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fall back to starter curriculum
  }

  const starter = STARTER_ROADMAPS.en;
  return {
    language: 'en',
    depth: 'beginner',
    roadmaps: [starter],
    activeRoadmapId: starter.id,
    activeLessonId: starter.lessons[0].id,
    hasCustomSession: false,
  };
}

function isValidDepth(val: unknown): val is DepthLevel {
  return (
    val === 'very-simple' ||
    val === 'beginner' ||
    val === 'intermediate' ||
    val === 'advanced'
  );
}

function mapApiRoadmapResponse(
  data: Record<string, unknown>,
  fallbackTopic: string,
  fallbackDepth: DepthLevel,
  language: Language
): { roadmap: Roadmap; chosenDepth: DepthLevel } {
  const newRoadmapId = `rm-${Date.now()}`;
  const chosenDepth: DepthLevel = isValidDepth(data.recommendedDepth)
    ? data.recommendedDepth
    : fallbackDepth;

  const rawLessons = Array.isArray(data.lessons)
    ? (data.lessons as Record<string, unknown>[])
    : [];

  const mappedLessons: Lesson[] = rawLessons.map((raw, idx) => {
    const lId = `${newRoadmapId}-l${idx + 1}`;
    const lTitle = String(raw.title || `0${idx + 1}. Lesson ${idx + 1}`);
    const rawQuizzes = sanitizeQuizQuestions(raw.quizzes);
    const rawCards = sanitizeFlashcards(raw.flashcards).map((fc, cIdx) => ({
      ...fc,
      id: fc.id || `${lId}-fc-${cIdx}`,
      lessonId: lId,
      lessonTitle: lTitle,
      intervalDays: 1,
      dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    }));

    return {
      id: lId,
      index: Number(raw.index || idx + 1),
      title: lTitle,
      objectiveSummary: String(raw.objectiveSummary || ''),
      durationMinutes: Number(raw.durationMinutes || 10),
      prerequisites: Array.isArray(raw.prerequisites)
        ? (raw.prerequisites as string[])
        : [],
      outcome: String(raw.outcome || ''),
      completed: false,
      nextReviewAt: null,
      reviewIntervalDays: 1,
      tiers: raw.tierContent ? { [chosenDepth]: raw.tierContent as LessonTierContent } : {},
      quizzes: rawQuizzes,
      flashcards: rawCards,
    };
  });

  const roadmap: Roadmap = {
    id: newRoadmapId,
    topic: String(data.topicTitle || fallbackTopic),
    goal: String(data.inferredGoal || ''),
    minutesPerDay: 15,
    preferredPace: 'steady',
    language,
    lessons: mappedLessons,
    createdAt: new Date().toISOString(),
  };

  return { roadmap, chosenDepth };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [language, setLanguage] = useState<Language>(initial.language);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [themeColor, setThemeColor] = useState<ThemeColorId>(() => getInitialThemeColor());
  const [segmentOrder, setSegmentOrder] = useState<LessonSegmentId[]>(() =>
    getInitialSegmentOrder()
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [depth, setDepth] = useState<DepthLevel>(initial.depth);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>(initial.roadmaps);
  const [activeRoadmapId, setActiveRoadmapId] = useState<string>(initial.activeRoadmapId);
  const [activeLessonId, setActiveLessonId] = useState<string>(initial.activeLessonId);
  const [hasCustomSession, setHasCustomSession] = useState<boolean>(
    Boolean(initial.hasCustomSession)
  );

  // Guided Flow State: always starts on clean Step 1 Start Screen
  const [flowStep, setFlowStep] = useState<FlowStep>('start');
  const [intakeText, setIntakeText] = useState('');
  const [intakeIntroNote, setIntakeIntroNote] = useState('');
  const [intakeQuestions, setIntakeQuestions] = useState<IntakeQuestion[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [buildingMode, setBuildingMode] = useState<'topic' | 'material'>('topic');
  const [buildingTopicLabel, setBuildingTopicLabel] = useState('');

  // Workspace State
  const initialDesktopOpen =
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(initialDesktopOpen);
  const [roadmapPhase, setRoadmapPhase] = useState<
    'closed' | 'opening' | 'open' | 'closing'
  >(initialDesktopOpen ? 'open' : 'closed');
  const [roadmapMorphWidth, setRoadmapMorphWidth] = useState<number>(360);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lesson');
  const [isPluginOpen, setIsPluginOpen] = useState(false);
  const [isNewTopicModalOpen, setIsNewTopicModalOpen] = useState(false);

  // Subscription & Free Demo Mode State
  const { isSubscribed, freeAccessMode, isGated, openPaywall } = useSubscription();

  // Pixel Shared-Element Container Transform Refs
  const newTopicBtnRef = useRef<HTMLButtonElement | null>(null);
  const newTopicAnchorRectRef = useRef<DOMRect | null>(null);
  const roadmapBtnRef = useRef<HTMLButtonElement | null>(null);
  const roadmapBtnRectRef = useRef<DOMRect | null>(null);
  const planBtnRef = useRef<HTMLButtonElement | null>(null);
  const workspaceRowRef = useRef<HTMLDivElement | null>(null);
  const roadmapSlotRef = useRef<HTMLDivElement | null>(null);
  const roadmapShellRef = useRef<HTMLDivElement | null>(null);
  const roadmapIconRef = useRef<HTMLDivElement | null>(null);
  const roadmapContentRef = useRef<HTMLDivElement | null>(null);
  const roadmapBackdropRef = useRef<HTMLDivElement | null>(null);
  const roadmapMorphHandleRef = useRef<PixelMorphHandle | null>(null);
  const roadmapStartSnapRef = useRef<PixelSnapshot | null>(null);
  const roadmapCloseDataRef = useRef<{
    fromRect: { left: number; top: number; width: number; height: number };
    target: PixelSnapshot;
  } | null>(null);

  const [isLoadingTier, setIsLoadingTier] = useState(false);
  const [isLoadingPractice, setIsLoadingPractice] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [isLoadingChallenge, setIsLoadingChallenge] = useState(false);
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallenge | null>(null);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const isFetchingPracticeRef = useRef(false);
  const isFetchingChallengeRef = useRef(false);

  // Enforce gated boundaries immediately whenever gating activates
  useEffect(() => {
    if (!isGated) return;
    setWorkspaceTab('lesson');
    setIsNewTopicModalOpen(false);
    setIsSidebarOpen(false);
    setRoadmapPhase('closed');
    setFlowStep((prev) => (prev === 'questions' || prev === 'building' ? 'start' : prev));
  }, [isGated]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.palette = themeColor;
    try {
      localStorage.setItem(THEME_COLOR_STORAGE_KEY, themeColor);
    } catch {
      // ignore storage errors
    }
  }, [themeColor]);

  useEffect(() => {
    try {
      localStorage.setItem(SEGMENT_ORDER_STORAGE_KEY, JSON.stringify(segmentOrder));
    } catch {
      // ignore storage errors
    }
  }, [segmentOrder]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        language,
        depth,
        roadmaps,
        activeRoadmapId,
        activeLessonId,
        hasCustomSession,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [language, depth, roadmaps, activeRoadmapId, activeLessonId, hasCustomSession]);

  const activeRoadmap =
    roadmaps.find((r) => r.id === activeRoadmapId) ?? roadmaps[0] ?? STARTER_ROADMAPS[language];

  const activeLesson: Lesson =
    activeRoadmap.lessons.find((l) => l.id === activeLessonId) ?? activeRoadmap.lessons[0];

  const activeTierContent: LessonTierContent | undefined = activeLesson?.tiers[depth];

  const dueFlashcards = useMemo(() => {
    const nowMs = Date.now();
    return activeRoadmap.lessons.flatMap((lesson) =>
      lesson.flashcards
        .filter((card) => new Date(card.dueAt).getTime() <= nowMs)
        .map((card) => ({ ...card, lessonTitle: lesson.title }))
    );
  }, [activeRoadmap]);

  const dueLessonsCount = useMemo(() => {
    const nowMs = Date.now();
    return activeRoadmap.lessons.filter(
      (l) => l.nextReviewAt && new Date(l.nextReviewAt).getTime() <= nowMs
    ).length;
  }, [activeRoadmap]);

  const totalDueCount = dueFlashcards.length + dueLessonsCount;

  const fetchMissingTier = async (
    targetRoadmap: Roadmap,
    targetLesson: Lesson,
    targetDepth: DepthLevel,
    targetLang: Language
  ) => {
    setIsLoadingTier(true);
    setErrorBanner(null);
    const needsPractice =
      targetLesson.quizzes.length === 0 || targetLesson.flashcards.length === 0;
    try {
      const data = await fetchJson<{
        tierContent: LessonTierContent;
        quizzes?: QuizQuestion[];
        flashcards?: Partial<Flashcard>[];
      }>(
        '/api/learnfast/lesson-depth',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: targetRoadmap.topic,
            lessonTitle: targetLesson.title,
            objectiveSummary: targetLesson.objectiveSummary,
            depth: targetDepth,
            language: targetLang,
            includePractice: needsPractice,
          }),
        },
        { fallbackError: UI_COPY[targetLang].errorTitle }
      );
      setErrorBanner(null);

      setRoadmaps((prev) =>
        prev.map((rm) => {
          if (rm.id !== targetRoadmap.id) return rm;
          return {
            ...rm,
            lessons: rm.lessons.map((l) => {
              if (l.id !== targetLesson.id) return l;
              const normalizedQuizzes = sanitizeQuizQuestions(data.quizzes);
              const newFlashcards: Flashcard[] = sanitizeFlashcards(data.flashcards).map(
                (fc, idx) => ({
                  ...fc,
                  id: fc.id || `${l.id}-fc-${Date.now()}-${idx}`,
                  lessonId: l.id,
                  lessonTitle: l.title,
                  intervalDays: 1,
                  dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                })
              );

              return {
                ...l,
                tiers: {
                  ...l.tiers,
                  [targetDepth]: data.tierContent,
                },
                quizzes: normalizedQuizzes.length > 0 ? normalizedQuizzes : l.quizzes,
                flashcards: newFlashcards.length > 0 ? newFlashcards : l.flashcards,
              };
            }),
          };
        })
      );
    } catch (err: unknown) {
      setErrorBanner(
        err instanceof Error ? err.message : UI_COPY[targetLang].errorTitle
      );
    } finally {
      setIsLoadingTier(false);
    }
  };

  const fetchMissingPractice = useCallback(
    async (
      targetRoadmap: Roadmap,
      targetLesson: Lesson,
      targetDepth: DepthLevel,
      targetLang: Language,
      practiceMode: 'quiz' | 'flashcards' | 'both' = 'both'
    ) => {
      if (isFetchingPracticeRef.current) return;
      isFetchingPracticeRef.current = true;
      setIsLoadingPractice(true);
      setPracticeError(null);
      setErrorBanner(null);

      try {
        const data = await fetchJson<{
          quizzes?: QuizQuestion[];
          flashcards?: Partial<Flashcard>[];
        }>(
          '/api/learnfast/practice',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              topic: targetRoadmap.topic,
              lessonTitle: targetLesson.title,
              objectiveSummary: targetLesson.objectiveSummary,
              depth: targetDepth,
              language: targetLang,
              mode: practiceMode,
            }),
          },
          { fallbackError: UI_COPY[targetLang].errorTitle }
        );

        const nextQuizzes = sanitizeQuizQuestions(data.quizzes);
        const nextCards = sanitizeFlashcards(data.flashcards).map((fc, idx) => ({
          ...fc,
          id: fc.id || `${targetLesson.id}-fc-${Date.now()}-${idx}`,
          lessonId: targetLesson.id,
          lessonTitle: targetLesson.title,
          intervalDays: 1,
          dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        }));

        if (
          (practiceMode === 'quiz' && nextQuizzes.length === 0) ||
          (practiceMode === 'flashcards' && nextCards.length === 0) ||
          (practiceMode === 'both' && nextQuizzes.length === 0 && nextCards.length === 0)
        ) {
          throw new Error(UI_COPY[targetLang].errorTitle);
        }

        setPracticeError(null);
        setRoadmaps((prev) =>
          prev.map((rm) => {
            if (rm.id !== targetRoadmap.id) return rm;
            return {
              ...rm,
              lessons: rm.lessons.map((l) => {
                if (l.id !== targetLesson.id) return l;
                return {
                  ...l,
                  quizzes: nextQuizzes.length > 0 ? nextQuizzes : l.quizzes,
                  flashcards: nextCards.length > 0 ? nextCards : l.flashcards,
                };
              }),
            };
          })
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : UI_COPY[targetLang].errorTitle;
        setPracticeError(msg);
      } finally {
        isFetchingPracticeRef.current = false;
        setIsLoadingPractice(false);
      }
    },
    []
  );

  // Step 1 -> Step 2 (Case A: Topic) OR Step 3 (Case B: Notes/File)
  const fetchIntakeQuestions = async (topic: string, targetLang: Language) => {
    setIsLoadingQuestions(true);
    setQuestionsError(null);
    setErrorBanner(null);
    setIntakeQuestions([]);
    setIntakeIntroNote('');
    try {
      const data = await fetchJson<{
        introNote?: string;
        questions?: IntakeQuestion[];
      }>(
        '/api/learnfast/intake-questions',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, language: targetLang }),
        },
        { fallbackError: UI_COPY[targetLang].errorTitle }
      );
      setQuestionsError(null);
      setErrorBanner(null);
      setIntakeIntroNote(String(data.introNote || ''));
      setIntakeQuestions(Array.isArray(data.questions) ? data.questions : []);
    } catch (err: unknown) {
      setQuestionsError(
        err instanceof Error ? err.message : UI_COPY[targetLang].errorTitle
      );
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const handleBuildFromMaterial = async (
    text: string,
    attachment: AttachedMaterial | null
  ) => {
    const label = attachment?.fileName || text.slice(0, 60);
    setBuildingMode('material');
    setBuildingTopicLabel(label);
    setFlowStep('building');
    setErrorBanner(null);

    const combinedText = [text, attachment?.textContent || '']
      .filter(Boolean)
      .join('\n\n');

    try {
      const data = await fetchJson<Record<string, unknown>>(
        '/api/learnfast/from-material',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            textContent: combinedText,
            fileName: attachment?.fileName || '',
            mimeType: attachment?.mimeType || '',
            base64Data: attachment?.base64Data || '',
            depth,
            language,
          }),
        },
        { fallbackError: UI_COPY[language].errorTitle }
      );
      setErrorBanner(null);

      const { roadmap, chosenDepth } = mapApiRoadmapResponse(
        data,
        attachment?.fileName || 'Study Notes',
        depth,
        language
      );

      setDepth(chosenDepth);
      setRoadmaps((prev) => [roadmap, ...prev]);
      setActiveRoadmapId(roadmap.id);
      if (roadmap.lessons[0]) {
        setActiveLessonId(roadmap.lessons[0].id);
      }
      setHasCustomSession(true);
      setDailyChallenge(null);
      setChallengeError(null);
      setWorkspaceTab('lesson');
      setFlowStep('workspace');
    } catch (err: unknown) {
      setErrorBanner(
        err instanceof Error ? err.message : UI_COPY[language].errorTitle
      );
      setFlowStep('start');
    }
  };

  const handleSubmitIntake = async (
    text: string,
    attachment: AttachedMaterial | null
  ) => {
    setErrorBanner(null);
    setPracticeError(null);
    setChallengeError(null);
    setIntakeText(text);

    const trimmed = text.trim();
    const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
    const lineCount = trimmed ? trimmed.split(/\r?\n/).length : 0;
    const isLongNotesOrFile =
      Boolean(attachment) || trimmed.length >= 120 || lineCount >= 3 || wordCount >= 20;

    if (isLongNotesOrFile) {
      // Case B: Skip clarifying questions and build directly from notes/file
      await handleBuildFromMaterial(trimmed, attachment);
      return;
    }

    // Case A: General short topic -> Step 2 tailored adaptive questions
    setFlowStep('questions');
    await fetchIntakeQuestions(trimmed, language);
  };

  const handleGenerateCustomPlan = async (answers: IntakeAnswer[]) => {
    setBuildingMode('topic');
    setBuildingTopicLabel(intakeText);
    setFlowStep('building');
    setErrorBanner(null);

    try {
      const data = await fetchJson<Record<string, unknown>>(
        '/api/learnfast/roadmap',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: intakeText,
            depth,
            language,
            intakeAnswers: answers,
          }),
        },
        { fallbackError: UI_COPY[language].errorTitle }
      );
      setErrorBanner(null);

      const { roadmap, chosenDepth } = mapApiRoadmapResponse(
        data,
        intakeText,
        depth,
        language
      );

      setDepth(chosenDepth);
      setRoadmaps((prev) => [roadmap, ...prev]);
      setActiveRoadmapId(roadmap.id);
      if (roadmap.lessons[0]) {
        setActiveLessonId(roadmap.lessons[0].id);
      }
      setHasCustomSession(true);
      setDailyChallenge(null);
      setChallengeError(null);
      setWorkspaceTab('lesson');
      setFlowStep('workspace');
    } catch (err: unknown) {
      setErrorBanner(
        err instanceof Error ? err.message : UI_COPY[language].errorTitle
      );
      setFlowStep('questions');
    }
  };

  const handleToggleLanguage = async () => {
    const nextLang: Language = language === 'en' ? 'ka' : 'en';
    setLanguage(nextLang);
    setErrorBanner(null);
    setQuestionsError(null);
    setDailyChallenge(null);
    setChallengeError(null);

    if (flowStep === 'questions' && intakeText) {
      void fetchIntakeQuestions(intakeText, nextLang);
      return;
    }

    if (flowStep !== 'workspace') return;

    if (
      activeRoadmap.id === 'starter-neural-en' ||
      activeRoadmap.id === 'starter-neural-ka'
    ) {
      const targetStarter = STARTER_ROADMAPS[nextLang];
      const currentIdx = activeRoadmap.lessons.findIndex((l) => l.id === activeLesson.id);
      setRoadmaps((prev) => {
        const hasTarget = prev.some((r) => r.id === targetStarter.id);
        return hasTarget ? prev : [targetStarter, ...prev];
      });
      setActiveRoadmapId(targetStarter.id);
      const nextLesson =
        targetStarter.lessons[Math.max(0, currentIdx)] ?? targetStarter.lessons[0];
      setActiveLessonId(nextLesson.id);
      if (workspaceTab === 'challenge') {
        void handleStartDailyChallenge(targetStarter, nextLang);
      }
      if (!nextLesson.tiers[depth]) {
        await fetchMissingTier(targetStarter, nextLesson, depth, nextLang);
      }
      return;
    }

    if (workspaceTab === 'challenge') {
      void handleStartDailyChallenge(activeRoadmap, nextLang);
    }

    await fetchMissingTier(activeRoadmap, activeLesson, depth, nextLang);
  };

  const handleSelectDepth = async (nextDepth: DepthLevel) => {
    setErrorBanner(null);
    setDepth(nextDepth);
    if (!activeLesson.tiers[nextDepth]) {
      await fetchMissingTier(activeRoadmap, activeLesson, nextDepth, language);
    }
  };

  const handleSelectLesson = async (lessonId: string) => {
    setErrorBanner(null);
    setPracticeError(null);
    setActiveLessonId(lessonId);
    setWorkspaceTab('lesson');
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && isSidebarOpen) {
      closeRoadmapWithMorph();
    }
    const chosen = activeRoadmap.lessons.find((l) => l.id === lessonId);
    if (chosen && !chosen.tiers[depth]) {
      await fetchMissingTier(activeRoadmap, chosen, depth, language);
    }
  };

  const handleToggleLessonComplete = (lessonId: string) => {
    const twoDaysLater = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    setRoadmaps((prev) =>
      prev.map((rm) => {
        if (rm.id !== activeRoadmap.id) return rm;
        return {
          ...rm,
          lessons: rm.lessons.map((l) => {
            if (l.id !== lessonId) return l;
            const nextDone = !l.completed;
            return {
              ...l,
              completed: nextDone,
              nextReviewAt: nextDone ? twoDaysLater : null,
              reviewIntervalDays: nextDone ? 2 : 1,
            };
          }),
        };
      })
    );
  };

  const handleStartDailyChallenge = async (
    targetRoadmap: Roadmap = activeRoadmap,
    targetLanguage: Language = language
  ) => {
    setWorkspaceTab('challenge');
    if (isFetchingChallengeRef.current) return;
    isFetchingChallengeRef.current = true;
    setIsLoadingChallenge(true);
    setChallengeError(null);
    setErrorBanner(null);

    try {
      const completedTitles = targetRoadmap.lessons
        .filter((l) => l.completed)
        .map((l) => l.title);
      const dueTitles = targetRoadmap.lessons
        .filter((l) => l.nextReviewAt && new Date(l.nextReviewAt).getTime() <= Date.now())
        .map((l) => l.title);

      const data = await fetchJson<DailyChallenge>(
        '/api/learnfast/daily-challenge',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: targetRoadmap.topic,
            completedLessons: completedTitles,
            dueTopics: dueTitles,
            language: targetLanguage,
          }),
        },
        { fallbackError: UI_COPY[targetLanguage].errorTitle }
      );
      const cleanQuestions = sanitizeQuizQuestions(data.questions);
      if (cleanQuestions.length === 0) {
        throw new Error(UI_COPY[targetLanguage].errorTitle);
      }
      setChallengeError(null);
      setErrorBanner(null);
      setDailyChallenge({
        ...data,
        questions: cleanQuestions,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : UI_COPY[targetLanguage].errorTitle;
      setChallengeError(msg);
      setErrorBanner(msg);
    } finally {
      isFetchingChallengeRef.current = false;
      setIsLoadingChallenge(false);
    }
  };

  const handleRateFlashcard = (cardId: string, rating: 'hard' | 'good' | 'easy') => {
    const daysMap = { hard: 1, good: 4, easy: 7 };
    const nextDays = daysMap[rating];
    const nextDue = new Date(Date.now() + nextDays * 24 * 60 * 60 * 1000).toISOString();

    setRoadmaps((prev) =>
      prev.map((rm) => {
        if (rm.id !== activeRoadmap.id) return rm;
        return {
          ...rm,
          lessons: rm.lessons.map((l) => ({
            ...l,
            flashcards: l.flashcards.map((fc) =>
              fc.id === cardId
                ? {
                    ...fc,
                    intervalDays: nextDays,
                    dueAt: nextDue,
                    lastReviewedAt: new Date().toISOString(),
                    difficulty: rating,
                  }
                : fc
            ),
          })),
        };
      })
    );
  };

  const getFallbackRoadmapSnapshot = useCallback((): PixelSnapshot | null => {
    const snap = captureElementSnapshot(roadmapBtnRef.current);
    if (snap) return snap;
    const rect = roadmapBtnRectRef.current;
    if (!rect) return null;
    const isDark = document.documentElement.classList.contains('dark');
    return {
      rect,
      borderRadius: '12px',
      backgroundColor: isDark ? 'rgb(30, 41, 59)' : 'rgb(241, 245, 249)',
      borderColor: isDark ? 'rgb(51, 65, 85)' : 'rgb(226, 232, 240)',
    };
  }, []);

  const openRoadmapWithMorph = useCallback(() => {
    roadmapMorphHandleRef.current?.cancel();
    roadmapMorphHandleRef.current = null;

    const startSnap =
      (roadmapPhase === 'closing' ? captureElementSnapshot(roadmapShellRef.current) : null) ??
      getFallbackRoadmapSnapshot();
    roadmapStartSnapRef.current = startSnap;

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const rowRect = workspaceRowRef.current?.getBoundingClientRect();
    const targetWidth =
      vw >= 1024
        ? Math.round((rowRect?.width ?? Math.max(760, vw - 64)) * 0.37)
        : vw < 768
        ? vw
        : Math.min(480, Math.max(320, vw - 32));

    setRoadmapMorphWidth(targetWidth);
    setIsSidebarOpen(true);
    setRoadmapPhase('opening');
  }, [roadmapPhase, getFallbackRoadmapSnapshot]);

  const closeRoadmapWithMorph = useCallback(() => {
    roadmapMorphHandleRef.current?.cancel();
    roadmapMorphHandleRef.current = null;

    const fromEl =
      roadmapPhase === 'opening' ? roadmapShellRef.current : roadmapSlotRef.current;
    const fromRect = fromEl?.getBoundingClientRect();
    const targetSnap = getFallbackRoadmapSnapshot();

    if (!fromRect || fromRect.width <= 0 || !targetSnap) {
      setIsSidebarOpen(false);
      setRoadmapPhase('closed');
      return;
    }

    roadmapCloseDataRef.current = {
      fromRect: {
        left: fromRect.left,
        top: fromRect.top,
        width: fromRect.width,
        height: fromRect.height,
      },
      target: targetSnap,
    };
    setRoadmapMorphWidth(Math.round(fromRect.width));
    setIsSidebarOpen(false);
    setRoadmapPhase('closing');
  }, [roadmapPhase, getFallbackRoadmapSnapshot]);

  // Stage 1 (0–80ms Pop) + Stage 2 (80–380ms Expand & Icon Crossfade) for Learning Roadmap
  useLayoutEffect(() => {
    if (flowStep !== 'workspace' || roadmapPhase !== 'opening') return;

    const shellEl = roadmapShellRef.current;
    const contentEl = roadmapContentRef.current;
    const start = roadmapStartSnapRef.current ?? getFallbackRoadmapSnapshot();
    if (!shellEl || !contentEl || !start) {
      setRoadmapPhase('open');
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rowRect = workspaceRowRef.current?.getBoundingClientRect();
    const measuredHeight = contentEl.offsetHeight || 460;
    const isMobileSheet = vw < 768;

    const endRect =
      vw >= 1024
        ? (() => {
            const rowWidth = rowRect?.width ?? Math.max(760, vw - 64);
            const rowLeft = rowRect?.left ?? 32;
            const width = Math.round(rowWidth * 0.37);
            const left = Math.round(rowLeft + rowWidth * 0.63);
            const top = Math.round(Math.max(rowRect?.top ?? 96, 96));
            const height = Math.min(measuredHeight, Math.max(260, vh - top - 16));
            return { left, top, width, height };
          })()
        : isMobileSheet
        ? (() => {
            const width = vw;
            const sheetHeight = Math.min(
              measuredHeight + 20,
              Math.max(300, Math.round(vh * 0.88))
            );
            const left = 0;
            const top = Math.max(40, vh - sheetHeight);
            return { left, top, width, height: sheetHeight };
          })()
        : (() => {
            const width = Math.min(480, Math.max(320, vw - 32));
            const left = Math.round((vw - width) / 2);
            const top = 76;
            const height = Math.min(measuredHeight, Math.max(260, vh - 92));
            return { left, top, width, height };
          })();

    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);

    const morph = runPixelOpenMorph({
      shellEl,
      iconEl: roadmapIconRef.current,
      contentEl,
      backdropEl: vw < 1024 ? roadmapBackdropRef.current : null,
      start,
      endRect,
      endTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: isMobileSheet ? '28px 28px 0px 0px' : '24px',
        boxShadow: surface.popoverShadow,
      },
    });
    roadmapMorphHandleRef.current = morph;

    void morph.finished.then(() => {
      if (roadmapMorphHandleRef.current !== morph) return;
      morph.cancel();
      roadmapMorphHandleRef.current = null;
      setRoadmapPhase('open');
    });
  }, [flowStep, roadmapPhase, getFallbackRoadmapSnapshot]);

  // Stage 3 (Shrink) for Learning Roadmap back into the header button
  useLayoutEffect(() => {
    if (flowStep !== 'workspace' || roadmapPhase !== 'closing') return;

    const shellEl = roadmapShellRef.current;
    const closeData = roadmapCloseDataRef.current;
    if (!shellEl || !closeData) {
      setRoadmapPhase('closed');
      return;
    }

    const isDark = document.documentElement.classList.contains('dark');
    const surface = getSurfaceThemeColors(isDark);
    const isMobileSheet = typeof window !== 'undefined' && window.innerWidth < 768;

    const morph = runPixelCloseMorph({
      shellEl,
      iconEl: roadmapIconRef.current,
      contentEl: roadmapContentRef.current,
      backdropEl: window.innerWidth < 1024 ? roadmapBackdropRef.current : null,
      fromRect: closeData.fromRect,
      fromTheme: {
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        borderRadius: isMobileSheet ? '28px 28px 0px 0px' : '24px',
        boxShadow: surface.popoverShadow,
      },
      target: closeData.target,
    });
    roadmapMorphHandleRef.current = morph;

    void morph.finished.then(() => {
      if (roadmapMorphHandleRef.current !== morph) return;
      morph.cancel();
      roadmapMorphHandleRef.current = null;
      roadmapCloseDataRef.current = null;
      setRoadmapPhase('closed');
    });
  }, [flowStep, roadmapPhase]);

  useEffect(() => {
    return () => {
      roadmapMorphHandleRef.current?.cancel();
    };
  }, []);

  const activeLessonIdx = activeRoadmap.lessons.findIndex((l) => l.id === activeLesson.id);
  const hasNextLesson =
    activeLessonIdx >= 0 && activeLessonIdx < activeRoadmap.lessons.length - 1;

  const copy = UI_COPY[language];

  return (
    <div
      id="top"
      className="min-h-[100dvh] w-full overflow-x-clip bg-[var(--lf-canvas-bg)] text-slate-900 dark:text-slate-100 flex flex-col lf-smooth-surface"
    >
      {/* Top Header */}
      <TopBar
        language={language}
        theme={theme}
        themeColor={themeColor}
        showWorkspaceControls={flowStep === 'workspace'}
        isSidebarOpen={isSidebarOpen}
        isEditMode={isEditMode}
        isGated={isGated}
        isSubscribed={isSubscribed}
        freeAccessMode={freeAccessMode}
        newTopicBtnRef={newTopicBtnRef}
        roadmapBtnRef={roadmapBtnRef}
        planBtnRef={planBtnRef}
        onToggleSidebar={(originEl, rect) => {
          if (isGated) {
            openPaywall(
              'roadmap',
              originEl ?? roadmapBtnRef.current,
              rect ?? originEl?.getBoundingClientRect() ?? roadmapBtnRef.current?.getBoundingClientRect() ?? null
            );
            return;
          }
          if (rect) roadmapBtnRectRef.current = rect;
          if (isSidebarOpen || roadmapPhase === 'opening') {
            closeRoadmapWithMorph();
          } else {
            openRoadmapWithMorph();
          }
        }}
        onToggleEditMode={() => {
          setIsEditMode((prev) => {
            const next = !prev;
            if (next && workspaceTab !== 'lesson') {
              setWorkspaceTab('lesson');
            }
            return next;
          });
        }}
        onNewTopic={(originEl, rect) => {
          if (isGated) {
            openPaywall(
              'new-topic',
              originEl ?? newTopicBtnRef.current,
              rect ?? originEl?.getBoundingClientRect() ?? newTopicBtnRef.current?.getBoundingClientRect() ?? null
            );
            return;
          }
          if (rect) newTopicAnchorRectRef.current = rect;
          setErrorBanner(null);
          setIsEditMode(false);
          setIsNewTopicModalOpen(true);
        }}
        onOpenSubscription={(originEl, rect) => {
          openPaywall(
            'plan',
            originEl ?? planBtnRef.current,
            rect ?? originEl?.getBoundingClientRect() ?? planBtnRef.current?.getBoundingClientRect() ?? null
          );
        }}
        onBrandClick={() => {
          setErrorBanner(null);
          setIsEditMode(false);
          setIsNewTopicModalOpen(false);
          setFlowStep('start');
        }}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onSelectThemeColor={setThemeColor}
        onToggleLanguage={handleToggleLanguage}
      />

      {/* Global Error Notification */}
      {errorBanner && (
        <div className="w-full px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-5">
          <div className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-100 px-3.5 sm:px-4 py-2.5 rounded-[16px] flex items-center justify-between gap-2.5 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
              <span className="break-words min-w-0">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/60 rounded-[10px] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Guided Step Router */}
      <main className="flex-1 w-full">
        {flowStep === 'start' && (
          <StartScreen
            language={language}
            initialText={intakeText}
            hasPreviousSession={hasCustomSession || roadmaps.length > 1}
            previousTopic={activeRoadmap.topic}
            isGated={isGated}
            onResumePrevious={() => {
              setErrorBanner(null);
              if (isGated) {
                setWorkspaceTab('lesson');
                setIsSidebarOpen(false);
                setRoadmapPhase('closed');
              }
              setFlowStep('workspace');
            }}
            onSubmitIntake={handleSubmitIntake}
            onLockedStart={(originEl) =>
              openPaywall(
                'new-topic',
                originEl ?? null,
                originEl?.getBoundingClientRect() ?? null
              )
            }
          />
        )}

        {flowStep === 'questions' && (
          <AdaptiveQuestionsCard
            language={language}
            topic={intakeText}
            introNote={intakeIntroNote}
            questions={intakeQuestions}
            isLoadingQuestions={isLoadingQuestions}
            error={questionsError}
            onRetryQuestions={() => void fetchIntakeQuestions(intakeText, language)}
            onBack={() => {
              setErrorBanner(null);
              setQuestionsError(null);
              setFlowStep('start');
            }}
            onGeneratePlan={handleGenerateCustomPlan}
          />
        )}

        {flowStep === 'building' && (
          <BuildingStateCard
            language={language}
            topicLabel={buildingTopicLabel}
            mode={buildingMode}
          />
        )}

        {flowStep === 'workspace' && (
          <div className="w-full px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 overflow-x-clip">
            <div ref={workspaceRowRef} className="flex flex-col lg:flex-row items-start w-full">
              {/* Full-Width Main Workspace (Glides Left to 63% when Roadmap blooms out) */}
              <div
                className={`w-full min-w-0 lf-workspace-glide space-y-5 sm:space-y-6 ${
                  isSidebarOpen ? 'lg:w-[63%] lg:pr-7' : 'lg:w-full'
                }`}
              >
                {/* Single Unified Liquid Jelly-Stretch Navigation Switcher */}
                <WorkspaceTabSwitcher
                  language={language}
                  theme={theme}
                  themeColor={themeColor}
                  activeTab={workspaceTab}
                  isGated={isGated}
                  onSelectTab={(nextTab, originEl) => {
                    if (isGated && nextTab !== 'lesson') {
                      openPaywall(
                        nextTab,
                        originEl ?? null,
                        originEl?.getBoundingClientRect() ?? null
                      );
                      return;
                    }
                    setErrorBanner(null);
                    if (nextTab === 'lesson') {
                      setWorkspaceTab('lesson');
                      return;
                    }
                    setIsEditMode(false);
                    if (nextTab === 'quiz') {
                      setPracticeError(null);
                      setWorkspaceTab('quiz');
                      if (activeLesson.quizzes.length === 0 && !isLoadingTier) {
                        void fetchMissingPractice(
                          activeRoadmap,
                          activeLesson,
                          depth,
                          language,
                          activeLesson.flashcards.length === 0 ? 'both' : 'quiz'
                        );
                      }
                      return;
                    }
                    if (nextTab === 'flashcards') {
                      setPracticeError(null);
                      setWorkspaceTab('flashcards');
                      if (activeLesson.flashcards.length === 0 && !isLoadingTier) {
                        void fetchMissingPractice(
                          activeRoadmap,
                          activeLesson,
                          depth,
                          language,
                          activeLesson.quizzes.length === 0 ? 'both' : 'flashcards'
                        );
                      }
                      return;
                    }
                    setWorkspaceTab('challenge');
                    if (!dailyChallenge && !isLoadingChallenge) {
                      void handleStartDailyChallenge(activeRoadmap, language);
                    }
                  }}
                />

                {/* Active Workspace View */}
                {workspaceTab === 'lesson' ? (
                  <LessonWorkspace
                    language={language}
                    theme={theme}
                    themeColor={themeColor}
                    topic={activeRoadmap.topic}
                    lesson={activeLesson}
                    depth={depth}
                    tierContent={activeTierContent}
                    isLoadingTier={isLoadingTier}
                    hasNextLesson={hasNextLesson}
                    isEditMode={isEditMode}
                    isGated={isGated}
                    segmentOrder={segmentOrder}
                    onChangeSegmentOrder={setSegmentOrder}
                    onResetSegmentOrder={() => setSegmentOrder([...DEFAULT_SEGMENT_ORDER])}
                    onClearError={() => setErrorBanner(null)}
                    onSelectDepth={handleSelectDepth}
                    onNextLesson={() => {
                      if (hasNextLesson) {
                        void handleSelectLesson(
                          activeRoadmap.lessons[activeLessonIdx + 1].id
                        );
                      }
                    }}
                    onToggleComplete={() => handleToggleLessonComplete(activeLesson.id)}
                    onLockedAskTutor={(originEl) =>
                      openPaywall(
                        'ask-tutor',
                        originEl ?? null,
                        originEl?.getBoundingClientRect() ?? null
                      )
                    }
                  />
                ) : (
                  <PracticePanel
                    language={language}
                    currentTopic={activeRoadmap.topic}
                    mode={workspaceTab}
                    quizzes={activeLesson.quizzes}
                    flashcards={activeLesson.flashcards}
                    dueFlashcards={dueFlashcards}
                    dailyChallenge={dailyChallenge}
                    isLoadingPractice={isLoadingPractice || isLoadingTier}
                    practiceError={practiceError}
                    isLoadingChallenge={isLoadingChallenge}
                    challengeError={challengeError}
                    onRateFlashcard={handleRateFlashcard}
                    onRetryPractice={(target) =>
                      void fetchMissingPractice(
                        activeRoadmap,
                        activeLesson,
                        depth,
                        language,
                        target
                      )
                    }
                    onStartDailyChallenge={() =>
                      void handleStartDailyChallenge(activeRoadmap, language)
                    }
                  />
                )}
              </div>

              {/* Settled Learning Roadmap Side Panel (Desktop right 37% split, Tablet centered sheet, Mobile bottom sheet) */}
              {isSidebarOpen && (
                <>
                  {roadmapPhase === 'open' && (
                    <div
                      onClick={closeRoadmapWithMorph}
                      className="lg:hidden fixed inset-0 z-35 bg-slate-950/35 dark:bg-black/55 backdrop-blur-[2px]"
                    />
                  )}
                  <div
                    ref={roadmapSlotRef}
                    style={{
                      visibility: roadmapPhase === 'open' ? 'visible' : 'hidden',
                      pointerEvents: roadmapPhase === 'open' ? 'auto' : 'none',
                    }}
                    className="fixed bottom-0 inset-x-0 w-full max-h-[88dvh] overflow-y-auto z-40 rounded-t-[28px] md:bottom-auto md:top-[76px] md:inset-x-4 md:mx-auto md:max-w-[480px] md:max-h-[calc(100dvh-92px)] md:rounded-[24px] lg:static lg:inset-auto lg:mx-0 lg:max-w-none lg:max-h-[calc(100dvh-112px)] lg:overflow-y-auto lg:z-auto lg:w-[37%] shrink-0 lg:sticky lg:top-24"
                  >
                    <RoadmapSidebar
                      language={language}
                      roadmaps={roadmaps}
                      activeRoadmap={activeRoadmap}
                      activeLessonId={activeLesson.id}
                      dueReviewCount={totalDueCount}
                      onCloseMobile={closeRoadmapWithMorph}
                      onSelectRoadmap={(id) => {
                        setErrorBanner(null);
                        setPracticeError(null);
                        setActiveRoadmapId(id);
                        setDailyChallenge(null);
                        setChallengeError(null);
                        const found = roadmaps.find((r) => r.id === id);
                        if (found && found.lessons[0]) {
                          setActiveLessonId(found.lessons[0].id);
                        }
                        if (found && workspaceTab === 'challenge') {
                          void handleStartDailyChallenge(found, language);
                        }
                      }}
                      onSelectLesson={handleSelectLesson}
                      onToggleLessonComplete={handleToggleLessonComplete}
                      onStartDueReview={() => {
                        setErrorBanner(null);
                        setPracticeError(null);
                        setIsEditMode(false);
                        setWorkspaceTab('flashcards');
                        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                          closeRoadmapWithMorph();
                        }
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Google Pixel Shared-Element Morphing Shell for Learning Roadmap Open/Close */}
      {flowStep === 'workspace' &&
        (roadmapPhase === 'opening' || roadmapPhase === 'closing') &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              ref={roadmapBackdropRef}
              className="lg:hidden fixed inset-0 z-40 bg-slate-950/35 dark:bg-black/55 backdrop-blur-[2px] pointer-events-none"
              style={{ opacity: 0 }}
            />
            <div
              ref={roadmapShellRef}
              aria-hidden="true"
              style={{ position: 'fixed', overflow: 'hidden', zIndex: 45 }}
              className="squircle bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 origin-center pointer-events-none"
            >
              {/* Centered Trigger Icon Clone */}
              <div
                ref={roadmapIconRef}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-[11px] bg-[var(--lf-accent-soft)] text-[var(--lf-accent-text)]">
                  <PanelRight className="w-5 h-5" />
                </span>
              </div>

              {/* Fixed-Width Roadmap Preview (Zero Text Squishing During Morph) */}
              <div
                ref={roadmapContentRef}
                style={{
                  position: 'relative',
                  left: '50%',
                  width: `${roadmapMorphWidth}px`,
                  transform: 'translateX(-50%)',
                }}
              >
                <RoadmapSidebar
                  language={language}
                  roadmaps={roadmaps}
                  activeRoadmap={activeRoadmap}
                  activeLessonId={activeLesson.id}
                  dueReviewCount={totalDueCount}
                  onCloseMobile={() => {}}
                  onSelectRoadmap={() => {}}
                  onSelectLesson={() => {}}
                  onToggleLessonComplete={() => {}}
                  onStartDueReview={() => {}}
                />
              </div>
            </div>
          </>,
          document.body
        )}

      {/* Quiet Footer */}
      <footer className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
        <span>LearnFast</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) =>
              openPaywall('plan', e.currentTarget, e.currentTarget.getBoundingClientRect())
            }
            className="min-h-[44px] inline-flex items-center px-2 hover:text-slate-700 dark:hover:text-slate-300 lf-smooth-surface cursor-pointer"
          >
            {copy.subFooterTrigger}
          </button>
          <button
            type="button"
            onClick={() => setIsPluginOpen(true)}
            className="min-h-[44px] inline-flex items-center px-2 hover:text-slate-700 dark:hover:text-slate-300 lf-smooth-surface cursor-pointer"
          >
            {copy.navPlugin}
          </button>
        </div>
      </footer>

      {/* Embedded Plugin Specification Modal */}
      <PluginModal
        isOpen={isPluginOpen}
        onClose={() => setIsPluginOpen(false)}
        language={language}
      />

      {/* Google Pixel Shared-Element New Topic Launcher */}
      <NewTopicLaunchModal
        isOpen={isNewTopicModalOpen}
        language={language}
        getAnchorEl={() => newTopicBtnRef.current}
        getAnchorRect={() =>
          newTopicBtnRef.current?.getBoundingClientRect() ?? newTopicAnchorRectRef.current
        }
        onClose={() => setIsNewTopicModalOpen(false)}
        onSubmitIntake={handleSubmitIntake}
      />

      {/* Subscription & Free Demo Mode Modal */}
      <SubscriptionModal language={language} fallbackAnchorRef={planBtnRef} />
    </div>
  );
}
