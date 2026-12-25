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

export interface ActiveRound {
  id: string;
  courseName: string;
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
  { id: 'augusta', hex: '#14452F', label: 'Augusta' },
  { id: 'gold', hex: '#B88928', label: 'Club Gold' },
  { id: 'navy', hex: '#1E3A5F', label: 'Blazer Navy' },
  { id: 'terracotta', hex: '#B44C34', label: 'Bunker Clay' },
  { id: 'pine', hex: '#2D6A4F', label: 'Fairway' },
  { id: 'burgundy', hex: '#7A283B', label: 'Clubhouse Red' },
  { id: 'slate', hex: '#4A5D6E', label: 'Links Slate' },
  { id: 'espresso', hex: '#5C4033', label: 'Leather' },
] as const;

export const AVATAR_EMOJIS = [
  '⛳', '🏌️', '🏆', '🦅', '🐦', '🍀', '🔥', '⚡',
  '🦁', '🐻', '🦊', '🦈', '🎯', '👑', '🕶️', '🥃',
] as const;
