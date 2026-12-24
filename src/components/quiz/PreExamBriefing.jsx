import { useMemo } from "react";
import CategoryBar from "./CategoryBar";
import Icon from "../icon/Icon";
import { EXAM_SYGNALIZACJA_COUNT, PASS_THRESHOLD, READY_SIGNAL_CHANCE, SEPARATE_CATEGORIES, SHORT_LABELS } from "../../constants";
import { getCategoryStats, getExamReadiness, loadSessions, scoreColor } from "../../utils/quizUtils";

const readinessLabel = (readiness, signalsOk) => {
  if (readiness >= 75 && !signalsOk) return "Najpierw sygnalizacja";
  if (readiness >= 85) return "Gotowy na egzamin";
  if (readiness >= 75) return "Prawie gotowy";
  if (readiness >= 55) return "Wymaga więcej ćwiczeń";
  return "Za wcześnie na egzamin";
};

// Statystyki: gotowość do egzaminu i wynik w każdej kategorii
const PreExamBriefing = ({ allQuestions, onStartExam, onPractice }) => {
  const { categories, total, seen, known, readiness, signalChance } = useMemo(() => getExamReadiness(allQuestions), [allQuestions]);
  const separate = useMemo(() => {
    const stats = getCategoryStats(allQuestions);
    return SEPARATE_CATEGORIES.filter((key) => stats[key]).map((key) => ({ key, ...stats[key] }));
  }, [allQuestions]);

  const recent = loadSessions().slice(0, 5).map((s) => s.percentage);
  const recentAvg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  const trend = recent[0] > recent.at(-1) ? "rośnie" : recent[0] < recent.at(-1) ? "spada" : "bez zmian";

  const signals = categories.find((c) => c.key === "sygnalizacja");
  const signalsOk = signalChance >= READY_SIGNAL_CHANCE;

  // Od najsłabszej, kategorie bez wyniku na końcu
  const sorted = [...categories].sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
  const row = (c) => (
    <CategoryBar key={c.key} label={SHORT_LABELS[c.key]} score={c.score} detail={`${c.known} z ${c.total}`} onPractice={() => onPractice(c.key)} />
  );

  return (
    <>
      <div className="card">
        <h2>Gotowość do egzaminu</h2>
        {readiness === null ? (
          <p>Gotowość pokaże się po pierwszych odpowiedziach.</p>
        ) : (
          <>
            <div className="readiness">
              <strong style={{ color: scoreColor(readiness) }}>{readiness}%</strong>
              <div>
                <p>{readinessLabel(readiness, signalsOk)}</p>
                <p className="hint">Umiesz {known} z {total} pytań egzaminacyjnych{seen < total && `, a ${total - seen} jeszcze przed Tobą`}.</p>
                {recentAvg !== null && <p className="hint">Średnia z ostatnich testów: {recentAvg}%{recent.length > 1 && ` (${trend})`}</p>}
              </div>
            </div>
            <div className="bar bar--threshold" style={{ "--threshold": `${PASS_THRESHOLD}%` }}>
              <div style={{ width: `${readiness}%`, background: scoreColor(readiness) }} />
            </div>
          </>
        )}
        {signals.score !== null && signalChance !== null && (
          <p className={`notice ${signalsOk ? "notice--ok" : "notice--bad"}`}>
            <Icon name={signalsOk ? "check" : "warning"} size={20} />
            <span>
              <strong>Sygnalizacja: umiesz {signals.known} z {signals.total}.</strong> Szansa, że wszystkie {EXAM_SYGNALIZACJA_COUNT} pytań
              na egzaminie będzie z tych, które umiesz: {signalChance < 1 ? "poniżej 1" : signalChance}%. Jeden błąd oznacza niezaliczenie.
            </span>
          </p>
        )}
        <button type="button" className="btn btn--green btn--block" onClick={onStartExam}><Icon name="check" size={20} />Zacznij egzamin próbny</button>
      </div>

      <div className="card">
        <h2>Kategorie egzaminacyjne</h2>
        <p className="hint">Tyle pytań umiesz. Umiesz pytanie, gdy ostatnia odpowiedź była dobra. Po błędzie potrzebna jest dobra odpowiedź innego dnia. Pionowa kreska to {PASS_THRESHOLD}%.</p>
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
