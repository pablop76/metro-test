import Dialog from "../dialog/Dialog";
import Icon from "../icon/Icon";
import { DAILY_COUNT, EXAM_SYGNALIZACJA_COUNT, EXAM_TOTAL_COUNT, MIN_QUESTIONS_FOR_STATS, PASS_THRESHOLD } from "../../constants";

// Symulacja z 24.12.2026 na drawDaily() i 349 pytaniach: 133, 67, 32 i 21 dni, prawie tak samo przy 40% i 75%
// dobrych odpowiedzi. Policzyć ponownie po zmianie DAILY_COUNT, liczby nowych w porcji albo dużej zmianie puli.
const PACE = [
  ["1 porcja co drugi dzień", DAILY_COUNT, "ok. 130 dni"],
  ["1 porcja dziennie", DAILY_COUNT, "ok. 70 dni"],
  ["2 porcje dziennie", 2 * DAILY_COUNT, "ok. 30 dni"],
  ["3 porcje dziennie", 3 * DAILY_COUNT, "ok. 20 dni"],
];

const Help = ({ onClose }) => (
  <Dialog title="Pomoc" onClose={onClose}>
    <dl className="help-list">
      <dt>Dzisiejsza nauka</dt>
      <dd>Do {DAILY_COUNT} pytań dobranych przez quiz: powtórki na dziś i nowe. Po dobrej odpowiedzi pytanie wraca za 1, 3, 7, 16 i 35 dni, a po błędzie następnego dnia.</dd>
      <dt>Ile trwa poznanie całej puli</dt>
      <dd>
        Tyle zajmie odpowiedzenie choć raz na każde z ok. 350 pytań egzaminacyjnych. W porcji są też powtórki, dlatego trwa to dłużej niż samo przejrzenie pytań.
        <table className="help-table">
          <thead><tr><th scope="col">Jak często</th><th scope="col">Pytań w dniu nauki</th><th scope="col">Cała pula</th></tr></thead>
          <tbody>
            {PACE.map(([often, count, time]) => <tr key={often}><th scope="row">{often}</th><td>{count}</td><td>{time}</td></tr>)}
          </tbody>
        </table>
      </dd>
      <dt>Test</dt>
      <dd>Po każdej odpowiedzi od razu widzisz, czy była dobra. Wynik trafia do historii, gdy test ma co najmniej {MIN_QUESTIONS_FOR_STATS} pytań.</dd>
      <dt>Nauka</dt>
      <dd>Jak „Dzisiejsza nauka”, ale z wybranego zakresu. Najpierw odpowiadasz, potem widzisz rozwiązanie. Pytanie z błędem wraca w tej samej sesji, aż odpowiesz dobrze, a do statystyk liczy się pierwsza odpowiedź.</dd>
      <dt>Gotowość</dt>
      <dd>Część pytań egzaminacyjnych, które umiesz. Umiesz pytanie, gdy ostatnia odpowiedź była dobra, a po błędzie dopiero po dobrej odpowiedzi innego dnia.</dd>
      <dt>Lektor</dt>
      <dd>Czyta pytanie, czeka chwilę i czyta prawidłową odpowiedź.</dd>
      <dt>Tryb egzaminu</dt>
      <dd>{EXAM_TOTAL_COUNT} pytań, w tym {EXAM_SYGNALIZACJA_COUNT} z sygnalizacji. Wynik poznasz na końcu, a do zakończenia możesz wracać do pytań i zmieniać odpowiedzi. Zaliczenie: co najmniej {PASS_THRESHOLD}% i żadnego błędu z sygnalizacji.</dd>
      <dt>Szukanie</dt>
      <dd>Wpisz fragment pytania lub odpowiedzi. Na znalezione pytania możesz odpowiedzieć od razu na liście albo zrobić z nich test. Szuka w wybranym zakresie pytań.</dd>
      <dt>Trudne pytania</dt>
      <dd>Pytanie trafia tu po 2 błędach z rzędu i znika po 2 poprawnych odpowiedziach z rzędu. Możesz też dodać je gwiazdką.</dd>
      <dt>Klawiatura</dt>
      <dd><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> wybiera odpowiedź, <kbd>Enter</kbd> przechodzi dalej.</dd>
    </dl>
    <p>Znasz pytanie, którego tu nie ma, albo widzisz błąd?</p>
    <a className="btn btn--block" href="mailto:pawelpoltoraczyk@gmail.com"><Icon name="mail" size={18} />Napisz do mnie</a>
  </Dialog>
);

export default Help;
