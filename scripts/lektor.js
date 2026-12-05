// Nagrywa lektora (ElevenLabs, głos Pawła) dla pytań bez rysunku z wybranych kategorii.
// Nagrywa tylko to, czego brakuje albo co się zmieniło (porównanie z public/audio/lektor.json),
// więc zwykłe `npm run deploy` kosztuje tyle, ile znaków ma poprawione pytanie lub odpowiedź.
//
//   node scripts/lektor.js                  -> kategorie z KATEGORIE
//   node scripts/lektor.js instrukcja       -> inne kategorie
//   node scripts/lektor.js q076 q205        -> tylko te pytania (próbka)
//
// Klucz: zmienna ELEVENLABS_API_KEY albo plik .env.local (w .gitignore, Vite nie wysyła go do przeglądarki).
// Brak klucza albo kredytów nie zatrzymuje wdrożenia: aplikacja i tak nie odtworzy nieaktualnych nagrań.
import fs from "node:fs";
import path from "node:path";
import { lektorTexts, canRecord } from "../src/utils/lektor.js";

const KATEGORIE = ["sygnalizacja"];
const GLOS = "PAWEŁ focusrite";
const MODEL = "eleven_v4";
const KLIP_ODPOWIEDZ = { plik: "prawidlowa-odpowiedz.mp3", tekst: "Prawidłowa odpowiedź:" };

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
const wybrane = (q) => (ids.length ? ids.includes(q.id) : q.category.some((c) => (kategorie.length ? kategorie : KATEGORIE).includes(String(c))));

const questions = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "questions.json"), "utf8")).questions;
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

const doNagrania = questions
  .filter((q) => wybrane(q) && canRecord(q))
  .map((q) => ({ q, t: lektorTexts(q), m: manifest[q.id] || {} }))
  .filter(({ t, m }) => t.p !== m.p || t.o !== m.o);
const klipBrak = !fs.existsSync(path.join(AUDIO, KLIP_ODPOWIEDZ.plik));

if (!doNagrania.length && !klipBrak) {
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
  if (klipBrak) await nagraj(KLIP_ODPOWIEDZ.tekst, KLIP_ODPOWIEDZ.plik);

  for (const { q, t, m } of doNagrania) {
    if (t.p !== m.p) await nagraj(t.p, `${q.id}-p.mp3`);
    if (t.o !== m.o) await nagraj(t.o, `${q.id}-o.mp3`);
    // `v` zmienia adres pliku (?v=), żeby przeglądarka nie podała starego nagrania z pamięci podręcznej
    manifest[q.id] = { ...t, v: Date.now().toString(36) };
    fs.writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 1) + "\n");
    console.log(`lektor: ${q.id} nagrane`);
  }
  console.log(`lektor: ${doNagrania.length} pytań, zużyte kredyty ${przed - (await kredyty())}, zostało ${await kredyty()}`);
} catch (e) {
  // Manifest zapisuje się po każdym pytaniu, więc przerwane nagrywanie dokończy następne uruchomienie.
  console.warn(`lektor: przerwane — ${e.message}`);
}
