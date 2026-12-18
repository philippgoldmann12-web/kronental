import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SiegeMode } from './components/siege/SiegeMode';
import { useDelayedById } from './components/KillCinematics';
import {
  BookOpen,
  Bot,
  Coins,
  Dices,
  GraduationCap,
  Home,
  Sparkles,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BattleLogEntry,
  CityData,
  FactionId,
  FactionState,
  FloatingFX,
  GameHistoryState,
  HistoryQuestion,
  MapTile,
  PlayerSlotConfig,
  ScreenMode,
  Unit,
  UnitKind,
  AIDifficulty,
  UpgradeStat,
} from './types/game';
import { getNeighbors, hexKey, hexDistance } from './game/hexMath';
import {
  CITY_CONFIG,
  createFactionState,
  FACTION_TEMPLATES,
  getLevelTier,
  UNIT_CONFIG,
} from './game/unitConfig';
import {
  BATTLE_MAP_RADIUS,
  HISTORY_QUESTIONS,
  generateRandomBattlefield,
} from './game/mapGenerator';
import { HISTORY_QUIZ_QUESTIONS } from './game/historyQuestions';
import {
  awardUnitXp,
  calculateCombatPreview,
  getCityAttackDamage,
  createRecruitedUnit,
  getAttackableTargetIds,
  getEmpireBonuses,
  getReachableHexes,
  isUnitSlowed,
  processStatusEffects,
  applyPotionEffect,
  canUseSpecialAbility,
  executeSpecialAbility,
  decrementSpecialAbilityCooldowns,
  applyUnitUpgrade,
  UPGRADE_AMOUNT,
} from './game/combatEngine';
import { chooseAIUpgrade, chooseNextAIAction, getAIProfile } from './game/aiEngine';
import {
  createTutorialBattlefield,
  createTutorialScoutUnit,
  createTutorialQuizEnemy,
  TUTORIAL_MAP_RADIUS,
  TUTORIAL_STEPS,
} from './game/tutorialConfig';
import { soundEngine } from './utils/sound';
import { BattleBoard } from './components/BattleBoard';
import { ActionBar } from './components/ActionBar';
import { SidePanel } from './components/SidePanel';
import { TitleScreen } from './components/TitleScreen';
import { RulesModal } from './components/RulesModal';
import { VictoryModal } from './components/VictoryModal';
import { TurnHandoffOverlay } from './components/TurnHandoffOverlay';
import { HistoryQuestionModal } from './components/HistoryQuestionModal';
import { LeitfrageModal } from './components/LeitfrageModal';
import { PotionSelectionModal } from './components/PotionSelectionModal';
import { HistoryQuizModal } from './components/HistoryQuizModal';
import { SpecialAbilityModal } from './components/SpecialAbilityModal';
import { QuizChoiceModal } from './components/QuizChoiceModal';
import { LevelUpChoiceModal } from './components/LevelUpChoiceModal';

const STORAGE_TUTORIAL_KEY = 'kronental_war_tutorial_done_v1';

const DEFAULT_SLOTS: PlayerSlotConfig[] = [
  { id: 0, controller: 'human' },
  { id: 1, controller: 'ai', aiDifficulty: 'normal' },
];

export default function App() {
  // Navigation & Setup State
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [playerSlots, setPlayerSlots] = useState<PlayerSlotConfig[]>(DEFAULT_SLOTS);
  const [mapSeed, setMapSeed] = useState<number>(() => Math.floor(Math.random() * 900000) + 10000);
  const [mapSize, setMapSize] = useState<number>(BATTLE_MAP_RADIUS);

  // Core Battlefield State
  const [radius, setRadius] = useState<number>(BATTLE_MAP_RADIUS);
  const [tiles, setTiles] = useState<Map<string, MapTile>>(() => new Map());
  const [units, setUnits] = useState<Unit[]>([]);
  const [factions, setFactions] = useState<FactionState[]>([
    createFactionState(0, 'human'),
    createFactionState(1, 'ai'),
  ]);
  const [activeFactionIdx, setActiveFactionIdx] = useState<number>(0);
  const [round, setRound] = useState<number>(1);
  const [winner, setWinner] = useState<FactionState | null>(null);

  // Selection & UI Interaction State
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [potionSelectionTarget, setPotionSelectionTarget] = useState<{ unitId: string; q: number; r: number } | null>(null);
  const [showPotionSelection, setShowPotionSelection] = useState(false);
  const [selectedCityKey, setSelectedCityKey] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [specialAbilityTarget, setSpecialAbilityTarget] = useState<{ unitId: string; q: number; r: number; attackerId: string } | null>(null);
  const [showSpecialAbilityModal, setShowSpecialAbilityModal] = useState(false);
  const [quizState, setQuizState] = useState<{ question: any; targetUnitId: string; attackerId: string; q: number; r: number } | null>(null);
  const [showQuizModalOpen, setShowQuizModalOpen] = useState(false);
  const [showQuizChoiceModal, setShowQuizChoiceModal] = useState(false);
  const [quizChoiceTarget, setQuizChoiceTarget] = useState<{ unitId: string; q: number; r: number; attackerId: string } | null>(null);

  // Hotseat Handoff State
  const [handoffState, setHandoffState] = useState<{
    faction: FactionState;
    income: number;
  } | null>(null);

  // Tutorial State
  const [tutorialStepIndex, setTutorialStepIndex] = useState<number>(0);
  const [tutorialNudge, setTutorialNudge] = useState<string | null>(null);
  const [tutorialCompleted, setTutorialCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_TUTORIAL_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // History Education State (Französische Revolution)
  const [historyState, setHistoryState] = useState<GameHistoryState>({
    answeredQuestions: [],
    leitfrageAnswer: null,
    leitfrageAnswered: false,
  });
  const [pendingHistoryQuestion, setPendingHistoryQuestion] = useState<
    HistoryQuestion | null
  >(null);
  /** Captures that wait for a history answer before completing */
  const pendingCaptureRef = useRef<{
    unitId: string;
    factionId: FactionId;
  } | null>(null);

  // Visual FX, Battle Log & Modals
  const [floatingFX, setFloatingFX] = useState<FloatingFX[]>([]);
  const [recentlyHitUnitId, setRecentlyHitUnitId] = useState<string | null>(null);
  const [newlySpawnedUnitId, setNewlySpawnedUnitId] = useState<string | null>(null);
  const [battleLog, setBattleLog] = useState<BattleLogEntry[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [rulesOpen, setRulesOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const fxIdRef = useRef(1);
  const logIdRef = useRef(1);
  const toastIdRef = useRef(1);

  const activeFaction: FactionState = factions[activeFactionIdx] ?? factions[0];
  const activeTutorialStep =
    screen === 'tutorial' ? TUTORIAL_STEPS[tutorialStepIndex] : undefined;

  const pushFX = useCallback(
    (q: number, r: number, text: string, tone: FloatingFX['tone'], subtext?: string) => {
      const id = fxIdRef.current++;
      setFloatingFX((prev) => [...prev, { id, q, r, text, tone, subtext }]);
      window.setTimeout(() => {
        setFloatingFX((prev) => prev.filter((item) => item.id !== id));
      }, 1500);
    },
    []
  );

  const pushLog = useCallback(
    (text: string, factionId: FactionId | null, currentRound: number) => {
      const id = logIdRef.current++;
      setBattleLog((prev) => [{ id, round: currentRound, text, factionId }, ...prev].slice(0, 16));
    },
    []
  );

  const showToast = useCallback((text: string) => {
    const id = toastIdRef.current++;
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 2700);
  }, []);

  // Setup Controls
  const handleChangePlayerCount = useCallback((count: 2 | 3 | 4) => {
    soundEngine.playSelect();
    setPlayerSlots((prev) => {
      const next: PlayerSlotConfig[] = [];
      for (let i = 0; i < count; i++) {
        const fid = i as FactionId;
        const existing = prev.find((p) => p.id === fid);
        next.push(
          existing ?? {
            id: fid,
            controller: i === 0 ? 'human' : 'ai',
            aiDifficulty: 'normal',
          }
        );
      }
      return next;
    });
  }, []);

  const handleToggleSlotController = useCallback((id: FactionId) => {
    soundEngine.playSelect();
    setPlayerSlots((prev) =>
      prev.map((slot) =>
        slot.id === id
          ? {
              ...slot,
              controller: slot.controller === 'human' ? 'ai' : 'human',
              aiDifficulty: slot.aiDifficulty ?? 'normal',
            }
          : slot
      )
    );
  }, []);

  const handleChangeAIDifficulty = useCallback(
    (id: FactionId, difficulty: AIDifficulty) => {
      soundEngine.playSelect();
      setPlayerSlots((prev) =>
        prev.map((slot) =>
          slot.id === id ? { ...slot, aiDifficulty: difficulty } : slot
        )
      );
    },
    []
  );

  const handleRerollMapSeed = useCallback(() => {
    soundEngine.playSelect();
    setMapSeed(Math.floor(Math.random() * 900000) + 10000);
  }, []);

  // Launch Battle with chosen slots & seed
  const launchBattle = useCallback(
    (slotsToUse: PlayerSlotConfig[], seedToUse: number) => {
      soundEngine.playCapture();
      const generated = generateRandomBattlefield(slotsToUse, seedToUse, mapSize);
      const createdFactions = slotsToUse.map((s) =>
        createFactionState(
          s.id,
          s.controller,
          s.controller === 'ai' ? Math.max(0, 6 + getAIProfile(s.aiDifficulty).startGoldBonus) : 6,
          s.aiDifficulty
        )
      );

      setScreen('battle');
      setRadius(generated.radius);
      setTiles(generated.tiles);
      setUnits(generated.units);
      setFactions(createdFactions);
      setActiveFactionIdx(0);
      setRound(1);
      setWinner(null);
      setSelectedUnitId(null);
      setSelectedCityKey(null);
      setHoveredKey(null);
      setHandoffState(null);
      setFloatingFX([]);
      setHistoryState({ answeredQuestions: [], leitfrageAnswer: null, leitfrageAnswered: false });
      setPendingHistoryQuestion(null);
      pendingCaptureRef.current = null;
      setBattleLog([
        {
          id: logIdRef.current++,
          round: 1,
          text: `Zufallskarte #${seedToUse % 10000} geladen — ${slotsToUse.length} Reiche im Krieg!`,
          factionId: null,
        },
      ]);
      setToast(null);
    },
    [mapSize]
  );

  const handleStartConfiguredBattle = useCallback(() => {
    launchBattle(playerSlots, mapSeed);
  }, [launchBattle, playerSlots, mapSeed]);

  const handleStartQuickDuel = useCallback(() => {
    const slots: PlayerSlotConfig[] = [
      { id: 0, controller: 'human' },
      { id: 1, controller: 'ai' },
    ];
    const seed = Math.floor(Math.random() * 900000) + 10000;
    setPlayerSlots(slots);
    setMapSeed(seed);
    launchBattle(slots, seed);
  }, [launchBattle]);

  const handleStartFourPlayerWar = useCallback(() => {
    const slots: PlayerSlotConfig[] = [
      { id: 0, controller: 'human' },
      { id: 1, controller: 'ai' },
      { id: 2, controller: 'ai' },
      { id: 3, controller: 'ai' },
    ];
    const seed = Math.floor(Math.random() * 900000) + 10000;
    setPlayerSlots(slots);
    setMapSeed(seed);
    launchBattle(slots, seed);
  }, [launchBattle]);

  const handlePlayNewRandomMap = useCallback(() => {
    const freshSeed = Math.floor(Math.random() * 900000) + 10000;
    setMapSeed(freshSeed);
    launchBattle(playerSlots, freshSeed);
  }, [launchBattle, playerSlots]);

  // Launch 6-step Interactive Combat Tutorial
  const startTutorial = useCallback(() => {
    soundEngine.playSelect();
    const { tiles: tutTiles, units: tutUnits } = createTutorialBattlefield();
    setScreen('tutorial');
    setRadius(TUTORIAL_MAP_RADIUS);
    setTiles(tutTiles);
    setUnits(tutUnits);
    setFactions([
      createFactionState(0, 'human', 6),
      createFactionState(1, 'ai', 6),
    ]);
    setActiveFactionIdx(0);
    setRound(1);
    setWinner(null);
    setTutorialStepIndex(0);
    setTutorialNudge(null);
    setSelectedUnitId(null);
    setSelectedCityKey(null);
    setHoveredKey(null);
    setHandoffState(null);
    setFloatingFX([]);
    setBattleLog([]);
    setToast(null);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.enabled = next;
      if (next) soundEngine.playSelect();
      return next;
    });
  }, []);

  // Derived selection & combat ranges
  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId && u.hp > 0) ?? null,
    [units, selectedUnitId]
  );

  const selectedCityTile = useMemo(
    () => (selectedCityKey ? tiles.get(selectedCityKey) ?? null : null),
    [selectedCityKey, tiles]
  );

  const isSelectedCityOccupied = useMemo(() => {
    if (!selectedCityKey) return false;
    return units.some((u) => u.hp > 0 && hexKey(u.q, u.r) === selectedCityKey);
  }, [selectedCityKey, units]);

  const isHumanTurnInteractive =
    !winner &&
    !handoffState &&
    (screen === 'tutorial'
      ? activeTutorialStep?.actionKind !== 'complete'
      : screen === 'battle' && activeFaction.controller === 'human');

  // Truppe, die nach einem Stufenaufstieg noch einen Bonus wählen darf
  // (erscheint erst, wenn kein anderes Fenster offen ist).
  const levelUpUnit = useMemo(() => {
    if (!isHumanTurnInteractive) return null;
    if (
      pendingHistoryQuestion ||
      showPotionSelection ||
      showSpecialAbilityModal ||
      showQuizModalOpen ||
      showQuizChoiceModal ||
      rulesOpen
    ) {
      return null;
    }
    return (
      units.find((u) => u.hp > 0 && u.owner === activeFaction.id && (u.pendingUpgrades ?? 0) > 0) ?? null
    );
  }, [
    isHumanTurnInteractive,
    pendingHistoryQuestion,
    showPotionSelection,
    showSpecialAbilityModal,
    showQuizModalOpen,
    showQuizChoiceModal,
    rulesOpen,
    units,
    activeFaction.id,
  ]);

  const handleChooseUpgrade = useCallback(
    (unitId: string, stat: UpgradeStat) => {
      const unit = units.find((u) => u.id === unitId);
      if (!unit) return;
      const label = stat === 'hp' ? 'Leben' : stat === 'atk' ? 'Angriff' : 'Verteidigung';
      setUnits((prev) => prev.map((u) => (u.id === unitId ? applyUnitUpgrade(u, stat) : u)));
      soundEngine.playLevelUp();
      pushFX(unit.q, unit.r, `+${UPGRADE_AMOUNT} ${label}`, 'levelup');
      if (unit.owner !== null) {
        pushLog(
          `${UNIT_CONFIG[unit.kind].name} (Stufe ${unit.level}) wählt +${UPGRADE_AMOUNT} ${label}.`,
          unit.owner,
          round
        );
      }
    },
    [units, pushFX, pushLog, round]
  );

  // Erst kurz den Abschuss zeigen, dann das Auswahlfenster
  const shownLevelUpUnit = useDelayedById(levelUpUnit);

  const reachableHexes = useMemo(() => {
    if (
      !isHumanTurnInteractive ||
      !selectedUnit ||
      selectedUnit.owner !== activeFaction.id
    ) {
      return new Set<string>();
    }
    const raw = getReachableHexes(selectedUnit, tiles, units);
    // In tutorial, narrow reachable display strictly to the guided step target when appropriate
    if (screen === 'tutorial' && activeTutorialStep) {
      if (
        (activeTutorialStep.actionKind === 'move' ||
          activeTutorialStep.actionKind === 'capture' ||
          activeTutorialStep.actionKind === 'siege') &&
        activeTutorialStep.highlightTargetHex
      ) {
        return raw.has(activeTutorialStep.highlightTargetHex)
          ? new Set([activeTutorialStep.highlightTargetHex])
          : new Set<string>();
      }
      return new Set<string>();
    }
    return raw;
  }, [
    isHumanTurnInteractive,
    selectedUnit,
    activeFaction.id,
    tiles,
    units,
    screen,
    activeTutorialStep,
  ]);

  const attackableTargetIds = useMemo(() => {
    if (
      !isHumanTurnInteractive ||
      !selectedUnit ||
      selectedUnit.owner !== activeFaction.id
    ) {
      return new Set<string>();
    }
    const raw = getAttackableTargetIds(selectedUnit, units);
    if (screen === 'tutorial' && activeTutorialStep) {
      if (
        activeTutorialStep.actionKind === 'attack' ||
        activeTutorialStep.actionKind === 'kill_levelup' ||
        activeTutorialStep.actionKind === 'ranged_attack' ||
        activeTutorialStep.actionKind === 'quiz_attack'
      ) {
        return raw;
      }
      return new Set<string>();
    }
    return raw;
  }, [
    isHumanTurnInteractive,
    selectedUnit,
    activeFaction.id,
    units,
    screen,
    activeTutorialStep,
  ]);

  const readyUnits = useMemo(() => {
    return units.filter(
      (u) => u.hp > 0 && u.owner === activeFaction.id && !u.hasAttacked
    );
  }, [units, activeFaction.id]);

  // Helper: evaluate faction eliminations & winner after any combat or city capture
  const evaluateVictoryAndEliminations = useCallback(
    (nextTiles: Map<string, MapTile>, nextUnits: Unit[], currentFactions: FactionState[]) => {
      if (screen !== 'battle') return currentFactions;

      const updatedFactions = currentFactions.map((f) => {
        if (f.eliminated) return f;
        const hasCity = Array.from(nextTiles.values()).some(
          (t) => t.city && t.city.owner === f.id
        );
        const hasUnit = nextUnits.some((u) => u.hp > 0 && u.owner === f.id);
        if (!hasCity && !hasUnit) {
          pushLog(`${f.name} wurde vollständig besiegt!`, f.id, round);
          return { ...f, eliminated: true };
        }
        return f;
      });

      const survivors = updatedFactions.filter((f) => !f.eliminated);
      if (survivors.length === 1) {
        setWinner(survivors[0]);
        soundEngine.playLevelUp();
      }
      return updatedFactions;
    },
    [screen, pushLog, round]
  );

  // CORE ACTION 1: Move Unit (and capture city if landing on neutral/enemy city)
  /**
   * Nach einer Eroberung durch einen menschlichen Spieler: Geschichtsfrage der Stadt
   * stellen (jede Frage einmal pro Reich und Partie). Richtige Antwort = +1 EP.
   */
  const askCityHistoryQuestion = useCallback(
    (city: CityData, unitId: string, factionId: FactionId) => {
      if (screen !== 'battle' || !city.historyQuestionId) return;
      const faction = factions.find((f) => f.id === factionId);
      if (!faction || faction.controller !== 'human') return;
      const question = HISTORY_QUESTIONS.find((hq) => hq.id === city.historyQuestionId);
      if (!question) return;
      const alreadyAnswered = historyState.answeredQuestions.some(
        (a) => a.questionId === question.id && a.factionId === factionId
      );
      if (alreadyAnswered) return;
      pendingCaptureRef.current = { unitId, factionId };
      setPendingHistoryQuestion(question);
    },
    [screen, factions, historyState.answeredQuestions]
  );

  const executeMoveUnit = useCallback(
    (unitId: string, toQ: number, toR: number) => {
      const unit = units.find((u) => u.id === unitId && u.hp > 0);
      if (!unit) return;

      const destKey = hexKey(toQ, toR);
      const destTile = tiles.get(destKey);
      if (!destTile) return;

      let nextTiles = tiles;
      let capturedCityName: string | null = null;
      let capturedBonusText: string | null = null;
      let capturedXp = 0;

      let movedUnit: Unit = {
        ...unit,
        q: toQ,
        r: toR,
        hasMoved: true,
        hasAttacked: false,
      };

      let newUnits = units;

      // Attack city when marching onto it - deal damage based on unit ATK
      if (destTile.city && destTile.city.owner !== unit.owner && unit.owner !== null) {
        const cityCfg = CITY_CONFIG[destTile.city.kind];
        const cityDamage = getCityAttackDamage(unit, tiles);

        nextTiles = new Map(tiles);
        const newCityHp = Math.max(0, destTile.city.hp - cityDamage);
        const cityDefeated = newCityHp <= 0;

        const updatedTile: MapTile = {
          ...destTile,
          city: {
            ...destTile.city,
            // Eingenommene Städte starten mit vollen LP für den neuen Besitzer
            hp: cityDefeated ? destTile.city.maxHp : newCityHp,
            owner: cityDefeated ? unit.owner : destTile.city.owner,
          },
        };
        nextTiles.set(destKey, updatedTile);

        if (cityDefeated) {
          capturedCityName = destTile.city.name;
          capturedBonusText = cityCfg.shortBonus;
          capturedXp = 2;
          pushFX(toQ, toR, 'Stadt eingenommen!', 'capture', `${cityCfg.shortBonus}`);
          movedUnit.hasAttacked = true;
        } else {
          pushFX(toQ, toR, `-${cityDamage} Stadt-LP`, 'damage', `${newCityHp}/${destTile.city.maxHp}`);
          // Unit stays on the city hex but doesn't capture yet
          // Set hasAttacked = true so the unit can't attack again this turn
          movedUnit.hasAttacked = true;
        }

      }

      let leveledUp = false;
      let newLevel = movedUnit.level;
      if (capturedXp > 0) {
        const res = awardUnitXp(movedUnit, capturedXp);
        movedUnit = res.updated;
        leveledUp = res.leveledUp;
        newLevel = res.newLevel;
      }

      const nextUnits = newUnits.map((u) => (u.id === unit.id ? movedUnit : u));

      // Handle Tutorial step transitions for move & capture
      if (screen === 'tutorial' && activeTutorialStep) {
        if (activeTutorialStep.actionKind === 'move') {
          soundEngine.playMarch();
          // Refresh unit so player can immediately march into the city in Step 2!
          const refreshed = nextUnits.map((u) =>
            u.id === movedUnit.id ? { ...u, hasMoved: false, hasAttacked: false } : u
          );
          setUnits(refreshed);
          setSelectedUnitId(movedUnit.id);
          setTutorialStepIndex(1);
          setTutorialNudge(null);
          showToast(activeTutorialStep.successToast);
          return;
        }
        if (activeTutorialStep.actionKind === 'siege') {
          soundEngine.playAttack(true);
          setTiles(nextTiles);
          setUnits(nextUnits);
          setSelectedUnitId(null);
          setTutorialStepIndex(9);
          setTutorialNudge(null);
          setTutorialCompleted(true);
          try {
            localStorage.setItem(STORAGE_TUTORIAL_KEY, 'true');
          } catch {
            // ignore storage errors
          }
          window.setTimeout(() => soundEngine.playLevelUp(), 260);
          showToast(activeTutorialStep.successToast);
          return;
        }
        if (activeTutorialStep.actionKind === 'capture') {
          soundEngine.playCapture();
          pushFX(toQ, toR, `${capturedCityName} erobert!`, 'capture', '+1 ATK · +2 EP');
          // Refresh unit so player can immediately attack the red warrior in Step 3!
          const refreshed = nextUnits.map((u) =>
            u.id === movedUnit.id ? { ...u, hasMoved: false, hasAttacked: false } : u
          );
          setTiles(nextTiles);
          setUnits(refreshed);
          setSelectedUnitId(movedUnit.id);
          setTutorialStepIndex(2);
          setTutorialNudge(null);
          showToast(activeTutorialStep.successToast);
          return;
        }
      }

      setTiles(nextTiles);
      setUnits(nextUnits);

      if (capturedCityName) {
        soundEngine.playCapture();
        pushFX(toQ, toR, `${capturedCityName} erobert!`, 'capture', capturedBonusText ?? '+2 EP');
        if (leveledUp) {
          window.setTimeout(() => {
            soundEngine.playLevelUp();
            pushFX(toQ, toR, `★ STUFE ${newLevel}!`, 'levelup', getLevelTier(newLevel).title);
          }, 260);
        }
        const factionName =
          unit.owner !== null ? FACTION_TEMPLATES[unit.owner].shortName : 'Neutral';
        pushLog(
          `${factionName} erobert ${capturedCityName} (${capturedBonusText})!`,
          unit.owner,
          round
        );
        if (unit.owner === activeFaction.id && activeFaction.controller === 'human') {
          showToast(`${capturedCityName} erobert! Bonus: ${capturedBonusText}`);
        }
        if (destTile.city && unit.owner !== null) {
          askCityHistoryQuestion(destTile.city, unit.id, unit.owner);
        }
      } else {
        soundEngine.playMarch();
      }

      const nextFactions = evaluateVictoryAndEliminations(nextTiles, nextUnits, factions);
      setFactions(nextFactions);

      // Keep unit selected if it can still attack right after moving
      if (unit.owner === activeFaction.id && activeFaction.controller === 'human') {
        const postTargets = getAttackableTargetIds(movedUnit, nextUnits);
        setSelectedUnitId(postTargets.size > 0 ? movedUnit.id : movedUnit.id);
        setSelectedCityKey(null);
      }
    },
    [
      units,
      tiles,
      screen,
      activeTutorialStep,
      pushFX,
      showToast,
      pushLog,
      round,
      activeFaction,
      evaluateVictoryAndEliminations,
      factions,
      askCityHistoryQuestion,
    ]
  );

  /** Antwort auf eine Stadtfrage: speichern, bei richtiger Antwort +1 EP für die Eroberer-Truppe. */
  const resolveHistoryQuestion = useCallback(
    (correct: boolean) => {
      const question = pendingHistoryQuestion;
      const pending = pendingCaptureRef.current;
      if (!question || !pending) return;
      pendingCaptureRef.current = null; // nur einmal werten

      setHistoryState((prev) => ({
        ...prev,
        answeredQuestions: [
          ...prev.answeredQuestions,
          {
            questionId: question.id,
            correct,
            chosenIndex: correct ? question.correctIndex : (question.correctIndex + 1) % 3,
            answeredAtRound: round,
            factionId: pending.factionId,
            kind: 'stadt',
          },
        ],
      }));

      const unit = units.find((u) => u.id === pending.unitId && u.hp > 0);
      if (correct && unit) {
        const res = awardUnitXp(unit, 1);
        setUnits((prev) =>
          prev.map((u) => (u.id === unit.id && u.hp > 0 ? awardUnitXp(u, 1).updated : u))
        );
        pushFX(unit.q, unit.r, '+1 EP', 'xp', 'Geschichtswissen');
        if (res.leveledUp) {
          window.setTimeout(() => {
            soundEngine.playLevelUp();
            pushFX(unit.q, unit.r, `★ STUFE ${res.newLevel}!`, 'levelup', getLevelTier(res.newLevel).title);
          }, 260);
        }
      }
      pushLog(
        `${FACTION_TEMPLATES[pending.factionId].shortName} beantwortet die Geschichtsfrage zu ${question.cityName}: ${correct ? 'richtig (+1 EP)' : 'falsch'}`,
        pending.factionId,
        round
      );
    },
    [pendingHistoryQuestion, round, units, pushFX, pushLog]
  );

  // CORE ACTION 2: Execute Combat Attack + XP + Soldier Level-Up
  const executeAttack = useCallback(
    (attackerId: string, defenderId: string) => {
      const attacker = units.find((u) => u.id === attackerId && u.hp > 0);
      const defender = units.find((u) => u.id === defenderId && u.hp > 0);
      if (!attacker || !defender) return;

      const preview = calculateCombatPreview(attacker, defender, tiles);
      const isRanged = UNIT_CONFIG[attacker.kind].range > 1;
      soundEngine.playAttack(isRanged);

      // Visual shake on defender
      setRecentlyHitUnitId(defender.id);
      window.setTimeout(() => setRecentlyHitUnitId(null), 360);

      pushFX(
        defender.q,
        defender.r,
        `-${preview.damageToDefender} LP`,
        'damage',
        preview.defenderDies ? 'BESIEGT!' : undefined
      );

      let updatedDefender: Unit = {
        ...defender,
        hp: Math.max(0, defender.hp - preview.damageToDefender),
      };

      let updatedAttacker: Unit = {
        ...attacker,
        hp: Math.max(0, attacker.hp - preview.damageToAttacker),
        hasMoved: true,
        hasAttacked: true,
      };

      if (preview.canCounter && preview.damageToAttacker > 0) {
        window.setTimeout(() => {
          pushFX(
            attacker.q,
            attacker.r,
            `-${preview.damageToAttacker} LP`,
            'damage',
            'Gegenschlag'
          );
        }, 180);
      }

      // Award XP & automatic Level-Up to surviving Attacker
      let attackerLeveled = false;
      let attackerNewLevel = updatedAttacker.level;
      if (updatedAttacker.hp > 0 && preview.xpGainAttacker > 0) {
        const res = awardUnitXp(updatedAttacker, preview.xpGainAttacker);
        updatedAttacker = res.updated;
        attackerLeveled = res.leveledUp;
        attackerNewLevel = res.newLevel;
      }

      // Award +1 defensive XP to surviving Defender
      if (updatedDefender.hp > 0 && defender.owner !== null) {
        const defEmpire = getEmpireBonuses(tiles, defender.owner);
        const defRes = awardUnitXp(updatedDefender, 1 + defEmpire.bonusCombatXp);
        updatedDefender = defRes.updated;
        if (defRes.leveledUp) {
          window.setTimeout(() => {
            pushFX(
              updatedDefender.q,
              updatedDefender.r,
              `★ STUFE ${defRes.newLevel}!`,
              'levelup',
              getLevelTier(defRes.newLevel).title
            );
          }, 360);
        }
      }

      if (attackerLeveled) {
        window.setTimeout(() => {
          soundEngine.playLevelUp();
          pushFX(
            updatedAttacker.q,
            updatedAttacker.r,
            `★ STUFE ${attackerNewLevel}!`,
            'levelup',
            getLevelTier(attackerNewLevel).title
          );
        }, 280);
      } else if (updatedAttacker.hp > 0 && preview.xpGainAttacker > 0) {
        window.setTimeout(() => {
          pushFX(
            updatedAttacker.q,
            updatedAttacker.r,
            `+${preview.xpGainAttacker} EP`,
            'xp'
          );
        }, 240);
      }

      const nextUnits = units
        .map((u) => {
          if (u.id === updatedAttacker.id) return updatedAttacker;
          if (u.id === updatedDefender.id) return updatedDefender;
          return u;
        })
        .filter((u) => u.hp > 0);

      // Tutorial step progression for attack, kill_levelup, and ranged_attack
      if (screen === 'tutorial' && activeTutorialStep) {
        if (activeTutorialStep.actionKind === 'attack') {
          // Refresh newly leveled Level-2 Krieger so player can finish off the enemy in Step 4!
          const refreshed = nextUnits.map((u) =>
            u.id === updatedAttacker.id ? { ...u, hasMoved: false, hasAttacked: false } : u
          );
          setUnits(refreshed);
          setSelectedUnitId(updatedAttacker.id);
          setTutorialStepIndex(3);
          setTutorialNudge(null);
          showToast(activeTutorialStep.successToast);
          return;
        }
        if (activeTutorialStep.actionKind === 'kill_levelup') {
          setUnits(nextUnits);
          setSelectedUnitId(null);
          setSelectedCityKey(null);
          setTutorialStepIndex(4);
          setTutorialNudge(null);
          showToast(activeTutorialStep.successToast);
          return;
        }
        if (activeTutorialStep.actionKind === 'ranged_attack') {
          // Schritt 7: Krieger wieder bereit machen, Sansculotte erscheint im Wald
          const quizEnemy = createTutorialQuizEnemy();
          setUnits([
            ...nextUnits.map((u) =>
              u.id === 'tut-krieger' ? { ...u, hasMoved: false, hasAttacked: false } : u
            ),
            quizEnemy,
          ]);
          setSelectedUnitId(null);
          setTutorialStepIndex(6);
          setTutorialNudge(null);
          showToast(activeTutorialStep.successToast);
          return;
        }
        if (activeTutorialStep.actionKind === 'quiz_attack') {
          // Normaler Angriff statt Geschichtsfrage: trotzdem weiter
          setUnits(nextUnits);
          setSelectedUnitId(null);
          setTutorialStepIndex(7);
          setTutorialNudge(null);
          showToast('Normal angegriffen. Tipp: Mit der Geschichtsfrage gibt es keinen Gegenschlag!');
          return;
        }
      }

      setUnits(nextUnits);
      setHoveredKey(null);

      // Battle Chronicle Log
      const atkLabel = UNIT_CONFIG[attacker.kind].name;
      const defLabel = UNIT_CONFIG[defender.kind].name;
      if (preview.defenderDies) {
        pushLog(
          `${atkLabel} besiegt feindlichen ${defLabel}${
            attackerLeveled ? ` & steigt auf Stufe ${attackerNewLevel} auf!` : '!'
          }`,
          attacker.owner,
          round
        );
      } else if (attackerLeveled) {
        pushLog(
          `${atkLabel} steigt im Kampf auf Stufe ${attackerNewLevel} (${getLevelTier(attackerNewLevel).title}) auf!`,
          attacker.owner,
          round
        );
      }

      const nextFactions = evaluateVictoryAndEliminations(tiles, nextUnits, factions);
      setFactions(nextFactions);
    },
    [
      units,
      tiles,
      pushFX,
      screen,
      activeTutorialStep,
      showToast,
      pushLog,
      round,
      evaluateVictoryAndEliminations,
      factions,
    ]
  );

  // CORE ACTION 3: Recruit Unit in an Owned Unoccupied City
  const executeRecruit = useCallback(
    (cityKey: string, kind: UnitKind, factionId: FactionId) => {
      const tile = tiles.get(cityKey);
      if (!tile?.city || tile.city.owner !== factionId) return;
      const occupied = units.some((u) => u.hp > 0 && hexKey(u.q, u.r) === cityKey);
      if (occupied) return;

      const faction = factions.find((f) => f.id === factionId);
      const cost = UNIT_CONFIG[kind].cost;
      if (!faction || faction.gold < cost) return;

      soundEngine.playRecruit();

      const isTutorialRecruit =
        screen === 'tutorial' && activeTutorialStep?.actionKind === 'recruit';

      const recruitedUnit = createRecruitedUnit(
        kind,
        factionId,
        tile.q,
        tile.r,
        tiles,
        isTutorialRecruit // In tutorial Step 5, newly recruited archer is ready right away for Step 6!
      );
      // Starke KI-Stufen (Napoleon) rekrutieren erfahrene Truppen
      const recruitXp =
        faction.controller === 'ai' ? getAIProfile(faction.aiDifficulty).recruitXp : 0;
      const newUnit =
        recruitXp > 0 ? awardUnitXp(recruitedUnit, recruitXp).updated : recruitedUnit;

      setNewlySpawnedUnitId(newUnit.id);
      window.setTimeout(() => setNewlySpawnedUnitId(null), 420);

      pushFX(
        tile.q,
        tile.r,
        UNIT_CONFIG[kind].name,
        'recruit',
        newUnit.xp > 0 ? `+${newUnit.xp} Start-EP` : 'Rekrutiert!'
      );

      setFactions((prev) =>
        prev.map((f) => (f.id === factionId ? { ...f, gold: f.gold - cost } : f))
      );

      if (isTutorialRecruit) {
        const scout = createTutorialScoutUnit();
        setUnits((prev) => [...prev, newUnit, scout]);
        setSelectedCityKey(null);
        setSelectedUnitId(newUnit.id);
        setTutorialStepIndex(5);
        setTutorialNudge(null);
        showToast(activeTutorialStep.successToast);
        return;
      }

      setUnits((prev) => [...prev, newUnit]);
      setSelectedCityKey(null);
      setSelectedUnitId(newUnit.id);
      pushLog(
        `${faction.shortName} rekrutiert ${UNIT_CONFIG[kind].name} in ${tile.city.name}.`,
        factionId,
        round
      );
    },
    [tiles, units, factions, screen, activeTutorialStep, pushFX, showToast, pushLog, round]
  );

  // Rest & Heal (+2 LP) for an unmoved injured soldier
  const handleRestUnit = useCallback(() => {
    if (!selectedUnit || selectedUnit.owner !== activeFaction.id) return;
    if (selectedUnit.hasMoved || selectedUnit.hasAttacked) return;
    if (selectedUnit.hp >= selectedUnit.maxHp) return;

    const healed = Math.min(selectedUnit.maxHp - selectedUnit.hp, 2);
    soundEngine.playRecruit();
    pushFX(selectedUnit.q, selectedUnit.r, `+${healed} LP`, 'heal', 'Ausgeruht');

    setUnits((prev) =>
      prev.map((u) =>
        u.id === selectedUnit.id
          ? { ...u, hp: u.hp + healed, hasMoved: true, hasAttacked: true }
          : u
      )
    );
  }, [selectedUnit, activeFaction.id, pushFX]);

  // Execute special ability for level 5+ units
  const executeSpecialAbilityAction = useCallback(
    (useSpecial: boolean) => {
      if (!specialAbilityTarget) return;
      const { unitId: targetUnitId, q: targetQ, r: targetR, attackerId } = specialAbilityTarget;
      const attacker = units.find((u) => u.id === attackerId);
      const targetUnit = units.find((u) => u.id === targetUnitId);
      if (!attacker || !targetUnit) return;

      if (useSpecial) {
        const result = executeSpecialAbility(attacker, targetQ, targetR, units);
        setUnits(result.units);
        result.logMessages.forEach((msg: string) => pushLog(msg, attacker.owner, round));
        result.fx.forEach((f) => pushFX(f.q, f.r, f.text, f.tone));
      } else {
        executeAttack(attackerId, targetUnitId);
      }

      setSpecialAbilityTarget(null);
      setShowSpecialAbilityModal(false);
      setSelectedUnitId(null);
      setHoveredKey(null);
    },
    [specialAbilityTarget, units, round, pushLog, pushFX, executeAttack]
  );

  /**
   * Plaque Doctor setzt eine Phiole ein (Mensch und KI).
   * Gift/Verlangsamen zielen auf einen Feind, Heilung auf eine verwundete eigene
   * Einheit im Umkreis 2 um das Ziel. Gibt `false` zurück, wenn nichts passiert.
   */
  const executePotion = useCallback(
    (casterId: string, targetUnitId: string, potionType: 'gift' | 'verlangsamen' | 'heilung'): boolean => {
      const caster = units.find((u) => u.id === casterId && u.hp > 0);
      const targetUnit = units.find((u) => u.id === targetUnitId && u.hp > 0);
      if (!caster || !targetUnit) return false;

      let targetQ = targetUnit.q;
      let targetR = targetUnit.r;
      if (potionType === 'heilung') {
        const injured = units
          .filter(
            (u) =>
              u.owner === caster.owner &&
              u.hp > 0 &&
              u.hp < u.maxHp &&
              hexDistance({ q: u.q, r: u.r }, { q: targetUnit.q, r: targetUnit.r }) <= 2
          )
          .sort(
            (a, b) =>
              hexDistance({ q: a.q, r: a.r }, { q: targetUnit.q, r: targetUnit.r }) -
              hexDistance({ q: b.q, r: b.r }, { q: targetUnit.q, r: targetUnit.r })
          );
        if (injured.length === 0) return false;
        targetQ = injured[0].q;
        targetR = injured[0].r;
      } else if (targetUnit.owner === caster.owner) {
        return false;
      }

      const { units: newUnits, logMessages, fx: potionFX } = applyPotionEffect(
        units,
        potionType,
        targetQ,
        targetR,
        caster.owner
      );
      setUnits(
        newUnits.map((u) => (u.id === caster.id ? { ...u, hasMoved: true, hasAttacked: true } : u))
      );
      const potionName =
        potionType === 'gift' ? 'Giftflasche' : potionType === 'verlangsamen' ? 'Verlangsamung' : 'Heilflasche';
      if (caster.owner !== null) {
        pushLog(`${FACTION_TEMPLATES[caster.owner].shortName}: Plaque Doctor nutzt ${potionName}.`, caster.owner, round);
      }
      logMessages.forEach((msg) => pushLog(msg, caster.owner, round));
      potionFX.forEach((f) => pushFX(f.q, f.r, f.text, f.tone));
      soundEngine.playAttack(true);
      return true;
    },
    [units, pushFX, pushLog, round]
  );

  // Execute a potion action for Plaque Doctor (Spieler-Auswahl)
  const executePotionAction = useCallback(
    (potionType: 'gift' | 'verlangsamen' | 'heilung') => {
      if (!selectedUnit || !potionSelectionTarget) return;
      const ok = executePotion(selectedUnit.id, potionSelectionTarget.unitId, potionType);
      if (!ok) {
        soundEngine.playHintNudge();
        setShowPotionSelection(false);
        return;
      }
      setShowPotionSelection(false);
      setPotionSelectionTarget(null);
      setSelectedUnitId(null);
    },
    [selectedUnit, potionSelectionTarget, executePotion]
  );

  // Cycle through ready soldiers
  const handleCycleReadyUnit = useCallback(() => {
    if (readyUnits.length === 0) return;
    soundEngine.playSelect();
    const curIdx = readyUnits.findIndex((u) => u.id === selectedUnitId);
    const nextUnit = readyUnits[(curIdx + 1) % readyUnits.length];
    setSelectedUnitId(nextUnit.id);
    setSelectedCityKey(null);
  }, [readyUnits, selectedUnitId]);

  // End Turn -> Advance to next surviving Faction, distribute Gold & City Healing
  const handleEndTurn = useCallback(() => {
    if (screen === 'tutorial') {
      if (activeTutorialStep?.actionKind !== 'end_turn') return;
      const income = getEmpireBonuses(tiles, 0).goldPerTurn;
      soundEngine.playTurnEnd();
      setFactions((prev) => prev.map((f) => (f.id === 0 ? { ...f, gold: f.gold + income } : f)));
      setUnits((prev) =>
        prev
          .filter((u) => u.hp > 0)
          .map((u) => {
            if (u.owner !== 0) return u;
            const nearOwnCity = [{ q: u.q, r: u.r }, ...getNeighbors(u.q, u.r)].some(
              (n) => tiles.get(hexKey(n.q, n.r))?.city?.owner === 0
            );
            const hp = nearOwnCity ? Math.min(u.maxHp, u.hp + 2) : u.hp;
            if (hp > u.hp) pushFX(u.q, u.r, `+${hp - u.hp} LP`, 'heal', 'Stadt-Versorgung');
            return { ...u, hp, hasMoved: false, hasAttacked: false };
          })
      );
      setRound((r) => r + 1);
      setSelectedUnitId(null);
      setSelectedCityKey(null);
      setTutorialStepIndex(8);
      setTutorialNudge(null);
      showToast(`Neue Runde! +${income} Gold aus deinen Städten.`);
      return;
    }
    if (screen !== 'battle' || winner) return;

    const total = factions.length;
    let nextIdx = (activeFactionIdx + 1) % total;
    let wrapped = nextIdx <= activeFactionIdx;
    let guards = 0;

    while (factions[nextIdx].eliminated && guards < total) {
      nextIdx = (nextIdx + 1) % total;
      if (nextIdx <= activeFactionIdx) wrapped = true;
      guards++;
    }

    const nextFaction = factions[nextIdx];
    const nextRound = wrapped ? round + 1 : round;
    const baseIncome = getEmpireBonuses(tiles, nextFaction.id).goldPerTurn;
    const income =
      nextFaction.controller === 'ai'
        ? Math.max(0, baseIncome + getAIProfile(nextFaction.aiDifficulty).incomeBonus)
        : baseIncome;

    const updatedNextFaction: FactionState = {
      ...nextFaction,
      gold: nextFaction.gold + income,
    };

    const updatedFactions = factions.map((f, idx) =>
      idx === nextIdx ? updatedNextFaction : f
    );

    // Refresh units belonging to nextFaction & apply +2 LP city supply healing & +1 EP city training
    const refreshedUnits = units.map((u) => {
      if (u.owner !== nextFaction.id || u.hp <= 0) return u;
      let currentUnit = { ...u };
      let healedHp = currentUnit.hp;

      const ownTile = tiles.get(hexKey(currentUnit.q, currentUnit.r));
      const inOwnCity = ownTile?.city?.owner === nextFaction.id;

      // City healing: +2 LP if in own or adjacent city
      if (currentUnit.hp < currentUnit.maxHp) {
        const nearOwnCity = getNeighbors(currentUnit.q, currentUnit.r).some(
          (n) => tiles.get(hexKey(n.q, n.r))?.city?.owner === nextFaction.id
        );
        if (inOwnCity || nearOwnCity) {
          healedHp = Math.min(currentUnit.maxHp, currentUnit.hp + 2);
          pushFX(
            currentUnit.q,
            currentUnit.r,
            `+${healedHp - currentUnit.hp} LP`,
            'heal',
            'Stadt-Versorgung'
          );
        }
      }

      // City training: +1 EP per round when stationed in own city
      if (inOwnCity) {
        const unitWithHealing = { ...currentUnit, hp: healedHp };
        const res = awardUnitXp(unitWithHealing, 1);
        currentUnit = res.updated;
        if (res.leveledUp) {
          pushFX(
            currentUnit.q,
            currentUnit.r,
            `★ STUFE ${res.newLevel}!`,
            'levelup',
            getLevelTier(res.newLevel).title
          );
          pushLog(
            `${UNIT_CONFIG[currentUnit.kind].name} steigt im Lager auf Stufe ${res.newLevel} auf!`,
            currentUnit.owner,
            round
          );
        } else {
          pushFX(currentUnit.q, currentUnit.r, '+1 EP', 'xp');
        }
      }

      return {
        ...currentUnit,
        hp: currentUnit.hp,
        maxHp: currentUnit.maxHp,
        hasMoved: false,
        hasAttacked: false,
      };
    });

    soundEngine.playTurnEnd();
    setFactions(updatedFactions);
    setUnits(refreshedUnits);

    // Process status effects (poison damage, slow decay) for ALL units at end of round
    const { units: processedUnits, logMessages: statusLogMessages, fx: statusFX } =
      processStatusEffects(refreshedUnits);
    setUnits(processedUnits);
    statusLogMessages.forEach((msg) => pushLog(msg, null, nextRound));
    statusFX.forEach((f) => pushFX(f.q, f.r, f.text, f.tone));

    // Decrement special ability cooldowns for all units
    setUnits(decrementSpecialAbilityCooldowns(processedUnits));

    setActiveFactionIdx(nextIdx);
    setRound(nextRound);
    setSelectedUnitId(null);
    setSelectedCityKey(null);
    setHoveredKey(null);

    // Show clean Hotseat Handoff overlay when 2+ human players are fighting on the same device
    const aliveHumanCount = updatedFactions.filter(
      (f) => !f.eliminated && f.controller === 'human'
    ).length;
    if (aliveHumanCount >= 2 && updatedNextFaction.controller === 'human') {
      setHandoffState({ faction: updatedNextFaction, income });
    }
  }, [
    screen,
    winner,
    factions,
    activeFactionIdx,
    round,
    tiles,
    units,
    pushFX,
    pushLog,
    processStatusEffects,
    applyPotionEffect,
    activeTutorialStep,
    showToast,
  ]);

  // Unified Hex Click Handler (Battle + Guided Tutorial)
  /** Angriff auf eine feindliche oder neutrale Stadt in Reichweite (Mensch und KI). */
  const executeCityAttack = useCallback(
    (attackerId: string, q: number, r: number) => {
      const attacker = units.find((u) => u.id === attackerId && u.hp > 0);
      const key = hexKey(q, r);
      const tile = tiles.get(key);
      if (!attacker || attacker.owner === null || !tile?.city) return;
      if (tile.city.owner === attacker.owner || attacker.hasAttacked) return;

      const cityCfg = CITY_CONFIG[tile.city.kind];
      const cityDamage = getCityAttackDamage(attacker, tiles);

      const nextTiles = new Map(tiles);
      const newCityHp = Math.max(0, tile.city.hp - cityDamage);
      const cityDefeated = newCityHp <= 0;
      nextTiles.set(key, {
        ...tile,
        city: {
          ...tile.city,
          // Eingenommene Städte starten mit vollen LP für den neuen Besitzer
          hp: cityDefeated ? tile.city.maxHp : newCityHp,
          owner: cityDefeated ? attacker.owner : tile.city.owner,
        },
      });

      if (cityDefeated) {
        soundEngine.playCapture();
        pushFX(q, r, 'Stadt eingenommen!', 'capture', `${cityCfg.shortBonus}`);
      } else {
        soundEngine.playAttack(true);
        pushFX(q, r, `-${cityDamage} Stadt-LP`, 'damage', `${newCityHp}/${tile.city.maxHp}`);
      }
      setTiles(nextTiles);

      // Städte schlagen nicht zurück: der Angreifer nimmt keinen Schaden.
      // Wer die Stadt einnimmt, bekommt wie beim Einmarschieren +2 EP.
      let captureLevelUp: { newLevel: number } | null = null;
      const nextUnits = units.map((u) => {
        if (u.id !== attacker.id) return u;
        const acted = { ...u, hasMoved: true, hasAttacked: true };
        if (!cityDefeated) return acted;
        const res = awardUnitXp(acted, 2);
        if (res.leveledUp) captureLevelUp = { newLevel: res.newLevel };
        return res.updated;
      });
      if (cityDefeated) {
        pushFX(attacker.q, attacker.r, '+2 EP', 'xp', 'Eroberung');
        const lvl = captureLevelUp as { newLevel: number } | null;
        if (lvl) {
          window.setTimeout(() => {
            soundEngine.playLevelUp();
            pushFX(attacker.q, attacker.r, `★ STUFE ${lvl.newLevel}!`, 'levelup', getLevelTier(lvl.newLevel).title);
          }, 260);
        }
      }
      setUnits(nextUnits);

      if (cityDefeated) {
        const factionName = FACTION_TEMPLATES[attacker.owner].shortName;
        pushLog(`${factionName} erobert ${tile.city.name} (${cityCfg.shortBonus})!`, attacker.owner, round);
        showToast(`${tile.city.name} erobert! Bonus: ${cityCfg.shortBonus}`);
        askCityHistoryQuestion(tile.city, attacker.id, attacker.owner);
      }
      setFactions(evaluateVictoryAndEliminations(nextTiles, nextUnits, factions));
    },
    [units, tiles, factions, round, pushFX, pushLog, showToast, evaluateVictoryAndEliminations, askCityHistoryQuestion]
  );

  /** KI lässt eine Einheit in diesem Zug bewusst stehen. */
  const executeUnitWait = useCallback((unitId: string) => {
    setUnits((prev) => prev.map((u) => (u.id === unitId ? { ...u, hasMoved: true, hasAttacked: true } : u)));
  }, []);

  const handleHexClick = useCallback(
    (q: number, r: number) => {
      if (!isHumanTurnInteractive) return;
      const key = hexKey(q, r);
      const tile = tiles.get(key);
      const clickedUnit = units.find((u) => u.hp > 0 && u.q === q && u.r === r) ?? null;

      // Tutorial Guided Guardrails
      if (screen === 'tutorial' && activeTutorialStep) {
        const step = activeTutorialStep;

        if (step.actionKind === 'move' || step.actionKind === 'capture' || step.actionKind === 'siege') {
          if (clickedUnit && clickedUnit.owner === 0) {
            soundEngine.playSelect();
            setSelectedUnitId(clickedUnit.id);
            setSelectedCityKey(null);
            setTutorialNudge(null);
            return;
          }
          if (selectedUnit && key === step.highlightTargetHex && reachableHexes.has(key)) {
            executeMoveUnit(selectedUnit.id, q, r);
            return;
          }
          soundEngine.playHintNudge();
          setTutorialNudge(
            selectedUnit
              ? 'Klicke auf das gold-markierte Zielfeld!'
              : 'Klicke zuerst deinen blauen Krieger an!'
          );
          return;
        }

        if (step.actionKind === 'quiz_attack') {
          if (clickedUnit && clickedUnit.owner === 0 && key === step.highlightSourceHex) {
            soundEngine.playSelect();
            setSelectedUnitId(clickedUnit.id);
            setSelectedCityKey(null);
            setTutorialNudge(null);
            return;
          }
          if (
            selectedUnit &&
            clickedUnit &&
            key === step.highlightTargetHex &&
            attackableTargetIds.has(clickedUnit.id)
          ) {
            soundEngine.playSelect();
            setQuizChoiceTarget({ unitId: clickedUnit.id, q, r, attackerId: selectedUnit.id });
            setShowQuizChoiceModal(true);
            setTutorialNudge(null);
            return;
          }
          soundEngine.playHintNudge();
          setTutorialNudge(
            selectedUnit
              ? 'Klicke auf den rot-markierten Sansculotte im Wald!'
              : 'Wähle zuerst deinen gold-markierten blauen Krieger in Gluthammer aus!'
          );
          return;
        }

        if (step.actionKind === 'end_turn') {
          soundEngine.playHintNudge();
          setTutorialNudge('Klicke auf den gold-umrandeten Knopf „Zug beenden“!');
          return;
        }

        if (
          step.actionKind === 'attack' ||
          step.actionKind === 'kill_levelup' ||
          step.actionKind === 'ranged_attack'
        ) {
          if (clickedUnit && clickedUnit.owner === 0 && key === step.highlightSourceHex) {
            soundEngine.playSelect();
            setSelectedUnitId(clickedUnit.id);
            setSelectedCityKey(null);
            setTutorialNudge(null);
            return;
          }
          if (
            selectedUnit &&
            clickedUnit &&
            key === step.highlightTargetHex &&
            attackableTargetIds.has(clickedUnit.id)
          ) {
            executeAttack(selectedUnit.id, clickedUnit.id);
            return;
          }
          soundEngine.playHintNudge();
          setTutorialNudge(
            selectedUnit
              ? 'Klicke auf den rot-markierten feindlichen Soldaten, um anzugreifen!'
              : 'Wähle zuerst deine gold-markierte blaue Truppe aus!'
          );
          return;
        }

        if (step.actionKind === 'recruit') {
          if (key === step.highlightSourceHex) {
            soundEngine.playSelect();
            setSelectedUnitId(null);
            setSelectedCityKey(key);
            setTutorialNudge(null);
            return;
          }
          soundEngine.playHintNudge();
          setTutorialNudge('Klicke links auf deine gold-markierte Hauptstadt „Nordwacht“!');
          return;
        }

        return;
      }

      // Standard Battle Click Resolution
      // 1. Attack an enemy in range of selected unit
      if (selectedUnit && clickedUnit && attackableTargetIds.has(clickedUnit.id)) {
        // Plaque Doctor: always open potion selection modal before attacking
        if (selectedUnit.kind === 'plaquedoctor') {
          soundEngine.playSelect();
          setPotionSelectionTarget({ unitId: clickedUnit.id, q: clickedUnit.q, r: clickedUnit.r });
          setShowPotionSelection(true);
          return;
        }
        // Level 5+ units can use special ability - open modal to choose
        if (canUseSpecialAbility(selectedUnit)) {
          soundEngine.playSelect();
          setSpecialAbilityTarget({ unitId: clickedUnit.id, q: clickedUnit.q, r: clickedUnit.r, attackerId: selectedUnit.id });
          setShowSpecialAbilityModal(true);
          return;
        }
        // History Quiz: Optional question for 1.5x damage - show choice dialog first
        soundEngine.playSelect();
        setQuizChoiceTarget({ unitId: clickedUnit.id, q: clickedUnit.q, r: clickedUnit.r, attackerId: selectedUnit.id });
        setShowSpecialAbilityModal(false);
        setShowQuizChoiceModal(true);
        return;
      }

      // 1b. Attack city from range - attack enemy city within unit range
      if (
        selectedUnit &&
        !clickedUnit &&
        tile?.city &&
        tile.city.owner !== selectedUnit.owner &&
        selectedUnit.owner !== null &&
        hexDistance({ q: selectedUnit.q, r: selectedUnit.r }, { q, r }) <= UNIT_CONFIG[selectedUnit.kind].range &&
        !selectedUnit.hasAttacked
      ) {
        executeCityAttack(selectedUnit.id, q, r);
        return;
      }

      // 1c. Stadt angreifen, auf der die ausgewählte Einheit steht (erneut auf die Einheit tippen)
      if (
        selectedUnit &&
        clickedUnit?.id === selectedUnit.id &&
        tile?.city &&
        tile.city.owner !== selectedUnit.owner &&
        selectedUnit.owner !== null &&
        !selectedUnit.hasAttacked
      ) {
        executeCityAttack(selectedUnit.id, q, r);
        return;
      }

      // 2. Move selected unit to a reachable hex (blocked if slowed)
      if (
        selectedUnit &&
        !clickedUnit &&
        reachableHexes.has(key) &&
        !isUnitSlowed(selectedUnit)
      ) {
        executeMoveUnit(selectedUnit.id, q, r);
        return;
      }
      if (selectedUnit && isUnitSlowed(selectedUnit) && !clickedUnit) {
        soundEngine.playHintNudge();
        setTutorialNudge('Diese Einheit ist verlangsamt und kann sich nicht bewegen!');
      }

      // 3. Select a friendly unit
      if (clickedUnit && clickedUnit.owner === activeFaction.id) {
        soundEngine.playSelect();
        setSelectedUnitId(clickedUnit.id);
        setSelectedCityKey(null);
        return;
      }

      // 4. Select an owned empty city for troop recruitment
      if (!clickedUnit && tile?.city && tile.city.owner === activeFaction.id) {
        soundEngine.playSelect();
        setSelectedUnitId(null);
        setSelectedCityKey(key);
        return;
      }

      // 5. Inspect enemy unit or deselect
      if (clickedUnit) {
        soundEngine.playSelect();
        setSelectedUnitId(clickedUnit.id);
        setSelectedCityKey(null);
      } else {
        setSelectedUnitId(null);
        setSelectedCityKey(null);
      }
    },
    [
      isHumanTurnInteractive,
      tiles,
      units,
      screen,
      activeTutorialStep,
      selectedUnit,
      reachableHexes,
      attackableTargetIds,
      executeMoveUnit,
      executeAttack,
      executeCityAttack,
      activeFaction.id,
    ]
  );

  // Safeguard: if active faction was eliminated on its own turn via counterattack, advance turn
  useEffect(() => {
    if (screen !== 'battle' || winner) return;
    if (activeFaction.eliminated) {
      const t = window.setTimeout(() => handleEndTurn(), 350);
      return () => window.clearTimeout(t);
    }
  }, [screen, winner, activeFaction.eliminated, handleEndTurn]);

  // Step-by-Step AI Controller Loop
  useEffect(() => {
    if (screen !== 'battle' || winner || handoffState) return;
    if (activeFaction.controller !== 'ai' || activeFaction.eliminated) return;

    // Offene Stufenboni der KI sofort vergeben
    const upgradeUnit = units.find(
      (u) => u.hp > 0 && u.owner === activeFaction.id && (u.pendingUpgrades ?? 0) > 0
    );
    if (upgradeUnit) {
      setUnits((prev) =>
        prev.map((u) => (u.id === upgradeUnit.id ? applyUnitUpgrade(u, chooseAIUpgrade(u)) : u))
      );
      return;
    }

    const timer = window.setTimeout(() => {
      const action = chooseNextAIAction(activeFaction, tiles, units, round);
      if (action.type === 'attack_city') {
        executeCityAttack(action.attackerId, action.q, action.r);
      } else if (action.type === 'wait') {
        executeUnitWait(action.unitId);
      } else if (action.type === 'potion') {
        if (!executePotion(action.casterId, action.targetId, action.potion)) {
          executeUnitWait(action.casterId);
        }
      } else if (action.type === 'move') {
        executeMoveUnit(action.unitId, action.toQ, action.toR);
      } else if (action.type === 'attack') {
        executeAttack(action.attackerId, action.defenderId);
      } else if (action.type === 'recruit') {
        executeRecruit(action.cityKey, action.kind, activeFaction.id);
      } else {
        handleEndTurn();
      }
    }, 420);

    return () => window.clearTimeout(timer);
  }, [
    screen,
    winner,
    handoffState,
    activeFaction,
    tiles,
    units,
    executeMoveUnit,
    executeAttack,
    executeRecruit,
    executeCityAttack,
    executeUnitWait,
    executePotion,
    round,
    handleEndTurn,
  ]);

  // Keyboard shortcuts during battle: Space = next ready unit, Enter = end turn, ? = rules
  useEffect(() => {
    if (screen === 'menu') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === '?') {
        setRulesOpen((o) => !o);
      } else if (e.key === 'Escape') {
        if (rulesOpen) setRulesOpen(false);
        else {
          setSelectedUnitId(null);
          setSelectedCityKey(null);
        }
      } else if (
        screen === 'battle' &&
        isHumanTurnInteractive &&
        e.key === ' '
      ) {
        e.preventDefault();
        handleCycleReadyUnit();
      } else if (
        screen === 'battle' &&
        isHumanTurnInteractive &&
        selectedUnit &&
        selectedUnit.kind === 'plaquedoctor'
      ) {
        // Potion selection: 1 = Gift, 2 = Verlangsamen, 3 = Heilung
        if (e.key === '1') {
          soundEngine.playSelect();
          if (potionSelectionTarget) {
            executePotionAction('gift');
          }
        } else if (e.key === '2') {
          soundEngine.playSelect();
          if (potionSelectionTarget) {
            executePotionAction('verlangsamen');
          }
        } else if (e.key === '3') {
          soundEngine.playSelect();
          if (potionSelectionTarget) {
            executePotionAction('heilung');
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, rulesOpen, isHumanTurnInteractive, handleCycleReadyUnit]);

  // Beim Wechsel zwischen Menü, Tutorial und Schlacht nach oben springen,
  // damit auf dem Handy sofort das Spielfeld sichtbar ist.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  // Compute active tutorial beacon hex + crisp callout label
  const { tutorialBeaconHex, tutorialBeaconLabel } = useMemo(() => {
    if (screen !== 'tutorial' || !activeTutorialStep) {
      return { tutorialBeaconHex: null, tutorialBeaconLabel: '' };
    }
    const step = activeTutorialStep;
    if (step.actionKind === 'complete' || step.actionKind === 'end_turn') {
      return { tutorialBeaconHex: null, tutorialBeaconLabel: '' };
    }
    if (step.actionKind === 'recruit') {
      if (selectedCityKey === step.highlightSourceHex) {
        return { tutorialBeaconHex: null, tutorialBeaconLabel: '' };
      }
      return {
        tutorialBeaconHex: step.highlightSourceHex ?? null,
        tutorialBeaconLabel: 'Stadt wählen!',
      };
    }

    const sourceUnitSelected =
      selectedUnit &&
      step.highlightSourceHex &&
      hexKey(selectedUnit.q, selectedUnit.r) === step.highlightSourceHex;

    if (!sourceUnitSelected) {
      return {
        tutorialBeaconHex: step.highlightSourceHex ?? null,
        tutorialBeaconLabel: 'Truppe wählen!',
      };
    }

    const labelMap: Record<string, string> = {
      move: 'In den Wald!',
      capture: 'Stadt einnehmen!',
      attack: 'Angreifen!',
      kill_levelup: 'Besiegen!',
      ranged_attack: 'Fernangriff!',
      quiz_attack: 'Mit Wissen angreifen!',
      siege: 'Belagern!',
    };

    return {
      tutorialBeaconHex: step.highlightTargetHex ?? null,
      tutorialBeaconLabel: labelMap[step.actionKind] ?? 'Hier klicken!',
    };
  }, [screen, activeTutorialStep, selectedCityKey, selectedUnit]);

  // Modus „Burgverteidigung“ (eigene Spiellogik)
  if (screen === 'siege') {
    return (
      <SiegeMode
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onExit={() => setScreen('menu')}
      />
    );
  }

  // Title & Setup Screen
  if (screen === 'menu') {
    return (
      <>
        <TitleScreen
          playerSlots={playerSlots}
          mapSeed={mapSeed}
          mapSize={mapSize}
          tutorialCompleted={tutorialCompleted}
          onChangePlayerCount={handleChangePlayerCount}
          onToggleSlotController={handleToggleSlotController}
          onChangeAIDifficulty={handleChangeAIDifficulty}
          onChangeMapSize={setMapSize}
          onRerollMapSeed={handleRerollMapSeed}
          onStartBattle={handleStartConfiguredBattle}
          onStartTutorial={startTutorial}
          onStartSiege={() => setScreen('siege')}
          onOpenRules={() => setRulesOpen(true)}
        />
        <RulesModal
          open={rulesOpen}
          onClose={() => setRulesOpen(false)}
          onLaunchTutorial={startTutorial}
        />
      </>
    );
  }

  const activeBonuses = getEmpireBonuses(tiles, activeFaction.id);
  const tutorialSpotlightRecruit =
    screen === 'tutorial' &&
    activeTutorialStep?.actionKind === 'recruit' &&
    selectedCityKey === activeTutorialStep.highlightSourceHex;

  return (
    <div className="tabletop-bg flex min-h-screen w-full flex-col lg:h-screen lg:overflow-hidden">
      {/* Compact Top War-Table HUD */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#D8CBB3]/90 bg-[#FAF6EC]/92 px-3 py-2 backdrop-blur-md sm:px-5">
        {/* Left: Brand & Mode Pill */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScreen('menu')}
            title="Zurück zum Setup"
            className="flex cursor-pointer items-center gap-2 rounded-xl px-1.5 py-1 transition-colors hover:bg-[#EFE6D4]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#B83928] to-[#7D2216] text-[#FFE08A] shadow-xs">
              <Swords className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#2B231B]">
              Kronental
            </span>
          </button>

          <span
            className={[
              'hidden rounded-full px-2.5 py-0.5 text-[11px] font-bold sm:inline-flex sm:items-center sm:gap-1 [@media(max-height:500px)]:hidden',
              screen === 'tutorial'
                ? 'bg-[#F8E7BA] text-[#7D500A]'
                : 'bg-[#EFE3CA] text-[#5C492B]',
            ].join(' ')}
          >
            {screen === 'tutorial'
              ? 'Kampf-Tutorial'
              : `Runde ${round} · Karte #${mapSeed % 10000}`}
          </span>
        </div>

        {/* Center: Active Faction Banner + Gold Purse */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#D8CBB3] bg-[#F3ECE0] px-3 py-1.5 text-xs shadow-inner sm:gap-3.5 sm:px-4">
          <div className="flex items-center gap-2">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-md text-white"
              style={{ backgroundColor: activeFaction.color }}
            >
              {activeFaction.controller === 'ai' ? (
                <Bot className="h-3 w-3 animate-pulse" />
              ) : (
                <User className="h-3 w-3" />
              )}
            </span>
            <span className="font-display text-sm font-bold text-[#2B231B]">
              {activeFaction.name}
            </span>
          </div>

          <span className="h-4 w-px bg-[#D8CBB3]" />

          <div className="flex items-center gap-1.5 tabular-nums">
            <Coins className="h-4 w-4 text-[#C58A20]" />
            <span className="font-display text-base font-extrabold text-[#2B231B]">
              {activeFaction.gold}
            </span>
            <span className="text-[11px] font-bold text-[#2E6B4B]">
              (+{activeBonuses.goldPerTurn})
            </span>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-1.5">
          {screen === 'battle' && (
            <button
              type="button"
              onClick={handlePlayNewRandomMap}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-2.5 py-1.5 text-xs font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
              title="Sofort eine neue zufällig generierte Karte starten"
            >
              <Dices className="h-3.5 w-3.5 text-[#B87C14]" />
              <span className="hidden lg:inline">Neue Karte</span>
            </button>
          )}

          {screen !== 'tutorial' && (
            <button
              type="button"
              onClick={startTutorial}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFC690] bg-[#FDF5DC] px-2.5 py-1.5 text-xs font-bold text-[#7A510E] transition-colors hover:bg-[#F9E8B8]"
              title="Interaktives Kampf-Tutorial starten"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Tutorial</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-2.5 py-1.5 text-xs font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
            title="Kriegsregeln anzeigen (?)"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Regeln</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] p-1.5 text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
            title={soundEnabled ? 'Ton ausschalten' : 'Ton einschalten'}
            aria-label={soundEnabled ? 'Ton ausschalten' : 'Ton einschalten'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#9B8D78]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] p-1.5 text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
            title="Zurück zum Hauptmenü"
            aria-label="Zurück zum Hauptmenü"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Playable War-Table Stage */}
      <main className="mx-auto flex w-full max-w-[1460px] flex-1 flex-col gap-3 p-3 sm:p-4 lg:min-h-0 lg:flex-row lg:gap-4">
        {/* Dominant Center Battlefield + Bottom Contextual Command Bar */}
        <section className="relative flex min-h-[min(450px,85svh)] flex-1 flex-col justify-between gap-2.5 lg:min-h-0">
          {/* Celebratory Event Toast */}
          {toast && (
            <div
              key={toast.id}
              className="animate-banner-toast pointer-events-none absolute top-2 left-1/2 z-30 flex w-max max-w-[calc(100%-1rem)] items-center gap-2 rounded-2xl border sm:rounded-full border-[#E5B44A] bg-[#2B231B]/95 px-4 py-2 text-xs font-bold text-[#FFF5D6] shadow-xl sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#F5C95B]" />
              <span className="leading-snug sm:whitespace-nowrap">{toast.text}</span>
            </div>
          )}

          {/* Pre-Generated Hex Battlefield */}
          <div className="board-mat relative flex flex-1 items-center justify-center overflow-hidden rounded-3xl border border-[#D8CBB3]/90 px-2 py-2.5 sm:px-4">
            <BattleBoard
              radius={radius}
              tiles={tiles}
              units={units}
              activeFactionId={activeFaction.id}
              interactive={isHumanTurnInteractive}
              selectedUnitId={selectedUnitId}
              selectedCityKey={selectedCityKey}
              reachableHexes={reachableHexes}
              attackableTargetIds={attackableTargetIds}
              hoveredKey={hoveredKey}
              onHoverKey={setHoveredKey}
              onHexClick={handleHexClick}
              floatingFX={floatingFX}
              recentlyHitUnitId={recentlyHitUnitId}
              newlySpawnedUnitId={newlySpawnedUnitId}
              tutorialBeaconHex={tutorialBeaconHex}
              tutorialBeaconLabel={tutorialBeaconLabel}
              killStyle={(dead) => {
                // Großer Effekt nur, wenn ein Mensch gerade einen Gegner besiegt
                if (activeFaction.controller === 'human' && dead.owner !== activeFaction.id) {
                  return dead.level >= 5
                    ? { tier: 'epic', title: 'HELD BESIEGT!', subtitle: `${UNIT_CONFIG[dead.kind].name} · Stufe ${dead.level}` }
                    : { tier: 'big' };
                }
                return { tier: 'small' };
              }}
            />
          </div>

          {/* Bottom Command Bar: Soldier Stats / City Recruitment / End Turn */}
          <ActionBar
            mode={screen}
            activeFaction={activeFaction}
            tiles={tiles}
            selectedUnit={selectedUnit}
            selectedCityTile={selectedCityTile}
            isSelectedCityOccupied={isSelectedCityOccupied}
            readyUnitsCount={readyUnits.length}
            disabled={!isHumanTurnInteractive}
            onRecruit={(kind) => {
              if (selectedCityKey) {
                executeRecruit(selectedCityKey, kind, activeFaction.id);
              }
            }}
            onRestUnit={handleRestUnit}
            onCycleReadyUnit={handleCycleReadyUnit}
            onEndTurn={handleEndTurn}
            tutorialRequiredRecruit={
              screen === 'tutorial' ? activeTutorialStep?.requiredRecruitKind : undefined
            }
            tutorialSpotlightRecruit={tutorialSpotlightRecruit}
            tutorialEndTurn={screen === 'tutorial' && activeTutorialStep?.actionKind === 'end_turn'}
          />
        </section>

        {/* Compact Right Tactical Rail */}
        <div className="lg:overflow-y-auto lg:pr-0.5">
          <SidePanel
            mode={screen}
            factions={factions}
            activeFactionId={activeFaction.id}
            tiles={tiles}
            units={units}
            battleLog={battleLog}
            historyAnswers={historyState.answeredQuestions}
            tutorialStepIndex={tutorialStepIndex}
            tutorialStep={activeTutorialStep}
            tutorialNudge={tutorialNudge}
            onStartQuickDuel={handleStartQuickDuel}
            onStartFourPlayerWar={handleStartFourPlayerWar}
            onBackToSetup={() => setScreen('menu')}
            onRestartTutorial={startTutorial}
            onSkipTutorial={handleStartQuickDuel}
          />
        </div>
      </main>

      {/* Hotseat Turn Transition Overlay (when 2–4 humans play together) */}
      <TurnHandoffOverlay
        faction={handoffState?.faction ?? null}
        round={round}
        incomeJustReceived={handoffState?.income ?? 0}
        onConfirm={() => {
          soundEngine.playSelect();
          setHandoffState(null);
        }}
      />

      {/* Stufenaufstieg: Bonus wählen */}
      {shownLevelUpUnit && (
        <LevelUpChoiceModal
          unit={shownLevelUpUnit}
          tiles={tiles}
          onChoose={(stat) => handleChooseUpgrade(shownLevelUpUnit.id, stat)}
        />
      )}

      {/* History Question Modal (pauses game when a historical city is captured) */}
      {pendingHistoryQuestion && (
        <HistoryQuestionModal
          open={true}
          question={pendingHistoryQuestion}
          onClose={() => {
            setPendingHistoryQuestion(null);
            pendingCaptureRef.current = null;
          }}
          onAnswer={resolveHistoryQuestion}
        />
      )}

      {/* Potion Selection Modal for Plaque Doctor */}
      {showPotionSelection && potionSelectionTarget && (
        <PotionSelectionModal
          open={true}
          onClose={() => {
            setShowPotionSelection(false);
            setPotionSelectionTarget(null);
          }}
          onSelectPotion={(potionType) => {
            if (potionType === 'normal') {
              if (potionSelectionTarget) {
                executeAttack(selectedUnitId!, potionSelectionTarget.unitId);
              }
            } else {
              executePotionAction(potionType);
            }
            setShowPotionSelection(false);
            setPotionSelectionTarget(null);
          }}
        />
      )}

      {/* Leitfrage Modal (shown after military victory before final result) */}
      {winner && !historyState.leitfrageAnswered && (
        <LeitfrageModal
          open={true}
          answeredCount={historyState.answeredQuestions.length}
          onClose={() => {}}
          onAnswer={(answer) => {
            setHistoryState((prev) => ({
              ...prev,
              leitfrageAnswer: answer,
              leitfrageAnswered: true,
            }));
          }}
        />
      )}

      {/* Visual War Rules Reference Modal */}
      <RulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        onLaunchTutorial={startTutorial}
      />

      {/* Special Ability Selection Modal */}
      {showSpecialAbilityModal && specialAbilityTarget && (
        <SpecialAbilityModal
          open={true}
          unitKind={units.find((u) => u.id === specialAbilityTarget.attackerId)?.kind ?? 'krieger'}
          onSelect={(useSpecial) => executeSpecialAbilityAction(useSpecial)}
          onClose={() => {
            setShowSpecialAbilityModal(false);
            setSpecialAbilityTarget(null);
          }}
        />
      )}

      {/* History Quiz Modal */}
      {quizState && showQuizModalOpen && (
        <HistoryQuizModal
          open={true}
          question={quizState.question}
          onClose={() => {
            setShowQuizModalOpen(false);
            setQuizState(null);
          }}
          onAnswer={(correct: boolean) => {
            if (screen === 'battle') {
              const answeringFaction = units.find((u) => u.id === quizState.attackerId)?.owner;
              setHistoryState((prev) => ({
                ...prev,
                answeredQuestions: [
                  ...prev.answeredQuestions,
                  {
                    questionId: quizState.question.id,
                    correct,
                    chosenIndex: correct
                      ? quizState.question.correctIndex
                      : (quizState.question.correctIndex + 1) % quizState.question.options.length,
                    answeredAtRound: round,
                    factionId: answeringFaction ?? undefined,
                    kind: 'quiz',
                  },
                ],
              }));
            }
            // Mark the unit as having attacked and moved - cannot act again this turn
            setUnits((prev) =>
              prev.map((u) =>
                u.id === quizState.attackerId
                  ? { ...u, hasMoved: true, hasAttacked: true }
                  : u
              )
            );

            if (correct && quizState.targetUnitId) {
              // Apply 1.5x damage to target
              const attacker = units.find((u) => u.id === quizState.attackerId);
              const targetUnit = units.find((u) => u.id === quizState.targetUnitId);
              if (attacker && targetUnit) {
                const dmg = Math.floor(UNIT_CONFIG[attacker.kind].baseAtk * 1.5);
                const newUnitHp = Math.max(0, targetUnit.hp - dmg);
                setUnits((prev) =>
                  prev.map((u) =>
                    u.id === targetUnit.id ? { ...u, hp: newUnitHp } : u
                  )
                );
                pushFX(quizState.q, quizState.r, `-${dmg} (Quiz!)`, 'damage', 'Geschichtswissen');
                pushLog(
                  `${UNIT_CONFIG[attacker.kind].name} erzielt durch Wissen +${dmg} Zusatzschaden!`,
                  attacker.owner,
                  round
                );
              }
            }
            // Fenster bleibt offen, damit die Erklärung gelesen werden kann („Weiter“ schließt es)
            if (screen === 'tutorial' && activeTutorialStep?.actionKind === 'quiz_attack') {
              setSelectedUnitId(null);
              setTutorialStepIndex(7);
              setTutorialNudge(null);
              showToast(
                correct
                  ? 'Richtig! Dein Wissen trifft mit 1,5-fachem Schaden — ohne Gegenschlag.'
                  : 'Leider falsch — der Angriff ging daneben. Im Spiel kannst du es nächste Runde erneut versuchen.'
              );
            }
          }}
        />
      )}

      {/* Quiz Choice Modal */}
      {showQuizChoiceModal && quizChoiceTarget && (
        <QuizChoiceModal
          open={true}
          onClose={() => setShowQuizChoiceModal(false)}
          onQuiz={() => {
            const randomQuestion =
              HISTORY_QUIZ_QUESTIONS[
                Math.floor(Math.random() * HISTORY_QUIZ_QUESTIONS.length)
              ];
            setQuizState({
              question: randomQuestion,
              targetUnitId: quizChoiceTarget.unitId,
              attackerId: quizChoiceTarget.attackerId,
              q: quizChoiceTarget.q,
              r: quizChoiceTarget.r,
            });
            setShowQuizModalOpen(true);
            setShowQuizChoiceModal(false);
          }}
          onNormalAttack={() => {
            setShowQuizChoiceModal(false);
            setQuizChoiceTarget(null);
            const attacker = units.find((u) => u.id === quizChoiceTarget.attackerId);
            const targetUnit = units.find(
              (u) => u.id === quizChoiceTarget.unitId
            );
            if (attacker && targetUnit) {
              executeAttack(attacker.id, targetUnit.id);
            }
          }}
        />
      )}

      {/* Battle Victory Modal */}
      <VictoryModal
        open={Boolean(winner && historyState.leitfrageAnswered)}
        winner={winner}
        round={round}
        tiles={tiles}
        units={units}
        leitfrageAnswer={historyState.leitfrageAnswer}
        onPlayNewMap={handlePlayNewRandomMap}
        onBackToMenu={() => setScreen('menu')}
      />
    </div>
  );
}
