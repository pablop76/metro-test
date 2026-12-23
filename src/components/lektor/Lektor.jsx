import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl } from "../../utils/assetUrl";
import { hasRecording, lektorTexts } from "../../utils/lektor";
import { CATEGORIES, STORAGE_KEYS } from "../../constants";
import Icon from "../icon/Icon";
import QuestionImage from "../quiz/QuestionImage";
import QuestionText from "../quiz/QuestionText";
import Segmented from "../settings/Segmented";

const PAUZY = { 0: "0 s", 3: "3 s", 5: "5 s", 10: "10 s" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Lektor czyta pytanie, odlicza czas na zastanowienie i czyta poprawną odpowiedź,
// potem przechodzi dalej. Czyta tylko pytania z aktualnym nagraniem (patrz utils/lektor.js).
const Lektor = ({ questions, allQuestions }) => {
  const [manifest, setManifest] = useState(null);
  const [pauza, setPauza] = useState(() => Number(localStorage.getItem(STORAGE_KEYS.lektorPause) ?? 5));
  const [idx, setIdx] = useState(0);
  const [faza, setFaza] = useState(null); // null = zatrzymany | "pytanie" | "pauza" | "odpowiedz"
  const [zostalo, setZostalo] = useState(0);
  const audio = useRef(null);
  const run = useRef(0);
  const pauzaRef = useRef(pauza);
  pauzaRef.current = pauza;

  useEffect(() => {
    fetch(assetUrl("audio/lektor.json"), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .then(setManifest)
      .catch(() => setManifest({}));
  }, []);

  useEffect(() => localStorage.setItem(STORAGE_KEYS.lektorPause, String(pauza)), [pauza]);

  const lista = useMemo(() => (manifest ? questions.filter((q) => hasRecording(q, manifest)) : []), [questions, manifest]);

  // Kategorie, w których jest choć jedno aktualne nagranie: „Sygnalizacja (35 z 59 pytań)”
  const czytaKategorie = useMemo(() => {
    if (!manifest) return "";
    return Object.entries(CATEGORIES)
      .filter(([k]) => k !== "all" && k !== "starred")
      .map(([k, nazwa]) => {
        const wKategorii = allQuestions.filter((q) => q.category.includes(k));
        const nagrane = wKategorii.filter((q) => hasRecording(q, manifest)).length;
        return nagrane ? `${nazwa} (${nagrane} z ${wKategorii.length} pytań)` : null;
      })
      .filter(Boolean)
      .join(", ");
  }, [allQuestions, manifest]);

  const stop = () => {
    run.current++;
    audio.current?.pause();
    setFaza(null);
  };

  // Nowy zestaw pytań albo wyjście z trybu lektora zatrzymuje czytanie
  useEffect(() => {
    stop();
    setIdx(0);
  }, [lista]);
  useEffect(() => stop, []);

  const graj = (src) =>
    new Promise((resolve, reject) => {
      const a = (audio.current ??= new Audio());
      a.onended = resolve;
      a.onerror = () => reject(new Error(src));
      a.src = src;
      a.play().catch(reject);
    });

  const start = async (od) => {
    const moj = ++run.current;
    const zyje = () => run.current === moj;
    for (let i = od; i < lista.length && zyje(); i++) {
      const q = lista[i];
      const plik = (czesc) => assetUrl(`audio/${q.id}-${czesc}.mp3?v=${manifest[q.id].v}`);
      setIdx(i);
      try {
        setFaza("pytanie");
        if (q.image) await graj(assetUrl("audio/zobacz-zdjecie.mp3"));
        if (!zyje()) return;
        await graj(plik("p"));
        for (let s = pauzaRef.current; s > 0 && zyje(); s--) {
          setFaza("pauza");
          setZostalo(s);
          await sleep(1000);
        }
        if (!zyje()) return;
        setFaza("odpowiedz");
        await graj(assetUrl("audio/prawidlowa-odpowiedz.mp3"));
        if (!zyje()) return;
        await graj(plik("o"));
        await sleep(1500);
      } catch (e) {
        // Przeglądarka zablokowała dźwięk: zatrzymujemy. Brak pliku: następne pytanie.
        if (e?.name === "NotAllowedError") return zyje() && stop();
      }
    }
    if (zyje()) setFaza(null);
  };

  if (!manifest) return <div className="card"><p>Wczytuję nagrania…</p></div>;

  const q = lista[idx];
  const gra = faza !== null;

  return (
    <div className="card lektor">
      <h2>Lektor</h2>
      <p>Lektor czyta pytanie, czeka na Twoją odpowiedź w myślach i czyta prawidłową odpowiedź.</p>
      <p className="hint">Nagrania ma {lista.length} z {questions.length} pytań w tym zestawie. Lektor czyta: {czytaKategorie || "na razie żadnej kategorii"}.</p>

      {lista.length === 0 ? (
        <p className="empty">W wybranym zestawie nie ma nagranych pytań. Wróć na start i wybierz inną kategorię.</p>
      ) : (
        <>
          <div className="question">
            <p className="hint">Pytanie {idx + 1} z {lista.length}</p>
            <h2><QuestionText text={q.question} /></h2>
            {q.image && <QuestionImage key={q.id} src={q.image} />}
          </div>
          <div className="lektor-answer" aria-live="polite">
            {faza === "pauza" && <p>Zastanów się… {zostalo} s</p>}
            {faza === "odpowiedz" && <p className="answer is-correct"><span className="answer-number"><Icon name="check" size={20} /></span><span>{lektorTexts(q).o}</span></p>}
          </div>
          <div className="lektor-actions">
            <button type="button" className="btn btn--primary" onClick={gra ? stop : () => start(idx)}>
              <Icon name={gra ? "close" : "play"} size={18} filled={!gra} />{gra ? "Zatrzymaj" : "Czytaj"}
            </button>
            <button type="button" className="btn" onClick={() => start(Math.min(idx + 1, lista.length - 1))} disabled={idx >= lista.length - 1}>
              Następne<Icon name="right" size={18} />
            </button>
          </div>
        </>
      )}

      <p className="setting-name">Czas na zastanowienie</p>
      <Segmented label="Czas na zastanowienie" name="lektorPause" options={PAUZY} value={String(pauza)} onChange={(s) => setPauza(Number(s))} />
      <p className="hint">Głos lektora wygenerowany przez AI (ElevenLabs) na podstawie głosu autora.</p>
    </div>
  );
};

export default Lektor;
