import { useEffect, useRef, useState } from "react";
import ExamOverview from "./ExamOverview";
import QuestionImage from "./QuestionImage";
import QuestionText from "./QuestionText";
import ScoreRing from "./ScoreRing";
import StarButton from "./StarButton";
import Icon from "../icon/Icon";
import { UNKNOWN_CHOICE, getAnswerOrder, isRepeat, scoreSession } from "../../utils/session";

const TITLES = { test: "Test", learning: "Nauka", exam: "Egzamin" };
const KIND_TITLES = { weak: "Trudne pytania", mistakes: "Powtórka błędów", daily: "Dzisiejsza nauka" };

// Ekran pytania
const Quiz = ({ session, isStarred, onAnswer, onGoTo, onNext, onFinish, onFlag, onToggleStar, onExit }) => {
  const { questions, index, answers, flagged, mode, kind, hideAnswers } = session;
  const [showOverview, setShowOverview] = useState(false);
  const question = questions[index];
  const order = getAnswerOrder(session);
  const chosen = answers[index];
  const isAnswered = index in answers;
  const isRevealed = isAnswered && !hideAnswers;
  const isLast = index + 1 === questions.length;
  const isCorrect = chosen === question.correct;
  const isLearning = mode === "learning";
  const title = isLearning && isRepeat(session) ? "Powtórka po błędzie" : KIND_TITLES[kind] || TITLES[mode];
  const { answered, correct, wrongIndexes, percentage } = scoreSession(session);
  const goNext = hideAnswers && isLast ? () => setShowOverview(true) : onNext;

  // 1/2/3 → odpowiedź, Enter → dalej. Ref trzyma funkcje z bieżącego renderu.
  const onKey = useRef(null);
  onKey.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    const picked = order[Number(e.key) - 1];
    if (picked !== undefined && !isRevealed) onAnswer(picked);
    // Po kliknięciu myszą fokus zostaje na wybranej odpowiedzi, więc Enter na niej też prowadzi dalej
    else if (e.key === "Enter" && isAnswered && !e.target.closest?.("button:not(.is-chosen), a")) {
      e.preventDefault();
      goNext();
    }
  };
  useEffect(() => {
    const handler = (e) => onKey.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => { window.scrollTo?.(0, 0); }, [index]);

  const answerState = (i) => {
    if (hideAnswers) return i === chosen ? "is-chosen" : "";
    if (isAnswered && i === question.correct) return "is-correct";
    if (i === chosen) return "is-wrong";
    return "";
  };

  return (
    <section className="quiz" aria-label={KIND_TITLES[kind] || TITLES[mode]}>
      <div className="quiz-top">
        <button type="button" className="icon-btn" onClick={onExit} aria-label="Przerwij i wróć na start" title="Przerwij (postęp zostaje zapisany)">
          <Icon name="close" />
        </button>
        <div className="quiz-progress">
          <p><strong>Pytanie {index + 1} z {questions.length}</strong><span>{title}</span></p>
          <div className="bar" role="progressbar" aria-label="Postęp" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered}>
            <div style={{ width: `${(answered / questions.length) * 100}%` }} />
          </div>
        </div>
        {hideAnswers && (
          <button type="button" className="icon-btn" onClick={() => setShowOverview(true)} aria-label="Lista pytań" title="Lista pytań"><Icon name="grid" /></button>
        )}
      </div>

      <div className="quiz-body" key={index}>
        <div className="question">
          <h2><QuestionText text={question.question} /></h2>
          {hideAnswers ? (
            <button
              type="button"
              className={`icon-btn star-btn ${flagged.includes(index) ? "is-active" : ""}`}
              onClick={onFlag}
              aria-pressed={flagged.includes(index)}
              aria-label="Do sprawdzenia"
              title="Do sprawdzenia przed zakończeniem"
            >
              <Icon name="flag" filled={flagged.includes(index)} />
            </button>
          ) : (
            <StarButton active={isStarred} onClick={() => onToggleStar(question)} />
          )}
          {question.image && <QuestionImage src={question.image} />}
        </div>

        <div className="answers">
          {order.map((originalIndex, i) => {
            const state = answerState(originalIndex);
            return (
              <button
                type="button"
                key={originalIndex}
                className={`answer ${state}`}
                onClick={() => onAnswer(originalIndex)}
                disabled={isRevealed}
                aria-pressed={hideAnswers ? originalIndex === chosen : undefined}
              >
                <span className="answer-number">
                  {state === "is-correct" ? <Icon name="check" size={20} /> : state === "is-wrong" ? <Icon name="close" size={20} /> : i + 1}
                </span>
                <span>{question.content[originalIndex]}</span>
              </button>
            );
          })}
          {isLearning && !isAnswered && (
            <button type="button" className="btn" onClick={() => onAnswer(UNKNOWN_CHOICE)}>Nie wiem, pokaż odpowiedź</button>
          )}
          <p className="kbd-hint">Klawisze: 1, 2, 3 wybór · Enter dalej</p>
          {mode === "test" && (
            <div className="score">
              <span className="score-good"><Icon name="check" /><span className="sr-only">Poprawne: </span>{correct}</span>
              <ScoreRing percentage={percentage} />
              <span className="score-bad"><Icon name="close" /><span className="sr-only">Błędne: </span>{wrongIndexes.length}</span>
            </div>
          )}
        </div>
      </div>

      {hideAnswers ? (
        <div className="action-bar">
          <button type="button" className="btn" onClick={() => onGoTo(index - 1)} disabled={index === 0}><Icon name="left" size={20} />Poprzednie</button>
          <button type="button" className="btn btn--primary" onClick={goNext}>
            {isLast ? "Sprawdź i zakończ" : isAnswered ? "Następne" : "Pomiń"}<Icon name="right" size={20} />
          </button>
        </div>
      ) : (
        isRevealed && (
          <div className={`action-bar ${isCorrect ? "is-correct" : "is-wrong"}`}>
            <p role="status">
              {isCorrect
                ? "Prawidłowa odpowiedź"
                : (
                  <>
                    {chosen === UNKNOWN_CHOICE ? "Zapamiętaj" : "Błędna odpowiedź"}
                    <small>Prawidłowa: nr {order.indexOf(question.correct) + 1}{isLearning && ". Pytanie zaraz wróci."}</small>
                  </>
                )}
            </p>
            <button type="button" className="btn btn--primary" onClick={goNext} autoFocus>
              {isLast ? "Zobacz wynik" : "Następne"}<Icon name="right" size={20} />
            </button>
          </div>
        )
      )}

      {showOverview && <ExamOverview session={session} onGoTo={onGoTo} onFinish={onFinish} onClose={() => setShowOverview(false)} />}
    </section>
  );
};

export default Quiz;
