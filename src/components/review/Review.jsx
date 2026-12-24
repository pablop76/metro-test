import QuestionImage from "../quiz/QuestionImage";
import QuestionText from "../quiz/QuestionText";
import StarButton from "../quiz/StarButton";
import Icon from "../icon/Icon";
import { getQuestionId, getQuestionStats, getScorePercentage } from "../../utils/quizUtils";

const Review = ({ questions, starredIds, onToggleStar, onStart, onStartStarred, starredCount }) => {
  const stats = getQuestionStats();

  return (
    <div className="card">
      <h2>Trudne pytania ({questions.length})</h2>
      <p className="hint">Pytanie trafia tu po 2 błędach z rzędu albo po oznaczeniu gwiazdką. Znika po 2 poprawnych odpowiedziach z rzędu i zdjęciu gwiazdki. Pojedyncze błędy wracają w „Dzisiejszej nauce”.</p>

      {questions.length === 0 ? (
        <p className="empty">Nie masz teraz pytań do powtórki.</p>
      ) : (
        <>
          <div className="review-actions">
            <button type="button" className="btn btn--primary" onClick={onStart}><Icon name="play" size={18} filled />Powtórz trudne ({Math.min(questions.length, 30)})</button>
            {starredCount > 0 && <button type="button" className="btn" onClick={onStartStarred}><Icon name="star" size={18} filled />Tylko z gwiazdką ({Math.min(starredCount, 30)})</button>}
          </div>
          <ul className="review-list">
            {questions.map((q) => {
              const id = getQuestionId(q);
              const s = stats[id];
              const tries = s ? s.correct + s.wrong : 0;
              return (
                <li key={id}>
                  {q.image && <QuestionImage src={q.image} />}
                  <div>
                    <p><QuestionText text={q.question} /></p>
                    <p className="hint">{tries ? `Dobrze ${s.correct} z ${tries} (${getScorePercentage(s.correct, tries)}%)` : "Jeszcze bez odpowiedzi"}</p>
                  </div>
                  <StarButton active={starredIds.has(id)} onClick={() => onToggleStar(q)} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};

export default Review;
