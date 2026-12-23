import Dialog from "../dialog/Dialog";
import Icon from "../icon/Icon";

const ExamOverview = ({ session, onGoTo, onFinish, onClose }) => {
  const { questions, answers, flagged, index } = session;
  const missing = questions.length - Object.keys(answers).length;

  return (
    <Dialog title="Pytania egzaminu" onClose={onClose}>
      <p>
        Bez odpowiedzi: <strong>{missing}</strong> · Do sprawdzenia: <strong>{flagged.length}</strong>
      </p>
      <ol className="exam-grid">
        {questions.map((_, i) => {
          const isFlagged = flagged.includes(i);
          const state = [i in answers ? "z odpowiedzią" : "bez odpowiedzi", isFlagged && "do sprawdzenia"].filter(Boolean).join(", ");
          return (
            <li key={i}>
              <button
                type="button"
                className={`${i in answers ? "is-answered" : ""} ${isFlagged ? "is-flagged" : ""}`}
                aria-current={i === index ? "step" : undefined}
                aria-label={`Pytanie ${i + 1}, ${state}`}
                onClick={() => { onGoTo(i); onClose(); }}
              >
                {i + 1}
                {isFlagged && <Icon name="flag" size={12} filled />}
              </button>
            </li>
          );
        })}
      </ol>
      {missing > 0 && <p className="hint">Pytania bez odpowiedzi liczą się jako błędne.</p>}
      <button type="button" className="btn btn--green btn--block" onClick={onFinish}><Icon name="check" size={20} />Zakończ egzamin</button>
    </Dialog>
  );
};

export default ExamOverview;
