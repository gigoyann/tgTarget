import { useState, useRef, useEffect } from 'react';
import { api, showAlert } from './api';
import { CURRENCY_SYMBOL, formatStars } from './constants';
import type { UserMe } from './types';

const MIN_ANIMATION_MS = 1600;
const SLOT_SYMBOLS = ['7', '★', '◆', '●', '▲'];

export interface CasinoPlayResponse {
  balance: number;
  win: number;
  bet: number;
  result: string;
  details?: {
    choice?: string | number | null;
    won?: boolean;
    reels?: string[];
    dice?: number[];
    multiplier?: number;
  };
}

type GameId = 'coin' | 'dice' | 'slots';

interface CasinoProps {
  user: UserMe | null;
  onBalanceUpdate: (newBalance: number) => void;
}

const GAMES: { id: GameId; name: string; icon: string; minBet: number }[] = [
  { id: 'coin', name: 'Орёл или решка', icon: '🪙', minBet: 1 },
  { id: 'dice', name: 'Кости', icon: '🎲', minBet: 1 },
  { id: 'slots', name: 'Слоты', icon: '🎰', minBet: 1 },
];

export default function Casino({ user, onBalanceUpdate }: CasinoProps) {
  const [selectedGame, setSelectedGame] = useState<GameId>('coin');
  const [bet, setBet] = useState('5');
  const [coinChoice, setCoinChoice] = useState<'heads' | 'tails'>('heads');
  const [diceChoice, setDiceChoice] = useState(1);
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState<CasinoPlayResponse | null>(null);
  const [lastResultGame, setLastResultGame] = useState<GameId | null>(null);
  const animKey = useRef(0);
  const resultRef = useRef<HTMLElement | null>(null);

  const balance = user?.balance ?? 0;

  useEffect(() => {
    setLastResult(null);
    setLastResultGame(null);
  }, [selectedGame]);

  useEffect(() => {
    if (!lastResult || loading) return;
    resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [lastResult, loading]);

  const betNum = Math.max(1, Math.floor(parseFloat(bet) || 0));
  const showResult = lastResult && !loading && lastResultGame === selectedGame;

  const play = async () => {
    if (balance < betNum) {
      showAlert('Недостаточно звёзд');
      return;
    }
    setLastResult(null);
    animKey.current += 1;
    setLoading(true);
    const start = Date.now();
    try {
      const body: { game: GameId; bet: number; choice?: string } = {
        game: selectedGame,
        bet: betNum,
      };
      if (selectedGame === 'coin') body.choice = coinChoice;
      if (selectedGame === 'dice') body.choice = String(diceChoice);
      const res = await api<CasinoPlayResponse>('/casino/play', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const elapsed = Date.now() - start;
      if (elapsed < MIN_ANIMATION_MS) {
        await new Promise((r) => setTimeout(r, MIN_ANIMATION_MS - elapsed));
      }
      setLastResult(res);
      setLastResultGame(selectedGame);
      onBalanceUpdate(res.balance);
      if (res.win > 0) {
        showAlert(`Выигрыш: ${formatStars(res.win)}`);
      }
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="casino">
      <section className="card">
        <h3>Ваш баланс</h3>
        <p className="balance-value">{balance} {CURRENCY_SYMBOL}</p>
      </section>

      <section className="card">
        <h3>Выберите игру</h3>
        <div className="casino-games">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`casino-game-btn ${selectedGame === g.id ? 'casino-game-btn--active' : ''}`}
              onClick={() => setSelectedGame(g.id)}
            >
              <span className="casino-game-icon">{g.icon}</span>
              <span className="casino-game-name">{g.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Ставка ({CURRENCY_SYMBOL})</h3>
        <input
          type="number"
          className="input"
          min={1}
          max={balance}
          value={bet}
          onChange={(e) => setBet(e.target.value)}
          placeholder="Сумма ставки"
        />

        {selectedGame === 'coin' && (
          <div className="casino-choice">
            <span className="casino-choice-label">Ваш выбор:</span>
            <div className="casino-coin-buttons">
              <button
                type="button"
                className={`secondary ${coinChoice === 'heads' ? 'casino-choice-active' : ''}`}
                onClick={() => setCoinChoice('heads')}
              >
                Орёл
              </button>
              <button
                type="button"
                className={`secondary ${coinChoice === 'tails' ? 'casino-choice-active' : ''}`}
                onClick={() => setCoinChoice('tails')}
              >
                Решка
              </button>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12, opacity: 0.8 }}>
              Угадаете — получите 2× ставку
            </p>
          </div>
        )}

        {selectedGame === 'dice' && (
          <div className="casino-choice">
            <span className="casino-choice-label">Число (1–6):</span>
            <div className="casino-dice-buttons">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`secondary casino-dice-btn ${diceChoice === n ? 'casino-choice-active' : ''}`}
                  onClick={() => setDiceChoice(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12, opacity: 0.8 }}>
              Угадаете — получите 6× ставку
            </p>
          </div>
        )}

        {selectedGame === 'slots' && (
          <p style={{ margin: 0, fontSize: 12, opacity: 0.8 }}>
            Выигрыш только при 3 одинаковых: 7→×10, ★→×8, ◆→×5, ●→×3, ▲→×5
          </p>
        )}

        <button
          type="button"
          className="casino-play-btn"
          onClick={play}
          disabled={loading || balance < betNum}
        >
          {loading ? 'Играем...' : 'Играть'}
        </button>
      </section>

      {loading && (
        <section className="card casino-anim" key={animKey.current}>
          <h3>Играем...</h3>
          {selectedGame === 'coin' && (
            <div className="casino-coin-wrap">
              <div className="casino-coin">
                <div className="casino-coin-face casino-coin-front">Орёл</div>
                <div className="casino-coin-face casino-coin-back">Решка</div>
              </div>
            </div>
          )}
          {selectedGame === 'dice' && (
            <div className="casino-dice-wrap">
              <div className="casino-dice casino-dice-1">🎲</div>
            </div>
          )}
          {selectedGame === 'slots' && (
            <div className="casino-slots-wrap">
              <div className="casino-reel">
                <div className="casino-reel-strip">
                  {[...SLOT_SYMBOLS, ...SLOT_SYMBOLS].map((s, i) => (
                    <span key={i} className="casino-reel-symbol">{s}</span>
                  ))}
                </div>
              </div>
              <div className="casino-reel">
                <div className="casino-reel-strip casino-reel-strip--delay1">
                  {[...SLOT_SYMBOLS, ...SLOT_SYMBOLS].map((s, i) => (
                    <span key={i} className="casino-reel-symbol">{s}</span>
                  ))}
                </div>
              </div>
              <div className="casino-reel">
                <div className="casino-reel-strip casino-reel-strip--delay2">
                  {[...SLOT_SYMBOLS, ...SLOT_SYMBOLS].map((s, i) => (
                    <span key={i} className="casino-reel-symbol">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {showResult && lastResult && (
        <section ref={resultRef} className="card casino-result casino-result--reveal">
          <h3>Результат</h3>
          <div className="casino-result-visual">
            {selectedGame === 'coin' && (
              <div className="casino-coin-wrap">
                <div
                  className="casino-coin casino-coin--static"
                  style={{ transform: lastResult.result === 'tails' ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                >
                  <div className="casino-coin-face casino-coin-front">Орёл</div>
                  <div className="casino-coin-face casino-coin-back">Решка</div>
                </div>
              </div>
            )}
            {selectedGame === 'dice' && (
              <div className="casino-dice-result-block">
                <div className="casino-dice-wrap casino-dice-wrap--result">
                  <div className="casino-dice casino-dice--static">
                    <span className="casino-dice-face-num">
                      {lastResult.details?.dice?.[0] ?? lastResult.result}
                    </span>
                  </div>
                </div>
                <p className="casino-result-dice-text">
                  Выбрали: <strong>{lastResult.details?.choice ?? diceChoice}</strong> · Выпало: <strong>{lastResult.result}</strong>
                </p>
              </div>
            )}
            {selectedGame === 'slots' && (
              <div className="casino-slots-wrap casino-slots-wrap--result">
                {(lastResult.details?.reels ?? lastResult.result.split(' ').filter(Boolean)).map((s, i) => (
                  <div key={i} className="casino-reel casino-reel--static">
                    <span className="casino-reel-symbol">{s}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className={`casino-result-win ${lastResult.win === 0 ? 'casino-result-win--loss' : ''}`}>
            {lastResult.win > 0 ? (
              <>Выигрыш: +{formatStars(lastResult.win)}</>
            ) : (
              <>Проигрыш {formatStars(lastResult.bet ?? betNum)}</>
            )}
          </p>
          <p className="casino-result-balance">
            Баланс: {lastResult.balance} {CURRENCY_SYMBOL}
          </p>
        </section>
      )}
    </div>
  );
}
