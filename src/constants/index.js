// Kategorie pytań z etykietami do wyświetlenia
export const CATEGORIES = {
  all: "Pula pytań",
  skoda: "Śkoda / Varsovia",
  inspiro: "Inspiro",
  sygnalizacja: "Sygnalizacja",
  instrukcja: "Instrukcja",
  metropolis: "Metropolis",
  sop: "SOP",
  linia2: "Linia nr 2",
  piktogramy: "Piktogramy na ekranie HMI/DDU",
  starred: "Trudne ⭐",
  81: "Bonus - seria 81",
};

// Krótsze etykiety na mapę, listy i wykresy
export const SHORT_LABELS = {
  ...CATEGORIES,
  skoda: "Śkoda",
  piktogramy: "Piktogramy HMI/DDU",
  starred: "Trudne",
  81: "Seria 81",
};

// Kategorie, z których liczona jest gotowość do egzaminu (bez SEPARATE_CATEGORIES)
export const EXAM_CATEGORIES = ["sygnalizacja", "inspiro", "skoda", "metropolis", "sop", "instrukcja", "linia2"];

export const PASS_THRESHOLD = 75;

export const STORAGE_KEYS = {
  theme: "quiz-theme", // nowy klucz od 12.2026: po zmianie wyglądu wszyscy zaczynają od ciemnego
  visualStyle: "app-visual-style",
  starredQuestions: "starred-questions",
  sessionHistory: "session-history",
  questionStats: "question-stats",
  session: "quiz-session",
  pausedSession: "quiz-paused-session", // format sprzed 12.2026, tylko odczyt
  audio: "app-audio",
  schemaVersion: "quiz-schema-version",
  lektorPause: "lektor-pause-seconds",
};

// Wersja schematu danych w localStorage.
// 2 — statystyki i gwiazdki kluczowane po `id` pytania zamiast po jego treści.
export const SCHEMA_VERSION = 2;

export const EXAM_TOTAL_COUNT = 40;
export const EXAM_SYGNALIZACJA_COUNT = 10;
// Oddzielne kategorie: pytanie z choć jedną z nich nie wchodzi do „Puli pytań”, egzaminu,
// trudnych pytań ani do wyniku „Egzamin” na mapie — pojawia się tylko po wybraniu jego kategorii
export const SEPARATE_CATEGORIES = ["81", "piktogramy"];
export const MIN_QUESTIONS_FOR_STATS = 20;
export const DAILY_COUNT = 20; // porcja „Dzisiejszej nauki”
// „Gotowy na egzamin” dopiero, gdy szansa na same umiane pytania z sygnalizacji sięga tylu procent
export const READY_SIGNAL_CHANCE = 80;
