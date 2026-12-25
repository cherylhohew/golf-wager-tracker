import { describe, expect, it } from 'vitest';
import {
  calculateHeadToHead,
  calculateMinimumTransfers,
  calculatePlayerStats,
  calculateRoundResults,
  getDefaultWeights,
} from './payoutEngine';
import type { CompletedRound } from '../types/golf';

describe('payoutEngine', () => {
  it('returns smart default weights summing to 100', () => {
    for (const count of [2, 3, 4, 5, 6]) {
      const w = getDefaultWeights(count);
      expect(w).toHaveLength(count);
      expect(w.reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it('calculates clear 1st/2nd/3rd/4th weighted payouts and stroke differences', () => {
    const results = calculateRoundResults(
      ['a', 'b', 'c', 'd'],
      {
        a: [4, 4, 4], // 12 -> 1st (60% of 80 = 48, net +28)
        b: [4, 5, 4], // 13 -> 2nd (30% of 80 = 24, net +4)
        c: [5, 5, 5], // 15 -> 3rd (10% of 80 = 8, net -12)
        d: [6, 5, 5], // 16 -> 4th (0% of 80 = 0, net -20)
      },
      20,
      [60, 30, 10, 0]
    );

    expect(results.map((r) => [r.playerId, r.rank, r.strokesBehindLeader, r.payout, r.net])).toEqual([
      ['a', 1, 0, 48, 28],
      ['b', 2, 1, 24, 4],
      ['c', 3, 3, 8, -12],
      ['d', 4, 4, 0, -20],
    ]);

    const transfers = calculateMinimumTransfers(results);
    const totalTransferred = transfers.reduce((s, t) => s + t.amount, 0);
    expect(totalTransferred).toBe(32); // 28 + 4
    expect(transfers.length).toBeLessThanOrEqual(3);
  });

  it('splits combined weights evenly on a 2-way tie for 1st', () => {
    const results = calculateRoundResults(
      ['a', 'b', 'c'],
      {
        a: [4, 4], // 8 -> T1 (60+30)/2 = 45%
        b: [3, 5], // 8 -> T1 (60+30)/2 = 45%
        c: [5, 5], // 10 -> 3rd = 10%
      },
      20, // pot = 60
      [60, 30, 10]
    );

    expect(results[0].rank).toBe(1);
    expect(results[0].tied).toBe(true);
    expect(results[0].weightPct).toBe(45);
    expect(results[0].payout).toBe(27);
    expect(results[0].net).toBe(7);

    expect(results[1].rank).toBe(1);
    expect(results[1].tied).toBe(true);
    expect(results[1].payout).toBe(27);
    expect(results[1].net).toBe(7);

    expect(results[2].rank).toBe(3);
    expect(results[2].tied).toBe(false);
    expect(results[2].weightPct).toBe(10);
    expect(results[2].payout).toBe(6);
    expect(results[2].net).toBe(-14);

    const transfers = calculateMinimumTransfers(results);
    expect(transfers).toHaveLength(2);
    expect(transfers[0].fromPlayerId).toBe('c');
    expect(transfers[0].amount).toBe(7);
    expect(transfers[1].fromPlayerId).toBe('c');
    expect(transfers[1].amount).toBe(7);
  });

  it('produces zero transfers when everyone ties', () => {
    const results = calculateRoundResults(
      ['a', 'b', 'c'],
      { a: [4, 4], b: [4, 4], c: [4, 4] },
      30,
      [70, 30, 0]
    );

    expect(results.every((r) => r.net === 0)).toBe(true);
    expect(calculateMinimumTransfers(results)).toHaveLength(0);
  });

  it('computes lifetime stats and head-to-head records', () => {
    const round: CompletedRound = {
      id: 'r1',
      courseName: 'Pebble',
      startedAt: '2026-01-01T00:00:00Z',
      completedAt: '2026-01-01T04:00:00Z',
      holesCount: 2,
      trackPar: false,
      pars: [4, 4],
      playerIds: ['a', 'b'],
      buyIn: 25,
      weights: [100, 0],
      scores: { a: [4, 4], b: [5, 5] },
      currentHole: 1,
      totalPot: 50,
      results: calculateRoundResults(['a', 'b'], { a: [4, 4], b: [5, 5] }, 25, [100, 0]),
      transfers: [
        { id: 't1', fromPlayerId: 'b', toPlayerId: 'a', amount: 25, settled: false },
      ],
      playerSnapshots: {
        a: { name: 'Alice', emoji: '⛳', color: '#14452F' },
        b: { name: 'Bob', emoji: '🏌️', color: '#B88928' },
      },
    };

    const statsA = calculatePlayerStats('a', [round]);
    expect(statsA.wins).toBe(1);
    expect(statsA.lifetimeNet).toBe(25);
    expect(statsA.unpaidOwedToPlayer).toBe(25);

    const h2hA = calculateHeadToHead('a', [round]);
    expect(h2hA[0]).toMatchObject({
      opponentId: 'b',
      roundsTogether: 1,
      wins: 1,
      losses: 0,
      avgStrokeDiff: -2,
    });
  });
});
