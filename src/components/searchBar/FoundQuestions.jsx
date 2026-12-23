import { useState } from "react";
import Icon from "../icon/Icon";
import QuestionImage from "../quiz/QuestionImage";
import QuestionText from "../quiz/QuestionText";
import StarButton from "../quiz/StarButton";
import { getQuestionId } from "../../utils/quizUtils";

const PAGE = 20;

// Znalezione pytania, na które odpowiada się od razu na liście. Nie zaczyna sesji, więc przerwany test zostaje.
const FoundQuestions = ({ questions, starredIds, onToggleStar, onAnswer }) => {
  const [chosen, setChosen] = useState({}); // { id pytania: wybrana odpowiedź }
  const [shown, setShown] = useState(PAGE);

  return (
    <div className="found">
      <ol className="mistakes" aria-label="Znalezione pytania">
        {questions.slice(0, shown).map((q) => {
          const id = getQuestionId(q);
          const isAnswered = id in chosen;
          return (
            <li key={id}>
              <div className="mistake-head">
                <p><QuestionText text={q.question} /></p>
                <StarButton active={starredIds.has(id)} onClick={() => onToggleStar(q)} />
              </div>
              {q.image && <QuestionImage src={q.image} />}
              <div className="answers">
                {q.content.map((answer, i) => {
                  const state = !isAnswered ? "" : i === q.correct ? "is-correct" : i === chosen[id] ? "is-wrong" : "";
                  return (
                    <button
                      type="button"
                      key={i}
                      className={`answer ${state}`}
                      disabled={isAnswered}
                      onClick={() => { setChosen({ ...chosen, [id]: i }); onAnswer(q, i === q.correct); }}
                    >
                      <span className="answer-number">
                        {state === "is-correct" ? <Icon name="check" size={20} /> : state === "is-wrong" ? <Icon name="close" size={20} /> : i + 1}
                      </span>
                      <span>{answer}</span>
                    </button>
                  );
                })}
              </div>
              {isAnswered && (
                <p role="status" className={chosen[id] === q.correct ? "text-ok" : "text-bad"}>
                  {chosen[id] === q.correct ? "Prawidłowa odpowiedź" : `Błędna odpowiedź. Prawidłowa: nr ${q.correct + 1}`}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {questions.length > shown && (
        <button type="button" className="btn btn--block" onClick={() => setShown(shown + PAGE)}>Pokaż kolejne (widać {shown} z {questions.length})</button>
      )}
    </div>
  );
};

export default FoundQuestions;
