import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Flag, Scale, Users } from 'lucide-react';
import type { AppData, CompletedRound } from './types/golf';
import { loadAppData, saveAppData } from './lib/storage';
import { PlayTab } from './components/PlayTab';
import { HistoryTab } from './components/HistoryTab';
import { LedgerTab } from './components/LedgerTab';
import { CrewTab } from './components/CrewTab';

type TabKey = 'play' | 'history' | 'ledger' | 'crew';

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<TabKey>('play');
  const [selectedHistoryRoundId, setSelectedHistoryRoundId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, selectedHistoryRoundId, Boolean(data.activeRound)]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2400);
  }, []);

  const updateData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => updater(prev));
  }, []);

  const handleRoundFinished = useCallback(
    (completed: CompletedRound) => {
      setSelectedHistoryRoundId(completed.id);
      setActiveTab('history');
      showToast('Round saved to history!');
    },
    [showToast]
  );

  const handleToggleTransferSettled = useCallback(
    (roundId: string, transferId: string) => {
      updateData((prev) => ({
        ...prev,
        history: prev.history.map((round) => {
          if (round.id !== roundId) return round;
          return {
            ...round,
            transfers: round.transfers.map((tr) =>
              tr.id === transferId
                ? {
                    ...tr,
                    settled: !tr.settled,
                    settledAt: !tr.settled ? new Date().toISOString() : undefined,
                  }
                : tr
            ),
          };
        }),
      }));
      showToast('Settlement updated');
    },
    [updateData, showToast]
  );

  const handleDeleteRound = useCallback(
    (roundId: string) => {
      updateData((prev) => ({
        ...prev,
        history: prev.history.filter((r) => r.id !== roundId),
      }));
      showToast('Round deleted');
    },
    [updateData, showToast]
  );

  const unpaidCount = useMemo(
    () =>
      data.history.reduce(
        (sum, r) => sum + r.transfers.filter((t) => !t.settled).length,
        0
      ),
    [data.history]
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <div className="brand-emblem" aria-hidden="true">
            <Flag size={18} />
          </div>
          <div>
            <h1 className="brand-title">Fairway Pot</h1>
            <div className="brand-subtitle">Friendly Golf Wagers</div>
          </div>
        </div>

        {data.activeRound && activeTab !== 'play' && (
          <button
            type="button"
            className="badge badge-green"
            onClick={() => setActiveTab('play')}
          >
            Live Round • Hole {data.activeRound.currentHole + 1}
          </button>
        )}
      </header>

      <main className="app-main">
        {activeTab === 'play' && (
          <PlayTab
            data={data}
            onUpdateData={updateData}
            onRoundFinished={handleRoundFinished}
            onToast={showToast}
          />
        )}
        {activeTab === 'history' && (
          <HistoryTab
            data={data}
            selectedRoundId={selectedHistoryRoundId}
            onSelectRound={setSelectedHistoryRoundId}
            onToggleTransferSettled={handleToggleTransferSettled}
            onDeleteRound={handleDeleteRound}
            onToast={showToast}
          />
        )}
        {activeTab === 'ledger' && (
          <LedgerTab
            data={data}
            onToggleTransferSettled={handleToggleTransferSettled}
          />
        )}
        {activeTab === 'crew' && (
          <CrewTab
            data={data}
            onUpdateData={updateData}
            onToast={showToast}
          />
        )}
      </main>

      <nav className="tab-bar" aria-label="Primary navigation">
        <button
          id="tab-play"
          type="button"
          className={`tab-btn ${activeTab === 'play' ? 'active' : ''}`}
          onClick={() => setActiveTab('play')}
        >
          <Flag size={20} />
          <span>Play</span>
          {data.activeRound && <span className="tab-badge" aria-label="Active round">•</span>}
        </button>

        <button
          id="tab-history"
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => {
            setSelectedHistoryRoundId(null);
            setActiveTab('history');
          }}
        >
          <Clock size={20} />
          <span>History</span>
        </button>

        <button
          id="tab-ledger"
          type="button"
          className={`tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveTab('ledger')}
        >
          <Scale size={20} />
          <span>Ledger</span>
          {unpaidCount > 0 && (
            <span className="tab-badge tabular">{unpaidCount}</span>
          )}
        </button>

        <button
          id="tab-crew"
          type="button"
          className={`tab-btn ${activeTab === 'crew' ? 'active' : ''}`}
          onClick={() => setActiveTab('crew')}
        >
          <Users size={20} />
          <span>Crew</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
