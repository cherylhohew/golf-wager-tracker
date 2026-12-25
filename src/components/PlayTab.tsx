import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flag,
  Info,
  LayoutGrid,
  ListOrdered,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  AVATAR_EMOJIS,
  type ActiveRound,
  type AppData,
  type CompletedRound,
  type PlayerProfile,
} from '../types/golf';
import {
  TEE_BOX_META,
  TMCC_ASSETS,
  getCourseHoleByNumber,
  getCourseHolesForPreset,
  getCourseKeyFromPreset,
  type CoursePresetId,
  type TeeBox,
  type TmccCourseKey,
} from '../data/gardenCourse';
import {
  calculateMinimumTransfers,
  calculateRoundResults,
  finalizeRound,
  formatMoney,
  formatStrokeDiff,
  getDefaultWeights,
  getWeightsSum,
  roundCents,
} from '../lib/payoutEngine';
import { createSampleCrew, generateId } from '../lib/storage';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayTabProps {
  data: AppData;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onRoundFinished: (round: CompletedRound) => void;
  onToast: (msg: string) => void;
}

const BUY_IN_PRESETS = [5, 10, 20, 50];

type CourseFamily = TmccCourseKey | 'custom';
type LoopOption = '18' | 'front9' | 'back9';

function buildPresetId(family: CourseFamily, loop: LoopOption): CoursePresetId {
  if (family === 'custom') return 'custom';
  return `tmcc-${family}-${loop}` as CoursePresetId;
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export const PlayTab: React.FC<PlayTabProps> = ({
  data,
  onUpdateData,
  onRoundFinished,
  onToast,
}) => {
  // Setup state (defaults to TMCC Garden Course 18 holes)
  const [courseFamily, setCourseFamily] = useState<CourseFamily>('garden');
  const [loopOption, setLoopOption] = useState<LoopOption>('18');
  const [teeBox, setTeeBox] = useState<TeeBox>('blue');
  const [courseName, setCourseName] = useState('');
  const [holesMode, setHolesMode] = useState<'9' | '18' | 'custom'>('18');
  const [customHoles, setCustomHoles] = useState('12');
  const [trackPar, setTrackPar] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    data.players.slice(0, 4).map((p) => p.id)
  );
  const [buyIn, setBuyIn] = useState<string>('20');
  const [weights, setWeights] = useState<number[]>(() =>
    getDefaultWeights(Math.min(4, data.players.length))
  );

  // Quick-add player inline
  const [quickName, setQuickName] = useState('');
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Home page Course Map & Holes Explorer modal
  const [showCourseGuideModal, setShowCourseGuideModal] = useState(false);
  const [guideTab, setGuideTab] = useState<'overview' | 'holes'>('overview');
  const [guideHoleIdx, setGuideHoleIdx] = useState(0);
  const [guideHoleMedia, setGuideHoleMedia] = useState<'map' | 'photo'>('map');

  // Active round view state
  const [viewMode, setViewMode] = useState<'hole' | 'scorecard'>('hole');
  const [mediaMode, setMediaMode] = useState<'photo' | 'map' | 'overview'>('photo');
  const [showTip, setShowTip] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);

  const playerMap = useMemo(
    () => new Map(data.players.map((p) => [p.id, p])),
    [data.players]
  );

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => playerMap.has(id)),
    [selectedIds, playerMap]
  );

  const coursePreset = buildPresetId(courseFamily, loopOption);
  const isTmccPreset = courseFamily !== 'custom';
  const selectedTmccMeta =
    courseFamily === 'tampines' ? TMCC_ASSETS.tampines : TMCC_ASSETS.garden;
  const presetHoles = useMemo(
    () => getCourseHolesForPreset(coursePreset),
    [coursePreset]
  );

  const syncWeightsForCount = (count: number) => {
    setWeights(getDefaultWeights(count));
  };

  const togglePlayerSelection = (id: string) => {
    const next = validSelectedIds.includes(id)
      ? validSelectedIds.filter((x) => x !== id)
      : [...validSelectedIds, id];
    setSelectedIds(next);
    syncWeightsForCount(next.length);
  };

  const handleQuickAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) return;
    const newPlayer: PlayerProfile = {
      id: generateId('pl'),
      name: trimmed,
      emoji: AVATAR_EMOJIS[data.players.length % AVATAR_EMOJIS.length],
      color: AVATAR_COLORS[data.players.length % AVATAR_COLORS.length].hex,
      createdAt: new Date().toISOString(),
    };
    const nextIds = [...validSelectedIds, newPlayer.id];
    onUpdateData((prev) => ({
      ...prev,
      players: [...prev.players, newPlayer],
    }));
    setSelectedIds(nextIds);
    syncWeightsForCount(nextIds.length);
    setQuickName('');
    setShowQuickAdd(false);
    onToast(`Added ${trimmed}`);
  };

  const handleLoadSample = () => {
    const sample = createSampleCrew();
    const nextIds = [...validSelectedIds, ...sample.map((p) => p.id)];
    onUpdateData((prev) => ({
      ...prev,
      players: [...prev.players, ...sample],
    }));
    setSelectedIds(nextIds);
    syncWeightsForCount(nextIds.length);
    onToast('Loaded 4 sample golfers');
  };

  const parsedHoles = isTmccPreset
    ? presetHoles.length
    : holesMode === '9'
    ? 9
    : holesMode === '18'
    ? 18
    : Math.max(1, Math.min(36, parseInt(customHoles, 10) || 9));

  const parsedBuyIn = Math.max(0, parseFloat(buyIn) || 0);
  const weightsSum = getWeightsSum(weights);
  const totalPot = roundCents(parsedBuyIn * validSelectedIds.length);
  const canStart =
    validSelectedIds.length >= 2 &&
    Math.abs(weightsSum - 100) < 0.01 &&
    parsedHoles >= 1;

  const handleStartRound = () => {
    if (!canStart) return;

    const loopSuffix =
      loopOption === 'front9'
        ? ' (Front 9)'
        : loopOption === 'back9'
        ? ' (Back 9)'
        : '';

    const resolvedCourseName = isTmccPreset
      ? `${selectedTmccMeta.name}${loopSuffix}`
      : courseName.trim();

    const pars = isTmccPreset
      ? presetHoles.map((h) => h.par)
      : Array.from({ length: parsedHoles }, () => 4);

    const holeNumbers = isTmccPreset
      ? presetHoles.map((h) => h.hole)
      : Array.from({ length: parsedHoles }, (_, i) => i + 1);

    // Pre-set every hole's default score to Par
    const scores: Record<string, (number | null)[]> = {};
    for (const id of validSelectedIds) {
      scores[id] = [...pars];
    }

    const newRound: ActiveRound = {
      id: generateId('rd'),
      courseId: coursePreset,
      courseName: resolvedCourseName,
      teeBox: isTmccPreset ? teeBox : undefined,
      holeNumbers,
      startedAt: new Date().toISOString(),
      holesCount: parsedHoles,
      trackPar: isTmccPreset ? true : trackPar,
      pars,
      playerIds: validSelectedIds,
      buyIn: parsedBuyIn,
      weights: weights.slice(0, validSelectedIds.length),
      scores,
      currentHole: 0,
    };
    onUpdateData((prev) => ({ ...prev, activeRound: newRound }));
    setViewMode('hole');
    setMediaMode('photo');
    setShowTip(false);
    onToast(
      isTmccPreset
        ? `${selectedTmccMeta.shortName} started — holes preset to Par!`
        : 'Round started — holes preset to Par!'
    );
  };

  // --- ACTIVE ROUND HANDLERS ---
  const round = data.activeRound;

  const liveResults = useMemo(() => {
    if (!round) return [];
    return calculateRoundResults(
      round.playerIds,
      round.scores,
      round.buyIn,
      round.weights,
      round.trackPar,
      round.pars
    );
  }, [round]);

  const liveTransfers = useMemo(
    () => calculateMinimumTransfers(liveResults),
    [liveResults]
  );

  const updateScore = (playerId: string, holeIndex: number, delta: number) => {
    if (!round) return;
    onUpdateData((prev) => {
      if (!prev.activeRound) return prev;
      const curArr = [...(prev.activeRound.scores[playerId] ?? [])];
      const existing = curArr[holeIndex];
      const defaultStart = prev.activeRound.pars[holeIndex] ?? 4;
      let nextVal: number;
      if (existing === null || existing === undefined) {
        nextVal = delta < 0 ? Math.max(1, defaultStart - 1) : defaultStart;
      } else {
        nextVal = Math.max(1, Math.min(20, existing + delta));
      }
      curArr[holeIndex] = nextVal;
      return {
        ...prev,
        activeRound: {
          ...prev.activeRound,
          scores: {
            ...prev.activeRound.scores,
            [playerId]: curArr,
          },
        },
      };
    });
  };

  const setParForHole = (holeIndex: number, nextPar: number) => {
    if (!round) return;
    const clamped = Math.max(3, Math.min(6, nextPar));
    onUpdateData((prev) => {
      if (!prev.activeRound) return prev;
      const nextPars = [...prev.activeRound.pars];
      nextPars[holeIndex] = clamped;
      return {
        ...prev,
        activeRound: { ...prev.activeRound, pars: nextPars },
      };
    });
  };

  const setCurrentHole = (holeIndex: number) => {
    if (!round) return;
    const clamped = Math.max(0, Math.min(round.holesCount - 1, holeIndex));
    setShowTip(false);
    onUpdateData((prev) =>
      prev.activeRound
        ? { ...prev, activeRound: { ...prev.activeRound, currentHole: clamped } }
        : prev
    );
  };

  const handleConfirmFinish = () => {
    if (!round) return;
    const completed = finalizeRound(round, data.players);
    onUpdateData((prev) => ({
      ...prev,
      activeRound: null,
      history: [completed, ...prev.history],
    }));
    setShowFinishModal(false);
    onRoundFinished(completed);
  };

  const handleDiscardRound = () => {
    if (!window.confirm('Discard this active round? Scores will not be saved to history.')) {
      return;
    }
    onUpdateData((prev) => ({ ...prev, activeRound: null }));
    onToast('Round discarded');
  };

  // --- RENDER NEW ROUND SETUP ---
  if (!round) {
    const presetParTotal = presetHoles.reduce((s, h) => s + h.par, 0);
    const presetDistTotal = presetHoles.reduce(
      (s, h) => s + h.distances[teeBox],
      0
    );

    return (
      <>
        {/* TMCC Hero Banner */}
        <section
          className="card card-hero card-hero-photo"
          style={{
            backgroundImage: `linear-gradient(155deg, rgba(17, 52, 110, 0.86) 0%, rgba(11, 36, 80, 0.9) 100%), url('${selectedTmccMeta.heroBannerUrl}')`,
          }}
        >
          <div className="hero-content">
            <p className="section-kicker" style={{ color: '#e8c97e' }}>
              Tanah Merah Country Club
            </p>
            <h2 className="section-title" style={{ fontSize: '1.45rem', marginBottom: 6 }}>
              {isTmccPreset ? `${selectedTmccMeta.shortName} Wagers` : 'Friendly Golf Wagers'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.88)' }}>
              {isTmccPreset
                ? `Par ${selectedTmccMeta.par} ${selectedTmccMeta.designer} layout with hole photos, stroke-saver maps, and weighted payouts.`
                : 'Track hole-by-hole scores, stroke differences, and weighted payouts offline on any course.'}
            </p>
          </div>
        </section>

        {/* Step 1: Course Selection */}
        <section className="card">
          <div className="card-header">
            <div>
              <p className="section-kicker">Step 1</p>
              <h3 className="section-title">Select Course</h3>
            </div>
            {isTmccPreset && (
              <button
                id="setup-course-map-btn"
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setGuideTab('overview');
                  setGuideHoleIdx(0);
                  setShowCourseGuideModal(true);
                }}
              >
                <MapIcon size={15} />
                Map &amp; Holes
              </button>
            )}
          </div>

          <div className="course-family-grid">
            {(
              [
                { id: 'garden', label: 'Garden', sub: 'Par 71' },
                { id: 'tampines', label: 'Tampines', sub: 'Par 72' },
                { id: 'custom', label: 'Custom', sub: 'Any holes' },
              ] as const
            ).map((fam) => (
              <button
                key={fam.id}
                id={`course-family-${fam.id}`}
                type="button"
                className={`course-preset-btn ${
                  courseFamily === fam.id ? 'selected' : ''
                }`}
                onClick={() => setCourseFamily(fam.id)}
              >
                <span className="course-preset-title">{fam.label}</span>
                <span className="course-preset-sub">{fam.sub}</span>
              </button>
            ))}
          </div>

          {isTmccPreset ? (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <span className="field-label">Round Loop</span>
                <div className="pill-group">
                  {(
                    [
                      { id: '18', label: 'Full 18' },
                      { id: 'front9', label: 'Front 9 (1–9)' },
                      { id: 'back9', label: 'Back 9 (10–18)' },
                    ] as const
                  ).map((lp) => (
                    <button
                      key={lp.id}
                      id={`loop-${lp.id}`}
                      type="button"
                      className={`pill ${loopOption === lp.id ? 'selected' : ''}`}
                      onClick={() => setLoopOption(lp.id)}
                    >
                      {lp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">
                  <span>Tee Box</span>
                  <span className="tabular" style={{ color: 'var(--navy-primary)', fontWeight: 700 }}>
                    Par {presetParTotal} • {presetDistTotal.toLocaleString()}m
                  </span>
                </span>
                <div className="tee-grid">
                  {(['black', 'blue', 'white', 'red'] as TeeBox[]).map((t) => {
                    const meta = TEE_BOX_META[t];
                    const dist = presetHoles.reduce(
                      (sum, h) => sum + h.distances[t],
                      0
                    );
                    return (
                      <button
                        key={t}
                        type="button"
                        className={`tee-btn ${teeBox === t ? 'selected' : ''}`}
                        onClick={() => setTeeBox(t)}
                      >
                        <span
                          className="tee-dot"
                          style={{
                            backgroundColor: meta.color,
                            border: meta.border ? `1.5px solid ${meta.border}` : undefined,
                          }}
                        />
                        <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                          {meta.label}
                        </span>
                        <span className="tabular" style={{ fontSize: '0.72rem', opacity: 0.78 }}>
                          {dist.toLocaleString()}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label className="field-label" htmlFor="course-name-input">
                  Course Name <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>(Optional)</span>
                </label>
                <input
                  id="course-name-input"
                  className="input"
                  type="text"
                  placeholder="e.g. Tampines Course, Sunday 9..."
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  maxLength={40}
                />
              </div>

              <div className="field">
                <span className="field-label">Number of Holes</span>
                <div className="pill-group">
                  {(['9', '18', 'custom'] as const).map((mode) => (
                    <button
                      key={mode}
                      id={`holes-mode-${mode}`}
                      type="button"
                      className={`pill ${holesMode === mode ? 'selected' : ''}`}
                      onClick={() => setHolesMode(mode)}
                    >
                      {mode === 'custom' ? 'Custom' : `${mode} Holes`}
                    </button>
                  ))}
                </div>
                {holesMode === 'custom' && (
                  <input
                    id="custom-holes-input"
                    className="input tabular"
                    type="number"
                    min={1}
                    max={36}
                    value={customHoles}
                    onChange={(e) => setCustomHoles(e.target.value)}
                    style={{ marginTop: 6, maxWidth: 140 }}
                  />
                )}
              </div>

              <div className="toggle-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    Track Par per hole
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    Off by default for custom courses
                  </div>
                </div>
                <button
                  id="track-par-toggle"
                  type="button"
                  role="switch"
                  aria-checked={trackPar}
                  className={`switch ${trackPar ? 'on' : ''}`}
                  onClick={() => setTrackPar((v) => !v)}
                />
              </div>
            </div>
          )}
        </section>

        {/* Step 2: Players */}
        <section className="card">
          <div className="card-header">
            <div>
              <p className="section-kicker">Step 2</p>
              <h3 className="section-title">Select Flight ({validSelectedIds.length})</h3>
            </div>
            <button
              id="play-quick-add-toggle"
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowQuickAdd((v) => !v)}
            >
              <Plus size={15} />
              New Golfer
            </button>
          </div>

          {showQuickAdd && (
            <form
              onSubmit={handleQuickAddPlayer}
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
            >
              <input
                id="quick-player-name"
                className="input"
                type="text"
                placeholder="Golfer name..."
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                autoFocus
                maxLength={24}
              />
              <button
                id="quick-player-save"
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!quickName.trim()}
              >
                Add
              </button>
            </form>
          )}

          {data.players.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '10px 0 4px' }}>
              <p className="muted" style={{ marginTop: 0 }}>
                Add at least 2 players to start a round.
              </p>
              <button
                id="play-load-sample-btn"
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLoadSample}
              >
                <Sparkles size={15} />
                Load 4 Sample Golfers
              </button>
            </div>
          ) : (
            <div className="pill-group">
              {data.players.map((p) => {
                const isSelected = validSelectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`pill ${isSelected ? 'selected' : ''}`}
                    onClick={() => togglePlayerSelection(p.id)}
                  >
                    <span>{p.emoji}</span>
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 3: Buy-in & Weighted Payout */}
        <section className="card">
          <div className="card-header">
            <div>
              <p className="section-kicker">Step 3</p>
              <h3 className="section-title">Buy-In &amp; Payout Split</h3>
            </div>
            <span className="badge badge-gold tabular">
              Pot: {formatMoney(totalPot, data.currency)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="buy-in-input">
                Buy-In Per Player ({data.currency})
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  id="buy-in-input"
                  className="input tabular"
                  type="number"
                  min={0}
                  step="1"
                  value={buyIn}
                  onChange={(e) => setBuyIn(e.target.value)}
                  style={{ maxWidth: 110 }}
                />
                <div className="pill-group">
                  {BUY_IN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`pill ${parseFloat(buyIn) === preset ? 'selected' : ''}`}
                      onClick={() => setBuyIn(String(preset))}
                    >
                      {formatMoney(preset, data.currency)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {validSelectedIds.length >= 2 && (
              <div className="field">
                <div className="field-label">
                  <span>Placement Weights (%)</span>
                  <button
                    type="button"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.76rem',
                      color: 'var(--navy-primary)',
                      fontWeight: 700,
                    }}
                    onClick={() => syncWeightsForCount(validSelectedIds.length)}
                  >
                    <RotateCcw size={12} />
                    Reset Defaults
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))',
                    gap: 8,
                  }}
                >
                  {validSelectedIds.map((_, idx) => {
                    const pct = weights[idx] ?? 0;
                    const projected = roundCents((totalPot * pct) / 100);
                    return (
                      <div
                        key={idx}
                        style={{
                          background: 'var(--bg-surface-warm)',
                          border: '1px solid var(--border-hairline)',
                          borderRadius: 12,
                          padding: 10,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                          {ordinal(idx + 1)} Place
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            aria-label={`${ordinal(idx + 1)} place weight percentage`}
                            className="input tabular"
                            type="number"
                            min={0}
                            max={100}
                            step="5"
                            value={pct}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                              setWeights((prev) => {
                                const next = [...prev];
                                next[idx] = val;
                                return next;
                              });
                            }}
                            style={{ minHeight: 36, padding: '4px 8px' }}
                          />
                          <span style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>%</span>
                        </div>
                        <span className="tabular" style={{ fontSize: '0.76rem', color: 'var(--navy-primary)', fontWeight: 700 }}>
                          {formatMoney(projected, data.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 4,
                    fontSize: '0.8rem',
                  }}
                >
                  <span style={{ color: 'var(--ink-muted)' }}>
                    Ties automatically split combined place weights evenly.
                  </span>
                  <span
                    className={`badge tabular ${
                      Math.abs(weightsSum - 100) < 0.01 ? 'badge-green' : 'badge-danger'
                    }`}
                  >
                    Total: {weightsSum}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        <button
          id="start-round-btn"
          type="button"
          className="btn btn-primary btn-full"
          disabled={!canStart}
          onClick={handleStartRound}
        >
          <Flag size={18} />
          Tee Off — {parsedHoles} Holes ({formatMoney(totalPot, data.currency)} Pot)
        </button>

        {showCourseGuideModal && isTmccPreset && (() => {
          const allCourseHoles = getCourseHolesForPreset(
            courseFamily === 'tampines' ? 'tmcc-tampines-18' : 'tmcc-garden-18'
          );
          const inspectedHole = allCourseHoles[guideHoleIdx] ?? allCourseHoles[0];
          const holeImgUrl =
            guideHoleMedia === 'map'
              ? inspectedHole?.strokeSaverUrl
              : inspectedHole?.photoUrl;
          const activeUrl =
            guideTab === 'overview' ? selectedTmccMeta.overviewMapUrl : holeImgUrl;

          return (
            <div
              className="modal-backdrop"
              onClick={() => setShowCourseGuideModal(false)}
            >
              <div
                className="modal-sheet map-modal"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <div>
                    <p className="section-kicker" style={{ marginBottom: 2 }}>
                      {selectedTmccMeta.designer}
                    </p>
                    <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
                      {selectedTmccMeta.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label="Close course guide"
                    onClick={() => setShowCourseGuideModal(false)}
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Switch between Overview Map and Browse Holes */}
                <div className="hole-media-tabs" style={{ gridTemplateColumns: '1fr 1fr', borderRadius: 12, marginBottom: 12 }}>
                  <button
                    id="guide-tab-overview"
                    type="button"
                    className={`hole-media-tab ${guideTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setGuideTab('overview')}
                  >
                    <MapIcon size={14} />
                    Course Map
                  </button>
                  <button
                    id="guide-tab-holes"
                    type="button"
                    className={`hole-media-tab ${guideTab === 'holes' ? 'active' : ''}`}
                    onClick={() => setGuideTab('holes')}
                  >
                    <Compass size={14} />
                    Browse Holes (1–18)
                  </button>
                </div>

                {guideTab === 'overview' ? (
                  <div>
                    <a
                      href={selectedTmccMeta.overviewMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'block', textDecoration: 'none' }}
                    >
                      <img
                        src={selectedTmccMeta.overviewMapUrl}
                        alt={`${selectedTmccMeta.name} Layout Map`}
                        className="zoomed-course-img"
                      />
                    </a>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        Tap map to open full-res in new tab &amp; zoom
                      </span>
                      <a
                        href={selectedTmccMeta.overviewMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hole-tip-toggle"
                        style={{ color: 'var(--navy-primary)', textDecoration: 'none' }}
                      >
                        <ExternalLink size={13} />
                        Open Full Map
                      </a>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="hole-strip" style={{ marginBottom: 8 }}>
                      {allCourseHoles.map((h, idx) => (
                        <button
                          key={h.hole}
                          type="button"
                          className={`hole-pill tabular ${guideHoleIdx === idx ? 'active' : ''}`}
                          onClick={() => setGuideHoleIdx(idx)}
                        >
                          <span>{h.hole}</span>
                          <span className="hole-pill-par">P{h.par}</span>
                        </button>
                      ))}
                    </div>

                    {inspectedHole && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                          <div>
                            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.08rem', color: 'var(--navy-primary)' }}>
                              Hole {inspectedHole.hole} • Par {inspectedHole.par}
                            </div>
                            <div className="tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>
                              {TEE_BOX_META[teeBox].label} Tee: {inspectedHole.distances[teeBox]}m •{' '}
                              {inspectedHole.indexLadies !== undefined
                                ? `SI M${inspectedHole.indexMen}/L${inspectedHole.indexLadies}`
                                : `SI ${inspectedHole.indexMen}`}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${guideHoleMedia === 'map' ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.76rem' }}
                              onClick={() => setGuideHoleMedia('map')}
                            >
                              Map
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${guideHoleMedia === 'photo' ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.76rem' }}
                              onClick={() => setGuideHoleMedia('photo')}
                            >
                              Photo
                            </button>
                          </div>
                        </div>

                        {holeImgUrl && (
                          <a
                            href={holeImgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: 'block', textDecoration: 'none' }}
                          >
                            <div className="hole-media-frame" style={{ borderRadius: 12 }}>
                              <img
                                src={holeImgUrl}
                                alt={`Hole ${inspectedHole.hole}`}
                                className={`hole-media-img ${guideHoleMedia === 'photo' ? 'cover' : 'contain'}`}
                              />
                            </div>
                          </a>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                          <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            Tap image to zoom in new tab
                          </span>
                          {activeUrl && (
                            <a
                              href={activeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hole-tip-toggle"
                              style={{ color: 'var(--navy-primary)', textDecoration: 'none' }}
                            >
                              <ExternalLink size={13} />
                              Open Full
                            </a>
                          )}
                        </div>

                        <p className="hole-tip-text" style={{ marginTop: 8 }}>
                          {inspectedHole.description}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </>
    );
  }

  // --- RENDER ACTIVE ROUND ---
  const holeIdx = round.currentHole;
  const displayHoleNum = round.holeNumbers?.[holeIdx] ?? holeIdx + 1;
  const currentPar = round.pars[holeIdx] ?? 4;
  const activeCourseKey = getCourseKeyFromPreset(round.courseId);
  const activeCourseMeta =
    activeCourseKey === 'tampines' ? TMCC_ASSETS.tampines : TMCC_ASSETS.garden;
  const isTmccRound = activeCourseKey !== null;
  const courseHole = isTmccRound
    ? getCourseHoleByNumber(round.courseId, displayHoleNum)
    : undefined;
  const activeTee: TeeBox = round.teeBox ?? 'blue';
  const activePot = roundCents(round.buyIn * round.playerIds.length);
  const scoredHolesCount = Array.from({ length: round.holesCount }).filter((_, idx) =>
    round.playerIds.every((pid) => round.scores[pid]?.[idx] !== null)
  ).length;

  const resultByPlayer = new Map(liveResults.map((r) => [r.playerId, r]));

  const currentMediaUrl =
    mediaMode === 'overview'
      ? activeCourseMeta.overviewMapUrl
      : mediaMode === 'map'
      ? courseHole?.strokeSaverUrl
      : courseHole?.photoUrl;

  const currentMediaTitle =
    mediaMode === 'overview'
      ? `${activeCourseMeta.name} — Full 18-Hole Map`
      : mediaMode === 'map'
      ? `${activeCourseMeta.shortName} Hole ${displayHoleNum} — Stroke Saver Map`
      : `${activeCourseMeta.shortName} Hole ${displayHoleNum} — Par ${currentPar}`;

  return (
    <>
      {/* Active Round Header Card */}
      <section className="card card-hero" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <p className="section-kicker" style={{ color: '#e8c97e', marginBottom: 2 }}>
              In Progress • {scoredHolesCount}/{round.holesCount} Holes Scored
            </p>
            <h2 className="section-title" style={{ fontSize: '1.3rem' }}>
              {round.courseName || `${round.holesCount}-Hole Wager`}
            </h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.72)', fontWeight: 600 }}>
              POT
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, color: '#e8c97e' }}>
              {formatMoney(activePot, data.currency)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button
            id="view-mode-hole"
            type="button"
            className="btn btn-sm"
            style={{
              flex: 1,
              background: viewMode === 'hole' ? '#ffffff' : 'rgba(255,255,255,0.14)',
              color: viewMode === 'hole' ? '#11346e' : '#ffffff',
            }}
            onClick={() => setViewMode('hole')}
          >
            <ListOrdered size={15} />
            Hole Entry
          </button>
          <button
            id="view-mode-scorecard"
            type="button"
            className="btn btn-sm"
            style={{
              flex: 1,
              background: viewMode === 'scorecard' ? '#ffffff' : 'rgba(255,255,255,0.14)',
              color: viewMode === 'scorecard' ? '#11346e' : '#ffffff',
            }}
            onClick={() => setViewMode('scorecard')}
          >
            <LayoutGrid size={15} />
            Scorecard
          </button>
        </div>
      </section>

      {viewMode === 'hole' ? (
        <section className="card">
          {/* Hole Selector Strip */}
          <div className="hole-strip" role="tablist" aria-label="Holes">
            {Array.from({ length: round.holesCount }).map((_, idx) => {
              const hNum = round.holeNumbers?.[idx] ?? idx + 1;
              const hPar = round.pars[idx];
              const allScored = round.playerIds.every(
                (pid) => round.scores[pid]?.[idx] !== null
              );
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={holeIdx === idx}
                  className={`hole-pill tabular ${holeIdx === idx ? 'active' : ''} ${
                    allScored ? 'scored' : ''
                  }`}
                  onClick={() => setCurrentHole(idx)}
                >
                  <span>{hNum}</span>
                  {round.trackPar && (
                    <span className="hole-pill-par">P{hPar}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Current Hole Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              margin: '10px 0 12px',
              paddingBottom: 12,
              borderBottom: '1px solid var(--border-hairline)',
            }}
          >
            <button
              id="prev-hole-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0 10px', flexShrink: 0 }}
              disabled={holeIdx === 0}
              onClick={() => setCurrentHole(holeIdx - 1)}
              aria-label="Previous hole"
            >
              <ChevronLeft size={18} />
            </button>

            <div style={{ textAlign: 'center', minWidth: 0, flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--navy-primary)', lineHeight: 1.15 }}>
                Hole {displayHoleNum}
              </div>
              {courseHole ? (
                <div
                  className="tabular"
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--ink-secondary)',
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    justifyContent: 'center',
                    whiteSpace: 'nowrap',
                    marginTop: 3,
                  }}
                >
                  <span>Par {courseHole.par}</span>
                  <span>•</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span
                      className="tee-dot-sm"
                      style={{
                        backgroundColor: TEE_BOX_META[activeTee].color,
                        border: TEE_BOX_META[activeTee].border
                          ? `1px solid ${TEE_BOX_META[activeTee].border}`
                          : undefined,
                      }}
                    />
                    {courseHole.distances[activeTee]}m
                  </span>
                  <span>•</span>
                  <span>
                    {courseHole.indexLadies !== undefined
                      ? `SI M${courseHole.indexMen}/L${courseHole.indexLadies}`
                      : `SI ${courseHole.indexMen}`}
                  </span>
                </div>
              ) : (
                round.trackPar && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <button
                      type="button"
                      className="badge badge-neutral"
                      onClick={() => setParForHole(holeIdx, currentPar - 1)}
                      aria-label="Decrease par"
                    >
                      −
                    </button>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      Par {currentPar}
                    </span>
                    <button
                      type="button"
                      className="badge badge-neutral"
                      onClick={() => setParForHole(holeIdx, currentPar + 1)}
                      aria-label="Increase par"
                    >
                      +
                    </button>
                  </div>
                )
              )}
            </div>

            <button
              id="next-hole-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0 10px', flexShrink: 0 }}
              disabled={holeIdx === round.holesCount - 1}
              onClick={() => setCurrentHole(holeIdx + 1)}
              aria-label="Next hole"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* TMCC Hole Photo / Stroke-Saver Map / Full Course Map Card */}
          {courseHole && (
            <div className="hole-guide-card">
              <div className="hole-media-tabs">
                <button
                  id="media-tab-photo"
                  type="button"
                  className={`hole-media-tab ${mediaMode === 'photo' ? 'active' : ''}`}
                  onClick={() => setMediaMode('photo')}
                >
                  <Camera size={14} />
                  Photo
                </button>
                <button
                  id="media-tab-map"
                  type="button"
                  className={`hole-media-tab ${mediaMode === 'map' ? 'active' : ''}`}
                  onClick={() => setMediaMode('map')}
                >
                  <Compass size={14} />
                  Hole Map
                </button>
                <button
                  id="media-tab-overview"
                  type="button"
                  className={`hole-media-tab ${mediaMode === 'overview' ? 'active' : ''}`}
                  onClick={() => setMediaMode('overview')}
                >
                  <MapIcon size={14} />
                  Course Map
                </button>
              </div>

              {currentMediaUrl && (
                <a
                  href={currentMediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'block', textDecoration: 'none' }}
                  aria-label={`Open ${currentMediaTitle} in new tab to zoom`}
                >
                  <div className="hole-media-frame">
                    <img
                      src={currentMediaUrl}
                      alt={currentMediaTitle}
                      className={`hole-media-img ${
                        mediaMode === 'photo' ? 'cover' : 'contain'
                      }`}
                      loading="lazy"
                    />
                  </div>
                </a>
              )}

              <div className="hole-tip-bar">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <button
                    type="button"
                    className="hole-tip-toggle"
                    onClick={() => setShowTip((v) => !v)}
                  >
                    <Info size={14} />
                    <span>{showTip ? 'Hide Hole Strategy' : 'Hole Strategy & Course Tip'}</span>
                  </button>
                  {currentMediaUrl && (
                    <a
                      href={currentMediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hole-tip-toggle"
                      style={{ color: 'var(--gold-text)', textDecoration: 'none' }}
                    >
                      <ExternalLink size={13} />
                      <span>Open Full</span>
                    </a>
                  )}
                </div>
                {showTip && (
                  <p className="hole-tip-text">{courseHole.description}</p>
                )}
              </div>
            </div>
          )}

          {/* Player Score Steppers */}
          <div>
            {round.playerIds.map((pid) => {
              const player = playerMap.get(pid);
              const holeScore = round.scores[pid]?.[holeIdx] ?? null;
              const res = resultByPlayer.get(pid);
              return (
                <div key={pid} className="row-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <PlayerAvatar
                      emoji={player?.emoji ?? '⛳'}
                      color={player?.color ?? '#11346E'}
                      name={player?.name}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.98rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {player?.name ?? 'Player'}
                      </div>
                      <div className="tabular" style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', display: 'flex', gap: 4, alignItems: 'center', whiteSpace: 'nowrap' }}>
                        <span>
                          <strong>{res?.holesCompleted ? res.totalStrokes : '—'}</strong>
                        </span>
                        {res && res.holesCompleted > 0 && (
                          <span
                            className={`badge ${
                              res.strokesBehindLeader === 0 ? 'badge-navy' : 'badge-neutral'
                            }`}
                            style={{ padding: '1px 6px', fontSize: '0.68rem' }}
                          >
                            {res.strokesBehindLeader === 0
                              ? 'Lead'
                              : `+${res.strokesBehindLeader}`}
                          </span>
                        )}
                        {res?.relativeToPar !== null && res?.relativeToPar !== undefined && (
                          <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>
                            ({formatStrokeDiff(res.relativeToPar)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      aria-label={`Decrease score for ${player?.name ?? 'player'}`}
                      onClick={() => updateScore(pid, holeIdx, -1)}
                    >
                      <Minus size={18} />
                    </button>
                    <button
                      type="button"
                      className="stepper-val tabular"
                      aria-label={`Set score for ${player?.name ?? 'player'}`}
                      onClick={() => {
                        if (holeScore === null) updateScore(pid, holeIdx, 0);
                      }}
                    >
                      {holeScore ?? '—'}
                    </button>
                    <button
                      type="button"
                      className="stepper-btn"
                      aria-label={`Increase score for ${player?.name ?? 'player'}`}
                      onClick={() => updateScore(pid, holeIdx, 1)}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="card-header">
            <div>
              <p className="section-kicker">Full Card</p>
              <h3 className="section-title">Hole-by-Hole Scorecard</h3>
            </div>
            {isTmccRound && (
              <a
                href={activeCourseMeta.overviewMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <MapIcon size={14} />
                Map
              </a>
            )}
          </div>
          <div className="scorecard-scroll">
            <table className="scorecard-table tabular">
              <thead>
                <tr>
                  <th>Player</th>
                  {Array.from({ length: round.holesCount }).map((_, idx) => {
                    const hNum = round.holeNumbers?.[idx] ?? idx + 1;
                    return (
                      <th key={idx}>
                        <button
                          type="button"
                          style={{
                            fontWeight: 700,
                            color: idx === holeIdx ? 'var(--navy-primary)' : 'inherit',
                            textDecoration: idx === holeIdx ? 'underline' : 'none',
                          }}
                          onClick={() => {
                            setCurrentHole(idx);
                            setViewMode('hole');
                          }}
                        >
                          {hNum}
                        </button>
                      </th>
                    );
                  })}
                  <th>Tot</th>
                  <th>Diff</th>
                </tr>
              </thead>
              <tbody>
                {round.trackPar && (
                  <tr style={{ background: 'var(--bg-surface-warm)' }}>
                    <td style={{ fontWeight: 700, color: 'var(--navy-primary)' }}>Par</td>
                    {round.pars.map((par, idx) => (
                      <td key={idx} style={{ color: 'var(--navy-primary)', fontWeight: 600 }}>
                        {par}
                      </td>
                    ))}
                    <td style={{ fontWeight: 800, color: 'var(--navy-primary)' }}>
                      {round.pars.reduce((a, b) => a + b, 0)}
                    </td>
                    <td>—</td>
                  </tr>
                )}
                {liveResults.map((res) => {
                  const player = playerMap.get(res.playerId);
                  return (
                    <tr key={res.playerId}>
                      <td style={{ fontWeight: 700 }}>
                        {player?.emoji} {player?.name ?? 'Player'}
                      </td>
                      {Array.from({ length: round.holesCount }).map((_, idx) => (
                        <td key={idx}>{round.scores[res.playerId]?.[idx] ?? '·'}</td>
                      ))}
                      <td style={{ fontWeight: 800 }}>
                        {res.holesCompleted > 0 ? res.totalStrokes : '—'}
                      </td>
                      <td style={{ fontWeight: 700, color: res.strokesBehindLeader === 0 ? 'var(--positive)' : 'var(--ink-secondary)' }}>
                        {res.holesCompleted > 0
                          ? res.strokesBehindLeader === 0
                            ? 'E'
                            : `+${res.strokesBehindLeader}`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live Projected Payouts */}
      <section className="card">
        <div className="card-header">
          <div>
            <p className="section-kicker">Live Standings</p>
            <h3 className="section-title">Projected Payouts</h3>
          </div>
          <span className="badge badge-neutral tabular">
            {round.weights.join('/')}%
          </span>
        </div>

        <div>
          {liveResults.map((res) => {
            const player = playerMap.get(res.playerId);
            const rankLabel = res.tied ? `T${res.rank}` : `#${res.rank}`;
            return (
              <div key={res.playerId} className="row-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    className={`badge tabular ${
                      res.rank === 1 ? 'badge-gold' : 'badge-neutral'
                    }`}
                    style={{ minWidth: 34, justifyContent: 'center' }}
                  >
                    {rankLabel}
                  </span>
                  <PlayerAvatar
                    emoji={player?.emoji ?? '⛳'}
                    color={player?.color ?? '#11346E'}
                    size="sm"
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                      {player?.name ?? 'Player'}
                    </div>
                    <div className="tabular" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {res.holesCompleted > 0
                        ? `${res.totalStrokes} (${
                            res.strokesBehindLeader === 0
                              ? 'Leader'
                              : `+${res.strokesBehindLeader}`
                          })${
                            res.relativeToPar !== null
                              ? ` • ${formatStrokeDiff(res.relativeToPar)} par`
                              : ''
                          } • ${res.weightPct}%`
                        : 'No holes scored yet'}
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
                    Payout {formatMoney(res.payout, data.currency)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          id="discard-round-btn"
          type="button"
          className="btn btn-danger-soft"
          onClick={handleDiscardRound}
          aria-label="Discard round"
        >
          <Trash2 size={17} />
        </button>
        <button
          id="finish-round-btn"
          type="button"
          className="btn btn-primary"
          style={{ flex: 1 }}
          onClick={() => setShowFinishModal(true)}
        >
          <Trophy size={18} />
          Finish &amp; Settle Round
        </button>
      </div>

      {/* Finish Confirmation Modal */}
      {showFinishModal && (
        <div className="modal-backdrop" onClick={() => setShowFinishModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <p className="section-kicker">19th Hole Settlement</p>
                <h3 className="section-title">Confirm Final Results</h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close"
                onClick={() => setShowFinishModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            {scoredHolesCount < round.holesCount && (
              <div
                className="badge badge-gold"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '8px 12px',
                  marginBottom: 14,
                  whiteSpace: 'normal',
                  textAlign: 'center',
                }}
              >
                {scoredHolesCount} of {round.holesCount} holes have scores for everyone. You can still finish now.
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              {liveResults.map((res) => {
                const player = playerMap.get(res.playerId);
                return (
                  <div key={res.playerId} className="row-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`badge ${res.rank === 1 ? 'badge-gold' : 'badge-neutral'}`}>
                        {res.tied ? `T${res.rank}` : `#${res.rank}`}
                      </span>
                      <span style={{ fontWeight: 700 }}>
                        {player?.emoji} {player?.name ?? 'Player'}
                      </span>
                    </div>
                    <div className="tabular" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: 'var(--ink-secondary)', fontWeight: 600 }}>
                        {res.totalStrokes} ({res.strokesBehindLeader === 0 ? 'E' : `+${res.strokesBehindLeader}`})
                      </span>
                      <span
                        className={
                          res.net > 0 ? 'money-pos' : res.net < 0 ? 'money-neg' : 'money-even'
                        }
                      >
                        {formatMoney(res.net, data.currency, true)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                background: 'var(--bg-surface-warm)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 14,
                padding: 14,
                marginBottom: 16,
              }}
            >
              <p className="section-kicker" style={{ marginBottom: 8 }}>
                Simplified Transfers
              </p>
              {liveTransfers.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  All square — no transfers needed!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {liveTransfers.map((tr) => {
                    const from = playerMap.get(tr.fromPlayerId);
                    const to = playerMap.get(tr.toPlayerId);
                    return (
                      <div
                        key={tr.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.92rem',
                        }}
                      >
                        <span>
                          <strong>{from?.name ?? 'Player'}</strong> pays{' '}
                          <strong>{to?.name ?? 'Player'}</strong>
                        </span>
                        <span className="tabular" style={{ fontWeight: 800, color: 'var(--navy-primary)' }}>
                          {formatMoney(tr.amount, data.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              id="confirm-save-round-btn"
              type="button"
              className="btn btn-primary btn-full"
              onClick={handleConfirmFinish}
            >
              <CheckCircle2 size={18} />
              Save Round to History
            </button>
          </div>
        </div>
      )}
    </>
  );
};
