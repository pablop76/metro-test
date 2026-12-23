import { useMemo, useState } from "react";
import Icon from "../icon/Icon";
import { PASS_THRESHOLD, SEPARATE_CATEGORIES, SHORT_LABELS } from "../../constants";
import { getCategoryStats, scoreColor } from "../../utils/quizUtils";

// Układ pionowy: mieści się na telefonie bez przewijania w bok i bez zmniejszania liter
const EXAM = "_egzamin";
const LINE1 = [
  { key: "inspiro", x: 44, y: 50 },
  { key: "skoda", x: 44, y: 120 },
  { key: "sygnalizacja", x: 44, y: 190 },
  { key: "metropolis", x: 44, y: 400 },
  { key: "81", x: 44, y: 470 },
];
const LINE2 = [
  { key: "sop", x: 172, y: 370 },
  { key: "instrukcja", x: 172, y: 430 },
  { key: "linia2", x: 172, y: 490 },
  { key: "piktogramy", x: 172, y: 550 },
];
const JUNCTION = { key: EXAM, x: 44, y: 280 };
const CATEGORY_STATIONS = [...LINE1, ...LINE2];

const labelOf = (key) => (key === EXAM ? "Egzamin" : SHORT_LABELS[key]);

const Station = ({ station, score, isSelected, onSelect }) => {
  const { key, x, y } = station;
  const isExam = key === EXAM;
  const color = scoreColor(score);
  const result = score === null ? "brak danych" : `${score}%`;

  return (
    <g
      className={`station ${isSelected ? "is-selected" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`${labelOf(key)}: ${result}`}
      onClick={() => onSelect(key)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(key); } }}
    >
      {/* pole dotyku większe niż kółko */}
      <rect x={x - 26} y={y - 26} width={isExam ? 150 : 140} height="52" rx="10" fill="transparent" />
      <circle cx={x} cy={y} r={isExam ? 19 : 13} fill="var(--map-station-core)" stroke={color} strokeWidth="5" />
      {isExam && <circle cx={x} cy={y} r="8" fill={color} />}
      <text x={x + 28} y={isExam ? y - 29 : y - 1} className="station-name">{labelOf(key)}</text>
      <text x={x + 28} y={isExam ? y - 13 : y + 16} className="station-score" fill={color}>{result}</text>
    </g>
  );
};

const MetroMap = ({ allQuestions, onPractice }) => {
  const [selected, setSelected] = useState(null);
  const catStats = useMemo(() => getCategoryStats(allQuestions), [allQuestions]);

  const getScore = (key) => {
    // Egzamin: średnia ważona kategorii, które do niego wchodzą (bez Serii 81 i Piktogramów)
    const keys = key === EXAM
      ? CATEGORY_STATIONS.map((s) => s.key).filter((k) => !SEPARATE_CATEGORIES.includes(k))
      : [key];
    const correct = keys.reduce((sum, k) => sum + (catStats[k]?.correct || 0), 0);
    const wrong = keys.reduce((sum, k) => sum + (catStats[k]?.wrong || 0), 0);
    return correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : null;
  };
  const isMastered = (s) => getScore(s.key) >= PASS_THRESHOLD;

  const overall = getScore(EXAM);
  const mastered = CATEGORY_STATIONS.filter(isMastered).length;
  // „Tu jesteś”: pierwsza nieopanowana stacja
  const current = CATEGORY_STATIONS.find((s) => !isMastered(s)) || CATEGORY_STATIONS.at(-1);

  const shown = selected || current.key;
  const shownScore = getScore(shown);
  const shownStats = catStats[shown];
  const station = (s) => <Station key={s.key} station={s} score={getScore(s.key)} isSelected={selected === s.key} onSelect={setSelected} />;

  return (
    <div className="card">
      <div className="map-head">
        <div>
          <h2>Twoja linia metra</h2>
          <p className="hint">Opanowane kategorie: {mastered} z {CATEGORY_STATIONS.length}</p>
        </div>
        {overall !== null && (
          <div className="map-overall" style={{ color: scoreColor(overall) }}>
            {overall}%<span>ogólnie</span>
          </div>
        )}
      </div>

      <div className="map-layout">
        <svg viewBox="0 0 360 590" className="metro-svg">
          <path d="M44 50V470" stroke="var(--line-1)" strokeWidth="8" strokeLinecap="round" />
          <path d="M44 280H148a24 24 0 0124 24V550" stroke="var(--line-2)" strokeWidth="8" strokeLinecap="round" fill="none" />
          <g className="line-badge">
            <rect x="29" y="8" width="30" height="20" rx="5" fill="var(--line-1)" /><text x="44" y="22">M1</text>
            <rect x="157" y="570" width="30" height="20" rx="5" fill="var(--line-2)" /><text x="172" y="584">M2</text>
          </g>
          {LINE1.map(station)}
          {station(JUNCTION)}
          {LINE2.map(station)}
        </svg>

        <div className="map-side">
          <div className="map-detail" aria-live="polite">
            <p className="field-label">{selected ? "Wybrana stacja" : "Tu jesteś"}</p>
            <h3>{labelOf(shown)}</h3>
            <p style={{ color: scoreColor(shownScore) }}><strong>{shownScore === null ? "Brak danych" : `${shownScore}%`}</strong></p>
            {shown === EXAM ? (
              <p className="hint">{shownScore === null ? "Odpowiedz na kilka pytań." : shownScore >= PASS_THRESHOLD ? "Średnia powyżej progu." : "Średnia poniżej progu. Ćwicz dalej."}</p>
            ) : (
              <>
                {shownStats && <p className="hint">Poprawne: {shownStats.correct} · błędne: {shownStats.wrong} · pytania w kategorii: {shownStats.total}</p>}
                {shownStats && <button type="button" className="btn btn--primary btn--block" onClick={() => onPractice(shown)}><Icon name="play" size={18} filled />Ćwicz tę kategorię</button>}
              </>
            )}
          </div>
          <ul className="map-legend">
            <li><i style={{ background: "var(--score-ok)" }} />Opanowane, od 75%</li>
            <li><i style={{ background: "var(--score-warn)" }} />W trakcie, 50–74%</li>
            <li><i style={{ background: "var(--score-bad)" }} />Wymaga pracy, poniżej 50%</li>
            <li><i style={{ background: "var(--score-none)" }} />Brak danych</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MetroMap;
