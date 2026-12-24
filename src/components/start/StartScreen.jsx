import ChoiceTest from "../choiceTest/ChoiceTest";
import Icon from "../icon/Icon";
import SearchBar from "../searchBar/SearchBar";
import Segmented from "../settings/Segmented";
import { CATEGORIES, EXAM_SYGNALIZACJA_COUNT, EXAM_TOTAL_COUNT, MIN_QUESTIONS_FOR_STATS, SHORT_LABELS } from "../../constants";
import { resumeIndex } from "../../utils/session";

const MODES = { test: "Test", learning: "Nauka", lektor: "Lektor" };
const MODE_HINTS = {
  test: "Wynik po każdej odpowiedzi.",
  learning: "Najpierw odpowiadasz, potem widzisz rozwiązanie. Pytanie z błędem wraca, aż odpowiesz dobrze.",
  lektor: "Słuchasz pytań i prawidłowych odpowiedzi.",
};
const START_LABELS = { test: "Rozpocznij test", learning: "Rozpocznij naukę", lektor: "Włącz lektora" };
const RESUME_LABELS = { test: "test", learning: "naukę", exam: "egzamin" };
const LIMITS = [5, 10, 20, 30, 40, 60, 100, 200];

const formatDate = (iso) =>
  new Date(iso).toLocaleString("pl-PL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const StartScreen = ({
  mode, onMode, limit, onLimit, poolSize, count,
  test, onTest, categoryLimits, search, onSearch,
  paused, onResume, onDiscard,
  readiness, difficultCount, daily, onDaily, onStart, onExam, onReadiness, onDifficult, children,
}) => {
  const position = paused && Math.min(resumeIndex(paused) + 1, paused.questions.length);

  return (
    <div className="card start">
      {paused && (
        <div className="resume">
          <button type="button" className="btn btn--resume" onClick={onResume}>
            <Icon name="play" size={20} filled />
            <span>Wznów {RESUME_LABELS[paused.mode]}: pytanie {position}/{paused.questions.length}</span>
            {paused.savedAt && <time dateTime={paused.savedAt}>{formatDate(paused.savedAt)}</time>}
          </button>
          <button type="button" className="btn" onClick={onDiscard}><Icon name="refresh" size={18} />Zacznij od nowa</button>
        </div>
      )}

      <div className="start-daily">
        {daily.questions.length > 0 ? (
          <button type="button" className="btn btn--primary btn--block" onClick={onDaily}>
            <Icon name="repeat" size={20} />
            <span>
              Dzisiejsza nauka: {daily.questions.length} pyt.
              <small>{[daily.reviews > 0 && `Powtórki: ${daily.reviews}`, daily.fresh > 0 && `nowe: ${daily.fresh}`].filter(Boolean).join(" · ")}</small>
            </span>
          </button>
        ) : (
          <p>Na dziś wszystko powtórzone.</p>
        )}
      </div>

      <Segmented label="Tryb" name="mode" options={MODES} value={mode} onChange={onMode} />
      <p className="hint">{MODE_HINTS[mode]}</p>

      {mode !== "lektor" && (
        <div className="limit">
          <label htmlFor="counter" className="field-label">Ustaw ilość pytań z puli:</label>
          <select id="counter" value={count === poolSize ? "all" : limit} onChange={(e) => onLimit(e.target.value === "all" ? "all" : Number(e.target.value))}>
            {LIMITS.filter((n) => n < poolSize).map((n) => <option key={n} value={n}>{n}</option>)}
            <option value="all">Wszystkie</option>
          </select>
        </div>
      )}

      <ChoiceTest handleTest={onTest} test={test} categories={CATEGORIES} categoryLimits={categoryLimits} />
      <SearchBar value={search} onChange={onSearch} resultCount={poolSize} />

      <div className="start-cta">
        <button type="button" className="btn btn--primary btn--block" onClick={onStart} disabled={poolSize === 0}>
          <Icon name="play" size={20} filled />
          {START_LABELS[mode]}{mode !== "lektor" && count > 0 && `: ${count} pyt.`}
        </button>
      </div>
      {mode === "test" && count > 0 && count < MIN_QUESTIONS_FOR_STATS && (
        <p className="hint">Wynik testu poniżej {MIN_QUESTIONS_FOR_STATS} pytań nie trafia do historii.</p>
      )}

      {children}

      <div className="start-exam">
        <button type="button" className="btn btn--gold btn--block" onClick={onReadiness}>
          <Icon name="clipboard" size={20} />
          <span>
            Przed egzaminem: {readiness.readiness === null ? "sprawdź gotowość" : `gotowość ${readiness.readiness}%`}
            {readiness.weakest && <small>Najsłabiej: {SHORT_LABELS[readiness.weakest.key]} {readiness.weakest.score}%</small>}
          </span>
        </button>
        <button type="button" className="btn btn--green btn--block" onClick={onExam}>
          <Icon name="check" size={20} />
          <span>Tryb egzaminu: {EXAM_TOTAL_COUNT} pytań ({EXAM_SYGNALIZACJA_COUNT} z sygnalizacji)</span>
        </button>
        {difficultCount > 0 ? (
          <button type="button" className="btn btn--red btn--block" onClick={onDifficult}>
            <Icon name="repeat" size={20} />
            <span>Trudne pytania ({difficultCount})</span>
          </button>
        ) : (
          <div className="start-difficult">
            <p>Trudne pytania: brak danych</p>
            <p className="hint">Pytanie trafia tu po 2 błędach z rzędu albo po oznaczeniu gwiazdką.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StartScreen;
