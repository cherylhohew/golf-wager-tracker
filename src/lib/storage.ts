import type { AppData, CompletedRound, PlayerProfile } from '../types/golf';

export const STORAGE_KEY = 'golf_wager_tracker_v1';
export const CURRENT_SCHEMA_VERSION = 2;

const IDB_NAME = 'tmcc_wagers_db';
const IDB_STORE = 'state';
const IDB_RECORD_KEY = 'app_data';

export const DEFAULT_APP_DATA: AppData = {
  version: 1,
  currency: 'S$',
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

/**
 * Safely migrates any older or partial AppData payload to the latest shape
 * without ever dropping players, active rounds, or wager history.
 */
export function migrateAppData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APP_DATA };
  }
  const obj = raw as Partial<AppData>;

  const players: PlayerProfile[] = Array.isArray(obj.players)
    ? obj.players
        .filter((p): p is PlayerProfile => Boolean(p && typeof p === 'object' && typeof p.id === 'string'))
        .map((p) => ({
          id: p.id,
          name: typeof p.name === 'string' && p.name.trim() ? p.name : 'Player',
          emoji: typeof p.emoji === 'string' && p.emoji ? p.emoji : '⛳',
          color: typeof p.color === 'string' && p.color ? p.color : '#11346E',
          createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
        }))
    : [];

  const history: CompletedRound[] = Array.isArray(obj.history)
    ? obj.history
        .filter((r): r is CompletedRound => Boolean(r && typeof r === 'object' && typeof r.id === 'string'))
        .map((r) => ({
          ...r,
          holeNumbers:
            Array.isArray(r.holeNumbers) && r.holeNumbers.length === r.holesCount
              ? r.holeNumbers
              : Array.from({ length: r.holesCount || 18 }, (_, i) => i + 1),
          pars:
            Array.isArray(r.pars) && r.pars.length === r.holesCount
              ? r.pars
              : Array.from({ length: r.holesCount || 18 }, () => 4),
          transfers: Array.isArray(r.transfers) ? r.transfers : [],
          results: Array.isArray(r.results) ? r.results : [],
          playerSnapshots: r.playerSnapshots && typeof r.playerSnapshots === 'object' ? r.playerSnapshots : {},
        }))
    : [];

  const activeRound =
    obj.activeRound && typeof obj.activeRound === 'object' && typeof obj.activeRound.id === 'string'
      ? {
          ...obj.activeRound,
          holeNumbers:
            Array.isArray(obj.activeRound.holeNumbers) &&
            obj.activeRound.holeNumbers.length === obj.activeRound.holesCount
              ? obj.activeRound.holeNumbers
              : Array.from({ length: obj.activeRound.holesCount || 18 }, (_, i) => i + 1),
        }
      : null;

  return {
    version: 1,
    currency:
      typeof obj.currency === 'string' && obj.currency.trim()
        ? obj.currency
        : 'S$',
    players,
    activeRound,
    history,
  };
}

/**
 * Merges incoming players and history into existing device data without
 * duplicating records or wiping existing history.
 */
export function mergeAppData(existing: AppData, incoming: AppData): AppData {
  const playerMap = new Map<string, PlayerProfile>();
  for (const p of existing.players) playerMap.set(p.id, p);
  for (const p of incoming.players) {
    if (!playerMap.has(p.id)) {
      playerMap.set(p.id, p);
    }
  }

  const historyMap = new Map<string, CompletedRound>();
  for (const r of existing.history) historyMap.set(r.id, r);
  for (const r of incoming.history) {
    if (!historyMap.has(r.id)) {
      historyMap.set(r.id, r);
    }
  }

  const mergedHistory = Array.from(historyMap.values()).sort(
    (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );

  return {
    version: 1,
    currency: existing.currency || incoming.currency || 'S$',
    players: Array.from(playerMap.values()),
    activeRound: existing.activeRound ?? incoming.activeRound,
    history: mergedHistory,
  };
}

// --- IndexedDB Mirror (resilient backup on iOS PWA) ---
function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveToIdb(data: AppData): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadFromIdb(): Promise<AppData | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(req.result ? migrateAppData(req.result) : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_DATA };
    return migrateAppData(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_DATA };
  }
}

export function saveAppData(data: AppData): boolean {
  let ok = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    ok = true;
  } catch {
    ok = false;
  }
  // Always mirror asynchronously to IndexedDB for extra iOS durability
  void saveToIdb(data);
  return ok;
}

// --- JSON Export / Import & Copy-Paste Transfer Code ---
export function exportAppDataJson(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `tmcc-wager-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedBackup(text: string): AppData | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Support both raw JSON and TMCC1:<base64> transfer codes
  let jsonText = trimmed;
  if (trimmed.startsWith('TMCC1:')) {
    try {
      const b64 = trimmed.slice('TMCC1:'.length).trim();
      const binary = atob(b64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      jsonText = new TextDecoder().decode(bytes);
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonText) as Partial<AppData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.players) ||
      !Array.isArray(parsed.history)
    ) {
      return null;
    }
    return migrateAppData(parsed);
  } catch {
    return null;
  }
}

export function encodeTransferCode(data: AppData): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `TMCC1:${btoa(binary)}`;
}

export function createSampleCrew(): PlayerProfile[] {
  const now = new Date().toISOString();
  return [
    { id: generateId('pl'), name: 'Alex', emoji: '🦅', color: '#11346E', createdAt: now },
    { id: generateId('pl'), name: 'Jordan', emoji: '⛳', color: '#C69941', createdAt: now },
    { id: generateId('pl'), name: 'Sam', emoji: '🍀', color: '#1E6B47', createdAt: now },
    { id: generateId('pl'), name: 'Taylor', emoji: '🔥', color: '#B8252E', createdAt: now },
  ];
}
