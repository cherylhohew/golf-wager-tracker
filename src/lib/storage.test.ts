import { describe, expect, it } from 'vitest';
import {
  encodeTransferCode,
  mergeAppData,
  migrateAppData,
  parseImportedBackup,
} from './storage';
import type { AppData } from '../types/golf';

describe('storage migration & transfer', () => {
  it('migrates legacy v1 data without losing players or history', () => {
    const legacyPayload = {
      version: 1,
      currency: '$',
      players: [
        { id: 'p1', name: 'Cheryl', emoji: '⛳', color: '#14452F', createdAt: '2026-01-01T00:00:00Z' },
      ],
      activeRound: null,
      history: [
        {
          id: 'r1',
          courseName: 'Sunday 9',
          startedAt: '2026-01-01T00:00:00Z',
          completedAt: '2026-01-01T02:00:00Z',
          holesCount: 9,
          trackPar: false,
          pars: [4, 4, 4, 4, 4, 4, 4, 4, 4],
          playerIds: ['p1'],
          buyIn: 20,
          weights: [100],
          scores: { p1: [4, 4, 4, 4, 4, 4, 4, 4, 4] },
          currentHole: 8,
          totalPot: 20,
          results: [],
          transfers: [],
          playerSnapshots: { p1: { name: 'Cheryl', emoji: '⛳', color: '#14452F' } },
        },
      ],
    };

    const migrated = migrateAppData(legacyPayload);
    expect(migrated.players).toHaveLength(1);
    expect(migrated.players[0].name).toBe('Cheryl');
    expect(migrated.history).toHaveLength(1);
    expect(migrated.history[0].holeNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('round-trips compact TMCC1 transfer codes including emojis', () => {
    const sample: AppData = {
      version: 1,
      currency: 'S$',
      players: [
        { id: 'p1', name: 'Alex', emoji: '🦅', color: '#11346E', createdAt: '2026-01-01T00:00:00Z' },
      ],
      activeRound: null,
      history: [],
    };
    const code = encodeTransferCode(sample);
    expect(code.startsWith('TMCC1:')).toBe(true);
    const decoded = parseImportedBackup(code);
    expect(decoded).not.toBeNull();
    expect(decoded?.players[0].emoji).toBe('🦅');
    expect(decoded?.currency).toBe('S$');
  });

  it('merges incoming players and rounds without duplicates', () => {
    const existing: AppData = {
      version: 1,
      currency: 'S$',
      players: [
        { id: 'p1', name: 'Alex', emoji: '🦅', color: '#11346E', createdAt: '2026-01-01T00:00:00Z' },
      ],
      activeRound: null,
      history: [],
    };
    const incoming: AppData = {
      version: 1,
      currency: 'S$',
      players: [
        { id: 'p1', name: 'Alex', emoji: '🦅', color: '#11346E', createdAt: '2026-01-01T00:00:00Z' },
        { id: 'p2', name: 'Sam', emoji: '🍀', color: '#1E6B47', createdAt: '2026-01-02T00:00:00Z' },
      ],
      activeRound: null,
      history: [],
    };

    const merged = mergeAppData(existing, incoming);
    expect(merged.players.map((p) => p.id)).toEqual(['p1', 'p2']);
  });
});
