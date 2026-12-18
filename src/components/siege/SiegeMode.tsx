import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Castle,
  Coins,
  FastForward,
  Hammer,
  Home,
  Loader2,
  Play,
  ScrollText,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AnyUnitKind, FloatingFX, Unit, UpgradeStat } from '../../types/game';
import { useDelayedById, type KillStyle } from '../KillCinematics';
import { hexDistance, hexKey } from '../../game/hexMath';
import { UNIT_CONFIG } from '../../game/unitConfig';
import { HISTORY_QUIZ_QUESTIONS, HistoryQuizQuestion } from '../../game/historyQuestions';
import { soundEngine } from '../../utils/sound';
import {
  ArtifactId,
  CASTLE_Q,
  CASTLE_R,
  MAX_SCHANZEN,
  SIEGE_RADIUS,
  SiegeDifficulty,
  SiegeUpgradeId,
  WAVE_EVENTS,
} from '../../game/siege/siegeConfig';
import {
  ActionResult,
  REPAIR_AMOUNT,
  REPAIR_COST,
  SIEGE_SAVE_KEY,
  SiegeBest,
  SiegeEvent,
  SiegeState,
  answerQuiz,
  applyEnemyAttack,
  applyEnemyMove,
  attackTargetsFor,
  attackUnit,
  buildSchanze,
  buyUpgrade,
  chooseArtifact,
  chooseUpgradeStat,
  combatPreview,
  createSiegeGame,
  deserializeSiege,
  distToCastle,
  endPlayerTurn,
  enemyOrder,
  enemyPreAction,
  finishEnemyPhase,
  getMods,
  isEnemy,
  isTroop,
  loadBest,
  moveUnit,
  nextSpawnPreview,
  planEnemy,
  reachableFor,
  recordBest,
  recruit,
  repairCastle,
  repairCastleWithGold,
  rerollOffer,
  restUnit,
  schanzenCount,
  serializeSiege,
  startWave,
  trainUnit,
  unitAt,
  unitStats,
} from '../../game/siege/siegeEngine';
import { BattleBoard } from '../BattleBoard';
import { LevelUpChoiceModal } from '../LevelUpChoiceModal';
import { HistoryQuizModal } from '../HistoryQuizModal';
import { BoomFx, BuildTargets, CastleBar, FortressGlyph, ShotFx, ShotsLayer, SiegeWeather, SpawnWarnings, TowerRange } from './SiegeBoardLayers';
import { ArtifactShelf, PanelCard, RecruitPanel, UnitInfo, UpgradePanel, WavePreview } from './SiegePanels';
import { ArtifactChoiceModal, GameOverModal, SiegeHelpModal, SiegeIntro } from './SiegeModals';

interface SiegeModeProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

type Tab = 'ausbau' | 'truppen' | 'artefakte';

function readSave(): SiegeState | null {
  try {
    const raw = localStorage.getItem(SIEGE_SAVE_KEY);
    return raw ? deserializeSiege(raw) : null;
  } catch {
    return null;
  }
}

export const SiegeMode: React.FC<SiegeModeProps> = ({ soundEnabled, onToggleSound, onExit }) => {
  const [game, setGame] = useState<SiegeState | null>(null);
  const gameRef = useRef<SiegeState | null>(null);
  const commit = useCallback((next: SiegeState) => {
    gameRef.current = next;
    setGame(next);
  }, []);

  const [best, setBest] = useState<SiegeBest>(() => loadBest());
  const [saved, setSaved] = useState<SiegeState | null>(() => readSave());
  const [helpOpen, setHelpOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [buildMode, setBuildMode] = useState(false);
  const [castleSelected, setCastleSelected] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [floatingFX, setFloatingFX] = useState<FloatingFX[]>([]);
  const [shots, setShots] = useState<ShotFx[]>([]);
  const [booms, setBooms] = useState<BoomFx[]>([]);
  const [hitId, setHitId] = useState<string | null>(null);
  const [spawnedId, setSpawnedId] = useState<string | null>(null);
  const [castleShake, setCastleShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const [fast, setFast] = useState(false);
  const fastRef = useRef(false);
  fastRef.current = fast;
  const [banner, setBanner] = useState<{ id: number; title: string; sub: string; boss: boolean } | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const [quiz, setQuiz] = useState<HistoryQuizQuestion | null>(null);
  const usedQuizIds = useRef<Set<string>>(new Set());
  const [gameOver, setGameOver] = useState<{ isNew: boolean; best: SiegeBest } | null>(null);
  const [tab, setTab] = useState<Tab>('ausbau');
  /** Belohnung/Niederlage erst nach dem Kino-Effekt zeigen. */
  const [modalReady, setModalReady] = useState(false);
  const idRef = useRef(1);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // ------------------------------------------------------------------
  // Effekte abspielen
  // ------------------------------------------------------------------
  const showToast = useCallback((text: string) => {
    setToast({ id: idRef.current++, text });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const playEvents = useCallback((events: SiegeEvent[]) => {
    const perHex = new Map<string, number>();
    for (const ev of events) {
      switch (ev.type) {
        case 'fx': {
          const k = `${ev.q},${ev.r}`;
          const n = perHex.get(k) ?? 0;
          perHex.set(k, n + 1);
          const id = idRef.current++;
          const add = () => {
            if (!mounted.current) return;
            setFloatingFX((prev) => [...prev, { id, q: ev.q, r: ev.r, text: ev.text, tone: ev.tone, subtext: ev.subtext }]);
            window.setTimeout(() => setFloatingFX((prev) => prev.filter((f) => f.id !== id)), 1500);
          };
          // Beute-Anzeige erst nach dem Abschuss-Effekt
          const extra = ev.tone === 'capture' && ev.subtext?.includes('besiegt') ? 1050 : 0;
          if (n === 0 && !extra) add();
          else window.setTimeout(add, n * 260 + extra);
          break;
        }
        case 'shot': {
          const id = idRef.current++;
          setShots((prev) => [...prev, { id, from: ev.from, to: ev.to, style: ev.style }]);
          window.setTimeout(() => setShots((prev) => prev.filter((x) => x.id !== id)), 1100);
          break;
        }
        case 'explosion': {
          const id = idRef.current++;
          setBooms((prev) => [...prev, { id, q: ev.q, r: ev.r }]);
          window.setTimeout(() => setBooms((prev) => prev.filter((x) => x.id !== id)), 700);
          break;
        }
        case 'hit':
          setHitId(ev.unitId);
          window.setTimeout(() => setHitId((cur) => (cur === ev.unitId ? null : cur)), 360);
          break;
        case 'castleHit':
          setCastleShake((n) => n + 1);
          break;
        case 'spawn':
          setSpawnedId(ev.unitId);
          break;
        case 'log': {
          const id = idRef.current++;
          setLog((prev) => [{ id, text: ev.text }, ...prev].slice(0, 30));
          break;
        }
        case 'sound':
          if (ev.name === 'attack') soundEngine.playAttack(false);
          else if (ev.name === 'ranged') soundEngine.playAttack(true);
          else if (ev.name === 'levelup') soundEngine.playLevelUp();
          else if (ev.name === 'capture') soundEngine.playCapture();
          else if (ev.name === 'recruit') soundEngine.playRecruit();
          else if (ev.name === 'march') soundEngine.playMarch();
          else if (ev.name === 'turn') soundEngine.playTurnEnd();
          else if (ev.name === 'select') soundEngine.playSelect();
          else soundEngine.playHintNudge();
          break;
      }
    }
  }, []);

  /** Aktion ausführen: Zustand übernehmen und Effekte zeigen. */
  const act = useCallback(
    (res: ActionResult) => {
      if (!res.ok) {
        if (res.message) {
          showToast(res.message);
          soundEngine.playHintNudge();
        }
        return false;
      }
      commit(res.state);
      playEvents(res.events);
      return true;
    },
    [commit, playEvents, showToast]
  );

  useEffect(() => {
    const phase = game?.phase;
    setModalReady(false);
    if (phase !== 'reward' && phase !== 'gameover') return;
    if (phase === 'gameover') {
      // Die Burg fällt: Explosionen
      const ev: SiegeEvent[] = [
        { type: 'explosion', q: CASTLE_Q, r: CASTLE_R },
        { type: 'castleHit', amount: 0 },
      ];
      playEvents(ev);
      window.setTimeout(() => playEvents([{ type: 'explosion', q: CASTLE_Q + 1, r: CASTLE_R - 1 }, { type: 'castleHit', amount: 0 }]), 350);
      window.setTimeout(() => playEvents([{ type: 'explosion', q: CASTLE_Q - 1, r: CASTLE_R }, { type: 'castleHit', amount: 0 }]), 700);
    }
    const t = window.setTimeout(() => setModalReady(true), phase === 'reward' ? 2300 : 1900);
    return () => window.clearTimeout(t);
  }, [game?.phase, playEvents]);

  /** Wie dramatisch wird ein Abschuss gezeigt? */
  const killStyle = useCallback((dead: Unit, remaining: Unit[]): KillStyle | null => {
    const g = gameRef.current;
    if (dead.owner === 1) {
      if (dead.siege?.exploded || dead.siege?.escaped) return null;
      const name = UNIT_CONFIG[dead.kind].name;
      if (dead.siege?.boss) return { tier: 'epic', title: 'BOSS BESIEGT!', subtitle: name };
      if (dead.kind === 'trosswagen') return { tier: 'epic', title: 'BEUTE!', subtitle: 'Trosswagen erobert' };
      const left = remaining.filter((u) => u.owner === 1).length;
      if (left === 0 && g && g.pending.length === 0) return { tier: 'epic', title: 'SIEG!', subtitle: `Welle ${g.wave} abgewehrt` };
      return { tier: 'big' };
    }
    return { tier: 'small' };
  }, []);

  // ------------------------------------------------------------------
  // Spielstand, Rekorde
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!game) return;
    if (game.phase === 'prep') {
      try {
        localStorage.setItem(SIEGE_SAVE_KEY, serializeSiege(game));
      } catch {
        /* Speicher voll */
      }
    }
    if (game.phase === 'gameover' && !gameOver) {
      const res = recordBest(game);
      setBest(res.best);
      setGameOver({ isNew: res.isNew, best: res.best });
      try {
        localStorage.removeItem(SIEGE_SAVE_KEY);
      } catch {
        /* egal */
      }
      setSaved(null);
    }
  }, [game, gameOver]);

  const startNew = useCallback(
    (d: SiegeDifficulty) => {
      const g = createSiegeGame(d);
      setGameOver(null);
      setSelectedId(null);
      setBuildMode(false);
      setLog([{ id: idRef.current++, text: 'Die Koalition marschiert! Bereite die Verteidigung vor.' }]);
      setTab('truppen');
      commit(g);
      soundEngine.playCapture();
    },
    [commit]
  );

  const continueSaved = useCallback(() => {
    const s = readSave();
    if (!s) return;
    setGameOver(null);
    setLog([{ id: idRef.current++, text: `Spielstand geladen: Welle ${s.wave}.` }]);
    commit(s);
  }, [commit]);

  // ------------------------------------------------------------------
  // Abgeleitete Werte
  // ------------------------------------------------------------------
  const selected = useMemo(() => game?.units.find((u) => u.id === selectedId && u.hp > 0) ?? null, [game, selectedId]);
  const ownSelected = selected && selected.owner === 0 && selected.kind !== 'schanze' ? selected : null;
  const canInteract = Boolean(game && !busy && (game.phase === 'player' || game.phase === 'prep'));

  const reachable = useMemo(() => {
    if (!game || !ownSelected || !canInteract || buildMode) return new Set<string>();
    return reachableFor(game, ownSelected);
  }, [game, ownSelected, canInteract, buildMode]);

  const attackable = useMemo(() => {
    if (!game || !ownSelected || !canInteract || buildMode || game.phase !== 'player') return new Set<string>();
    return attackTargetsFor(game, ownSelected);
  }, [game, ownSelected, canInteract, buildMode]);

  const buildTargets = useMemo(() => {
    if (!game || !buildMode || !ownSelected || ownSelected.kind !== 'pionier') return [];
    return [...game.tiles.values()].filter(
      (t) =>
        hexDistance(t, ownSelected) === 1 &&
        !(t.q === CASTLE_Q && t.r === CASTLE_R) &&
        t.terrain !== 'gebirge' &&
        t.terrain !== 'wasser' &&
        !unitAt(game, t.q, t.r)
    );
  }, [game, buildMode, ownSelected]);

  const towerKeys = useMemo(() => {
    if (!game || !(castleSelected || hoveredKey === hexKey(CASTLE_Q, CASTLE_R))) return [];
    const range = getMods(game).towerRange;
    return [...game.tiles.values()].filter((t) => {
      const d = distToCastle(t);
      return d >= 1 && d <= range;
    });
  }, [game, castleSelected, hoveredKey]);

  const spawnGroups = useMemo(() => {
    if (!game || (game.phase !== 'prep' && game.phase !== 'player')) return [];
    return nextSpawnPreview(game);
  }, [game]);

  const readyUnits = useMemo(
    () => (game && game.phase === 'player' ? game.units.filter((u) => u.hp > 0 && isTroop(u) && (!u.hasAttacked || (!u.hasMoved && u.kind === 'husar'))) : []),
    [game]
  );

  const levelUpUnit = useMemo(() => {
    if (!game || busy || (game.phase !== 'player' && game.phase !== 'prep')) return null;
    return game.units.find((u) => u.hp > 0 && u.owner === 0 && (u.pendingUpgrades ?? 0) > 0) ?? null;
  }, [game, busy]);

  const shownLevelUpUnit = useDelayedById(levelUpUnit);

  // ------------------------------------------------------------------
  // Gegnerzug
  // ------------------------------------------------------------------
  const runEnemyPhase = useCallback(async () => {
    setBusy(true);
    const wait = (ms: number) => new Promise((r) => window.setTimeout(r, fastRef.current ? ms * 0.4 : ms));
    await wait(450);
    let s = gameRef.current;
    if (!s) return;
    const order = s.phase === 'enemy' ? enemyOrder(s) : [];
    for (const id of order) {
      if (!mounted.current) return;
      s = gameRef.current!;
      if (s.phase !== 'enemy') break;
      const pre = enemyPreAction(s, id);
      if (pre.ok) {
        commit(pre.state);
        playEvents(pre.events);
        await wait(520);
      }
      s = gameRef.current!;
      const plan = planEnemy(s, id);
      if (!plan) continue;
      const mv = applyEnemyMove(s, plan);
      commit(mv.state);
      if (mv.ok) {
        playEvents(mv.events);
        await wait(340);
      }
      const at = applyEnemyAttack(gameRef.current!, plan);
      if (at.ok) {
        commit(at.state);
        playEvents(at.events);
        await wait(430);
      }
    }
    if (!mounted.current) return;
    s = gameRef.current!;
    if (s.phase === 'enemy') {
      const fin = finishEnemyPhase(s);
      commit(fin.state);
      playEvents(fin.events);
      if (fin.state.phase === 'player') {
        const n = fin.state.units.filter((u) => u.hp > 0 && isEnemy(u)).length;
        showToast(`Runde ${fin.state.round}: Dein Zug! (${n} Feinde auf dem Feld)`);
      }
    }
    setBusy(false);
  }, [commit, playEvents, showToast]);

  // ------------------------------------------------------------------
  // Eingaben
  // ------------------------------------------------------------------
  const handleEndTurn = useCallback(() => {
    const s = gameRef.current;
    if (!s || busy || s.phase !== 'player') return;
    setSelectedId(null);
    setBuildMode(false);
    if (act(endPlayerTurn(s))) {
      if (gameRef.current?.phase === 'enemy') void runEnemyPhase();
    }
  }, [act, busy, runEnemyPhase]);

  const handleStartWave = useCallback(() => {
    const s = gameRef.current;
    if (!s || s.phase !== 'prep') return;
    setSelectedId(null);
    setBuildMode(false);
    setCastleSelected(false);
    if (act(startWave(s))) {
      const boss = s.plan.boss;
      const ev = s.plan.event ? WAVE_EVENTS[s.plan.event] : null;
      setBanner({
        id: idRef.current++,
        title: `Welle ${s.wave}`,
        sub: boss ? `BOSS: ${UNIT_CONFIG[boss].name}` : ev ? `Ereignis: ${ev.name}` : 'Die Koalition greift an!',
        boss: Boolean(boss),
      });
      setTab('truppen');
    }
  }, [act]);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner((b) => (b?.id === banner.id ? null : b)), 2400);
    return () => window.clearTimeout(t);
  }, [banner]);

  const cycleReady = useCallback(() => {
    if (!readyUnits.length) return;
    const idx = readyUnits.findIndex((u) => u.id === selectedId);
    const next = readyUnits[(idx + 1) % readyUnits.length];
    setSelectedId(next.id);
    setBuildMode(false);
    setCastleSelected(false);
    soundEngine.playSelect();
  }, [readyUnits, selectedId]);

  const handleHexClick = useCallback(
    (q: number, r: number) => {
      const s = gameRef.current;
      if (!s || busy) return;
      const key = hexKey(q, r);
      // Burg anklicken: Reichweite der Türme zeigen
      if (q === CASTLE_Q && r === CASTLE_R) {
        setCastleSelected((v) => !v);
        setSelectedId(null);
        setBuildMode(false);
        soundEngine.playSelect();
        return;
      }
      setCastleSelected(false);
      const clicked = unitAt(s, q, r);
      const sel = s.units.find((u) => u.id === selectedId && u.hp > 0);

      if (buildMode && sel?.kind === 'pionier') {
        setBuildMode(false);
        if (buildTargets.some((t) => t.q === q && t.r === r)) {
          act(buildSchanze(s, sel.id, q, r));
        }
        return;
      }

      if (sel && sel.owner === 0 && sel.kind !== 'schanze' && (s.phase === 'player' || s.phase === 'prep')) {
        if (clicked && clicked.owner === 1 && s.phase === 'player') {
          if (attackTargetsFor(s, sel).has(clicked.id)) {
            act(attackUnit(s, sel.id, clicked.id));
            const after = gameRef.current?.units.find((u) => u.id === sel.id);
            if (!after || after.hp <= 0 || (after.hasAttacked && (after.hasMoved || after.kind !== 'husar'))) setSelectedId(null);
            return;
          }
        }
        if (!clicked && reachableFor(s, sel).has(key)) {
          act(moveUnit(s, sel.id, q, r));
          return;
        }
      }
      if (clicked) {
        setSelectedId(clicked.id === selectedId ? null : clicked.id);
        setBuildMode(false);
        soundEngine.playSelect();
        return;
      }
      setSelectedId(null);
      setBuildMode(false);
    },
    [act, busy, buildMode, buildTargets, selectedId]
  );

  // Tastatur: Leertaste = nächste Truppe, Enter = Zug beenden, Esc = abwählen
  useEffect(() => {
    if (!game) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (quiz || levelUpUnit || helpOpen || game.phase === 'reward' || game.phase === 'gameover') return;
      if (e.key === 'Escape') {
        setSelectedId(null);
        setBuildMode(false);
        setCastleSelected(false);
      } else if (e.key === ' ' && game.phase === 'player' && !busy) {
        e.preventDefault();
        cycleReady();
      } else if (e.key === 'Enter' && !busy) {
        e.preventDefault();
        if (game.phase === 'player') handleEndTurn();
        else if (game.phase === 'prep') handleStartWave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, busy, quiz, levelUpUnit, helpOpen, cycleReady, handleEndTurn, handleStartWave]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [game === null]);

  const openQuiz = useCallback(() => {
    const pool = HISTORY_QUIZ_QUESTIONS.filter((q) => !usedQuizIds.current.has(q.id));
    const list = pool.length ? pool : HISTORY_QUIZ_QUESTIONS;
    const q = list[Math.floor(Math.random() * list.length)];
    usedQuizIds.current.add(q.id);
    setQuiz(q);
  }, []);

  // ------------------------------------------------------------------
  // Startbildschirm
  // ------------------------------------------------------------------
  if (!game) {
    return (
      <>
        <SiegeIntro
          best={best}
          savedWave={saved ? saved.wave : null}
          savedDifficulty={saved ? saved.difficulty : null}
          onStart={startNew}
          onContinue={continueSaved}
          onHelp={() => setHelpOpen(true)}
          onBack={onExit}
        />
        <SiegeHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </>
    );
  }

  // ------------------------------------------------------------------
  // Spielfeld
  // ------------------------------------------------------------------
  const s = game;
  const mods = getMods(s);
  const enemiesAlive = s.units.filter((u) => u.hp > 0 && isEnemy(u)).length;
  const pendingEnemies = s.pending.reduce((a, g) => a + g.enemies.length, 0);
  const castleRatio = s.castle.hp / s.castle.maxHp;
  const phaseLabel =
    s.phase === 'prep' ? 'Vorbereitung' : s.phase === 'player' ? `Runde ${s.round} · Dein Zug` : s.phase === 'enemy' ? `Runde ${s.round} · Feinde` : s.phase === 'reward' ? 'Sieg!' : 'Gefallen';

  const underlay = (hexSize: number) => (
    <>
      <TowerRange hexSize={hexSize} keys={towerKeys} />
      <SpawnWarnings hexSize={hexSize} groups={spawnGroups} />
      <FortressGlyph
        hexSize={hexSize}
        hp={s.castle.hp}
        maxHp={s.castle.maxHp}
        walls={s.upgrades.mauern}
        towers={s.upgrades.tuerme}
        shakeKey={castleShake}
        selected={castleSelected}
        hovered={hoveredKey === hexKey(CASTLE_Q, CASTLE_R)}
      />
      <BuildTargets hexSize={hexSize} keys={buildTargets} />
    </>
  );
  const overlay = (hexSize: number) => (
    <>
      <SiegeWeather hexSize={hexSize} event={s.plan.event} active={s.phase === 'player' || s.phase === 'enemy'} />
      <CastleBar hexSize={hexSize} hp={s.castle.hp} maxHp={s.castle.maxHp} />
      <ShotsLayer hexSize={hexSize} shots={shots} booms={booms} />
    </>
  );

  const primaryBtn =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold shadow transition-all disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="tabletop-bg flex min-h-screen w-full flex-col lg:h-screen lg:overflow-hidden">
      {/* Kopfzeile */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#D8CBB3]/90 bg-[#FAF6EC]/92 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onExit} title="Zurück zum Hauptmenü" className="flex cursor-pointer items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-[#EFE6D4]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#1F3A7A] to-[#14284F] text-[#FFE08A] shadow-xs">
              <Castle className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#2B231B]">
              Burg<span className="hidden sm:inline">verteidigung</span>
            </span>
          </button>
          <span className="rounded-full bg-[#1F3A7A] px-2.5 py-0.5 text-[11px] font-extrabold text-white">Welle {s.wave}</span>
          <span className="hidden rounded-full bg-[#EFE3CA] px-2.5 py-0.5 text-[11px] font-bold text-[#5C492B] sm:inline">{phaseLabel}</span>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[#D8CBB3] bg-[#F3ECE0] px-3 py-1.5 text-xs shadow-inner">
          <span className="flex items-center gap-1 tabular-nums" title="Gold">
            <Coins className="h-4 w-4 text-[#C58A20]" />
            <span key={s.gold} className="siege-pop font-display text-base font-extrabold text-[#2B231B]">
              {s.gold}
            </span>
          </span>
          <span className="h-4 w-px bg-[#D8CBB3]" />
          <span className="flex items-center gap-1.5" title="Lebenspunkte der Burg">
            <Castle className="h-4 w-4 text-[#1F3A7A]" />
            <span className="relative h-2.5 w-16 overflow-hidden rounded-full bg-[#2B231B]/80 sm:w-24">
              <span
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(2, castleRatio * 100)}%`, background: castleRatio > 0.55 ? '#59C767' : castleRatio > 0.28 ? '#F2B830' : '#E54B3C' }}
              />
            </span>
            <span className="font-bold tabular-nums text-[#2B231B]">
              {s.castle.hp}/{s.castle.maxHp}
            </span>
          </span>
          {(s.phase === 'player' || s.phase === 'enemy') && (
            <>
              <span className="h-4 w-px bg-[#D8CBB3]" />
              <span className="flex items-center gap-1 font-bold text-[#7F2316]" title="Feinde auf dem Feld / noch unterwegs">
                <Swords className="h-3.5 w-3.5" /> {enemiesAlive}
                {pendingEnemies > 0 && <span className="font-medium text-[#9A6A5A]">+{pendingEnemies}</span>}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFast((f) => !f)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${fast ? 'border-[#1F3A7A] bg-[#1F3A7A] text-white' : 'border-[#D8CBB3] bg-[#F4EDE0] text-[#4B3F31] hover:bg-[#EAE0CC]'}`}
            title="Gegnerzüge schneller abspielen"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{fast ? 'Schnell' : 'Normal'}</span>
          </button>
          <button type="button" onClick={() => setHelpOpen(true)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-2.5 py-1.5 text-xs font-bold text-[#4B3F31] hover:bg-[#EAE0CC]" title="Anleitung">
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Anleitung</span>
          </button>
          <button type="button" onClick={onToggleSound} className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] p-1.5 text-[#4B3F31] hover:bg-[#EAE0CC]" aria-label={soundEnabled ? 'Ton ausschalten' : 'Ton einschalten'}>
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-[#9B8D78]" />}
          </button>
          <button type="button" onClick={onExit} className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] p-1.5 text-[#4B3F31] hover:bg-[#EAE0CC]" aria-label="Zurück zum Hauptmenü" title="Zurück zum Hauptmenü (Spielstand bleibt nach jeder Welle gespeichert)">
            <Home className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-3 p-3 sm:p-4 lg:min-h-0 lg:flex-row lg:gap-4">
        <section className="relative flex min-h-[min(460px,85svh)] flex-1 flex-col gap-2.5 lg:min-h-0">
          {toast && (
            <div key={toast.id} className="animate-banner-toast pointer-events-none absolute top-2 left-1/2 z-30 flex w-max max-w-[calc(100%-1rem)] items-center gap-2 rounded-2xl border border-[#E5B44A] bg-[#2B231B]/95 px-4 py-2 text-xs font-bold text-[#FFF5D6] shadow-xl sm:rounded-full sm:text-sm">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F5C95B]" />
              <span className="leading-snug">{toast.text}</span>
            </div>
          )}
          {banner && (
            <div key={banner.id} className="siege-banner pointer-events-none absolute top-1/2 left-1/2 z-30 w-max max-w-[92%] text-center">
              <div className={`rounded-3xl border-4 px-8 py-4 shadow-2xl ${banner.boss ? 'border-[#F6C84C] bg-[#7F2316]/95' : 'border-[#F6DC94] bg-[#1F3A7A]/95'}`}>
                <p className="font-fell text-4xl text-white sm:text-6xl">{banner.title}</p>
                <p className={`mt-1 text-sm font-extrabold tracking-wider uppercase sm:text-base ${banner.boss ? 'text-[#FFE07A]' : 'text-[#F6DC94]'}`}>{banner.sub}</p>
              </div>
            </div>
          )}

          <div className="board-mat relative flex flex-1 items-center justify-center overflow-hidden rounded-3xl border border-[#D8CBB3]/90 px-1 py-2 sm:px-3">
            <BattleBoard
              radius={SIEGE_RADIUS}
              tiles={s.tiles}
              units={s.units}
              activeFactionId={0}
              interactive={canInteract}
              selectedUnitId={selectedId}
              selectedCityKey={null}
              reachableHexes={reachable}
              attackableTargetIds={attackable}
              hoveredKey={hoveredKey}
              onHoverKey={setHoveredKey}
              onHexClick={handleHexClick}
              floatingFX={floatingFX}
              recentlyHitUnitId={hitId}
              newlySpawnedUnitId={spawnedId}
              previewFn={(a, d) => combatPreview(s, a, d)}
              underlay={underlay}
              overlay={overlay}
              smoothMove
              ariaLabel="Burgverteidigung Spielfeld"
              killStyle={killStyle}
            />
            {busy && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#7F2316]/90 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Die Koalition ist am Zug …
              </div>
            )}
          </div>

          {/* Befehlsleiste */}
          <div className="rounded-2xl border border-[#D8CBB3] bg-[#FAF6EC]/95 p-2.5 shadow-sm sm:p-3">
            {selected ? (
              <UnitInfo
                s={s}
                unit={selected}
                buildMode={buildMode}
                onBuild={() => {
                  if (schanzenCount(s) >= MAX_SCHANZEN) {
                    showToast(`Höchstens ${MAX_SCHANZEN} Schanzen gleichzeitig.`);
                    return;
                  }
                  setBuildMode((b) => !b);
                }}
                onRepair={() => selected && act(repairCastle(s, selected.id))}
                onRest={() => {
                  if (act(restUnit(s, selected.id))) setSelectedId(null);
                }}
                onTrain={() => act(trainUnit(s, selected.id))}
                onDeselect={() => {
                  setSelectedId(null);
                  setBuildMode(false);
                }}
              />
            ) : castleSelected ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4B3F31]">
                <p className="flex items-center gap-1.5 font-display text-sm font-bold text-[#2B231B]">
                  <Castle className="h-4 w-4 text-[#1F3A7A]" /> Burg Kronental
                </p>
                <span>
                  LP <strong>{s.castle.hp}/{s.castle.maxHp}</strong>
                </span>
                <span>
                  Panzerung <strong>−{mods.castleArmor}</strong> pro Treffer
                </span>
                <span>
                  Wachtürme: <strong>{mods.towerShots} Schuss</strong> à <strong>{mods.towerDmg} Schaden</strong>, Reichweite <strong>{mods.towerRange}</strong>
                </span>
                {mods.castleRegen > 0 && <span>Heilt {mods.castleRegen} LP pro Runde</span>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs leading-snug text-[#5C4E3D]">
                  {s.phase === 'prep' && (
                    <>
                      <strong>Pause vor Welle {s.wave}.</strong> Truppe anklicken und auf ein Feld bis 3 Felder um die Burg stellen. Rechts: Burg ausbauen & Truppen anwerben.
                    </>
                  )}
                  {s.phase === 'player' &&
                    (readyUnits.length > 0 ? (
                      <>
                        <strong>Dein Zug.</strong> {readyUnits.length} Truppe(n) können noch handeln. Truppe anklicken, dann Feld (grün) oder Gegner (rot) wählen.
                      </>
                    ) : (
                      <>
                        <strong>Alle Truppen haben gehandelt.</strong> Beende den Zug – dann feuern die Wachtürme.
                      </>
                    ))}
                  {s.phase === 'enemy' && <>Die Truppen der Koalition rücken vor …</>}
                </p>
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5D9C2] pt-2">
              {s.phase === 'prep' && (
                <>
                  <button
                    type="button"
                    onClick={openQuiz}
                    disabled={s.quizUsed}
                    className={`${primaryBtn} border border-[#CDB88E] bg-[#F6EEDC] text-[#4B3F31] shadow-none hover:bg-[#EFE3C8]`}
                    title="Eine Geschichtsfrage: richtig = +8 Gold"
                  >
                    <ScrollText className="h-4 w-4 text-[#8A611B]" />
                    {s.quizUsed ? 'Kriegsrat beendet' : 'Kriegsrat (+8 Gold)'}
                  </button>
                  <button type="button" onClick={handleStartWave} className={`${primaryBtn} bg-gradient-to-b from-[#C7363E] to-[#9A1F27] text-white ring-2 ring-[#B8892E]/50 hover:-translate-y-0.5`}>
                    <Swords className="h-4 w-4" /> Welle {s.wave} starten
                  </button>
                </>
              )}
              {s.phase === 'player' && (
                <>
                  <button type="button" onClick={cycleReady} disabled={!readyUnits.length || busy} className={`${primaryBtn} border border-[#D8CBB3] bg-[#F4EDE0] text-[#4B3F31] shadow-none hover:bg-[#EAE0CC]`}>
                    <SkipForward className="h-4 w-4" /> Nächste Truppe
                  </button>
                  <button
                    type="button"
                    onClick={handleEndTurn}
                    disabled={busy}
                    className={`${primaryBtn} bg-[#2B231B] text-[#FFF8E8] hover:bg-[#3E3226] ${readyUnits.length === 0 ? 'siege-glow' : ''}`}
                  >
                    <Play className="h-4 w-4 fill-current" /> Zug beenden
                  </button>
                </>
              )}
              {s.phase === 'enemy' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7F2316]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Bitte warten …
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Seitenleiste */}
        <aside className="flex w-full flex-col gap-3 lg:w-[390px] lg:shrink-0 lg:overflow-y-auto lg:pr-0.5">
          {s.phase === 'prep' ? (
            <>
              <PanelCard title={`Nächste Welle: ${s.wave}`} icon={<Swords className="h-4 w-4 text-[#B0262E]" />}>
                <WavePreview s={s} />
              </PanelCard>
              <div className="flex rounded-xl border border-[#D4C5AA] bg-[#EAE0CC] p-0.5">
                {(
                  [
                    ['ausbau', 'Burg ausbauen', Hammer],
                    ['truppen', 'Truppen', Users],
                    ['artefakte', `Artefakte (${s.artifacts.length})`, Sparkles],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-all ${tab === id ? 'bg-[#1F3A7A] text-white shadow-xs' : 'text-[#5E503D] hover:text-[#2B231B]'}`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
              {tab === 'ausbau' && (
                <PanelCard
                  title="Burg ausbauen"
                  icon={<Castle className="h-4 w-4 text-[#1F3A7A]" />}
                  right={
                    <button
                      type="button"
                      onClick={() => act(repairCastleWithGold(s))}
                      disabled={s.castle.hp >= s.castle.maxHp || s.gold < REPAIR_COST}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E3EEE6] px-2 py-1 text-[11px] font-bold text-[#245A3E] hover:bg-[#D1E5D7] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Shield className="h-3 w-3" /> +{REPAIR_AMOUNT} LP für {REPAIR_COST} Gold
                    </button>
                  }
                >
                  <UpgradePanel s={s} onBuy={(id: SiegeUpgradeId) => act(buyUpgrade(s, id))} />
                </PanelCard>
              )}
              {tab === 'truppen' && (
                <PanelCard title="Truppen anwerben" icon={<Users className="h-4 w-4 text-[#1F3A7A]" />}>
                  <RecruitPanel s={s} onRecruit={(k: AnyUnitKind) => act(recruit(s, k))} />
                  <p className="mt-2 text-[11px] leading-snug text-[#7A6B56]">
                    Tipp: Truppe anklicken → <strong>Drill</strong> gibt +5 EP. Pioniere bauen pro Pause eine Schanze.
                  </p>
                </PanelCard>
              )}
              {tab === 'artefakte' && (
                <PanelCard title="Deine Artefakte" icon={<Sparkles className="h-4 w-4 text-[#C88A12]" />}>
                  <ArtifactShelf s={s} />
                </PanelCard>
              )}
            </>
          ) : (
            <>
              <PanelCard title={`Welle ${s.wave}`} icon={<Swords className="h-4 w-4 text-[#B0262E]" />}>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl bg-white/70 py-1.5">
                    <p className="text-[10px] font-bold text-[#7A6B56] uppercase">Auf dem Feld</p>
                    <p className="font-display text-xl font-bold text-[#7F2316]">{enemiesAlive}</p>
                  </div>
                  <div className="rounded-xl bg-white/70 py-1.5">
                    <p className="text-[10px] font-bold text-[#7A6B56] uppercase">Unterwegs</p>
                    <p className="font-display text-xl font-bold text-[#2B231B]">{pendingEnemies}</p>
                  </div>
                  <div className="rounded-xl bg-white/70 py-1.5">
                    <p className="text-[10px] font-bold text-[#7A6B56] uppercase">Besiegt</p>
                    <p className="font-display text-xl font-bold text-[#2E6B4B]">{s.stats.kills}</p>
                  </div>
                </div>
                {s.plan.boss && <p className="mt-2 rounded-lg bg-[#FBE3DE] px-2 py-1 text-[11px] font-bold text-[#7F2316]">⚔ Boss: {UNIT_CONFIG[s.plan.boss].name}</p>}
              </PanelCard>
              <PanelCard title="Verstärkung anwerben" icon={<Users className="h-4 w-4 text-[#1F3A7A]" />}>
                <RecruitPanel s={s} onRecruit={(k: AnyUnitKind) => act(recruit(s, k))} compact />
              </PanelCard>
              <PanelCard title={`Artefakte (${s.artifacts.length})`} icon={<Sparkles className="h-4 w-4 text-[#C88A12]" />}>
                <ArtifactShelf s={s} />
              </PanelCard>
            </>
          )}
          <PanelCard title="Kriegsbericht" icon={<ScrollText className="h-4 w-4 text-[#8A611B]" />}>
            <ul className="max-h-40 space-y-1 overflow-y-auto text-[11px] leading-snug text-[#4B3F31]">
              {log.slice(0, 12).map((l) => (
                <li key={l.id} className="border-b border-[#EFE6D4] pb-0.5 last:border-0">
                  {l.text}
                </li>
              ))}
            </ul>
          </PanelCard>
        </aside>
      </main>

      {/* Fenster */}
      {shownLevelUpUnit && (
        <LevelUpChoiceModal
          unit={shownLevelUpUnit}
          tiles={s.tiles}
          statsOverride={{ atk: unitStats(s, shownLevelUpUnit).atk, def: unitStats(s, shownLevelUpUnit).def }}
          onChoose={(stat: UpgradeStat) => commit(chooseUpgradeStat(gameRef.current!, shownLevelUpUnit.id, stat))}
        />
      )}
      {s.phase === 'reward' && !busy && modalReady && (
        <ArtifactChoiceModal
          s={s}
          onChoose={(id: ArtifactId) => {
            if (act(chooseArtifact(s, id))) {
              setTab('ausbau');
              setSelectedId(null);
              showToast(`Artefakt erhalten! Bereite dich auf Welle ${s.wave + 1} vor.`);
            }
          }}
          onReroll={() => act(rerollOffer(s))}
        />
      )}
      {s.phase === 'gameover' && gameOver && !busy && modalReady && (
        <GameOverModal
          s={s}
          isNewRecord={gameOver.isNew}
          best={gameOver.best}
          onRestart={() => startNew(s.difficulty)}
          onMenu={onExit}
        />
      )}
      {quiz && (
        <HistoryQuizModal
          open
          question={quiz}
          hint="Kriegsrat: Richtige Antwort = +8 Gold"
          onClose={() => setQuiz(null)}
          onAnswer={(correct: boolean) => {
            const cur = gameRef.current;
            if (cur) act(answerQuiz(cur, correct));
          }}
        />
      )}
      <SiegeHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};
