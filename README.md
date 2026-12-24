# Quiz — Testy egzaminacyjne maszynisty metra

Aplikacja online: **https://pablop76.github.io/metro-test/**

## O projekcie

Aplikacja do nauki i sprawdzania wiedzy przed egzaminem na stanowisko maszynisty metra warszawskiego. Pytania są losowane z `public/questions.json` i podzielone na kategorie tematyczne.

---

## Funkcje

### Tryby nauki
| Tryb | Opis |
|------|------|
| **Dzisiejsza nauka** | Do 20 pytań egzaminacyjnych dobranych przez quiz: powtórki na dziś (najpierw po błędzie) i co najmniej 5 nowych, dopóki są. Po dobrej odpowiedzi pytanie wraca za 1, 3, 7, 16 i 35 dni, po błędzie następnego dnia (`src/utils/schedule.js`) |
| **Standardowy** | Losowy zestaw pytań z wybranej kategorii (domyślnie 30) |
| **Tryb Egzaminu** | 40 pytań (10 z Sygnalizacji + 30 pozostałe, bez Serii 81 i Piktogramów), próg zaliczenia 75% + brak błędów z Sygnalizacji. Wynik dopiero na końcu; do tego czasu można wracać do pytań, zmieniać odpowiedzi i oznaczać je „do sprawdzenia” |
| **Trudne pytania** | Automatycznie zbiera pytania na których popełniłeś 2 błędy z rzędu; znikają po 2 poprawnych odpowiedziach z rzędu |
| **Tryb nauki** | Jak „Dzisiejsza nauka”, ale z wybranego zakresu. Najpierw odpowiedź (albo „Nie wiem”), potem rozwiązanie; pytanie z błędem wraca po 4 innych, aż odpowiedź będzie dobra. Do statystyk liczy się pierwsza odpowiedź, do historii nic |
| **Lektor** | Czyta pytania i prawidłowe odpowiedzi z wybranego zakresu |

### Statystyki i postęp
| Funkcja | Opis |
|---------|------|
| **Historia sesji** | Ostatnie 15 zakończonych testów z wykresem trendu (zakładka Historia) |
| **Mapa metra** | Wizualizacja opanowania kategorii jako stacje na mapie metra M1/M2 (zakładka Mapa) |
| **Statystyki** | Gotowość = część umianych pytań egzaminacyjnych (ostatnia odpowiedź dobra, a po błędzie dobra odpowiedź innego dnia), szansa na wylosowanie samych umianych pytań z Sygnalizacji, trend i wynik każdej kategorii z przyciskiem „Ćwicz” |
| **Powtórki** | Lista trudnych pytań (serie błędów + gwiazdki) i start powtórki |
| **Reset statystyk** | Przycisk w historii sesji — kasuje historię i statystyki pytań (gwiazdki zostają) |

### Oznaczanie pytań
- **Gwiazdka (⭐)** na karcie pytania ręcznie oznacza je jako trudne
- Kategoria **"Trudne ⭐"** — pula pytań oznaczonych + pytań ze złymi seriami odpowiedzi
- Oznaczone pytania wchodzą do trybu **Trudnych pytań** natychmiast po zaznaczeniu

### UX
- **Skróty klawiszowe**: `1` / `2` / `3` → wybór odpowiedzi, `Enter` → następne pytanie
- **Pauza i wznowienie** — postęp zapisywany automatycznie po każdej odpowiedzi
- **Wyszukiwarka pytań** — szuka w treści i odpowiedziach wybranego zakresu; na znalezione pytania można odpowiedzieć od razu na liście (liczy się do statystyk) albo zrobić z nich test
- **Dźwięki** — opcjonalne efekty przy poprawnej/błędnej odpowiedzi
- **Ustawienia** (przycisk w nagłówku) — motyw jasny/ciemny, styl (domyślny / industrial / retro), dźwięk, odświeżenie bazy
- **Układ mobile-first** — dolny pasek nawigacji na telefonie, ekran pytania bez ustawień; kolory i odstępy to zmienne na początku `src/App.css`

---

## Struktura pytania (questions.json)

```json
{
  "id": "q001",
  "question": "Treść pytania",
  "content": ["Odpowiedź A", "Odpowiedź B", "Odpowiedź C"],
  "correct": 0,
  "image": "./images/przyklad.png",
  "category": ["inspiro", "sygnalizacja"]
}
```

| Pole | Typ | Opis |
|------|-----|------|
| `id` | string | Trwały identyfikator (`q001`…). Klucz statystyk, gwiazdek i trudnych pytań |
| `question` | string | Treść pytania |
| `content` | string[] | Tablica 3 odpowiedzi |
| `correct` | 0\|1\|2 | Indeks poprawnej odpowiedzi |
| `image` | string? | Opcjonalna ścieżka do grafiki |
| `category` | string[] | Klucze kategorii (pytanie może mieć kilka) |
| `archived` | true? | Pytanie wycofane: zostaje w pliku, ale quiz i lektor je pomijają |

> **Nowe pytanie:** `id` o jeden większe od najwyższego w pliku (także wśród wycofanych)
> albo bez `id` — wtedy numer nada wdrożenie (`scripts/assign_ids.js`). **Nigdy nie zmieniaj
> ani nie przenumerowuj istniejących `id` i nie kasuj pytań** — użytkownicy mają pod nimi
> zapisany postęp w `localStorage`. Nieaktualne pytanie wycofuje się polem `"archived": true`.

**Wyłączenie (wycofanie) pytania:** dopisz na końcu pytania `"archived": true` (z przecinkiem
po poprzedniej linii), reszty nie zmieniaj.
Pytanie znika z quizu i z lektora, ale zostaje w pliku. Żeby przywrócić, usuń całą linię
`"archived": true` (wartość `false` nie przejdzie bramki).

```json
{
  "id": "q123",
  "question": "Treść nieaktualnego pytania",
  "content": ["Odpowiedź A", "Odpowiedź B", "Odpowiedź C"],
  "correct": 1,
  "category": ["instrukcja"],
  "archived": true
}
```

### Kategorie

| Klucz | Etykieta | Opis |
|-------|----------|------|
| `inspiro` | Inspiro | Pociągi Inspiro |
| `skoda` | Śkoda / Varsovia | Pociągi Škoda / Varsovia |
| `metropolis` | Metropolis | Pociągi Metropolis |
| `sop` | SOP | Systemy SOP / ATP / ATO, bezpieczeństwo ruchu |
| `sygnalizacja` | Sygnalizacja | Semafory, wskaźniki, sygnały — błąd dyskwalifikuje egzamin |
| `instrukcja` | Instrukcja | Przepisy i procedury obsługi |
| `linia2` | Linia nr 2 | Specyfika linii M2 |
| `piktogramy` | Piktogramy na ekranie HMI/DDU | Piktogramy wyświetlane na ekranie HMI/DDU w kabinie. Oddzielna kategoria jak Seria 81 || `81` | Seria 81 | Bonus — oddzielna kategoria, nie wchodzi do puli `all` |

Oddzielne kategorie (`SEPARATE_CATEGORIES` w `src/constants/index.js`: `81`, `piktogramy`) nie wchodzą
do puli `all`, egzaminu, trudnych pytań ani do wyniku „Egzamin” na mapie. Pytanie z taką kategorią
pojawia się tylko po wybraniu tej kategorii, nawet jeśli ma też inną (np. `["piktogramy", "inspiro"]`).

---

## Zasady zapisywania statystyk

Sesja trafia do historii tylko gdy:
- test **nie** jest w trybie nauki
- test **nie** jest powtórką błędnych odpowiedzi
- test **nie** jest trybem trudnych pytań
- test zawiera **≥ 20 pytań**

---

## Stack

React 19 + Vite 6, zwykły CSS (reset w `src/index.css`), testy na Vitest.

## Uruchomienie lokalne

```bash
npm install
npm start          # → http://localhost:3000/metro-test/
```

> Adres kończy się na `/metro-test/` — to ścieżka bazowa aplikacji, ta sama co na
> GitHub Pages. Samo `localhost:3000` zwróci 404.

```bash
npm test           # testy jednostkowe (Vitest)
npm run test:watch # testy w trybie ciągłym
npm run build      # build produkcyjny → /build
npm run preview    # podgląd zbudowanej wersji → http://localhost:4173/metro-test/
```

## Wdrożenie

Każdy push na `main` publikuje stronę sam (`.github/workflows/wdrozenie.yml`): sprawdza
pytania, nadaje `id` nowym, uruchamia testy, buduje i wdraża na GitHub Pages. Wersję cache
service workera podstawia akcja, więc nie podbija się jej ręcznie. Nie ma już `npm run deploy`
ani gałęzi `gh-pages`.

Przed pushem możesz sprawdzić plik u siebie:

```bash
node scripts/validate_questions.js   # plik z dysku wobec ostatniego commita
```

**Lektor nie nagrywa się przy wdrożeniu** (każde nagranie kosztuje kredyty ElevenLabs).
Po zmianach treści: `npm run lektor`, commit `public/audio`, push. Do tego czasu zmienione
pytania są bez lektora — aplikacja nie odtwarza nieaktualnych nagrań.

> **WAŻNE:** ścieżkę bazową ustawia pole `base` w `vite.config.js`. Bez niej
> odwołania do CSS, JS i grafik nie działają spod `/metro-test/`.

## Poprawki pytań

Poprawki pytań i nowe obrazki przychodzą jako pull request z własnej kopii repo (fork).
Bramka (`.github/workflows/bramka.yml`) sprawdza każdy pull request, wpisuje wynik w komentarzu
i ustawia zielony albo czerwony status. Poprawki od autorów z listy `AUTOSCALANIE` w tym pliku
scalają się same i po ok. 2 minutach są na stronie; pozostałe scala właściciel repo.

**Jak wysłać poprawkę**

1. W swojej kopii repo: **Sync fork** (żeby mieć aktualne pytania).
2. Nowa gałąź, w niej zmiany w `public/questions.json` i ewentualnie nowe obrazki.
3. Pull request do `pablop76/metro-test`, gałąź `main`.
4. Czerwony wynik: popraw na tej samej gałęzi, sprawdzenie ruszy samo. Gdy bramka napisze,
   że gałąź jest nieaktualna, kliknij **Update branch** w pull requeście.

**Zasady** (pilnuje ich `scripts/validate_questions.js`)

- Pull request zmienia tylko `public/questions.json` i dodaje nowe obrazki.
- Każde pytanie: `question`, dokładnie 3 odpowiedzi w `content`, `correct` równe 0, 1 albo 2,
  `category` z tabeli kategorii (bez `all`), opcjonalnie `image` i `archived`.
- Istniejących `id` się nie zmienia, pytań się nie kasuje. Nieaktualne: `"archived": true`
  (cofnięcie: usunąć to pole).
- Nowe pytanie: `id` większe od najwyższego na `main` (np. `q344`) albo bez `id`.
- Obrazki: tylko **nowe** pliki png, jpg albo webp, do 500 KB, w `public/images/` lub jego
  istniejącym podfolderze; nazwa z liter bez polskich znaków, cyfr i myślników. Istniejących
  obrazków się nie podmienia ani nie usuwa — inny obrazek = nowy plik pod nową nazwą.
  W pytaniu: `"image": "./images/nazwa.png"`.
- Zapis pliku: wcięcie 2 spacje, końce linii LF, nowa linia na końcu
  (w JS: `JSON.stringify(dane, null, 2) + "\n"`) — wtedy w pull requeście widać tylko zmienione pytania.
