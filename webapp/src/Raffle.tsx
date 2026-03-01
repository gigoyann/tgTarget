import { useEffect, useState, useRef, useCallback } from 'react';
import { getApiBase, showAlert } from './api';

interface RaffleParticipant {
  displayName: string;
}

interface RaffleLatest {
  drawAt: string | null;
  participants: RaffleParticipant[];
}

async function fetchRaffleLatest(): Promise<RaffleLatest> {
  const res = await fetch(getApiBase() + '/raffle/latest');
  const json = await res.json().catch(() => ({}));
  return json?.participants ? json : { drawAt: null, participants: [] };
}

const ANIMATION_DURATION_MS = 5000;
const STEPS = 55;
const INITIAL_INTERVAL_MS = 70;
const FINAL_INTERVAL_MS = 350;

export default function Raffle() {
  const [data, setData] = useState<RaffleLatest | null>(null);
  const [loading, setLoading] = useState(true);
  const [testDrawLoading, setTestDrawLoading] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [winnerIndex, setWinnerIndex] = useState(-1);
  const [spinComplete, setSpinComplete] = useState(false);
  const hasSpunRef = useRef(false);
  const winnerListRef = useRef<HTMLDivElement | null>(null);

  const loadRaffle = useCallback(async () => {
    try {
      const json = await fetchRaffleLatest();
      setData(json);
      hasSpunRef.current = false;
    } catch {
      setData({ drawAt: null, participants: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRaffle();
  }, [loadRaffle]);

  useEffect(() => {
    if (!data?.participants?.length) return;
    if (hasSpunRef.current) return;
    hasSpunRef.current = true;

    const n = data.participants.length;
    const winningIndex = Math.floor(Math.random() * n);
    setWinnerIndex(winningIndex);
    setSpinComplete(false);

    const startIndex = (winningIndex - (STEPS - 1) + n * 1000) % n;

    let step = 0;
    const startTime = Date.now();

    function scheduleTick() {
      const elapsed = Date.now() - startTime;
      if (elapsed >= ANIMATION_DURATION_MS) {
        setHighlightIndex(winningIndex);
        setSpinComplete(true);
        return;
      }
      const progress = elapsed / ANIMATION_DURATION_MS;
      const eased = 1 - Math.pow(1 - progress, 2.5);
      const interval = INITIAL_INTERVAL_MS + (FINAL_INTERVAL_MS - INITIAL_INTERVAL_MS) * eased;
      const nextIndex = (startIndex + step) % n;
      setHighlightIndex(nextIndex);
      step += 1;
      setTimeout(scheduleTick, interval);
    }

    setHighlightIndex(startIndex % n);
    const t = setTimeout(scheduleTick, INITIAL_INTERVAL_MS);
    return () => clearTimeout(t);
  }, [data?.participants]);

  useEffect(() => {
    if (spinComplete && winnerIndex >= 0 && winnerListRef.current) {
      const winnerEl = winnerListRef.current.querySelector(`[data-index="${winnerIndex}"]`);
      winnerEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [spinComplete, winnerIndex]);

  const runTestDraw = useCallback(async () => {
    setTestDrawLoading(true);
    try {
      const res = await fetch(getApiBase() + '/raffle/test-draw', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((json as { message?: string }).message || res.statusText);
      if ((json as { message?: string }).message) showAlert((json as { message?: string }).message);
      await loadRaffle();
    } catch (e) {
      showAlert((e as Error).message || 'Ошибка запроса. Проверьте API и доступность бэкенда.');
    } finally {
      setTestDrawLoading(false);
    }
  }, [loadRaffle]);

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  const hasParticipants = data?.participants?.length > 0;
  const drawDate = data?.drawAt
    ? new Date(data.drawAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const participants = data?.participants ?? [];
  const n = participants.length;
  const currentName = highlightIndex >= 0 && participants[highlightIndex] ? participants[highlightIndex].displayName : '—';

  return (
    <section className="card raffle-card">
      <h2 className="raffle-title">🎁 Розыгрыш</h2>
      <p className="raffle-date">
        {drawDate ? `Розыгрыш: ${drawDate}` : 'Участники выбираются каждый день в 22:00'}
      </p>
      {hasParticipants ? (
        <div className="raffle-draw-wrap">
          <div className="raffle-slot">
            <span className="raffle-slot-label">
              {spinComplete ? 'Победитель' : 'Выбор...'}
            </span>
            <div className={`raffle-slot-name ${spinComplete ? 'raffle-slot-name--winner' : ''}`}>
              {currentName}
            </div>
          </div>
          <div className="raffle-participants-head">
            Участники ({n})
          </div>
          <div className="raffle-participants-list" ref={winnerListRef}>
            {participants.map((p, i) => (
              <div
                key={i}
                data-index={i}
                className={`raffle-participant-chip ${spinComplete && winnerIndex === i ? 'raffle-participant-chip--winner' : ''}`}
              >
                {p.displayName}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="raffle-empty">Пока нет данных о розыгрыше. Следующий — сегодня в 22:00.</p>
      )}
      <button
        type="button"
        className="raffle-test-draw-btn"
        onClick={runTestDraw}
        disabled={testDrawLoading}
      >
        {testDrawLoading ? 'Создаём…' : 'Запустить тестовый розыгрыш'}
      </button>
    </section>
  );
}
