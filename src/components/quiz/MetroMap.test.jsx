import { render, screen } from "@testing-library/react";
import MetroMap from "./MetroMap";
import { STORAGE_KEYS } from "../../constants";

const Q = (id, category) => ({ id, question: id, content: ["a", "b", "c"], correct: 0, category });

it("wynik Egzaminu na mapie pomija Serię 81 i Piktogramy", () => {
  localStorage.setItem(
    STORAGE_KEYS.questionStats,
    JSON.stringify({
      q001: { correct: 40, wrong: 0, correctStreak: 40 },
      q002: { correct: 0, wrong: 40, correctStreak: 0 },
      q003: { correct: 0, wrong: 40, correctStreak: 0 },
    })
  );
  render(<MetroMap allQuestions={[Q("q001", ["inspiro"]), Q("q002", ["81"]), Q("q003", ["piktogramy"])]} />);
  expect(screen.getByText("ogólnie").parentElement.textContent).toBe("100%ogólnie");
});
