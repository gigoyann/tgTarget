import { Component, useState, useCallback, type ReactNode } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Entry from './Entry';
import AdminPanel from './AdminPanel';

/** Показывает сообщение при падении любого дочернего компонента */
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError = () => ({ hasError: true });
  render() {
    if (this.state.hasError) {
      return (
        <div className="app-page">
          <div className="card" style={{ margin: 16 }}>
            <p className="error">Что-то пошло не так. Откройте приложение из Telegram.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const TAP_CLASS_DURATION_MS = 520;

export default function App() {
  const [tap, setTap] = useState(false);

  const handleTap = useCallback(() => {
    if (tap) return;
    setTap(true);
    setTimeout(() => setTap(false), TAP_CLASS_DURATION_MS);
  }, [tap]);

  return (
    <ErrorBoundary>
      <div
        className={`app-backdrop ${tap ? 'app-backdrop--tap' : ''}`}
        aria-hidden
      >
        <div className="app-backdrop__glow" aria-hidden />
      </div>
      <HashRouter>
        <div className="app-page" onClick={handleTap} role="presentation">
          <Routes>
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="*" element={<Entry />} />
          </Routes>
        </div>
      </HashRouter>
    </ErrorBoundary>
  );
}
