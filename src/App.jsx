import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import Footer from "./components/footer/Footer";
import Header from "./components/header/Header";
import Help from "./components/help/Help";
import Lektor from "./components/lektor/Lektor";
import MainNav from "./components/nav/MainNav";
import MetroMap from "./components/quiz/MetroMap";
import PreExamBriefing from "./components/quiz/PreExamBriefing";
import Quiz from "./components/quiz/Quiz";
import Results from "./components/quiz/Results";
import SessionHistory from "./components/quiz/SessionHistory";
import Review from "./components/review/Review";
import FoundQuestions from "./components/searchBar/FoundQuestions";
import Settings from "./components/settings/Settings";
import StartScreen from "./components/start/StartScreen";
import { STORAGE_KEYS } from "./constants";
import { assetUrl } from "./utils/assetUrl";
import {
  clearPausedSession, draw, getExamReadiness, getQuestionId, getStarredIds, loadPausedSession,
  migrateStorageToIds, savePausedSession, saveSession, toggleStarred, updateQuestionStat,
} from "./utils/quizUtils";
import {
  countByCategory, countsToHistory, createSession, drawExam, filterPool, getDifficultPool,
  restoreSession, resumeIndex, scoreSession, toHistoryEntry,
} from "./utils/session";
import oklaski from "./sound/oklaski.mp3";
import smiech from "./sound/smiech.mp3";

const VIEWS = ["start", "powtorki", "statystyki", "historia", "mapa", "test", "lektor"];
const DEFAULT_LIMIT = 30;
const MAX_DIFFICULT = 30;
const LEARNING_NEXT_DELAY_MS = 700;

// Ekran jest w adresie (#mapa), więc „Wstecz” w telefonie wraca na poprzedni ekran zamiast zamykać aplikację
const readView = () => {
  const view = window.location.hash.slice(1);
  return VIEWS.includes(view) ? view : "start";
};

// Stan zapamiętany w localStorage
const useStored = (key, fallback) => {
  const [value, setValue] = useState(() => localStorage.getItem(key) || fallback);
  useEffect(() => { localStorage.setItem(key, value); }, [key, value]);
  return [value, setValue];
};

function App() {
  const [status, setStatus] = useState("loading"); // "loading" | "ready" | "error"
  const [allQuestions, setAllQuestions] = useState([]);
  const [starredIds, setStarredIds] = useState(() => getStarredIds());

  const [view, setView] = useState(readView);
  const [dialog, setDialog] = useState(null); // null | "settings" | "help"
  const [theme, setTheme] = useStored(STORAGE_KEYS.theme, "dark");
  const [visualStyle, setVisualStyle] = useStored(STORAGE_KEYS.visualStyle, "default");
  const [audio, setAudio] = useStored(STORAGE_KEYS.audio, "off");

  // Ustawienia następnej sesji
  const [mode, setMode] = useState("test"); // "test" | "learning" | "lektor"
  const [test, setTest] = useState(["all"]);
  const [limit, setLimit] = useState(DEFAULT_LIMIT); // liczba albo "all"
  const [search, setSearch] = useState("");

  const [session, setSession] = useState(null);
  const [paused, setPaused] = useState(null);
  const [wrongClicks, setWrongClicks] = useState([]); // tryb nauki: złe odpowiedzi w bieżącym pytaniu
  const [lektorQuestions, setLektorQuestions] = useState(null);

  const sound = useRef(typeof Audio !== "undefined" ? { good: new Audio(oklaski), bad: new Audio(smiech) } : null);
  const nextTimer = useRef(null);

  const pool = useMemo(() => filterPool(allQuestions, test, search, starredIds), [allQuestions, test, search, starredIds]);
  const categoryLimits = useMemo(() => countByCategory(allQuestions, starredIds), [allQuestions, starredIds]);
  const count = limit === "all" ? pool.length : Math.min(limit, pool.length);

  // ===== WCZYTANIE BAZY =====

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(assetUrl("questions.json"));
        if (!response.ok) throw new Error(`questions.json: ${response.status}`);
        const data = await response.json();
        // Wycofane pytania ("archived": true) zostają w pliku, żeby ich id nie wróciło do obiegu
        const questions = (data.questions || [])
          .filter((q) => !q.archived)
          .map((q) => ({ ...q, category: [q.category].flat().map(String) }));
        if (questions.length === 0) throw new Error("questions.json: brak pytań");

        // Przepięcie statystyk i gwiazdek z treści pytania na `id` — przed odczytem gwiazdek
        const migration = migrateStorageToIds(questions);
        if (migration) console.info("Migracja danych do identyfikatorów pytań:", migration);

        setAllQuestions(questions);
        setStarredIds(getStarredIds());
        setPaused(restoreSession(loadPausedSession(), questions));
        setStatus("ready");
      } catch (err) {
        console.error("Błąd ładowania pytań:", err);
        setStatus("error");
      }
    };
    load();
  }, []);

  // ===== NAWIGACJA =====

  useEffect(() => {
    const onHashChange = () => setView(readView());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const go = (next) => {
    setView(next);
    window.location.hash = next;
    window.scrollTo?.(0, 0);
  };

  // ===== SESJA =====

  // Odpowiedzi z egzaminu trafiają do statystyk dopiero na końcu, więc porzucenie go to ich utrata
  const canDropExam = () => {
    const answered = paused?.hideAnswers ? Object.keys(paused.answers).length : 0;
    return !answered || window.confirm(`Masz przerwany egzamin (odpowiedzi: ${answered} z ${paused.questions.length}).\nPorzucić go? Te odpowiedzi nie trafią do statystyk.`);
  };

  const start = (questions, options) => {
    if (!questions?.length || !canDropExam()) return;
    clearTimeout(nextTimer.current);
    setWrongClicks([]);
    setSession(createSession(questions, options));
    go("test");
  };

  const startFromPool = (questions, amount, categories, sessionMode = "test") =>
    start(draw(questions, amount), { mode: sessionMode, categories });

  const handleStart = () => {
    if (mode === "lektor") {
      setLektorQuestions(draw(pool, pool.length));
      go("lektor");
      return;
    }
    startFromPool(pool, count, test, mode);
  };

  const startExam = () => start(drawExam(allQuestions), { mode: "exam", hideAnswers: true });

  const startDifficult = () => {
    const difficult = getDifficultPool(allQuestions, starredIds);
    start(draw(difficult, Math.min(difficult.length, MAX_DIFFICULT)), { kind: "weak" });
  };

  const practiceCategory = (key) => {
    const questions = filterPool(allQuestions, [key], "", starredIds);
    startFromPool(questions, Math.min(questions.length, DEFAULT_LIMIT), [key]);
  };

  const startMistakes = () => {
    const wrong = scoreSession(session).wrongIndexes.map((i) => session.questions[i]);
    start(draw(wrong, wrong.length), { kind: "mistakes" });
  };

  // Każda zmiana w sesji od razu trafia do localStorage — przerwanie w dowolnej chwili nic nie gubi
  const commit = (next) => {
    const saved = { ...next, savedAt: new Date().toISOString() };
    setSession(saved);
    setPaused(saved);
    savePausedSession(saved);
  };

  const finish = (current) => {
    if (current.finished) return;
    const done = { ...current, finished: true };
    // W egzaminie odpowiedzi można zmieniać, więc do statystyk trafiają dopiero ostateczne
    if (done.hideAnswers) {
      Object.entries(done.answers).forEach(([i, a]) => updateQuestionStat(done.questions[i], a === done.questions[i].correct));
    }
    if (countsToHistory(done)) saveSession(toHistoryEntry(done));
    clearPausedSession();
    setPaused(null);
    setSession(done);
    window.scrollTo?.(0, 0);
  };

  const goTo = (current, index) => {
    clearTimeout(nextTimer.current);
    setWrongClicks([]);
    if (index < current.questions.length) commit({ ...current, index });
    else finish(current);
  };

  const playResult = (isCorrect) => {
    if (audio !== "on" || !sound.current) return;
    const clip = isCorrect ? sound.current.good : sound.current.bad;
    clip.currentTime = 0;
    clip.play();
  };

  const handleFoundAnswer = (question, isCorrect) => {
    updateQuestionStat(question, isCorrect);
    playResult(isCorrect);
  };

  const handleAnswer = (choice) => {
    const { questions, index, answers, hideAnswers } = session;
    const next = { ...session, answers: { ...answers, [index]: choice } };
    if (hideAnswers) return commit(next);
    if (index in answers) return;

    const question = questions[index];
    const isCorrect = choice === question.correct;
    // Nauka podświetla dobrą odpowiedź, więc jej kliknięcie nie świadczy o wiedzy i nie wchodzi do statystyk
    if (session.mode !== "learning") updateQuestionStat(question, isCorrect);

    // Nauka: blokujemy tylko kliknięty zły przycisk, użytkownik szuka poprawnej
    if (session.mode === "learning" && !isCorrect) return setWrongClicks((prev) => [...prev, choice]);

    playResult(isCorrect);
    commit(next);
    if (session.mode === "learning") nextTimer.current = setTimeout(() => goTo(next, index + 1), LEARNING_NEXT_DELAY_MS);
  };

  const handleFlag = () => {
    const { flagged, index } = session;
    commit({ ...session, flagged: flagged.includes(index) ? flagged.filter((i) => i !== index) : [...flagged, index] });
  };

  const handleResume = () => {
    setSession(paused);
    goTo(paused, resumeIndex(paused));
    go("test");
  };

  const handleDiscard = () => {
    if (!canDropExam()) return;
    clearTimeout(nextTimer.current);
    clearPausedSession();
    setPaused(null);
    setSession(null);
  };

  // ===== POZOSTAŁE =====

  const handleTest = (e) => {
    const { value } = e.target;
    setTest((prev) => {
      if (value === "all") return ["all"];
      const next = prev.includes("all") ? [] : prev;
      if (!next.includes(value)) return [...next, value];
      const rest = next.filter((v) => v !== value);
      return rest.length === 0 ? ["all"] : rest;
    });
  };

  const handleToggleStar = (question) => setStarredIds(toggleStarred(question));

  const handleResetStats = () => {
    if (!window.confirm("Usunąć całą historię sesji i statystyki pytań?\nGwiazdki (⭐) zostaną zachowane.")) return;
    localStorage.removeItem(STORAGE_KEYS.sessionHistory);
    localStorage.removeItem(STORAGE_KEYS.questionStats);
    window.location.reload();
  };

  const renderView = () => {
    if (status === "loading") return <div className="card"><p role="status">Wczytuję pytania…</p></div>;
    if (status === "error") {
      return (
        <div className="card" role="alert">
          <h2>Nie udało się wczytać pytań</h2>
          <p>Sprawdź połączenie z internetem i spróbuj ponownie.</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Spróbuj ponownie</button>
        </div>
      );
    }
    if (view === "test" && session?.finished) {
      return (
        <Results
          session={session}
          starredIds={starredIds}
          onToggleStar={handleToggleStar}
          onReviewMistakes={startMistakes}
          onNewTest={session.mode === "exam" ? startExam : () => go("start")}
        />
      );
    }
    if (view === "test" && session) {
      return (
        <Quiz
          session={session}
          wrongClicks={wrongClicks}
          isStarred={starredIds.has(getQuestionId(session.questions[session.index]))}
          onAnswer={handleAnswer}
          onGoTo={(index) => goTo(session, index)}
          onNext={() => goTo(session, session.index + 1)}
          onFinish={() => finish(session)}
          onFlag={handleFlag}
          onToggleStar={handleToggleStar}
          onExit={() => go("start")}
        />
      );
    }
    if (view === "lektor" && lektorQuestions) return <Lektor questions={lektorQuestions} allQuestions={allQuestions} />;
    if (view === "powtorki") {
      return (
        <Review
          questions={getDifficultPool(allQuestions, starredIds)}
          starredIds={starredIds}
          starredCount={categoryLimits.starred}
          onToggleStar={handleToggleStar}
          onStart={startDifficult}
          onStartStarred={() => practiceCategory("starred")}
        />
      );
    }
    if (view === "statystyki") return <PreExamBriefing allQuestions={allQuestions} onStartExam={startExam} onPractice={practiceCategory} />;
    if (view === "historia") return <SessionHistory onReset={handleResetStats} />;
    if (view === "mapa") return <MetroMap allQuestions={allQuestions} onPractice={practiceCategory} />;
    return (
      <StartScreen
        mode={mode} onMode={setMode}
        limit={limit} onLimit={setLimit}
        poolSize={pool.length} count={count}
        test={test} onTest={handleTest} categoryLimits={categoryLimits}
        search={search} onSearch={setSearch}
        paused={paused} onResume={handleResume} onDiscard={handleDiscard}
        readiness={getExamReadiness(allQuestions)}
        difficultCount={Math.min(getDifficultPool(allQuestions, starredIds).length, MAX_DIFFICULT)}
        onStart={handleStart} onExam={startExam} onReadiness={() => go("statystyki")} onDifficult={startDifficult}
      >
        {search.trim() && <FoundQuestions key={search} questions={pool} starredIds={starredIds} onToggleStar={handleToggleStar} onAnswer={handleFoundAnswer} />}
      </StartScreen>
    );
  };

  const inQuiz = view === "test" && session && !session.finished;
  const navView = ["test", "lektor"].includes(view) ? "start" : view;

  return (
    <div className={`app visual-${visualStyle} ${theme === "light" ? "light-mode" : ""} ${inQuiz ? "is-quiz" : ""}`}>
      <Header onSettings={() => setDialog("settings")} onHelp={() => setDialog("help")} />
      <MainNav view={navView} onNavigate={go} />
      <main>{renderView()}</main>
      {!inQuiz && <Footer />}

      {dialog === "settings" && (
        <Settings
          theme={theme} onTheme={setTheme}
          visualStyle={visualStyle} onVisualStyle={setVisualStyle}
          audio={audio === "on"} onAudio={(on) => setAudio(on ? "on" : "off")}
          onRefresh={() => window.location.reload()}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "help" && <Help onClose={() => setDialog(null)} />}
    </div>
  );
}

export default App;
