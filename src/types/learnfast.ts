export type Language = 'en' | 'ka';

export type DepthLevel = 'very-simple' | 'beginner' | 'intermediate' | 'advanced';

export type FlowStep = 'start' | 'questions' | 'building' | 'workspace';

export type WorkspaceTab = 'lesson' | 'quiz' | 'flashcards' | 'challenge';

export type ThemeColorId = 'ocean' | 'emerald' | 'violet' | 'amber' | 'rose' | 'slate';

export type GatedFeatureKey =
  | 'quiz'
  | 'flashcards'
  | 'challenge'
  | 'new-topic'
  | 'roadmap'
  | 'ask-tutor'
  | 'plan';

export type LessonSegmentId =
  | 'diagram'
  | 'objective'
  | 'explanation'
  | 'examples'
  | 'common-mistake'
  | 'active-check'
  | 'ask-tutor';

export interface IntakeQuestion {
  id: string;
  question: string;
  type: 'single-choice' | 'short-answer';
  options: string[];
  placeholder?: string;
}

export interface IntakeAnswer {
  question: string;
  answer: string;
}

export interface AttachedMaterial {
  fileName: string;
  mimeType: string;
  textContent?: string;
  base64Data?: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel: string;
  detail: string;
  x: number;
  y: number;
  tone: 'primary' | 'neutral' | 'accent' | 'warning';
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface LessonDiagram {
  title: string;
  subtitle: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface LessonExample {
  title: string;
  content: string;
  codeOrFormula?: string;
}

export interface ActiveCheck {
  prompt: string;
  hint: string;
  sampleAnswer: string;
}

export interface LessonTierContent {
  objective: string;
  steps: string[];
  examples: LessonExample[];
  commonMistake: string;
  activeCheck: ActiveCheck;
  nextStepSuggestion: string;
  diagram: LessonDiagram;
}

export type QuizQuestionType =
  | 'multiple-choice'
  | 'true-false'
  | 'fill-blank'
  | 'short-answer';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  misconceptionNote: string;
  workedExample?: string;
  hint: string;
}

export interface Flashcard {
  id: string;
  lessonId?: string;
  lessonTitle?: string;
  front: string;
  back: string;
  example?: string;
  bilingualTerm?: string;
  intervalDays: number;
  dueAt: string;
  lastReviewedAt?: string;
  difficulty?: 'hard' | 'good' | 'easy';
}

export interface Lesson {
  id: string;
  index: number;
  title: string;
  objectiveSummary: string;
  durationMinutes: number;
  prerequisites: string[];
  outcome: string;
  completed: boolean;
  nextReviewAt: string | null;
  reviewIntervalDays: number;
  tiers: Partial<Record<DepthLevel, LessonTierContent>>;
  quizzes: QuizQuestion[];
  flashcards: Flashcard[];
}

export interface Roadmap {
  id: string;
  topic: string;
  goal: string;
  minutesPerDay: number;
  preferredPace: 'steady' | 'fast';
  language: Language;
  lessons: Lesson[];
  createdAt: string;
}

export interface NotesAnalysisResult {
  summary: string;
  keyConcepts: {
    term: string;
    definition: string;
    sourceNote: string;
  }[];
  lessonTitle: string;
  lessonObjective: string;
  lessonSteps: string[];
  flashcards: {
    front: string;
    back: string;
    example?: string;
    bilingualTerm?: string;
  }[];
  quiz: QuizQuestion[];
}

export interface GradingFeedback {
  verdict: 'correct' | 'partial' | 'incorrect';
  whyItWorks: string;
  misconception: string;
  workedExample: string;
  followUpQuestion: string;
}

export interface DailyChallenge {
  title: string;
  estimatedMinutes: number;
  focusTopic: string;
  miniTask: string;
  questions: QuizQuestion[];
  reviewPrompt: string;
}
