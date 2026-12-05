import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl } from "../../utils/assetUrl";
import { hasRecording, lektorTexts } from "../../utils/lektor";
import { CATEGORIES, STORAGE_KEYS } from "../../constants";

const PAUZY = [0, 3, 5, 10];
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

  if (!manifest) return null;

  const q = lista[idx];
  const gra = faza !== null;

  return (
    <div className="flex justify-center px-4 pb-4">
      <div className="glass-card w-full max-w-2xl p-6 text-center">
        <p className="difficult-hint">
          Lektor czyta pytanie, czeka na Twoją odpowiedź w myślach i czyta prawidłową odpowiedź.
          {" "}Nagrania ma {lista.length} z {questions.length} pytań w tym zestawie.
        </p>
        <p className="mt-2">
          <strong>Lektor czyta:</strong> {czytaKategorie || "na razie żadnej kategorii"}
        </p>

        {lista.length === 0 ? (
          <p className="mt-4">W wybranym zestawie nie ma nagranych pytań. Wybierz jedną z kategorii wyżej.</p>
        ) : (
          <>
            <div className="question-card mt-4">
              <p className="kbd-hint">Pytanie {idx + 1} z {lista.length}</p>
              <h2>{q.question}</h2>
              {q.image && <img src={assetUrl(q.image)} alt="" className="mx-auto rounded-lg my-4" style={{ maxHeight: "200px" }} />}
            </div>
            <div className="answers-container container max-w-lg p-3 mx-auto">
              {faza === "pauza" && <p>Zastanów się… {zostalo} s</p>}
              {faza === "odpowiedz" && (
                <div className="answer-btn learning-correct">
                  <div className="answer-text">{lektorTexts(q).o}</div>
                </div>
              )}
            </div>

            <div className="mt-2 flex justify-center gap-2 flex-wrap">
              <button className="briefing-mode-btn" style={{ width: "auto" }} onClick={gra ? stop : () => start(idx)}>
                {gra ? "⏸ Zatrzymaj" : "▶ Czytaj"}
              </button>
              <button className="briefing-mode-btn" style={{ width: "auto" }} onClick={() => start(Math.min(idx + 1, lista.length - 1))} disabled={idx >= lista.length - 1}>
                Następne ⏭
              </button>
            </div>
          </>
        )}

        <div className="mt-4 flex justify-center items-center gap-2 flex-wrap">
          <span>Czas na zastanowienie:</span>
          {PAUZY.map((s) => (
            <button key={s} className={`control-btn ${pauza === s ? "active" : ""}`} onClick={() => setPauza(s)} aria-pressed={pauza === s}>
              {s} s
            </button>
          ))}
        </div>
        <p className="difficult-hint mt-4">Głos lektora wygenerowany przez AI (ElevenLabs) na podstawie głosu autora.</p>
      </div>
    </div>
  );
};

export default Lektor;
