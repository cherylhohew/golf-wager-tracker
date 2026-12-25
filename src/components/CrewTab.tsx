import React, { useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Download,
  Pencil,
  Plus,
  Share,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  AVATAR_EMOJIS,
  type AppData,
  type PlayerProfile,
} from '../types/golf';
import {
  createSampleCrew,
  encodeTransferCode,
  exportAppDataJson,
  generateId,
  mergeAppData,
  parseImportedBackup,
} from '../lib/storage';
import { PlayerAvatar } from './PlayerAvatar';

interface CrewTabProps {
  data: AppData;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onToast: (msg: string) => void;
}

const CURRENCIES = ['S$', '$', '£', '€', 'A$', '¥'];

export const CrewTab: React.FC<CrewTabProps> = ({
  data,
  onUpdateData,
  onToast,
}) => {
  const [editingPlayer, setEditingPlayer] = useState<PlayerProfile | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string>(AVATAR_EMOJIS[0]);
  const [color, setColor] = useState<string>(AVATAR_COLORS[0].hex);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

  const openCreateModal = () => {
    setEditingPlayer(null);
    setName('');
    setEmoji(AVATAR_EMOJIS[data.players.length % AVATAR_EMOJIS.length]);
    setColor(AVATAR_COLORS[data.players.length % AVATAR_COLORS.length].hex);
    setShowEditor(true);
  };

  const openEditModal = (player: PlayerProfile) => {
    setEditingPlayer(player);
    setName(player.name);
    setEmoji(player.emoji);
    setColor(player.color);
    setShowEditor(true);
  };

  const handleSavePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    if (editingPlayer) {
      onUpdateData((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === editingPlayer.id ? { ...p, name: trimmed, emoji, color } : p
        ),
      }));
      onToast(`Updated ${trimmed}`);
    } else {
      const newPlayer: PlayerProfile = {
        id: generateId('pl'),
        name: trimmed,
        emoji,
        color,
        createdAt: new Date().toISOString(),
      };
      onUpdateData((prev) => ({
        ...prev,
        players: [...prev.players, newPlayer],
      }));
      onToast(`Added ${trimmed} to your crew`);
    }
    setShowEditor(false);
  };

  const handleDeletePlayer = (player: PlayerProfile) => {
    const inActiveRound = data.activeRound?.playerIds.includes(player.id);
    if (inActiveRound) {
      onToast('Finish or discard the active round before removing this player');
      return;
    }
    if (!window.confirm(`Remove ${player.name} from your crew? Past round history will be kept.`)) {
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== player.id),
    }));
    onToast(`Removed ${player.name}`);
  };

  const handleLoadSampleCrew = () => {
    const sample = createSampleCrew();
    onUpdateData((prev) => ({
      ...prev,
      players: [...prev.players, ...sample],
    }));
    onToast('Loaded 4 sample golfers');
  };

  const handleCopyTransferCode = async () => {
    const code = encodeTransferCode(data);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      onToast('Transfer code copied — paste on any device or update');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      window.prompt('Copy your TMCC Wagers transfer code:', code);
    }
  };

  const handleApplyPasteTransfer = (mode: 'merge' | 'replace') => {
    const parsed = parseImportedBackup(pasteInput);
    if (!parsed) {
      onToast('Invalid transfer code or JSON');
      return;
    }
    onUpdateData((prev) =>
      mode === 'merge' ? mergeAppData(prev, parsed) : parsed
    );
    setShowPasteModal(false);
    setPasteInput('');
    onToast(
      mode === 'merge'
        ? `Merged ${parsed.players.length} golfers & ${parsed.history.length} rounds`
        : 'Device data replaced from transfer'
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedBackup(text);
      if (!parsed) {
        onToast('Invalid backup file');
        return;
      }
      const shouldMerge = window.confirm(
        `Found ${parsed.players.length} players and ${parsed.history.length} past rounds.\n\nClick OK to MERGE with your current data (recommended), or Cancel to skip.`
      );
      if (!shouldMerge) return;
      onUpdateData((prev) => mergeAppData(prev, parsed));
      onToast('Backup merged onto this device');
    } catch {
      onToast('Could not read backup file');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <p className="section-kicker">Saved Roster</p>
            <h2 className="section-title">Your Golf Crew</h2>
          </div>
          <button
            id="crew-add-player-btn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openCreateModal}
          >
            <Plus size={16} />
            Add Player
          </button>
        </div>

        {data.players.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '14px 4px 6px' }}>
            <p className="muted" style={{ marginTop: 0 }}>
              Save your regular playing partners here once—their profiles stay remembered on this device across app updates.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openCreateModal}
              >
                <Plus size={16} />
                Create First Profile
              </button>
              <button
                id="crew-sample-btn"
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLoadSampleCrew}
              >
                <Sparkles size={15} />
                Load Sample Crew
              </button>
            </div>
          </div>
        ) : (
          <div>
            {data.players.map((player) => (
              <div key={player.id} className="row-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <PlayerAvatar
                    emoji={player.emoji}
                    color={player.color}
                    name={player.name}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                      {player.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      Saved on device
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Edit ${player.name}`}
                    onClick={() => openEditModal(player)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    aria-label={`Delete ${player.name}`}
                    onClick={() => handleDeletePlayer(player)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <p className="section-kicker">Update-Proof Storage</p>
            <h2 className="section-title">Sync, Backup &amp; Currency</h2>
          </div>
          <span className="badge badge-green">
            <ShieldCheck size={13} />
            Auto-Migrated
          </span>
        </div>

        <div className="field" style={{ marginBottom: 16 }}>
          <span className="field-label">Wager Currency</span>
          <div className="pill-group">
            {CURRENCIES.map((sym) => (
              <button
                key={sym}
                type="button"
                className={`pill ${data.currency === sym ? 'selected' : ''}`}
                onClick={() => {
                  onUpdateData((prev) => ({ ...prev, currency: sym }));
                  onToast(`Currency set to ${sym}`);
                }}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>
          Players and wager history are mirrored in both <strong>localStorage</strong> and <strong>IndexedDB</strong> and auto-migrate whenever you update the app. Use a <strong>Transfer Code</strong> to move data between phones or browsers.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          <button
            id="transfer-copy-btn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleCopyTransferCode}
          >
            {copiedCode ? <Check size={15} /> : <ClipboardCopy size={15} />}
            {copiedCode ? 'Code Copied' : 'Copy Transfer Code'}
          </button>
          <button
            id="transfer-paste-btn"
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowPasteModal(true)}
          >
            <ClipboardPaste size={15} />
            Paste Transfer Code
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            id="backup-export-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              exportAppDataJson(data);
              onToast('Backup JSON downloaded');
            }}
          >
            <Download size={15} />
            Export JSON
          </button>
          <button
            id="backup-import-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            Merge JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </section>

      {showPasteModal && (
        <div className="modal-backdrop" onClick={() => setShowPasteModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="section-title">Paste Transfer Code</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close"
                onClick={() => setShowPasteModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ marginTop: 0, marginBottom: 10 }}>
              Paste a <code>TMCC1:...</code> transfer code (or raw backup JSON) from another device or preview.
            </p>
            <textarea
              id="transfer-paste-textarea"
              className="input"
              rows={4}
              placeholder="TMCC1:eyJ2ZXJzaW9uIjoxLC4uLn0="
              value={pasteInput}
              onChange={(e) => setPasteInput(e.target.value)}
              style={{ resize: 'vertical', marginBottom: 12, fontFamily: 'monospace', fontSize: '0.8rem' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!pasteInput.trim()}
                onClick={() => handleApplyPasteTransfer('merge')}
              >
                Merge (Keep Existing)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={!pasteInput.trim()}
                onClick={() => handleApplyPasteTransfer('replace')}
              >
                Replace All
              </button>
            </div>
          </div>
        </div>
      )}

      {!isStandalone && (
        <section className="card card-warm">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div className="brand-emblem" style={{ width: 38, height: 38 }}>
              <Share size={18} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '0.96rem', fontWeight: 700 }}>
                Add to iPhone Home Screen
              </h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                In Safari, tap the <strong>Share</strong> button, then choose{' '}
                <strong>Add to Home Screen</strong>. It launches full-screen offline on the course and keeps your local storage protected.
              </p>
            </div>
          </div>
        </section>
      )}

      {showEditor && (
        <div className="modal-backdrop" onClick={() => setShowEditor(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="section-title">
                {editingPlayer ? 'Edit Golfer' : 'New Golfer Profile'}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close"
                onClick={() => setShowEditor(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSavePlayer} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <PlayerAvatar emoji={emoji} color={color} size="lg" />
                <div className="field" style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="player-name-input">
                    Player Name
                  </label>
                  <input
                    id="player-name-input"
                    className="input"
                    type="text"
                    placeholder="e.g. Alex"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                    maxLength={24}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <span className="field-label">Badge Icon</span>
                <div className="emoji-grid">
                  {AVATAR_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      className={`emoji-choice ${emoji === em ? 'selected' : ''}`}
                      onClick={() => setEmoji(em)}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Badge Color</span>
                <div className="color-grid">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`color-swatch ${color === c.hex ? 'selected' : ''}`}
                      style={{ backgroundColor: c.hex }}
                      aria-label={c.label}
                      onClick={() => setColor(c.hex)}
                    />
                  ))}
                </div>
              </div>

              <button
                id="save-player-submit"
                type="submit"
                className="btn btn-primary btn-full"
                disabled={!name.trim()}
              >
                {editingPlayer ? 'Save Changes' : 'Add to Crew'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
