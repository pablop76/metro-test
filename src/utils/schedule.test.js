import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isKnown, schedule, today } from "./schedule";

const setDay = (day, hour = 12) => vi.setSystemTime(new Date(2027, 0, day, hour));
beforeEach(() => { vi.useFakeTimers(); setDay(1); });
afterEach(() => vi.useRealTimers());

it("dobre odpowiedzi w terminie wydłużają odstęp: 1, 3, 7, 16 i dalej co 35 dni", () => {
  let stat = {};
  const gaps = [];
  for (let i = 0; i < 6; i++) {
    const day = today();
    stat = schedule(stat, true);
    gaps.push(stat.due - day);
    vi.setSystemTime(new Date(2027, 0, 1 + gaps.reduce((a, b) => a + b, 0), 12));
  }
  expect(gaps).toEqual([1, 3, 7, 16, 35, 35]);
});

it("powtarzanie tego samego dnia nie wydłuża odstępu, a błąd cofa na jutro", () => {
  const once = schedule({}, true);
  expect(schedule(once, true)).toEqual(once);
  expect(schedule({ level: 4, due: today() + 9 }, false)).toEqual({ level: 0, due: today() + 1 });
});

it("po błędzie pytanie jest umiane dopiero od dobrej odpowiedzi innego dnia", () => {
  const wrong = schedule({}, false);
  const sameDay = schedule(wrong, true);
  expect(isKnown(sameDay)).toBe(false);
  setDay(2, 0); // tuż po północy
  expect(isKnown(schedule(sameDay, true))).toBe(true);
});
