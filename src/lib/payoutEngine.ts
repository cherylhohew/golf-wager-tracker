import type {
  ActiveRound,
  CompletedRound,
  PlayerProfile,
  RoundPlayerResult,
  Transfer,
} from '../types/golf';

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getDefaultWeights(playerCount: number): number[] {
  switch (playerCount) {
    case 0:
      return [];
    case 1:
      return [100];
    case 2:
      return [100, 0];
    case 3:
      return [70, 30, 0];
    case 4:
      return [60, 30, 10, 0];
    case 5:
      return [50, 30, 15, 5, 0];
    default: {
      const weights = [50, 25, 15, 10];
      while (weights.length < playerCount) {
        weights.push(0);
      }
      return weights;
    }
  }
}

export function getWeightsSum(weights: number[]): number {
  return roundCents(weights.reduce((sum, w) => sum + (Number.isFinite(w) ? w : 0), 0));
}

export function formatMoney(amount: number, currency = '$', showSign = false): string {
  const rounded = roundCents(amount);
  const abs = Math.abs(rounded);
  const formatted = Number.isInteger(abs) ? abs.toString() : abs.toFixed(2);
  if (rounded < 0) return `-${currency}${formatted}`;
  if (showSign && rounded > 0) return `+${currency}${formatted}`;
  return `${currency}${formatted}`;
}

export function formatStrokeDiff(diff: number): string {
  if (diff === 0) return 'E';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

export function calculateRoundResults(
  playerIds: string[],
  scores: Record<string, (number | null)[]>,
  buyIn: number,
  weights: number[],
  trackPar = false,
  pars: number[] = []
): RoundPlayerResult[] {
  if (playerIds.length === 0) return [];

  const totalPot = roundCents(buyIn * playerIds.length);
  const normalizedWeights = playerIds.map((_, idx) => weights[idx] ?? 0);

  const playerTotals = playerIds.map((playerId) => {
    const holeScores = scores[playerId] ?? [];
    let totalStrokes = 0;
    let holesCompleted = 0;
    let parForCompleted = 0;

    holeScores.forEach((score, holeIdx) => {
      if (score !== null && score !== undefined && score > 0) {
        totalStrokes += score;
        holesCompleted += 1;
        parForCompleted += pars[holeIdx] ?? 4;
      }
    });

    const relativeToPar =
      trackPar && holesCompleted > 0 ? totalStrokes - parForCompleted : null;

    return {
      playerId,
      totalStrokes,
      holesCompleted,
      relativeToPar,
    };
  });

  // Sort ascending by totalStrokes (lowest golf score wins).
  // Players with 0 holes completed go to the bottom.
  const sorted = [...playerTotals].sort((a, b) => {
    if (a.holesCompleted === 0 && b.holesCompleted === 0) return 0;
    if (a.holesCompleted === 0) return 1;
    if (b.holesCompleted === 0) return -1;
    return a.totalStrokes - b.totalStrokes;
  });

  const leaderStrokes = sorted[0]?.holesCompleted > 0 ? sorted[0].totalStrokes : 0;

  const results: RoundPlayerResult[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (
      j + 1 < sorted.length &&
      sorted[j + 1].totalStrokes === sorted[i].totalStrokes &&
      sorted[j + 1].holesCompleted === sorted[i].holesCompleted
    ) {
      j += 1;
    }

    const groupSize = j - i + 1;
    const rank = i + 1;
    const tied = groupSize > 1;

    let combinedWeight = 0;
    for (let k = i; k <= j; k += 1) {
      combinedWeight += normalizedWeights[k] ?? 0;
    }
    const splitWeight = combinedWeight / groupSize;

    for (let k = i; k <= j; k += 1) {
      const entry = sorted[k];
      const payout = roundCents((totalPot * splitWeight) / 100);
      const net = roundCents(payout - buyIn);
      const strokesBehindLeader =
        entry.holesCompleted > 0 && sorted[0].holesCompleted > 0
          ? entry.totalStrokes - leaderStrokes
          : 0;

      results.push({
        playerId: entry.playerId,
        totalStrokes: entry.totalStrokes,
        holesCompleted: entry.holesCompleted,
        rank,
        tied,
        strokesBehindLeader,
        relativeToPar: entry.relativeToPar,
        weightPct: roundCents(splitWeight),
        payout,
        net,
      });
    }

    i = j + 1;
  }

  return results;
}

export function calculateMinimumTransfers(results: RoundPlayerResult[]): Transfer[] {
  const debtors = results
    .filter((r) => r.net < -0.005)
    .map((r) => ({ playerId: r.playerId, remaining: roundCents(Math.abs(r.net)) }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors = results
    .filter((r) => r.net > 0.005)
    .map((r) => ({ playerId: r.playerId, remaining: roundCents(r.net) }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers: Transfer[] = [];
  let d = 0;
  let c = 0;
  let idx = 0;

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];
    const amount = roundCents(Math.min(debtor.remaining, creditor.remaining));

    if (amount >= 0.01) {
      transfers.push({
        id: `tr_${idx}_${debtor.playerId}_${creditor.playerId}`,
        fromPlayerId: debtor.playerId,
        toPlayerId: creditor.playerId,
        amount,
        settled: false,
      });
      idx += 1;
    }

    debtor.remaining = roundCents(debtor.remaining - amount);
    creditor.remaining = roundCents(creditor.remaining - amount);

    if (debtor.remaining < 0.01) d += 1;
    if (creditor.remaining < 0.01) c += 1;
  }

  return transfers;
}

export function finalizeRound(
  round: ActiveRound,
  players: PlayerProfile[]
): CompletedRound {
  const results = calculateRoundResults(
    round.playerIds,
    round.scores,
    round.buyIn,
    round.weights,
    round.trackPar,
    round.pars
  );
  const transfers = calculateMinimumTransfers(results);
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const playerSnapshots: CompletedRound['playerSnapshots'] = {};

  for (const pid of round.playerIds) {
    const p = playerMap.get(pid);
    playerSnapshots[pid] = p
      ? { name: p.name, emoji: p.emoji, color: p.color }
      : { name: 'Player', emoji: '⛳', color: '#14452F' };
  }

  return {
    ...round,
    completedAt: new Date().toISOString(),
    totalPot: roundCents(round.buyIn * round.playerIds.length),
    results,
    transfers,
    playerSnapshots,
  };
}

export interface PlayerLedgerStats {
  playerId: string;
  roundsPlayed: number;
  wins: number;
  moneyFinishes: number;
  lifetimeNet: number;
  unpaidOwedByPlayer: number;
  unpaidOwedToPlayer: number;
  avgStrokesPerHole: number | null;
}

export function calculatePlayerStats(
  playerId: string,
  history: CompletedRound[]
): PlayerLedgerStats {
  let roundsPlayed = 0;
  let wins = 0;
  let moneyFinishes = 0;
  let lifetimeNet = 0;
  let unpaidOwedByPlayer = 0;
  let unpaidOwedToPlayer = 0;
  let totalStrokes = 0;
  let totalHoles = 0;

  for (const round of history) {
    const res = round.results.find((r) => r.playerId === playerId);
    if (res) {
      roundsPlayed += 1;
      if (res.rank === 1) wins += 1;
      if (res.net > 0) moneyFinishes += 1;
      lifetimeNet = roundCents(lifetimeNet + res.net);
      totalStrokes += res.totalStrokes;
      totalHoles += res.holesCompleted;
    }

    for (const tr of round.transfers) {
      if (!tr.settled) {
        if (tr.fromPlayerId === playerId) {
          unpaidOwedByPlayer = roundCents(unpaidOwedByPlayer + tr.amount);
        }
        if (tr.toPlayerId === playerId) {
          unpaidOwedToPlayer = roundCents(unpaidOwedToPlayer + tr.amount);
        }
      }
    }
  }

  return {
    playerId,
    roundsPlayed,
    wins,
    moneyFinishes,
    lifetimeNet,
    unpaidOwedByPlayer,
    unpaidOwedToPlayer,
    avgStrokesPerHole: totalHoles > 0 ? roundCents(totalStrokes / totalHoles) : null,
  };
}

export interface HeadToHeadRecord {
  opponentId: string;
  roundsTogether: number;
  wins: number;
  losses: number;
  ties: number;
  avgStrokeDiff: number; // negative = better than opponent
}

export function calculateHeadToHead(
  playerId: string,
  history: CompletedRound[]
): HeadToHeadRecord[] {
  const map = new Map<
    string,
    { rounds: number; wins: number; losses: number; ties: number; strokeDiffSum: number }
  >();

  for (const round of history) {
    const myRes = round.results.find((r) => r.playerId === playerId);
    if (!myRes) continue;

    for (const other of round.results) {
      if (other.playerId === playerId) continue;
      const entry = map.get(other.playerId) ?? {
        rounds: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        strokeDiffSum: 0,
      };
      entry.rounds += 1;
      if (myRes.totalStrokes < other.totalStrokes) entry.wins += 1;
      else if (myRes.totalStrokes > other.totalStrokes) entry.losses += 1;
      else entry.ties += 1;
      entry.strokeDiffSum += myRes.totalStrokes - other.totalStrokes;
      map.set(other.playerId, entry);
    }
  }

  return Array.from(map.entries())
    .map(([opponentId, data]) => ({
      opponentId,
      roundsTogether: data.rounds,
      wins: data.wins,
      losses: data.losses,
      ties: data.ties,
      avgStrokeDiff: roundCents(data.strokeDiffSum / data.rounds),
    }))
    .sort((a, b) => b.roundsTogether - a.roundsTogether);
}

export function formatShareSummary(round: CompletedRound, currency = '$'): string {
  const dateStr = new Date(round.completedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const title = round.courseName.trim() || `${round.holesCount}-Hole Round`;
  const lines: string[] = [
    `⛳ ${title} (${dateStr})`,
    `${round.holesCount} Holes • ${formatMoney(round.buyIn, currency)} buy-in • ${formatMoney(round.totalPot, currency)} pot`,
    '',
    '🏆 Standings:',
  ];

  for (const r of round.results) {
    const snap = round.playerSnapshots[r.playerId] ?? { name: 'Player', emoji: '⛳' };
    const rankLabel = r.tied ? `T${r.rank}` : `#${r.rank}`;
    const diffStr = r.strokesBehindLeader === 0 ? 'Leader' : `+${r.strokesBehindLeader}`;
    const netStr = formatMoney(r.net, currency, true);
    lines.push(`${rankLabel} ${snap.emoji} ${snap.name}: ${r.totalStrokes} (${diffStr}) → ${netStr}`);
  }

  if (round.transfers.length > 0) {
    lines.push('', '💸 Settle Up:');
    for (const tr of round.transfers) {
      const from = round.playerSnapshots[tr.fromPlayerId]?.name ?? 'Player';
      const to = round.playerSnapshots[tr.toPlayerId]?.name ?? 'Player';
      const check = tr.settled ? ' ✓' : '';
      lines.push(`• ${from} pays ${to} ${formatMoney(tr.amount, currency)}${check}`);
    }
  } else {
    lines.push('', '🤝 All square — no transfers needed!');
  }

  return lines.join('\n');
}
