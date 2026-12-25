import type { AppData, PlayerProfile } from '../types/golf';

const STORAGE_KEY = 'golf_wager_tracker_v1';

export const DEFAULT_APP_DATA: AppData = {
  version: 1,
  currency: '$',
  players: [],
  activeRound: null,
  history: [],
};

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_DATA };
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_APP_DATA };
    return {
      version: 1,
      currency: typeof parsed.currency === 'string' && parsed.currency.trim() ? parsed.currency : '$',
      players: Array.isArray(parsed.players) ? parsed.players : [],
      activeRound: parsed.activeRound ?? null,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return { ...DEFAULT_APP_DATA };
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function exportAppDataJson(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `fairway-pot-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedBackup(text: string): AppData | null {
  try {
    const parsed = JSON.parse(text) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.players) || !Array.isArray(parsed.history)) {
      return null;
    }
    return {
      version: 1,
      currency: typeof parsed.currency === 'string' && parsed.currency.trim() ? parsed.currency : '$',
      players: parsed.players,
      activeRound: parsed.activeRound ?? null,
      history: parsed.history,
    };
  } catch {
    return null;
  }
}

export function createSampleCrew(): PlayerProfile[] {
  const now = new Date().toISOString();
  return [
    { id: generateId('pl'), name: 'Alex', emoji: '🦅', color: '#14452F', createdAt: now },
    { id: generateId('pl'), name: 'Jordan', emoji: '⛳', color: '#B88928', createdAt: now },
    { id: generateId('pl'), name: 'Sam', emoji: '🍀', color: '#1E3A5F', createdAt: now },
    { id: generateId('pl'), name: 'Taylor', emoji: '🔥', color: '#B44C34', createdAt: now },
  ];
}
