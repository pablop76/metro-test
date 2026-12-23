import { PASS_THRESHOLD } from "../../constants";
import { scoreColor } from "../../utils/quizUtils";

// Wiersz „kategoria — pasek z progiem 75% — wynik”. Z `onPractice` dostaje przycisk ćwiczenia.
const CategoryBar = ({ label, score, detail, onPractice }) => (
  <div className="category-row">
    <div className="category-row-main">
      <p>
        <strong>{label}</strong>
        <span className="hint">{detail}</span>
        <span className="category-score" style={{ color: scoreColor(score) }}>{score === null ? "—" : `${score}%`}</span>
      </p>
      <div className="bar bar--threshold" style={{ "--threshold": `${PASS_THRESHOLD}%` }}>
        <div style={{ width: `${score ?? 0}%`, background: scoreColor(score) }} />
      </div>
    </div>
    {onPractice && <button type="button" className="btn" onClick={onPractice} aria-label={`Ćwicz: ${label}`}>Ćwicz</button>}
  </div>
);

export default CategoryBar;
