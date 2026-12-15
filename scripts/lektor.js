// Nagrywa lektora (ElevenLabs, głos Pawła) dla pytań, domyślnie wszystkich.
// Nagrywa tylko to, czego brakuje albo co się zmieniło (porównanie z public/audio/lektor.json),
// więc zwykłe `npm run deploy` kosztuje tyle, ile znaków ma poprawione pytanie lub odpowiedź.
//
//   node scripts/lektor.js                  -> wszystkie pytania
//   node scripts/lektor.js instrukcja       -> tylko te kategorie
//   node scripts/lektor.js q076 q205        -> tylko te pytania (próbka)
//
// Klucz: zmienna ELEVENLABS_API_KEY albo plik .env.local (w .gitignore, Vite nie wysyła go do przeglądarki).
// Brak klucza albo kredytów nie zatrzymuje wdrożenia: aplikacja i tak nie odtworzy nieaktualnych nagrań.
import fs from "node:fs";
import path from "node:path";
import { lektorTexts } from "../src/utils/lektor.js";

const GLOS = "PAWEŁ focusrite";
const MODEL = "eleven_v4";
// Wspólne klipy, nagrywane raz (nazwy plików używa też src/components/lektor/Lektor.jsx)
const KLIPY = [
  { plik: "prawidlowa-odpowiedz.mp3", tekst: "Prawidłowa odpowiedź:" },
  { plik: "zobacz-zdjecie.mp3", tekst: "Zobacz zdjęcie na ekranie." },
];

// Wymowa: zmienia tylko tekst wysyłany do lektora (na ekranie zostaje oryginał).
// Zmiana tu nagrywa od nowa wyłącznie pytania, których dotyczy.
const WYMOWA = [
  [/\bSOP\b-?\s*/g, "sop "], // „SOP-3” czytane jako jedno słowo, nie „es o pe”
  [/ŚKODA/g, "Skoda"], // Paweł: czytać „Skoda”, nie „Śkoda”
  [/ŚKODY/g, "Skody"],
];
const mowa = (tekst) => WYMOWA.reduce((t, [co, na]) => t.replace(co, na), tekst);

const ROOT = path.resolve(import.meta.dirname, "..");
const AUDIO = path.join(ROOT, "public", "audio");
const MANIFEST = path.join(AUDIO, "lektor.json");
const API = "https://api.elevenlabs.io/v1";

const key =
  process.env.ELEVENLABS_API_KEY ||
  (fs.existsSync(path.join(ROOT, ".env.local")) &&
    fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1]);

const args = process.argv.slice(2);
const ids = args.filter((a) => /^q\d+$/.test(a));
const kategorie = args.filter((a) => !/^q\d+$/.test(a));
const wybrane = (q) => (ids.length ? ids.includes(q.id) : !kategorie.length || q.category.some((c) => kategorie.includes(String(c))));

const questions = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "questions.json"), "utf8")).questions.filter((q) => !q.archived);
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

const doNagrania = questions
  .filter(wybrane)
  .map((q) => ({ q, t: lektorTexts(q), m: manifest[q.id] || {} }))
  .map((x) => ({ ...x, noweP: x.t.p !== x.m.p || mowa(x.t.p) !== (x.m.mp ?? x.m.p), noweO: x.t.o !== x.m.o || mowa(x.t.o) !== (x.m.mo ?? x.m.o) }))
  .filter(({ noweP, noweO }) => noweP || noweO);
const klipy = KLIPY.filter((k) => !fs.existsSync(path.join(AUDIO, k.plik)));

if (!doNagrania.length && !klipy.length) {
  console.log("lektor: nagrania aktualne");
  process.exit(0);
}
if (!key) {
  console.warn(`lektor: ${doNagrania.length} pytań bez aktualnego nagrania, brak klucza ElevenLabs — pomijam (aplikacja ich nie przeczyta)`);
  process.exit(0);
}

const api = async (url, opts = {}) => {
  const res = await fetch(`${API}${url}`, { ...opts, headers: { "xi-api-key": key, "content-type": "application/json", ...opts.headers } });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res;
};
const kredyty = async () => {
  const s = await (await api("/user/subscription")).json();
  return s.character_limit - s.character_count;
};

try {
  const voice = (await (await api("/voices")).json()).voices.find((v) => v.name === GLOS);
  if (!voice) throw new Error(`brak głosu „${GLOS}” na koncie`);

  const nagraj = async (tekst, plik) => {
    const res = await api(`/text-to-speech/${voice.voice_id}?output_format=mp3_44100_64`, {
      method: "POST",
      body: JSON.stringify({ text: tekst, model_id: MODEL, language_code: "pl" }),
    });
    fs.writeFileSync(path.join(AUDIO, plik), Buffer.from(await res.arrayBuffer()));
  };

  const przed = await kredyty();
  fs.mkdirSync(AUDIO, { recursive: true });
  for (const k of klipy) await nagraj(k.tekst, k.plik);

  for (const { q, t, noweP, noweO } of doNagrania) {
    if (noweP) await nagraj(mowa(t.p), `${q.id}-p.mp3`);
    if (noweO) await nagraj(mowa(t.o), `${q.id}-o.mp3`);
    // `v` zmienia adres pliku (?v=), żeby przeglądarka nie podała starego nagrania z pamięci podręcznej
    manifest[q.id] = { ...t, mp: mowa(t.p), mo: mowa(t.o), v: Date.now().toString(36) };
    fs.writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 1) + "\n");
    console.log(`lektor: ${q.id} nagrane`);
  }
  console.log(`lektor: ${doNagrania.length} pytań, zużyte kredyty ${przed - (await kredyty())}, zostało ${await kredyty()}`);
} catch (e) {
  // Manifest zapisuje się po każdym pytaniu, więc przerwane nagrywanie dokończy następne uruchomienie.
  console.warn(`lektor: przerwane — ${e.message}`);
}
