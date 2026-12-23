import { PASS_THRESHOLD, SHORT_LABELS } from "../../constants";
import { loadSessions } from "../../utils/quizUtils";

const SessionHistory = ({ onReset }) => {
  const sessions = loadSessions();

  if (sessions.length === 0) {
    return (
      <div className="card">
        <h2>Historia</h2>
        <p className="empty">Brak zapisanych sesji. Trafiają tu ukończone testy od 20 pytań i egzaminy.</p>
        <button type="button" className="btn btn--red" onClick={onReset}>Usuń statystyki pytań</button>
      </div>
    );
  }

  const passedCount = sessions.filter((s) => s.passed).length;
  const average = Math.round(sessions.reduce((sum, s) => sum + s.percentage, 0) / sessions.length);
  const chart = sessions.slice(0, 10).reverse();

  return (
    <div className="card">
      <h2>Historia</h2>
      <dl className="history-summary">
        <div><dt>Sesje</dt><dd>{sessions.length}</dd></div>
        <div><dt>Zaliczone</dt><dd>{passedCount}</dd></div>
        <div><dt>Średni wynik</dt><dd>{average}%</dd></div>
      </dl>

      {chart.length > 1 && (
        <figure className="trend">
          <figcaption className="hint">Wyniki od najstarszego. Linia: próg {PASS_THRESHOLD}%</figcaption>
          <div className="trend-bars" style={{ "--threshold": `${PASS_THRESHOLD}%` }}>
            {chart.map((s, i) => (
              <div key={i} className={s.passed ? "is-passed" : ""}>
                <span>{s.percentage}</span>
                <i style={{ height: `${Math.max(3, s.percentage)}%` }} />
              </div>
            ))}
          </div>
        </figure>
      )}

      <ul className="history-list">
        {sessions.map((s, i) => (
          <li key={i} className={s.passed ? "is-passed" : ""}>
            <div>
              <p>{s.examMode ? "Egzamin" : s.categories.map((c) => SHORT_LABELS[c] || c).join(", ")}</p>
              <p className="hint">{new Date(s.date).toLocaleString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
            </div>
            <div className="history-score">
              <strong>{s.percentage}%</strong>
              <span className="hint">{s.passed ? "Zaliczone" : "Niezaliczone"} · {s.correct}/{s.total}</span>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn--red" onClick={onReset}>Usuń historię i statystyki</button>
    </div>
  );
};

export default SessionHistory;
