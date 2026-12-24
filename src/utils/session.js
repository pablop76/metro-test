import { DAILY_COUNT, EXAM_SYGNALIZACJA_COUNT, EXAM_TOTAL_COUNT, MIN_QUESTIONS_FOR_STATS, PASS_THRESHOLD } from "../constants";
import { draw, getQuestionId, getQuestionStats, getScorePercentage, getWeakestQuestions, remapPausedSession, separateCategoriesOf } from "./quizUtils";
import { isKnown, today } from "./schedule";

/**
 * Sesja = jeden zestaw pytań rozwiązywany od początku do końca.
 *   questions   — wylosowane pytania
 *   index       — aktualne pytanie
 *   answers     — { numer pytania: wybrana odpowiedź (indeks z `content` albo UNKNOWN_CHOICE) }
 *   flagged     — numery pytań oznaczonych „do sprawdzenia” (egzamin)
 *   mode        — "test" | "learning" | "exam"
 *   kind        — "normal" | "weak" (trudne pytania) | "mistakes" (powtórka błędów) | "daily" (dzisiejsza nauka)
 *   hideAnswers — egzamin: wynik dopiero po zakończeniu, odpowiedzi można zmieniać
 * Wynik nie jest zapisywany, zawsze liczy go scoreSession().
 */
export const createSession = (questions, options = {}) => ({
  questions,
  index: 0,
  answers: {},
  flagged: [],
  mode: "test",
  kind: "normal",
  categories: ["all"],
  hideAnswers: false,
  finished: false,
  ...options,
});

// ===== PULE PYTAŃ =====

const isSeparate = (q) => separateCategoriesOf(q).length > 0;

export const filterPool = (allQuestions, categories, search, starredIds) => {
  const phrase = search.trim().toLowerCase();
  return allQuestions.filter((q) => {
    const separate = separateCategoriesOf(q);
    const inScope = separate.length
      ? separate.some((c) => categories.includes(c))
      : categories.includes("starred")
        ? starredIds.has(getQuestionId(q))
        : categories.includes("all") || q.category.some((c) => categories.includes(c));
    if (!inScope || !phrase) return inScope;
    return q.question.toLowerCase().includes(phrase) || q.content.some((a) => a.toLowerCase().includes(phrase));
  });
};

export const countByCategory = (allQuestions, starredIds) => {
  const counts = { all: 0, starred: 0 };
  allQuestions.forEach((q) => {
    const separate = separateCategoriesOf(q);
    if (!separate.length) {
      counts.all++;
      if (starredIds.has(getQuestionId(q))) counts.starred++;
    }
    (separate.length ? separate : q.category).forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  });
  return counts;
};

// Najpierw pytania z serią błędów, potem ręcznie oznaczone gwiazdką
export const getDifficultPool = (allQuestions, starredIds) => {
  const base = allQuestions.filter((q) => !isSeparate(q));
  const weak = getWeakestQuestions(base);
  const weakIds = new Set(weak.map(getQuestionId));
  return [...weak, ...base.filter((q) => starredIds.has(getQuestionId(q)) && !weakIds.has(getQuestionId(q)))];
};

// 40 pytań: 10 z sygnalizacji + 30 pozostałych. Null, gdy baza jest za mała.
export const drawExam = (allQuestions) => {
  const pool = allQuestions.filter((q) => !isSeparate(q));
  const signals = draw(pool.filter((q) => q.category.includes("sygnalizacja")), EXAM_SYGNALIZACJA_COUNT);
  const others = draw(pool.filter((q) => !q.category.includes("sygnalizacja")), EXAM_TOTAL_COUNT - EXAM_SYGNALIZACJA_COUNT);
  return signals && others ? draw([...signals, ...others], EXAM_TOTAL_COUNT) : null;
};

// ===== NAUKA =====

/**
 * Dzieli pytania według tego, co z nimi teraz zrobić:
 *   due   — powtórka na dziś, najpierw pytania po błędzie, potem najdłużej czekające
 *   fresh — jeszcze bez odpowiedzi
 *   old   — umiane, ale z odpowiedzi sprzed zapisywania dat
 *   later — powtórka wypada innego dnia
 */
const groupForLearning = (questions) => {
  const stats = getQuestionStats();
  const day = today();
  const groups = { due: [], fresh: [], old: [], later: [] };
  draw(questions, questions.length).forEach((q) => {
    const s = stats[getQuestionId(q)];
    if (!s) groups.fresh.push(q);
    else if (s.due === undefined) groups[isKnown(s) ? "old" : "due"].push(q);
    else groups[s.due <= day ? "due" : "later"].push(q);
  });
  const level = (q) => stats[getQuestionId(q)].level ?? 0;
  const due = (q) => stats[getQuestionId(q)].due ?? 0;
  groups.due.sort((a, b) => level(a) - level(b) || due(a) - due(b));
  groups.later.sort((a, b) => due(a) - due(b));
  return groups;
};

// Ćwierć zestawu zostaje na nowe pytania, inaczej zaległe powtórki zatrzymałyby poznawanie reszty
const composeSet = ({ due, fresh, old, later }, count) => {
  const minFresh = Math.min(Math.round(count / 4), fresh.length);
  const set = [...due.slice(0, count - minFresh), ...fresh, ...old, ...later].slice(0, count);
  return draw(set, set.length);
};

export const drawLearning = (questions, count) => composeSet(groupForLearning(questions), count);

// „Dzisiejsza nauka”: tylko pytania egzaminacyjne i tylko te, na które przyszła pora
export const drawDaily = (allQuestions) => {
  const groups = groupForLearning(allQuestions.filter((q) => !isSeparate(q)));
  const questions = composeSet({ ...groups, later: [] }, DAILY_COUNT);
  const fresh = questions.filter((q) => groups.fresh.includes(q)).length;
  return { questions, fresh, reviews: questions.length - fresh };
};

const REPEAT_GAP = 4;

// Pytanie z błędem wraca w tej samej sesji po kilku innych
export const repeatLater = (session) => {
  const questions = [...session.questions];
  questions.splice(session.index + 1 + REPEAT_GAP, 0, session.questions[session.index]);
  // Nowa tablica = nowe losowanie odpowiedzi, a te na ekranie nie mogą się przestawić
  orders.set(questions, { ...orders.get(session.questions) });
  return { ...session, questions };
};

export const isRepeat = ({ questions, index }) => {
  const id = getQuestionId(questions[index]);
  return questions.findIndex((q) => getQuestionId(q) === id) < index;
};

// ===== WYNIK =====

// Pytanie, które w nauce wróciło po błędzie, liczy się raz: według pierwszej odpowiedzi
export const scoreSession = ({ questions, answers, mode, finished }) => {
  const seen = new Set();
  const wrongIndexes = [];
  let correct = 0;
  questions.forEach((q, i) => {
    const id = getQuestionId(q);
    if (seen.has(id)) return;
    seen.add(id);
    if (answers[i] === q.correct) correct++;
    // Pominięte pytanie liczy się jako błąd dopiero po zakończeniu
    else if (i in answers || finished) wrongIndexes.push(i);
  });
  const total = seen.size;
  const percentage = getScorePercentage(correct, total);
  const signalError = mode !== "learning" && wrongIndexes.some((i) => questions[i].category.includes("sygnalizacja"));
  return {
    total,
    correct,
    wrongIndexes,
    answered: Object.keys(answers).length,
    percentage,
    signalError,
    passed: mode !== "learning" && percentage >= PASS_THRESHOLD && !signalError,
  };
};

export const countsToHistory = ({ mode, kind, questions }) =>
  mode !== "learning" && kind === "normal" && questions.length >= MIN_QUESTIONS_FOR_STATS;

export const toHistoryEntry = (session) => {
  const { correct, total, percentage, passed } = scoreSession(session);
  return {
    date: new Date().toISOString(),
    categories: [...session.categories],
    correct,
    total,
    percentage,
    passed,
    examMode: session.mode === "exam",
  };
};

// ===== WZNAWIANIE =====

// Błąd bez wybranej odpowiedzi: „Nie wiem” w nauce albo sesja zapisana starszą wersją
export const UNKNOWN_CHOICE = -1;

/**
 * Zapisana sesja → sesja na aktualnej bazie pytań. Rozumie też format sprzed 12.2026
 * (`currentTest`, `correctAnswers`…), żeby aktualizacja nikomu nie skasowała przerwanego testu.
 */
export const restoreSession = (saved, allQuestions) => {
  if (Array.isArray(saved?.questions)) {
    return { ...saved, questions: remapPausedSession({ currentTest: saved.questions }, allQuestions).currentTest };
  }
  if (!Array.isArray(saved?.currentTest)) return null;

  const old = remapPausedSession(saved, allQuestions);
  const questions = old.currentTest.slice(0, old.maxQuestions);
  const wrong = new Set(old.wrongAnswers.map(getQuestionId));
  const answers = {};
  questions.slice(0, old.currentQuestion).forEach((q, i) => {
    answers[i] = wrong.has(getQuestionId(q)) ? UNKNOWN_CHOICE : q.correct;
  });
  return createSession(questions, {
    index: old.currentQuestion,
    answers,
    mode: old.examMode ? "exam" : old.learningMode ? "learning" : "test",
    kind: old.isMistakesReview ? "mistakes" : old.weakestMode ? "weak" : "normal",
    categories: old.test || ["all"],
    savedAt: old.savedAt,
  });
};

// Numer pytania, od którego ruszy wznowiona sesja (równy liczbie pytań = zostało tylko podsumowanie)
export const resumeIndex = ({ index, answers, hideAnswers }) => (!hideAnswers && index in answers ? index + 1 : index);

// ===== KOLEJNOŚĆ ODPOWIEDZI =====

// Losowana raz na pytanie w zestawie, żeby w egzaminie powrót do pytania nie przestawiał odpowiedzi
const orders = new WeakMap();

export const getAnswerOrder = ({ questions, index }) => {
  if (!orders.has(questions)) orders.set(questions, {});
  const cache = orders.get(questions);
  if (!cache[index]) {
    const all = questions[index].content.map((_, i) => i);
    cache[index] = draw(all, all.length);
  }
  return cache[index];
};
