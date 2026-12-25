export interface PlayerProfile {
  id: string;
  name: string;
  emoji: string;
  color: string;
  createdAt: string;
}

export interface PlayerSnapshot {
  name: string;
  emoji: string;
  color: string;
}

export interface Transfer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  amount: number;
  settled: boolean;
  settledAt?: string;
}

export interface RoundPlayerResult {
  playerId: string;
  totalStrokes: number;
  holesCompleted: number;
  rank: number;
  tied: boolean;
  strokesBehindLeader: number;
  relativeToPar: number | null;
  weightPct: number;
  payout: number;
  net: number;
}

import type { CoursePresetId, TeeBox } from '../data/gardenCourse';

export interface ActiveRound {
  id: string;
  courseId?: CoursePresetId;
  courseName: string;
  teeBox?: TeeBox;
  holeNumbers?: number[];
  startedAt: string;
  holesCount: number;
  trackPar: boolean;
  pars: number[];
  playerIds: string[];
  buyIn: number;
  weights: number[];
  scores: Record<string, (number | null)[]>;
  currentHole: number;
}

export interface CompletedRound extends ActiveRound {
  completedAt: string;
  totalPot: number;
  results: RoundPlayerResult[];
  transfers: Transfer[];
  playerSnapshots: Record<string, PlayerSnapshot>;
}

export interface AppData {
  version: 1;
  currency: string;
  players: PlayerProfile[];
  activeRound: ActiveRound | null;
  history: CompletedRound[];
}

export const AVATAR_COLORS = [
  { id: 'tmcc-navy', hex: '#11346E', label: 'TMCC Navy' },
  { id: 'tmcc-gold', hex: '#C69941', label: 'Heritage Gold' },
  { id: 'tmcc-royal', hex: '#23529F', label: 'Royal Blue' },
  { id: 'tmcc-sky', hex: '#198FCD', label: 'Blue Tee' },
  { id: 'tmcc-crimson', hex: '#B8252E', label: 'Red Tee' },
  { id: 'garden-green', hex: '#1E6B47', label: 'Garden Fairway' },
  { id: 'slate', hex: '#44556B', label: 'Club Slate' },
  { id: 'charcoal', hex: '#222831', label: 'Black Tee' },
] as const;

export const AVATAR_EMOJIS = [
  '⛳', '🏌️', '🏆', '🦅', '🐦', '🍀', '🔥', '⚡',
  '🦁', '🐻', '🦊', '🦈', '🎯', '👑', '🕶️', '🥃',
] as const;
