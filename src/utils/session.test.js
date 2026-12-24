import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countByCategory, countsToHistory, createSession, drawDaily, drawExam, drawLearning, filterPool, getAnswerOrder,
  getDifficultPool, isRepeat, repeatLater, restoreSession, resumeIndex, scoreSession,
} from "./session";
import { updateQuestionStat } from "./quizUtils";

const Q = (id, category = ["sop"], correct = 0) => ({ id, question: `Pytanie ${id}`, content: ["a", "b", "c"], correct, category });
const many = (n, category, from = 0) => Array.from({ length: n }, (_, i) => Q(`q${from + i}`, category));

beforeEach(() => localStorage.clear());

describe("scoreSession", () => {
  const four = [Q("1"), Q("2"), Q("3"), Q("4", ["sygnalizacja"])];

  it("zalicza od 75%, gdy nie ma błędu z sygnalizacji", () => {
    const result = scoreSession(createSession(four, { answers: { 0: 0, 1: 0, 2: 1, 3: 0 }, finished: true }));
    expect(result).toMatchObject({ correct: 3, percentage: 75, wrongIndexes: [2], signalError: false, passed: true });
  });

  it("nie zalicza tuż pod progiem: 149 z 200 to 74,5%", () => {
    const score = (good) => scoreSession(createSession(many(200), { answers: Object.fromEntries(Array.from({ length: good }, (_, i) => [i, 0])), finished: true }));
    expect(score(149)).toMatchObject({ percentage: 74, passed: false });
    expect(score(150)).toMatchObject({ percentage: 75, passed: true });
  });

  it("jeden błąd z sygnalizacji oznacza niezaliczenie mimo 75%", () => {
    const result = scoreSession(createSession(four, { answers: { 0: 0, 1: 0, 2: 0, 3: 1 }, finished: true }));
    expect(result).toMatchObject({ percentage: 75, signalError: true, passed: false });
  });

  it("pominięte pytanie jest błędem dopiero po zakończeniu", () => {
    const session = createSession(four, { answers: { 0: 0 } });
    expect(scoreSession(session).wrongIndexes).toEqual([]);
    expect(scoreSession({ ...session, finished: true }).wrongIndexes).toEqual([1, 2, 3]);
  });
});

it("do historii trafiają tylko zwykłe testy i egzaminy od 20 pytań", () => {
  expect(countsToHistory(createSession(many(20)))).toBe(true);
  expect(countsToHistory(createSession(many(19)))).toBe(false);
  expect(countsToHistory(createSession(many(20), { mode: "learning" }))).toBe(false);
  expect(countsToHistory(createSession(many(20), { kind: "weak" }))).toBe(false);
  expect(countsToHistory(createSession(many(20), { kind: "mistakes" }))).toBe(false);
});

describe("pule pytań", () => {
  const base = [Q("sop"), Q("syg", ["sygnalizacja"]), Q("pik", ["piktogramy", "sop"]), Q("s81", ["81"])];
  const ids = (list) => list.map((q) => q.id);

  it("oddzielne kategorie widać tylko po ich wybraniu", () => {
    expect(ids(filterPool(base, ["all"], "", new Set()))).toEqual(["sop", "syg"]);
    expect(ids(filterPool(base, ["sop"], "", new Set()))).toEqual(["sop"]);
    expect(ids(filterPool(base, ["piktogramy", "81"], "", new Set()))).toEqual(["pik", "s81"]);
    expect(ids(filterPool(base, ["starred"], "", new Set(["sop", "pik"])))).toEqual(["sop"]);
    expect(countByCategory(base, new Set(["sop", "pik"]))).toEqual({ all: 2, starred: 1, sop: 1, sygnalizacja: 1, piktogramy: 1, 81: 1 });
  });

  it("szuka w treści i odpowiedziach", () => {
    expect(ids(filterPool(base, ["all"], " PYTANIE SYG ", new Set()))).toEqual(["syg"]);
    expect(filterPool(base, ["all"], "nie ma", new Set())).toEqual([]);
  });

  it("trudne = dwa błędy z rzędu + gwiazdki, bez powtórzeń i oddzielnych kategorii", () => {
    ["syg", "pik"].forEach((id) => { const q = base.find((x) => x.id === id); updateQuestionStat(q, false); updateQuestionStat(q, false); });
    expect(ids(getDifficultPool(base, new Set(["syg", "sop", "s81"])))).toEqual(["syg", "sop"]);
  });

  it("egzamin ma 40 różnych pytań, w tym 10 z sygnalizacji", () => {
    const exam = drawExam([...many(12, ["sygnalizacja"]), ...many(40, ["sop"], 100), ...many(9, ["81"], 200)]);
    expect(new Set(ids(exam)).size).toBe(40);
    expect(exam.filter((q) => q.category.includes("sygnalizacja"))).toHaveLength(10);
    expect(exam.some((q) => q.category.includes("81"))).toBe(false);
    expect(drawExam(many(50, ["sop"]))).toBeNull();
  });
});

describe("nauka", () => {
  const ids = (list) => list.map((q) => q.id);
  const setDay = (day) => vi.setSystemTime(new Date(2027, 0, day, 12));
  beforeEach(() => { vi.useFakeTimers(); setDay(1); });
  afterEach(() => vi.useRealTimers());

  it("porcja na dziś: same nowe, potem powtórki, a jutrzejsze jeszcze nie", () => {
    const base = [...many(3), Q("pik", ["piktogramy"])];
    expect(drawDaily(base)).toMatchObject({ fresh: 3, reviews: 0 });

    updateQuestionStat(base[0], false);
    updateQuestionStat(base[1], true);
    expect(ids(drawDaily(base).questions)).toEqual(["q2"]);

    setDay(2);
    const daily = drawDaily(base);
    expect(daily).toMatchObject({ fresh: 1, reviews: 2 });
    expect(ids(daily.questions).sort()).toEqual(["q0", "q1", "q2"]);
  });

  it("zaległe powtórki nie wypierają nowych: 5 z 20 miejsc, a błędy mają pierwszeństwo", () => {
    const base = many(60);
    base.slice(0, 40).forEach((q, i) => updateQuestionStat(q, i >= 10));
    setDay(9);
    const { questions, fresh, reviews } = drawDaily(base);
    expect({ fresh, reviews }).toEqual({ fresh: 5, reviews: 15 });
    expect(ids(questions)).toEqual(expect.arrayContaining(ids(base.slice(0, 10))));
    expect(new Set(ids(questions)).size).toBe(20);
  });

  it("pytania sprzed zapisywania dat: błędne od razu, umiane po nowych", () => {
    const base = many(30);
    localStorage.setItem("question-stats", JSON.stringify({ q0: { correct: 0, wrong: 1, correctStreak: 0 }, q1: { correct: 3, wrong: 0, correctStreak: 3 } }));
    const picked = ids(drawDaily(base).questions);
    expect(picked).toContain("q0");
    expect(picked).not.toContain("q1");
    expect(ids(drawDaily(base.slice(0, 2)).questions).sort()).toEqual(["q0", "q1"]);
  });

  it("nauka z wybranego zakresu daje pełny zestaw, nawet gdy na dziś nic nie zostało", () => {
    const base = many(5);
    base.forEach((q) => updateQuestionStat(q, true));
    expect(drawDaily(base).questions).toEqual([]);
    expect(drawLearning(base, 5)).toHaveLength(5);
  });

  it("pytanie z błędem wraca po 4 innych, a odpowiedzi na ekranie się nie przestawiają", () => {
    const session = createSession(many(10), { mode: "learning", index: 2 });
    const order = getAnswerOrder(session);
    const next = repeatLater(session);
    expect(ids(next.questions)).toEqual(["q0", "q1", "q2", "q3", "q4", "q5", "q6", "q2", "q7", "q8", "q9"]);
    expect(getAnswerOrder(next)).toEqual(order);
    expect(isRepeat(next)).toBe(false);
    expect(isRepeat({ ...next, index: 7 })).toBe(true);
    // Pod koniec zestawu trafia na sam koniec
    expect(ids(repeatLater({ ...session, index: 8 }).questions).slice(-2)).toEqual(["q9", "q8"]);
  });

  it("wynik nauki liczy pierwszą odpowiedź, powtórka go nie poprawia", () => {
    const [a, b] = many(2);
    const session = createSession([a, b, a], { mode: "learning", answers: { 0: 1, 1: 0, 2: 0 }, finished: true });
    expect(scoreSession(session)).toMatchObject({ total: 2, correct: 1, wrongIndexes: [0], percentage: 50 });
  });
});

describe("wznawianie", () => {
  it("rozumie sesję zapisaną starszą wersją aplikacji", () => {
    const base = [Q("1"), Q("2", ["sop"], 1), Q("3"), Q("4")];
    const old = {
      currentTest: base, currentQuestion: 2, maxQuestions: 3, correctAnswers: 1, inCorrectAnswers: 1,
      wrongAnswers: [base[0]], test: ["sop"], examMode: false, weakestMode: false, savedAt: "2026-12-20T10:00:00Z",
    };
    const session = restoreSession(old, base);
    expect(session).toMatchObject({ index: 2, mode: "test", kind: "normal", categories: ["sop"], hideAnswers: false });
    expect(scoreSession(session)).toMatchObject({ total: 3, correct: 1, wrongIndexes: [0] });
    expect(resumeIndex(session)).toBe(2);
  });

  it("podmienia pytania na aktualną treść i rusza od następnego po odpowiedzi", () => {
    const saved = JSON.parse(JSON.stringify(createSession([Q("1"), Q("2")], { answers: { 0: 0 } })));
    const session = restoreSession(saved, [{ ...Q("1"), question: "Poprawiona treść" }, Q("2")]);
    expect(session.questions[0].question).toBe("Poprawiona treść");
    expect(resumeIndex(session)).toBe(1);
    expect(resumeIndex({ ...session, hideAnswers: true })).toBe(0);
  });

  it("nie wywraca się na braku albo śmieciach", () => {
    expect(restoreSession(null, [])).toBeNull();
    expect(restoreSession({}, [])).toBeNull();
  });
});

it("kolejność odpowiedzi nie zmienia się po powrocie do pytania", () => {
  const session = createSession(many(30));
  const first = session.questions.map((_, index) => getAnswerOrder({ ...session, index }));
  expect(session.questions.map((_, index) => getAnswerOrder({ ...session, index }))).toEqual(first);
  expect([...first[0]].sort()).toEqual([0, 1, 2]);
});
