import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

// jsdom nie ma canvas
vi.mock('react-confetti', () => ({ default: () => null }));

// Minimalna baza — App pobiera questions.json przy montowaniu
const QUESTIONS = {
  questions: [
    { id: 'q001', question: 'Pytanie pierwsze', content: ['a', 'b', 'c'], correct: 0, category: ['sop'] },
    { id: 'q002', question: 'Pytanie drugie', content: ['a', 'b', 'c'], correct: 1, category: ['sygnalizacja'] },
    // Wycofane — nie może wejść do puli
    { id: 'q003', question: 'Pytanie wycofane', content: ['a', 'b', 'c'], correct: 2, category: ['sop'], archived: true },
    // Oddzielna kategoria (jak Seria 81) — liczy się tylko przy swojej kategorii, nie w puli
    { id: 'q004', question: 'Piktogram', content: ['a', 'b', 'c'], correct: 0, category: ['piktogramy', 'sop'] },
  ],
};

beforeEach(() => {
  window.location.hash = '';
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(QUESTIONS) }))
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App', () => {
  it('renderuje nagłówek', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Test okresowy dla maszynistów metra/i })).toBeInTheDocument();
    // Odczekanie na asynchroniczne wczytanie bazy, żeby stan nie zmieniał się po teście
    await waitFor(() => expect(fetch).toHaveBeenCalled());
  });

  it('wczytuje bazę pytań i pokazuje licznik przy kategorii', async () => {
    render(<App />);
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(expect.stringContaining('questions.json'));
    });
    // "Pula pytań" dostaje licznik 2 — wycofane i piktogramy pominiete
    await waitFor(() => {
      expect(screen.getByText('Pula pytań').textContent).toBe('Pula pytań2');
    });
    expect(screen.getByText('Piktogramy na ekranie HMI/DDU').textContent).toBe('Piktogramy na ekranie HMI/DDU1');
    expect(screen.getByText('SOP').textContent).toBe('SOP1');
  });

  it('pokazuje komunikat, gdy bazy nie da się wczytać', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fetch.mockResolvedValue({ ok: false, status: 500 });
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się wczytać pytań');
  });

  it('zaczyna od ciemnego motywu mimo jasnego zapisanego w starej wersji', async () => {
    localStorage.setItem('app-theme', 'light');
    render(<App />);
    await screen.findByText('SOP');
    expect(document.querySelector('.light-mode')).toBeNull();
  });

  it('ustawienia są schowane pod przyciskiem', async () => {
    render(<App />);
    await screen.findByText('SOP');
    expect(screen.queryByText('Motyw')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ustawienia' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Jasny' }));
    expect(localStorage.getItem('quiz-theme')).toBe('light');
  });

  it('test: od razu pokazuje wynik odpowiedzi, a na końcu podsumowanie', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Rozpocznij test/ }));
    // Zła odpowiedź na pierwsze pytanie, dobra na drugie
    const answer = (good) => {
      const correct = screen.queryByText('Pytanie pierwsze') ? 'a' : 'b';
      fireEvent.click(screen.getByText(good ? correct : 'c'));
    };
    answer(false);
    expect(screen.getByRole('status')).toHaveTextContent('Błędna odpowiedź');
    fireEvent.click(screen.getByRole('button', { name: 'Następne' }));
    answer(true);
    expect(screen.getByRole('status')).toHaveTextContent('Prawidłowa odpowiedź');
    fireEvent.click(screen.getByRole('button', { name: 'Zobacz wynik' }));
    expect(screen.getByRole('heading', { name: 'Niezaliczone' })).toBeInTheDocument();
    expect(screen.getByText(/1 z 2 poprawnych/)).toBeInTheDocument();
    expect(localStorage.getItem('quiz-session')).toBeNull();
  });

  it('przerwany test można wznowić od następnego pytania', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Rozpocznij test/ }));
    fireEvent.click(screen.getByText('c'));
    fireEvent.click(screen.getByRole('button', { name: /Przerwij/ }));
    fireEvent.click(screen.getByRole('button', { name: /Wznów test: pytanie 2\/2/ }));
    expect(screen.getByText('Pytanie 2 z 2')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('wyszukiwarka: na znalezione pytanie można odpowiedzieć od razu, a przerwany test zostaje', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Rozpocznij test/ }));
    fireEvent.click(screen.getByText('c'));
    fireEvent.click(screen.getByRole('button', { name: /Przerwij/ }));
    localStorage.setItem('question-stats', '{}');

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'DRUGIE' } });
    expect(screen.getByText('Pytanie drugie')).toBeInTheDocument();
    expect(screen.queryByText('Pytanie pierwsze')).toBeNull();
    fireEvent.click(screen.getByText('a'));
    expect(screen.getByText('Błędna odpowiedź. Prawidłowa: nr 2')).toBeInTheDocument();
    fireEvent.click(screen.getByText('b')); // druga próba już się nie liczy
    expect(JSON.parse(localStorage.getItem('question-stats'))).toMatchObject({ q002: { correct: 0, wrong: 1 } });
    expect(screen.getByRole('button', { name: /Wznów test/ })).toBeInTheDocument();
  });

  describe('nauka', () => {
    // 20 pytań, bo tyle wystarcza, żeby zwykły test trafił do historii
    const LEARNING = Array.from({ length: 20 }, (_, i) => ({ id: `n${i}`, question: `Nauka ${i}`, content: ['dobra', 'zła', 'inna'], correct: 0, category: ['sop'] }));
    const current = () => screen.getByRole('heading', { name: /^Nauka \d+$/ }).textContent;
    const next = () => fireEvent.click(screen.getByRole('button', { name: /Następne|Zobacz wynik/ }));

    beforeEach(() => fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ questions: LEARNING }) }));

    it('„Dzisiejsza nauka”: najpierw odpowiedź, a pytanie z błędem wraca i nie poprawia statystyk', async () => {
      render(<App />);
      fireEvent.click(await screen.findByRole('button', { name: /Dzisiejsza nauka: 20 pyt\.\s*nowe: 20/ }));
      expect(document.querySelector('.is-correct')).toBeNull();

      const missed = current();
      fireEvent.click(screen.getByText('zła'));
      expect(screen.getByRole('status')).toHaveTextContent(/Błędna odpowiedź.*Pytanie zaraz wróci/);
      expect(screen.getByText('dobra').closest('button')).toHaveClass('is-correct');
      next();
      const unknown = current();
      fireEvent.click(screen.getByRole('button', { name: /Nie wiem/ }));
      expect(screen.getByRole('status')).toHaveTextContent('Zapamiętaj');
      next();

      const seen = [];
      for (let i = 0; i < 20; i++) {
        seen.push(current());
        fireEvent.click(screen.getByText('dobra'));
        next();
      }
      expect(seen.slice(3, 5)).toEqual([missed, unknown]);
      expect(screen.getByRole('heading', { name: 'Koniec nauki' })).toBeInTheDocument();
      expect(screen.getByText('Za pierwszym razem: 18 z 20')).toBeInTheDocument();
      expect(localStorage.getItem('session-history')).toBeNull();

      const stats = JSON.parse(localStorage.getItem('question-stats'));
      expect(Object.values(stats).filter((s) => s.correct === 1 && s.wrong === 0 && s.level === 1)).toHaveLength(18);
      expect(stats[missed.replace('Nauka ', 'n')]).toMatchObject({ correct: 0, wrong: 1, level: 0 });

      // Wszystko odpowiedziane, więc na dziś nic nie zostało
      fireEvent.click(screen.getByRole('button', { name: 'Kolejna porcja' }));
      expect(screen.getByText('Na dziś wszystko powtórzone.')).toBeInTheDocument();
    });

    it('tryb Nauka działa tak samo na wybranym zakresie i daje się wznowić po błędzie', async () => {
      render(<App />);
      await screen.findByText('SOP');
      fireEvent.click(screen.getByRole('radio', { name: 'Nauka' }));
      fireEvent.click(screen.getByRole('button', { name: /Rozpocznij naukę/ }));
      const missed = current();
      fireEvent.click(screen.getByText('zła'));
      fireEvent.click(screen.getByRole('button', { name: /Przerwij/ }));
      fireEvent.click(screen.getByRole('button', { name: /Wznów naukę: pytanie 2\/21/ }));
      for (let i = 0; i < 4; i++) { fireEvent.click(screen.getByText('dobra')); next(); }
      expect(current()).toBe(missed);
      expect(screen.getByText('Powtórka po błędzie')).toBeInTheDocument();
    });
  });
});

describe('egzamin', () => {
  const EXAM = Array.from({ length: 40 }, (_, i) => ({
    id: `e${i}`, question: `Egzamin ${i}`, content: ['dobra', 'zła', 'inna'], correct: 0, category: [i < 10 ? 'sygnalizacja' : 'sop'],
  }));

  it('przerwany egzamin znika dopiero po potwierdzeniu', async () => {
    fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ questions: EXAM }) });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Tryb egzaminu/ }));
    fireEvent.click(screen.getByText('dobra'));
    fireEvent.click(screen.getByRole('button', { name: /Przerwij/ }));

    fireEvent.click(screen.getByRole('button', { name: /Rozpocznij test/ }));
    fireEvent.click(screen.getByRole('button', { name: /Zacznij od nowa/ }));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /Wznów egzamin/ })).toBeInTheDocument();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: /Zacznij od nowa/ }));
    expect(screen.queryByRole('button', { name: /Wznów egzamin/ })).toBeNull();
  });

  it('nie zdradza odpowiedzi, pozwala je zmienić i liczy statystyki dopiero na końcu', async () => {
    fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ questions: EXAM }) });
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Tryb egzaminu/ }));

    fireEvent.click(screen.getByText('zła'));
    expect(document.querySelector('.is-correct, .is-wrong')).toBeNull();
    expect(localStorage.getItem('question-stats')).toBe('{}');
    fireEvent.click(screen.getByText('dobra'));

    // Enter na klikniętej odpowiedzi też prowadzi dalej
    fireEvent.keyDown(screen.getByText('dobra'), { key: 'Enter' });
    fireEvent.click(screen.getByText('dobra'));
    for (let i = 2; i < 40; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Następne' }));
      fireEvent.click(screen.getByText('dobra'));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Sprawdź i zakończ' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zakończ egzamin' }));

    expect(screen.getByRole('heading', { name: 'Zaliczone' })).toBeInTheDocument();
    const stats = Object.values(JSON.parse(localStorage.getItem('question-stats')));
    expect(stats).toHaveLength(40);
    expect(stats.every((s) => s.correct === 1 && s.wrong === 0)).toBe(true);
    expect(JSON.parse(localStorage.getItem('session-history'))).toMatchObject([{ correct: 40, total: 40, passed: true, examMode: true }]);
  });
});
