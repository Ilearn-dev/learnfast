import { DepthLevel, Language } from '../types/learnfast';

export interface DepthMeta {
  id: DepthLevel;
  en: string;
  ka: string;
  shortDescEn: string;
  shortDescKa: string;
}

export const DEPTH_LEVELS: DepthMeta[] = [
  {
    id: 'very-simple',
    en: 'Very Simple',
    ka: 'ძალიან მარტივი',
    shortDescEn: 'Everyday analogies, zero jargon',
    shortDescKa: 'ყოველდღიური შედარებები, ტერმინების გარეშე',
  },
  {
    id: 'beginner',
    en: 'Beginner',
    ka: 'დამწყები',
    shortDescEn: 'Clear foundations & gentle terms',
    shortDescKa: 'მკაფიო საფუძვლები და მარტივი ტერმინები',
  },
  {
    id: 'intermediate',
    en: 'Intermediate',
    ka: 'საშუალო',
    shortDescEn: 'Practical mechanics & edge cases',
    shortDescKa: 'პრაქტიკული მექანიკა და დეტალები',
  },
  {
    id: 'advanced',
    en: 'Advanced',
    ka: 'მაღალი',
    shortDescEn: 'Technical rigor, trade-offs & theory',
    shortDescKa: 'ტექნიკური სიღრმე, კომპრომისები და თეორია',
  },
];

export const UI_COPY: Record<
  Language,
  {
    brand: string;
    navLesson: string;
    navQuiz: string;
    navFlashcards: string;
    navChallenge: string;
    navPlugin: string;
    langToggleLabel: string;
    sidebarTitle: string;
    dueForReview: string;
    dueCountLabel: (n: number) => string;
    startReview: string;
    roadmapProgress: (done: number, total: number) => string;
    minutesUnit: string;
    markComplete: string;
    completedLabel: string;
    exportRecord: string;
    copiedRecord: string;
    depthHeading: string;
    diagramTitle: string;
    diagramPlay: string;
    diagramPause: string;
    diagramStep: string;
    diagramReset: string;
    diagramClickHint: string;
    objectiveHeading: string;
    explanationHeading: string;
    examplesHeading: string;
    commonMistakeHeading: string;
    activeCheckHeading: string;
    activeCheckPlaceholder: string;
    checkAnswerBtn: string;
    showHintBtn: string;
    revealSampleBtn: string;
    askTutorHeading: string;
    askTutorPlaceholder: string;
    askTutorBtn: string;
    nextLessonBtn: string;
    practiceQuizTab: string;
    practiceFlashcardsTab: string;
    practiceChallengeTab: string;
    quizSubmit: string;
    quizNext: string;
    quizPrev: string;
    quizRetry: string;
    quizScore: (correct: number, total: number) => string;
    verdictCorrect: string;
    verdictPartial: string;
    verdictIncorrect: string;
    whyItWorks: string;
    misconceptionLabel: string;
    workedExampleLabel: string;
    followUpLabel: string;
    flashcardFlipHint: string;
    flashcardFront: string;
    flashcardBack: string;
    rateHard: string;
    rateGood: string;
    rateEasy: string;
    nextReviewSchedule: string;
    refreshChallenge: string;
    startChallengeBtn: string;
    loadingChallenge: string;
    loadingTier: string;
    errorTitle: string;
    pluginTitle: string;
    pluginSubtitle: string;
    close: string;
    savedTopics: string;
    themeLight: string;
    themeDark: string;
    newTopicBtn: string;
    askTutorToggle: string;
    toggleSidebar: string;
    goToPractice: string;
    // Guided Intake Flow (Steps 1, 2, 3)
    startHeadline: string;
    startSubtitle: string;
    startPlaceholder: string;
    attachFileBtn: string;
    startLearningBtn: string;
    startSuggestionsLabel: string;
    startSuggestions: string[];
    resumeSessionLabel: string;
    fileReadError: string;
    questionsTitle: string;
    questionsLoading: (topic: string) => string;
    customAnswerPlaceholder: string;
    generatePlanBtn: string;
    backBtn: string;
    buildingTitle: string;
    buildingStagesTopic: string[];
    buildingStagesMaterial: string[];
    // Edit Mode & Segment Reordering
    editLayoutBtn: string;
    doneEditingBtn: string;
    resetLayoutBtn: string;
    editModeHint: string;
    segmentPositionLabel: string;
    formatOrdinal: (pos: number) => string;
    segmentLabels: {
      diagram: string;
      objective: string;
      explanation: string;
      examples: string;
      'common-mistake': string;
      'active-check': string;
      'ask-tutor': string;
    };
    // Material You Theme Color Picker
    themeColorBtn: string;
    themeColorTitle: string;
    themeColorSubtitle: string;
    // Practice loading & resilience
    loadingQuiz: string;
    loadingFlashcards: string;
    generateQuizBtn: string;
    generateFlashcardsBtn: string;
    emptyQuizText: string;
    emptyFlashcardsText: string;
    closeNewTopic: string;
    // Subscription & Free Demo Mode
    proBadgeShort: string;
    planBtnFreeDemo: string;
    planBtnPro: string;
    planBtnLocked: string;
    planBtnAria: string;
    subModalTitle: string;
    subModalSubtitle: string;
    subPriceDisplay: string;
    subPriceSub: string;
    subLockedFeatureNotice: (featureLabel: string) => string;
    subIncludedTitle: string;
    subIncludedItems: string[];
    subAlwaysFreeTitle: string;
    subAlwaysFreeItems: string[];
    subSubscribeDemoBtn: string;
    subSubscribedBadge: string;
    subResetDemoBtn: string;
    subFreeModeBanner: string;
    subGatedBanner: string;
    subDevSectionTitle: string;
    subFreeAccessToggleLabel: string;
    subFreeAccessToggleDesc: string;
    subFooterTrigger: string;
    exploreFreeLessonBtn: string;
  }
> = {
  en: {
    brand: 'LearnFast',
    navLesson: 'Lesson',
    navQuiz: 'Quiz',
    navFlashcards: 'Flashcards',
    navChallenge: '5-Min Challenge',
    navPlugin: 'Plugin Spec',
    langToggleLabel: 'ქართული',
    sidebarTitle: 'Learning Roadmap',
    dueForReview: 'Due for Review',
    dueCountLabel: (n) => `${n} due`,
    startReview: 'Review Now',
    roadmapProgress: (done, total) => `${done} of ${total} lessons`,
    minutesUnit: 'min',
    markComplete: 'Mark Lesson Complete',
    completedLabel: 'Completed',
    exportRecord: 'Copy Study Record',
    copiedRecord: 'Study record copied',
    depthHeading: 'Explanation Depth',
    diagramTitle: 'Interactive Concept Diagram',
    diagramPlay: 'Play Flow',
    diagramPause: 'Pause',
    diagramStep: 'Step',
    diagramReset: 'Reset',
    diagramClickHint: 'Select any node to inspect its role',
    objectiveHeading: 'Learning Objective',
    explanationHeading: 'Step-by-Step Explanation',
    examplesHeading: 'Concrete Examples',
    commonMistakeHeading: 'Common Mistake & Fix',
    activeCheckHeading: 'Active Check',
    activeCheckPlaceholder: 'Write your reasoning before checking...',
    checkAnswerBtn: 'Check Reasoning',
    showHintBtn: 'Hint',
    revealSampleBtn: 'Sample Answer',
    askTutorHeading: 'Ask Follow-Up Question',
    askTutorPlaceholder: 'Ask anything unclear about this lesson...',
    askTutorBtn: 'Ask Tutor',
    nextLessonBtn: 'Continue to Next Lesson',
    practiceQuizTab: 'Quiz',
    practiceFlashcardsTab: 'Flashcards',
    practiceChallengeTab: '5-Min Challenge',
    quizSubmit: 'Check Answer',
    quizNext: 'Next Question',
    quizPrev: 'Previous',
    quizRetry: 'Try Again',
    quizScore: (correct, total) => `${correct}/${total} mastered`,
    verdictCorrect: 'Correct',
    verdictPartial: 'Partially Correct',
    verdictIncorrect: 'Incorrect',
    whyItWorks: 'Why it works',
    misconceptionLabel: 'Misconception check',
    workedExampleLabel: 'Worked example',
    followUpLabel: 'Follow-up thought',
    flashcardFlipHint: 'Click card to flip',
    flashcardFront: 'Prompt',
    flashcardBack: 'Answer & Example',
    rateHard: 'Hard · 1d',
    rateGood: 'Good · 4d',
    rateEasy: 'Easy · 7d',
    nextReviewSchedule: 'Spaced repetition: Day 1 · Day 2 · Day 4 · Day 7 · Day 14',
    refreshChallenge: 'New Challenge',
    startChallengeBtn: 'Start 5-Min Challenge',
    loadingChallenge: 'Building 5-min challenge...',
    loadingTier: 'Adapting lesson to selected depth...',
    errorTitle: 'Request could not be completed',
    pluginTitle: 'LearnFast GPT Plugin & Skill Spec',
    pluginSubtitle: 'Embedded directly from your attached plugin manifest and SKILL.md rules.',
    close: 'Close',
    savedTopics: 'Saved Roadmaps',
    themeLight: 'Light mode',
    themeDark: 'Dark mode',
    newTopicBtn: 'New Topic',
    askTutorToggle: 'Have a question? Ask the tutor',
    toggleSidebar: 'Toggle roadmap sidebar',
    goToPractice: 'Practice Quiz & Flashcards',
    startHeadline: 'Master any subject, step by step.',
    startSubtitle:
      'Enter a topic for a tailored study plan, or drop in your notes and documents for instant lessons, diagrams, quizzes, and flashcards.',
    startPlaceholder:
      "What do you want to learn today? (e.g., 'Chess', 'Python basics', or paste your study notes...)",
    attachFileBtn: 'Attach / Upload File (.txt, .md, .pdf)',
    startLearningBtn: 'Start Learning',
    startSuggestionsLabel: 'Try a topic',
    startSuggestions: ['Chess', 'Python basics', 'Macroeconomics', 'Neural Networks'],
    resumeSessionLabel: 'Continue previous plan',
    fileReadError: 'Could not read that file. Please attach a .txt, .md, or .pdf file under 8 MB.',
    questionsTitle: 'Quick check before we build your plan',
    questionsLoading: (topic) => `Tailoring quick questions for ${topic}...`,
    customAnswerPlaceholder: 'Or write your own answer...',
    generatePlanBtn: 'Generate My Custom Plan',
    backBtn: 'Back',
    buildingTitle: 'Building your personal workspace',
    buildingStagesTopic: [
      'Analyzing your goals...',
      'Structuring your roadmap...',
      'Creating interactive lessons & quizzes...',
    ],
    buildingStagesMaterial: [
      'Reading your study material...',
      'Structuring your roadmap...',
      'Creating interactive lessons & quizzes...',
    ],
    editLayoutBtn: 'Customize layout',
    doneEditingBtn: 'Done',
    resetLayoutBtn: 'Reset layout',
    editModeHint: 'Drag cards or choose a position number to reorder your lesson view.',
    segmentPositionLabel: 'Position',
    formatOrdinal: (pos) => {
      const mod100 = pos % 100;
      if (mod100 >= 11 && mod100 <= 13) return `${pos}th`;
      switch (pos % 10) {
        case 1:
          return `${pos}st`;
        case 2:
          return `${pos}nd`;
        case 3:
          return `${pos}rd`;
        default:
          return `${pos}th`;
      }
    },
    segmentLabels: {
      diagram: 'Interactive Concept Diagram',
      objective: 'Learning Objective',
      explanation: 'Step-by-Step Explanation',
      examples: 'Concrete Examples',
      'common-mistake': 'Common Mistake & Fix',
      'active-check': 'Active Check',
      'ask-tutor': 'Ask Follow-Up Question',
    },
    themeColorBtn: 'Theme Color',
    themeColorTitle: 'Theme Color',
    themeColorSubtitle: 'Adapts cleanly to both Light and Dark mode',
    loadingQuiz: 'Generating practice quiz...',
    loadingFlashcards: 'Creating flashcard deck...',
    generateQuizBtn: 'Generate Quiz',
    generateFlashcardsBtn: 'Generate Flashcards',
    emptyQuizText: 'No quiz questions loaded yet for this lesson.',
    emptyFlashcardsText: 'No flashcards in this deck yet.',
    closeNewTopic: 'Cancel',
    proBadgeShort: '15 ₾/mo',
    planBtnFreeDemo: 'Free Demo',
    planBtnPro: 'Pro Active',
    planBtnLocked: 'Pro · 15 ₾',
    planBtnAria: 'Subscription plan and demo access controls',
    subModalTitle: 'LearnFast Pro',
    subModalSubtitle: 'Unlock interactive practice modes, custom topics, and AI tutoring.',
    subPriceDisplay: '15 ₾ / თვეში',
    subPriceSub: '15 GEL per month · Cancel anytime',
    subLockedFeatureNotice: (featureLabel) =>
      `${featureLabel} requires LearnFast Pro (15 ₾/month).`,
    subIncludedTitle: 'Included with LearnFast Pro',
    subIncludedItems: [
      'Quiz mode with instant misconception analysis',
      'Spaced-repetition Flashcards (1d · 4d · 7d)',
      'Daily 5-Min Challenge drills',
      'Unlimited New Topics, file uploads & Learning Roadmap',
      'AI Follow-Up Tutor inside every lesson',
    ],
    subAlwaysFreeTitle: 'Always Free',
    subAlwaysFreeItems: [
      'Lesson tab & Interactive Concept Diagrams',
      'All Colored Themes & Light / Dark modes',
    ],
    subSubscribeDemoBtn: 'Subscribe / Unlock (Demo)',
    subSubscribedBadge: 'Pro Unlocked (Demo Active)',
    subResetDemoBtn: 'Reset Demo Subscription',
    subFreeModeBanner:
      'Free Access Mode is ON — all features are unlocked for testing and demos.',
    subGatedBanner:
      'Subscription gating is active — only the Lesson tab and Colored Themes are free.',
    subDevSectionTitle: 'Developer / Demo Controls',
    subFreeAccessToggleLabel: 'Free Access Mode (FREE_ACCESS_MODE)',
    subFreeAccessToggleDesc:
      'Keep everything free & unlocked during demos. Switch OFF to test the 15 ₾/month lock state.',
    subFooterTrigger: 'Plan & Demo Mode',
    exploreFreeLessonBtn: 'Open Free Lesson',
  },
  ka: {
    brand: 'LearnFast',
    navLesson: 'გაკვეთილი',
    navQuiz: 'ქვიზი',
    navFlashcards: 'ფლეშ-ბარათები',
    navChallenge: '5-წთ გამოწვევა',
    navPlugin: 'პლაგინი',
    langToggleLabel: 'English',
    sidebarTitle: 'სასწავლო გეგმა',
    dueForReview: 'გასამეორებელი',
    dueCountLabel: (n) => `${n} გასამეორებელი`,
    startReview: 'გამეორების დაწყება',
    roadmapProgress: (done, total) => `${done} / ${total} გაკვეთილი`,
    minutesUnit: 'წთ',
    markComplete: 'დასრულებულად მონიშვნა',
    completedLabel: 'დასრულებულია',
    exportRecord: 'სასწავლო ჩანაწერის კოპირება',
    copiedRecord: 'ჩანაწერი დაკოპირდა',
    depthHeading: 'ახსნის სიღრმე',
    diagramTitle: 'ინტერაქტიული ვიზუალური სქემა',
    diagramPlay: 'ანიმაცია',
    diagramPause: 'პაუზა',
    diagramStep: 'ნაბიჯი',
    diagramReset: 'თავიდან',
    diagramClickHint: 'დააჭირეთ ნებისმიერ კვანძს დეტალების სანახავად',
    objectiveHeading: 'სასწავლო მიზანი',
    explanationHeading: 'ნაბიჯ-ნაბიჯ ახსნა',
    examplesHeading: 'კონკრეტული მაგალითები',
    commonMistakeHeading: 'ხშირი შეცდომა და თავიდან აცილება',
    activeCheckHeading: 'აქტიური შემოწმება',
    activeCheckPlaceholder: 'დაწერეთ თქვენი მსჯელობა შემოწმებამდე...',
    checkAnswerBtn: 'პასუხის შემოწმება',
    showHintBtn: 'მინიშნება',
    revealSampleBtn: 'ნიმუშის ნახვა',
    askTutorHeading: 'დაუსვით კითხვა მასწავლებელს',
    askTutorPlaceholder: 'იკითხეთ ნებისმიერი გაუგებარი დეტალი...',
    askTutorBtn: 'კითხვის გაგზავნა',
    nextLessonBtn: 'შემდეგ გაკვეთილზე გადასვლა',
    practiceQuizTab: 'ქვიზი',
    practiceFlashcardsTab: 'ფლეშ-ბარათები',
    practiceChallengeTab: '5-წთ გამოწვევა',
    quizSubmit: 'შემოწმება',
    quizNext: 'შემდეგი კითხვა',
    quizPrev: 'წინა კითხვა',
    quizRetry: 'ხელახლა ცდა',
    quizScore: (correct, total) => `${correct}/${total} სწორი`,
    verdictCorrect: 'სწორია',
    verdictPartial: 'ნაწილობრივ სწორია',
    verdictIncorrect: 'არასწორია',
    whyItWorks: 'რატომ მუშაობს',
    misconceptionLabel: 'შეცდომის ანალიზი',
    workedExampleLabel: 'ამოხსნილი მაგალითი',
    followUpLabel: 'დამატებითი შეკითხვა',
    flashcardFlipHint: 'დააჭირეთ ბარათს გადასაბრუნებლად',
    flashcardFront: 'კითხვა',
    flashcardBack: 'პასუხი და მაგალითი',
    rateHard: 'რთული · 1დ',
    rateGood: 'კარგი · 4დ',
    rateEasy: 'მარტივი · 7დ',
    nextReviewSchedule: 'ინტერვალური გამეორება: დღე 1 · დღე 2 · დღე 4 · დღე 7 · დღე 14',
    refreshChallenge: 'განახლება',
    startChallengeBtn: '5-წთ გამოწვევის დაწყება',
    loadingChallenge: '5-წუთიანი გამოწვევა იქმნება...',
    loadingTier: 'მიმდინარეობს გაკვეთილის ადაპტაცია...',
    errorTitle: 'მოთხოვნა ვერ შესრულდა',
    pluginTitle: 'LearnFast პლაგინის სპეციფიკაცია',
    pluginSubtitle: 'ჩაშენებულია თქვენი პლაგინის მანიფესტისა და SKILL.md წესების მიხედვით.',
    close: 'დახურვა',
    savedTopics: 'შენახული გეგმები',
    themeLight: 'ნათელი თემა',
    themeDark: 'მუქი თემა',
    newTopicBtn: 'ახალი თემა',
    askTutorToggle: 'გაქვთ კითხვა? ჰკითხეთ მასწავლებელს',
    toggleSidebar: 'სასწავლო გეგმის ჩვენება/დამალვა',
    goToPractice: 'ქვიზისა და ბარათების პრაქტიკა',
    startHeadline: 'ისწავლეთ ნებისმიერი თემა, ნაბიჯ-ნაბიჯ.',
    startSubtitle:
      'შეიყვანეთ თემა პერსონალური სასწავლო გეგმისთვის, ან ატვირთეთ ჩანაწერები გაკვეთილების, დიაგრამების, ქვიზებისა და ბარათების შესაქმნელად.',
    startPlaceholder:
      "რა გსურთ ისწავლოთ დღეს? (მაგ: 'ჭადრაკი', 'Python-ის საფუძვლები', ან ჩასვით თქვენი ჩანაწერები...)",
    attachFileBtn: 'ფაილის მიმაგრება (.txt, .md, .pdf)',
    startLearningBtn: 'სწავლის დაწყება',
    startSuggestionsLabel: 'სცადეთ თემა',
    startSuggestions: ['ჭადრაკი', 'Python-ის საფუძვლები', 'მაკროეკონომიკა', 'ნეირონული ქსელები'],
    resumeSessionLabel: 'წინა გეგმის გაგრძელება',
    fileReadError: 'ფაილის წაკითხვა ვერ მოხერხდა. გამოიყენეთ 8 მბ-მდე .txt, .md ან .pdf ფაილი.',
    questionsTitle: 'რამდენიმე სწრაფი კითხვა გეგმის მოსარგებად',
    questionsLoading: (topic) => `${topic}-ზე მორგებული კითხვები იქმნება...`,
    customAnswerPlaceholder: 'ან დაწერეთ თქვენი პასუხი...',
    generatePlanBtn: 'ჩემი გეგმის შექმნა',
    backBtn: 'უკან',
    buildingTitle: 'თქვენი სასწავლო სივრცე იქმნება',
    buildingStagesTopic: [
      'მიმდინარეობს მიზნების ანალიზი...',
      'იგება სასწავლო გეგმა...',
      'იქმნება ინტერაქტიული გაკვეთილები და ქვიზები...',
    ],
    buildingStagesMaterial: [
      'მუშავდება თქვენი სასწავლო მასალა...',
      'იგება სასწავლო გეგმა...',
      'იქმნება ინტერაქტიული გაკვეთილები და ქვიზები...',
    ],
    editLayoutBtn: 'განლაგების შეცვლა',
    doneEditingBtn: 'დასრულება',
    resetLayoutBtn: 'განლაგების აღდგენა',
    editModeHint: 'გადააადგილეთ ბარათები ან აირჩიეთ რიგითი ნომერი განლაგების შესაცვლელად.',
    segmentPositionLabel: 'პოზიცია',
    formatOrdinal: (pos) => {
      if (pos === 1) return '1-ლი';
      return `მე-${pos}`;
    },
    segmentLabels: {
      diagram: 'ინტერაქტიული ვიზუალური სქემა',
      objective: 'სასწავლო მიზანი',
      explanation: 'ნაბიჯ-ნაბიჯ ახსნა',
      examples: 'კონკრეტული მაგალითები',
      'common-mistake': 'ხშირი შეცდომა და გამოსავალი',
      'active-check': 'აქტიური შემოწმება',
      'ask-tutor': 'კითხვა მასწავლებელთან',
    },
    themeColorBtn: 'ფერის თემა',
    themeColorTitle: 'ფერის თემა',
    themeColorSubtitle: 'ავტომატურად ერგება ნათელ და მუქ რეჟიმებს',
    loadingQuiz: 'იქმნება პრაქტიკული ქვიზი...',
    loadingFlashcards: 'იქმნება ფლეშ-ბარათების დასტა...',
    generateQuizBtn: 'ქვიზის შექმნა',
    generateFlashcardsBtn: 'ბარათების შექმნა',
    emptyQuizText: 'ამ გაკვეთილისთვის ქვიზის კითხვები ჯერ არ ჩატვირთულა.',
    emptyFlashcardsText: 'ამ გაკვეთილისთვის ფლეშ-ბარათები ჯერ არ არის.',
    closeNewTopic: 'გაუქმება',
    proBadgeShort: '15 ₾/თვე',
    planBtnFreeDemo: 'უფასო დემო',
    planBtnPro: 'Pro აქტიურია',
    planBtnLocked: 'Pro · 15 ₾',
    planBtnAria: 'გამოწერის გეგმა და დემო წვდომის მართვა',
    subModalTitle: 'LearnFast Pro',
    subModalSubtitle: 'გახსენით ინტერაქტიული პრაქტიკა, ახალი თემები და AI მასწავლებელი.',
    subPriceDisplay: '15 ₾ / თვეში',
    subPriceSub: 'თვეში 15 ლარი · გაუქმება ნებისმიერ დროს',
    subLockedFeatureNotice: (featureLabel) =>
      `„${featureLabel}“ მოითხოვს LearnFast Pro გამოწერას (15 ₾/თვეში).`,
    subIncludedTitle: 'რა შედის LearnFast Pro-ში',
    subIncludedItems: [
      'ქვიზის რეჟიმი და შეცდომების მყისიერი ანალიზი',
      'ინტერვალური ფლეშ-ბარათები (1დ · 4დ · 7დ)',
      'ყოველდღიური 5-წუთიანი გამოწვევები',
      'ახალი თემები, ფაილების ატვირთვა და სასწავლო გეგმა',
      'AI მასწავლებელთან დამატებითი კითხვები',
    ],
    subAlwaysFreeTitle: 'ყოველთვის უფასოა',
    subAlwaysFreeItems: [
      'გაკვეთილის ჩანართი და ინტერაქტიული სქემები',
      'ყველა ფერადი თემა და ნათელი / მუქი რეჟიმი',
    ],
    subSubscribeDemoBtn: 'გამოწერა / გახსნა (დემო)',
    subSubscribedBadge: 'Pro გახსნილია (დემო აქტიურია)',
    subResetDemoBtn: 'დემო გამოწერის გაუქმება',
    subFreeModeBanner:
      'უფასო წვდომის რეჟიმი ჩართულია — ტესტირებისა და დემოსთვის ყველა ფუნქცია გახსნილია.',
    subGatedBanner:
      'შეზღუდვის რეჟიმი აქტიურია — უფასოა მხოლოდ გაკვეთილის ჩანართი და ფერადი თემები.',
    subDevSectionTitle: 'დემო და ტესტირების მართვა',
    subFreeAccessToggleLabel: 'უფასო წვდომის რეჟიმი (FREE_ACCESS_MODE)',
    subFreeAccessToggleDesc:
      'დემოს დროს ყველა ფუნქცია გახსნილია. გამორთეთ 15 ₾/თვეში ჩაკეტვის შესამოწმებლად.',
    subFooterTrigger: 'გეგმა და დემო რეჟიმი',
    exploreFreeLessonBtn: 'უფასო გაკვეთილის გახსნა',
  },
};
