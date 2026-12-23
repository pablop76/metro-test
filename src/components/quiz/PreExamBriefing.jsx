import { useMemo } from "react";
import CategoryBar from "./CategoryBar";
import Icon from "../icon/Icon";
import { PASS_THRESHOLD, SEPARATE_CATEGORIES, SHORT_LABELS } from "../../constants";
import { getCategoryStats, getExamReadiness, getScorePercentage, loadSessions, scoreColor } from "../../utils/quizUtils";

const readinessLabel = (readiness) => {
  if (readiness >= 85) return "Gotowy na egzamin";
  if (readiness >= 75) return "Prawie gotowy";
  if (readiness >= 55) return "Wymaga więcej ćwiczeń";
  return "Za wcześnie na egzamin";
};

// Statystyki: gotowość do egzaminu i wynik w każdej kategorii
const PreExamBriefing = ({ allQuestions, onStartExam, onPractice }) => {
  const { categories, attempts, readiness } = useMemo(() => getExamReadiness(allQuestions), [allQuestions]);
  const separate = useMemo(() => {
    const stats = getCategoryStats(allQuestions);
    return SEPARATE_CATEGORIES.filter((key) => stats[key]).map((key) => {
      const { correct, wrong, total } = stats[key];
      return { key, total, score: correct + wrong ? getScorePercentage(correct, correct + wrong) : null };
    });
  }, [allQuestions]);

  const recent = loadSessions().slice(0, 5).map((s) => s.percentage);
  const recentAvg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  const trend = recent[0] > recent.at(-1) ? "rośnie" : recent[0] < recent.at(-1) ? "spada" : "bez zmian";

  const signals = categories.find((c) => c.key === "sygnalizacja").score;
  const signalsOk = signals >= PASS_THRESHOLD;

  // Od najsłabszej, kategorie bez odpowiedzi na końcu
  const sorted = [...categories].sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
  const row = (c) => (
    <CategoryBar key={c.key} label={SHORT_LABELS[c.key]} score={c.score} detail={`Pytania: ${c.total}`} onPractice={() => onPractice(c.key)} />
  );

  return (
    <>
      <div className="card">
        <h2>Gotowość do egzaminu</h2>
        {readiness === null ? (
          <p>Odpowiedz na kilka pytań, a zobaczysz tu swoją gotowość.</p>
        ) : (
          <>
            <div className="readiness">
              <strong style={{ color: scoreColor(readiness) }}>{readiness}%</strong>
              <div>
                <p>{readinessLabel(readiness)}</p>
                <p className="hint">
                  Odpowiedzi: {attempts}
                  {recentAvg !== null && ` · średnia z ostatnich sesji: ${recentAvg}%${recent.length > 1 ? ` (${trend})` : ""}`}
                </p>
              </div>
            </div>
            <div className="bar bar--threshold" style={{ "--threshold": `${PASS_THRESHOLD}%` }}>
              <div style={{ width: `${readiness}%`, background: scoreColor(readiness) }} />
            </div>
          </>
        )}
        {signals !== null && (
          <p className={`notice ${signalsOk ? "notice--ok" : "notice--bad"}`}>
            <Icon name={signalsOk ? "check" : "warning"} size={20} />
            <span>
              <strong>Sygnalizacja {signals}%.</strong> Jeden błąd z tej kategorii oznacza niezaliczony egzamin.
              {!signalsOk && " Ćwicz ją w pierwszej kolejności."}
            </span>
          </p>
        )}
        <button type="button" className="btn btn--green btn--block" onClick={onStartExam}><Icon name="check" size={20} />Zacznij egzamin próbny</button>
      </div>

      <div className="card">
        <h2>Kategorie egzaminacyjne</h2>
        <p className="hint">Pasek to Twoje dobre odpowiedzi, a pionowa kreska to próg zaliczenia: {PASS_THRESHOLD}%. „—” oznacza brak odpowiedzi.</p>
        {sorted.map(row)}
      </div>

      {separate.length > 0 && (
        <div className="card">
          <h2>Poza egzaminem</h2>
          {separate.map(row)}
        </div>
      )}
    </>
  );
};

export default PreExamBriefing;
