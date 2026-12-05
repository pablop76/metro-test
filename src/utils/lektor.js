// Wspólne dla aplikacji i skryptu nagrań (scripts/lektor.js).
// Manifest public/audio/lektor.json trzyma tekst, z którego powstało nagranie: aplikacja
// odtwarza plik tylko wtedy, gdy tekst pytania i poprawnej odpowiedzi nadal jest ten sam,
// więc po zmianie odpowiedzi lektor nigdy nie przeczyta starej wersji.

export const lektorTexts = (q) => ({
  p: String(q.question).trim(),
  o: String(q.content?.[q.correct] ?? "").replace(/^\s*-\s*/, "").trim(),
});

// Pytania z rysunkiem pomijamy: bez obrazka nie da się na nie odpowiedzieć.
export const canRecord = (q) => !q.image;

export const hasRecording = (q, manifest) => {
  const m = manifest?.[q.id];
  if (!m || !canRecord(q)) return false;
  const t = lektorTexts(q);
  return m.p === t.p && m.o === t.o;
};
