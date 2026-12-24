import { useState } from "react";
import Confetti from "react-confetti";
import QuestionImage from "./QuestionImage";
import QuestionText from "./QuestionText";
import ScoreRing from "./ScoreRing";
import StarButton from "./StarButton";
import CategoryBar from "./CategoryBar";
import Icon from "../icon/Icon";
import { MIN_QUESTIONS_FOR_STATS, PASS_THRESHOLD, SHORT_LABELS } from "../../constants";
import { getQuestionId, getScorePercentage } from "../../utils/quizUtils";
import { countsToHistory, scoreSession } from "../../utils/session";

const Results = ({ session, starredIds, onToggleStar, onReviewMistakes, onNewTest }) => {
  const { questions, answers, mode, kind } = session;
  const { total, correct, wrongIndexes, percentage, signalError, passed } = scoreSession(session);
  const [copied, setCopied] = useState(false);
  const isLearning = mode === "learning";
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const handleCopy = () => {
    const date = new Date().toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
    const text = `Metro Quiz: ${correct}/${total} (${percentage}%) — ${mode === "exam" ? "Egzamin" : "Test"} ${passed ? "✅" : "❌"} ${date}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Wynik w podziale na kategorie, od najsłabszej
  const byCategory = {};
  questions.forEach((q, i) => q.category.forEach((c) => {
    byCategory[c] ??= { correct: 0, total: 0 };
    byCategory[c].total++;
    if (answers[i] === q.correct) byCategory[c].correct++;
  }));
  const rows = Object.entries(byCategory)
    .map(([key, c]) => ({ key, ...c, score: getScorePercentage(c.correct, c.total) }))
    .sort((a, b) => a.score - b.score);

  return (
    <div className="results">
      {passed && !calm && <Confetti recycle={false} numberOfPieces={160} style={{ position: "fixed" }} />}

      <div className="card results-summary">
        <ScoreRing percentage={percentage} size={132} color={isLearning ? "var(--score-info)" : passed ? "var(--score-ok)" : "var(--score-bad)"} />
        <div>
          <p className="field-label">{mode === "exam" ? "Egzamin próbny" : kind === "daily" ? "Dzisiejsza nauka" : isLearning ? "Nauka" : "Test"}</p>
          <h2>{isLearning ? "Koniec nauki" : passed ? "Zaliczone" : "Niezaliczone"}</h2>
          <p>{isLearning ? `Za pierwszym razem: ${correct} z ${total}` : `${correct} z ${total} poprawnych · próg ${PASS_THRESHOLD}%`}</p>
          {signalError && <p className="text-bad">Błąd z sygnalizacji oznacza niezaliczenie, niezależnie od wyniku.</p>}
          {!isLearning && !countsToHistory(session) && (
            <p className="hint">
              {kind !== "normal" ? "Powtórki nie trafiają do historii." : `Do historii trafiają testy od ${MIN_QUESTIONS_FOR_STATS} pytań.`}
            </p>
          )}
        </div>
        <div className="results-actions">
          {!isLearning && wrongIndexes.length > 0 && (
            <button type="button" className="btn btn--primary" onClick={onReviewMistakes}><Icon name="repeat" size={20} />Powtórz błędy ({wrongIndexes.length})</button>
          )}
          <button type="button" className="btn" onClick={onNewTest}><Icon name="play" size={18} filled />{mode === "exam" ? "Nowy egzamin" : kind === "daily" ? "Kolejna porcja" : isLearning ? "Wróć na start" : "Nowy test"}</button>
          {!isLearning && <button type="button" className="btn" onClick={handleCopy}><Icon name={copied ? "check" : "clipboard"} size={18} />{copied ? "Skopiowano" : "Kopiuj wynik"}</button>}
        </div>
      </div>

      {!isLearning && rows.length > 1 && (
        <div className="card">
          <h3>Wynik według kategorii</h3>
          <p className="hint">Pionowa kreska to próg {PASS_THRESHOLD}%.</p>
          {rows.map((c) => <CategoryBar key={c.key} label={SHORT_LABELS[c.key] || c.key} score={c.score} detail={`${c.correct} z ${c.total}`} />)}
        </div>
      )}

      {wrongIndexes.length > 0 && (
        <div className="card">
          <h3>Do poprawy ({wrongIndexes.length})</h3>
          {isLearning && <p className="hint">Od jutra będą pierwsze w kolejce do nauki.</p>}
          <ol className="mistakes">
            {wrongIndexes.map((i) => {
              const q = questions[i];
              const given = q.content[answers[i]];
              return (
                <li key={i}>
                  <div className="mistake-head">
                    <p><QuestionText text={q.question} /></p>
                    <StarButton active={starredIds.has(getQuestionId(q))} onClick={() => onToggleStar(q)} />
                  </div>
                  {q.image && <QuestionImage src={q.image} />}
                  {given && <p className="text-bad"><Icon name="close" size={18} /><span><span className="sr-only">Twoja odpowiedź: </span>{given}</span></p>}
                  {!(i in answers) && <p className="hint">Bez odpowiedzi</p>}
                  <p className="text-ok"><Icon name="check" size={18} /><span><span className="sr-only">Prawidłowa odpowiedź: </span>{q.content[q.correct]}</span></p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
};

export default Results;
