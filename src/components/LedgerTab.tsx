import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Scale, Swords } from 'lucide-react';
import type { AppData } from '../types/golf';
import {
  calculateHeadToHead,
  calculatePlayerStats,
  formatMoney,
} from '../lib/payoutEngine';
import { PlayerAvatar } from './PlayerAvatar';

interface LedgerTabProps {
  data: AppData;
  onToggleTransferSettled: (roundId: string, transferId: string) => void;
}

export const LedgerTab: React.FC<LedgerTabProps> = ({
  data,
  onToggleTransferSettled,
}) => {
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

  // Collect all unique players across saved roster and historical snapshots
  const allPlayersMap = useMemo(() => {
    const map = new Map<string, { name: string; emoji: string; color: string }>();
    for (const round of data.history) {
      for (const [id, snap] of Object.entries(round.playerSnapshots)) {
        if (!map.has(id)) map.set(id, snap);
      }
    }
    for (const p of data.players) {
      map.set(p.id, { name: p.name, emoji: p.emoji, color: p.color });
    }
    return map;
  }, [data.players, data.history]);

  const unpaidItems = useMemo(() => {
    const items: Array<{
      roundId: string;
      roundTitle: string;
      dateStr: string;
      transferId: string;
      fromName: string;
      toName: string;
      amount: number;
    }> = [];
    for (const round of data.history) {
      const dateStr = new Date(round.completedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      for (const tr of round.transfers) {
        if (!tr.settled) {
          items.push({
            roundId: round.id,
            roundTitle: round.courseName || `${round.holesCount}-Hole Round`,
            dateStr,
            transferId: tr.id,
            fromName: round.playerSnapshots[tr.fromPlayerId]?.name ?? 'Player',
            toName: round.playerSnapshots[tr.toPlayerId]?.name ?? 'Player',
            amount: tr.amount,
          });
        }
      }
    }
    return items;
  }, [data.history]);

  const leaderboard = useMemo(() => {
    const ids = Array.from(allPlayersMap.keys());
    return ids
      .map((id) => calculatePlayerStats(id, data.history))
      .filter((s) => s.roundsPlayed > 0)
      .sort((a, b) => b.lifetimeNet - a.lifetimeNet || b.wins - a.wins);
  }, [allPlayersMap, data.history]);

  return (
    <>
      {/* Open Settlements */}
      <section className="card">
        <div className="card-header">
          <div>
            <p className="section-kicker">Running Tab</p>
            <h2 className="section-title">Open Settlements</h2>
          </div>
          <span
            className={`badge tabular ${
              unpaidItems.length > 0 ? 'badge-gold' : 'badge-green'
            }`}
          >
            {unpaidItems.length === 0 ? 'All Settled' : `${unpaidItems.length} Open`}
          </span>
        </div>

        {unpaidItems.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Everyone is squared up! Unpaid transfers from completed rounds will show here.
          </p>
        ) : (
          <div>
            {unpaidItems.map((item) => (
              <div key={`${item.roundId}_${item.transferId}`} className="row-item">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    <strong>{item.fromName}</strong> owes{' '}
                    <strong>{item.toName}</strong>{' '}
                    <span className="tabular" style={{ color: 'var(--green-text)', fontWeight: 800 }}>
                      {formatMoney(item.amount, data.currency)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {item.roundTitle} • {item.dateStr}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    onToggleTransferSettled(item.roundId, item.transferId)
                  }
                >
                  <CheckCircle2 size={15} />
                  Mark Paid
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All-time Clubhouse Leaderboard + Head-to-Head */}
      <section className="card">
        <div className="card-header">
          <div>
            <p className="section-kicker">Lifetime Stats</p>
            <h2 className="section-title">Clubhouse Ledger</h2>
          </div>
          <Scale size={18} style={{ color: 'var(--gold-accent)' }} />
        </div>

        {leaderboard.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Finish your first round to start tracking lifetime winnings, wins, and head-to-head records.
          </p>
        ) : (
          <div>
            {leaderboard.map((stat, idx) => {
              const info = allPlayersMap.get(stat.playerId) ?? {
                name: 'Player',
                emoji: '⛳',
                color: '#14452F',
              };
              const isExpanded = expandedPlayerId === stat.playerId;
              const h2h = isExpanded
                ? calculateHeadToHead(stat.playerId, data.history)
                : [];

              return (
                <div key={stat.playerId} className="row-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                  <button
                    type="button"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      width: '100%',
                      textAlign: 'left',
                    }}
                    onClick={() =>
                      setExpandedPlayerId(isExpanded ? null : stat.playerId)
                    }
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        className={`badge tabular ${
                          idx === 0 ? 'badge-gold' : 'badge-neutral'
                        }`}
                        style={{ minWidth: 28, justifyContent: 'center' }}
                      >
                        #{idx + 1}
                      </span>
                      <PlayerAvatar
                        emoji={info.emoji}
                        color={info.color}
                        size="sm"
                      />
                      <div>
                        <div style={{ fontWeight: 700 }}>{info.name}</div>
                        <div className="tabular" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                          {stat.roundsPlayed} {stat.roundsPlayed === 1 ? 'round' : 'rounds'} • {stat.wins} {stat.wins === 1 ? 'win' : 'wins'}
                          {stat.avgStrokesPerHole !== null
                            ? ` • ${stat.avgStrokesPerHole}/hole`
                            : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="tabular" style={{ textAlign: 'right' }}>
                        <div
                          className={
                            stat.lifetimeNet > 0
                              ? 'money-pos'
                              : stat.lifetimeNet < 0
                              ? 'money-neg'
                              : 'money-even'
                          }
                        >
                          {formatMoney(stat.lifetimeNet, data.currency, true)}
                        </div>
                        {stat.unpaidOwedByPlayer > 0 && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--danger)' }}>
                            Owes {formatMoney(stat.unpaidOwedByPlayer, data.currency)}
                          </div>
                        )}
                      </div>
                      {isExpanded ? (
                        <ChevronUp size={16} color="var(--ink-muted)" />
                      ) : (
                        <ChevronDown size={16} color="var(--ink-muted)" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div
                      style={{
                        background: 'var(--bg-surface-warm)',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: 12,
                        padding: '10px 12px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          color: 'var(--ink-muted)',
                          marginBottom: 8,
                        }}
                      >
                        <Swords size={13} />
                        Head-to-Head vs. Crew
                      </div>
                      {h2h.length === 0 ? (
                        <span className="muted">No head-to-head rounds yet.</span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {h2h.map((rec) => {
                            const opp = allPlayersMap.get(rec.opponentId);
                            const diffStr =
                              rec.avgStrokeDiff === 0
                                ? 'Even'
                                : rec.avgStrokeDiff < 0
                                ? `${rec.avgStrokeDiff} strokes/rd`
                                : `+${rec.avgStrokeDiff} strokes/rd`;
                            return (
                              <div
                                key={rec.opponentId}
                                className="tabular"
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  fontSize: '0.84rem',
                                }}
                              >
                                <span>
                                  vs. {opp?.emoji} <strong>{opp?.name ?? 'Player'}</strong>
                                </span>
                                <span>
                                  <strong>
                                    {rec.wins}-{rec.losses}
                                    {rec.ties > 0 ? `-${rec.ties}` : ''}
                                  </strong>{' '}
                                  <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>
                                    ({diffStr})
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
