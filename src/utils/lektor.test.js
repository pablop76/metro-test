import { lektorTexts, hasRecording } from "./lektor";

const Q = { id: "q100", question: "Dźwiękowy sygnał 'Ode mnie' to ", content: ["- dwa długie tony", "- jeden długi ton", "- trzy krótkie"], correct: 1, category: ["sygnalizacja"] };
const MANIFEST = { q100: { p: "Dźwiękowy sygnał 'Ode mnie' to", o: "jeden długi ton", v: "a" } };

describe("lektorTexts", () => {
  it("czyta poprawną odpowiedź bez myślnika z początku", () => {
    expect(lektorTexts(Q)).toEqual({ p: "Dźwiękowy sygnał 'Ode mnie' to", o: "jeden długi ton" });
  });
});

describe("hasRecording", () => {
  it("odtwarza nagranie zgodne z aktualnym tekstem", () => {
    expect(hasRecording(Q, MANIFEST)).toBe(true);
  });

  it("nie odtwarza starej odpowiedzi po zmianie poprawnego indeksu", () => {
    expect(hasRecording({ ...Q, correct: 0 }, MANIFEST)).toBe(false);
  });

  it("nie odtwarza po poprawce treści pytania", () => {
    expect(hasRecording({ ...Q, question: "Dźwiękowy sygnał 'Do mnie' to" }, MANIFEST)).toBe(false);
  });

  it("pomija pytania bez nagrania", () => {
    expect(hasRecording({ ...Q, id: "q999" }, MANIFEST)).toBe(false);
    expect(hasRecording(Q, null)).toBe(false);
  });

  it("czyta też pytania z rysunkiem", () => {
    expect(hasRecording({ ...Q, image: "./images/a.png" }, MANIFEST)).toBe(true);
  });
});
