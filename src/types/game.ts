export type TerrainKind = 'ebene' | 'wald' | 'huegel' | 'gebirge' | 'wasser';

export type CityKind = 'hauptstadt' | 'handel' | 'schmiede' | 'festung' | 'kaserne';

export type UnitKind = 'krieger' | 'schuetze' | 'ritter' | 'musketier' | 'reiter' | 'plaquedoctor' | 'schwereKavallerie' | 'katapult' | 'rammbock' | 'sansculotte' | 'grenadier' | 'tirailleur' | 'kanone';

/** Zusätzliche Truppen nur für den Modus „Burgverteidigung“. */
export type SiegePlayerKind = 'nationalgarde' | 'pionier' | 'feldscher' | 'husar' | 'moerser' | 'ballon' | 'schanze';
/** Gegner im Modus „Burgverteidigung“ (Truppen der Koalition). */
export type SiegeEnemyKind =
  | 'fuesilier'
  | 'jaeger'
  | 'ulan'
  | 'mineur'
  | 'kuerassier'
  | 'tambour'
  | 'haubitze'
  | 'belagerungsturm'
  | 'herzog'
  | 'riesenmoerser'
  | 'emigrant'
  | 'wundarzt'
  | 'trosswagen'
  | 'suworow';
/** Alle Truppenarten (Schlacht + Burgverteidigung). */
export type AnyUnitKind = UnitKind | SiegePlayerKind | SiegeEnemyKind;

/** Besondere Eigenschaft starker Gegner (Elite) in der Burgverteidigung. */
export type SiegeAffix = 'gepanzert' | 'rasend' | 'flink' | 'zaeh' | 'regeneration';

/** Zusatzwerte einer Einheit in der Burgverteidigung. */
export interface SiegeUnitInfo {
  atkBonus: number;
  defBonus: number;
  moveBonus: number;
  affix?: SiegeAffix;
  boss?: boolean;
  /** Gold für das Besiegen. */
  reward: number;
  /** Föderationsfest: in dieser Welle schon einmal gerettet. */
  savedThisWave?: boolean;
  /** Runde, in der ein Boss zuletzt Verstärkung gerufen hat. */
  lastSummonRound?: number;
  /** Welle, in der die Truppe zuletzt gedrillt wurde. */
  trainedWave?: number;
  /** Mineur hat sich selbst gesprengt (kein Abschuss durch den Spieler). */
  exploded?: boolean;
  /** Trosswagen ist entkommen. */
  escaped?: boolean;
  /** Trosswagen: Ziel-Himmelsrichtung. */
  targetSide?: number;
}

export type FactionId = 0 | 1 | 2 | 3;

export type ControllerType = 'human' | 'ai';

export type ScreenMode = 'menu' | 'tutorial' | 'battle' | 'siege';

export interface HexCoord {
  q: number;
  r: number;
}

export interface CityData {
  id: string;
  name: string;
  kind: CityKind;
  owner: FactionId | null; // null = neutral city
  historyQuestionId?: string; // wenn gesetzt: beim Erobern erscheint eine Geschichtsfrage
  hp: number; // aktuelle Lebenspunkte der Stadt
  maxHp: number; // maximale Lebenspunkte der Stadt
}

export type HistoryCategory = 'verteidigung' | 'eroberung' | 'debatte';

export interface HistoryQuestion {
  id: string;
  cityName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: HistoryCategory;
  year?: number;
  era?: string;
}

export interface HistoryAnswer {
  questionId: string;
  correct: boolean;
  chosenIndex: number;
  answeredAtRound: number;
  /** Welches Reich geantwortet hat. */
  factionId?: FactionId;
  /** Stadtfrage beim Erobern oder Quizfrage im Kampf. */
  kind?: 'stadt' | 'quiz';
}

export interface GameHistoryState {
  answeredQuestions: HistoryAnswer[];
  leitfrageAnswer: 'verteidigung' | 'eroberung' | 'beides' | null;
  leitfrageAnswered: boolean;
}

export interface MapTile {
  q: number;
  r: number;
  terrain: TerrainKind;
  city?: CityData;
}

export type StatusEffectType = 'poisoned' | 'slowed';

export interface StatusEffect {
  type: StatusEffectType;
  roundsLeft: number;
  damagePerTurn?: number; // only for poisoned
}

export interface Unit {
  id: string;
  kind: AnyUnitKind;
  owner: FactionId | null; // null = neutral city militia
  q: number;
  r: number;
  hp: number;
  maxHp: number;
  level: number; // 1..10
  xp: number;
  hasMoved: boolean;
  hasAttacked: boolean;
  statusEffects: StatusEffect[];
  specialAbilityCooldown: number; // 0 = ready, 3 = must wait 3 turns
  /** Gewählte Stufenboni (Anzahl je Wert, jeweils +2). */
  upgrades?: UnitUpgrades;
  /** Noch nicht gewählte Stufenboni. */
  pendingUpgrades?: number;
  /** Nur in der Burgverteidigung gesetzt. */
  siege?: SiegeUnitInfo;
}

export type UpgradeStat = 'hp' | 'atk' | 'def';

export interface UnitUpgrades {
  hp: number;
  atk: number;
  def: number;
}

export type AIDifficulty = 'sehrLeicht' | 'leicht' | 'normal' | 'schwer' | 'napoleon';

export interface PlayerSlotConfig {
  id: FactionId;
  controller: ControllerType;
  aiDifficulty?: AIDifficulty;
}

export interface FactionState {
  id: FactionId;
  name: string;
  shortName: string;
  controller: ControllerType;
  aiDifficulty?: AIDifficulty;
  gold: number;
  eliminated: boolean;
  color: string;
  darkColor: string;
  lightBg: string;
  borderColor: string;
  textColor: string;
}

export interface EmpireBonuses {
  goldPerTurn: number;
  bonusAtk: number;
  bonusDef: number;
  bonusStartXp: number;
  bonusCombatXp: number;
  cityCount: number;
  schmiedeCount: number;
  festungCount: number;
  kaserneCount: number;
  handelCount: number;
}

export interface CombatPreview {
  attackerId: string;
  defenderId: string;
  damageToDefender: number;
  damageToAttacker: number; // 0 if defender dies or cannot counter at range
  defenderDies: boolean;
  attackerDies: boolean;
  attackerTerrainDef: number;
  defenderTerrainDef: number;
  attackerEmpireAtk: number;
  defenderEmpireDef: number;
  xpGainAttacker: number;
  attackerWillLevelUp: boolean;
  canCounter: boolean;
}

export interface FloatingFX {
  id: number;
  q: number;
  r: number;
  text: string;
  subtext?: string;
  tone: 'damage' | 'levelup' | 'capture' | 'heal' | 'xp' | 'recruit';
}

export interface BattleLogEntry {
  id: number;
  round: number;
  text: string;
  factionId: FactionId | null;
}

export type TutorialActionKind =
  | 'move'
  | 'capture'
  | 'attack'
  | 'kill_levelup'
  | 'recruit'
  | 'ranged_attack'
  | 'quiz_attack'
  | 'end_turn'
  | 'siege'
  | 'complete';

export interface TutorialStep {
  id: number;
  badge: string;
  title: string;
  instruction: string;
  tip: string;
  actionKind: TutorialActionKind;
  /** Which hex should be clicked / targeted */
  highlightSourceHex?: string;
  highlightTargetHex?: string;
  /** Optional required unit type to recruit */
  requiredRecruitKind?: UnitKind;
  spotlight?: 'board' | 'recruit' | 'unit_stats';
  successToast: string;
}
