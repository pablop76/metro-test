// Powtórki w odstępach: po dobrej odpowiedzi pytanie wraca za 1, 3, 7, 16, a potem co 35 dni,
// po błędzie następnego dnia. Wpis w statystykach pytania ma do tego dwa pola:
//   level — ile razy z rzędu odpowiedź była dobra w dniu powtórki (0 = po błędzie)
//   due   — numer dnia następnej powtórki; brak = odpowiedzi sprzed 12.2026, bez dat
const INTERVALS = [1, 3, 7, 16, 35];

// Numer dnia według czasu lokalnego, nowy dzień zaczyna się o północy
export const today = () => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
};

export const schedule = ({ level = 0, due }, isCorrect) => {
  const day = today();
  if (!isCorrect) return { level: 0, due: day + 1 };
  // Dobra odpowiedź przed terminem (np. tuż po błędzie) nie dowodzi, że pytanie zostało w pamięci
  if (due > day) return { level, due };
  const next = Math.min(level + 1, INTERVALS.length);
  return { level: next, due: day + INTERVALS[next - 1] };
};

// Umiane = ostatnia odpowiedź dobra; po błędzie dopiero od dobrej odpowiedzi w innym dniu
export const isKnown = (stat) => (stat.due === undefined ? stat.correctStreak > 0 : stat.level > 0);
