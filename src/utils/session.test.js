import { beforeEach, describe, expect, it } from "vitest";
import { countByCategory, countsToHistory, createSession, drawExam, filterPool, getAnswerOrder, getDifficultPool, restoreSession, resumeIndex, scoreSession } from "./session";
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
