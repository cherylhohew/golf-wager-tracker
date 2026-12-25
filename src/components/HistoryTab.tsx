import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Share2,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { AppData, CompletedRound } from '../types/golf';
import { formatMoney, formatShareSummary } from '../lib/payoutEngine';
import { PlayerAvatar } from './PlayerAvatar';

interface HistoryTabProps {
  data: AppData;
  selectedRoundId: string | null;
  onSelectRound: (id: string | null) => void;
  onToggleTransferSettled: (roundId: string, transferId: string) => void;
  onDeleteRound: (roundId: string) => void;
  onToast: (msg: string) => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  data,
  selectedRoundId,
  onSelectRound,
  onToggleTransferSettled,
  onDeleteRound,
  onToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedRound =
    data.history.find((r) => r.id === selectedRoundId) ?? null;

  const handleShare = async (round: CompletedRound) => {
    const text = formatShareSummary(round, data.currency);
    try {
      if (navigator.share) {
        await navigator.share({
          title: round.courseName || 'Golf Wager Results',
          text,
        });
        return;
      }
    } catch {
      // Fall through to clipboard if user cancels or share unavailable
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(round.id);
      onToast('Round summary copied to clipboard');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onToast('Could not copy summary');
    }
  };

  if (selectedRound) {
    const dateLabel = new Date(selectedRound.completedAt).toLocaleDateString(
      undefined,
      { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
    );

    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            id="history-back-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSelectRound(null)}
          >
            <ArrowLeft size={16} />
            All Rounds
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              id="history-share-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleShare(selectedRound)}
            >
              {copiedId === selectedRound.id ? <Check size={15} /> : <Share2 size={15} />}
              {copiedId === selectedRound.id ? 'Copied' : 'Share'}
            </button>
            <button
              type="button"
              className="btn btn-danger-soft btn-sm"
              aria-label="Delete round"
              onClick={() => {
                if (window.confirm('Delete this round from history?')) {
                  onDeleteRound(selectedRound.id);
                  onSelectRound(null);
                }
              }}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Summary Header */}
        <section className="card card-hero">
          <p className="section-kicker" style={{ color: '#e6ca7d' }}>
            {dateLabel} • {selectedRound.holesCount} Holes
          </p>
          <h2 className="section-title" style={{ fontSize: '1.38rem', marginBottom: 8 }}>
            {selectedRound.courseName || `${selectedRound.holesCount}-Hole Wager`}
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: '0.82rem' }}>
            <span className="tabular" style={{ background: 'rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: 999 }}>
              Buy-in <strong>{formatMoney(selectedRound.buyIn, data.currency)}</strong>
            </span>
            <span className="tabular" style={{ background: 'rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: 999 }}>
              Pot <strong>{formatMoney(selectedRound.totalPot, data.currency)}</strong>
            </span>
            <span className="tabular" style={{ background: 'rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: 999 }}>
              Split {selectedRound.weights.join('/')}%
            </span>
          </div>
        </section>

        {/* Final Standings */}
        <section className="card">
          <p className="section-kicker">Final Standings</p>
          <h3 className="section-title" style={{ marginBottom: 12 }}>
            Scores &amp; Stroke Differences
          </h3>
          <div>
            {selectedRound.results.map((res) => {
              const snap = selectedRound.playerSnapshots[res.playerId] ?? {
                name: 'Player',
                emoji: '⛳',
                color: '#14452F',
              };
              return (
                <div key={res.playerId} className="row-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      className={`badge tabular ${
                        res.rank === 1 ? 'badge-gold' : 'badge-neutral'
                      }`}
                      style={{ minWidth: 34, justifyContent: 'center' }}
                    >
                      {res.tied ? `T${res.rank}` : `#${res.rank}`}
                    </span>
                    <PlayerAvatar emoji={snap.emoji} color={snap.color} size="sm" />
                    <div>
                      <div style={{ fontWeight: 700 }}>{snap.name}</div>
                      <div className="tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {res.totalStrokes} strokes ({res.strokesBehindLeader === 0 ? 'Leader' : `+${res.strokesBehindLeader}`}) • {res.weightPct}%
                      </div>
                    </div>
                  </div>
                  <div className="tabular" style={{ textAlign: 'right' }}>
                    <div
                      className={
                        res.net > 0 ? 'money-pos' : res.net < 0 ? 'money-neg' : 'money-even'
                      }
                    >
                      {formatMoney(res.net, data.currency, true)}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                      Won {formatMoney(res.payout, data.currency)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Settle Up Transfers */}
        <section className="card">
          <p className="section-kicker">Settle Up</p>
          <h3 className="section-title" style={{ marginBottom: 12 }}>
            Who Pays Whom
          </h3>

          {selectedRound.transfers.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              All square — no transfers required for this round.
            </p>
          ) : (
            <div>
              {selectedRound.transfers.map((tr) => {
                const from = selectedRound.playerSnapshots[tr.fromPlayerId];
                const to = selectedRound.playerSnapshots[tr.toPlayerId];
                return (
                  <div key={tr.id} className="row-item">
                    <div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                        <strong>{from?.name ?? 'Player'}</strong> pays{' '}
                        <strong>{to?.name ?? 'Player'}</strong>
                      </div>
                      <div className="tabular" style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--green-text)' }}>
                        {formatMoney(tr.amount, data.currency)}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`btn btn-sm ${
                        tr.settled ? 'btn-secondary' : 'btn-primary'
                      }`}
                      onClick={() => onToggleTransferSettled(selectedRound.id, tr.id)}
                    >
                      {tr.settled ? (
                        <>
                          <CheckCircle2 size={15} />
                          Paid
                        </>
                      ) : (
                        'Mark Paid'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Full Scorecard */}
        <section className="card">
          <p className="section-kicker">Hole-by-Hole</p>
          <h3 className="section-title" style={{ marginBottom: 10 }}>
            Scorecard
          </h3>
          <div className="scorecard-scroll">
            <table className="scorecard-table tabular">
              <thead>
                <tr>
                  <th>Player</th>
                  {Array.from({ length: selectedRound.holesCount }).map((_, idx) => (
                    <th key={idx}>{selectedRound.holeNumbers?.[idx] ?? idx + 1}</th>
                  ))}
                  <th>Tot</th>
                </tr>
              </thead>
              <tbody>
                {selectedRound.trackPar && (
                  <tr style={{ background: 'var(--bg-surface-warm)' }}>
                    <td style={{ fontWeight: 700, color: 'var(--navy-primary)' }}>Par</td>
                    {selectedRound.pars.map((par, idx) => (
                      <td key={idx} style={{ color: 'var(--navy-primary)', fontWeight: 600 }}>
                        {par}
                      </td>
                    ))}
                    <td style={{ fontWeight: 800, color: 'var(--navy-primary)' }}>
                      {selectedRound.pars.reduce((a, b) => a + b, 0)}
                    </td>
                  </tr>
                )}
                {selectedRound.results.map((res) => {
                  const snap = selectedRound.playerSnapshots[res.playerId];
                  return (
                    <tr key={res.playerId}>
                      <td style={{ fontWeight: 700 }}>
                        {snap?.emoji} {snap?.name ?? 'Player'}
                      </td>
                      {Array.from({ length: selectedRound.holesCount }).map((_, idx) => (
                        <td key={idx}>
                          {selectedRound.scores[res.playerId]?.[idx] ?? '·'}
                        </td>
                      ))}
                      <td style={{ fontWeight: 800 }}>{res.totalStrokes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <p className="section-kicker">Past Rounds</p>
          <h2 className="section-title">Wager History ({data.history.length})</h2>
        </div>
      </div>

      {data.history.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '18px 8px' }}>
          <Trophy size={32} style={{ color: 'var(--gold-accent)', marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            Completed rounds appear here with full scorecards, stroke differences, and settlement tracking.
          </p>
        </div>
      ) : (
        <div>
          {data.history.map((round) => {
            const winners = round.results.filter((r) => r.rank === 1);
            const winnerNames = winners
              .map((w) => round.playerSnapshots[w.playerId]?.name ?? 'Player')
              .join(' & ');
            const unpaidCount = round.transfers.filter((t) => !t.settled).length;
            const dateStr = new Date(round.completedAt).toLocaleDateString(
              undefined,
              { month: 'short', day: 'numeric' }
            );

            return (
              <button
                key={round.id}
                type="button"
                className="row-item"
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => onSelectRound(round.id)}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 2 }}>
                    {round.courseName || `${round.holesCount}-Hole Wager`}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    {dateStr} • {round.holesCount}h • 🏆 {winnerNames}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="tabular" style={{ fontWeight: 800, color: 'var(--green-text)' }}>
                    {formatMoney(round.totalPot, data.currency)}
                  </div>
                  {unpaidCount > 0 ? (
                    <span className="badge badge-gold" style={{ marginTop: 4 }}>
                      <Clock size={11} />
                      {unpaidCount} unpaid
                    </span>
                  ) : (
                    <span className="badge badge-green" style={{ marginTop: 4 }}>
                      <CheckCircle2 size={11} />
                      Settled
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
