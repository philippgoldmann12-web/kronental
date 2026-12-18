import type {
  AnyUnitKind,
  CombatPreview,
  FloatingFX,
  MapTile,
  SiegeAffix,
  SiegeEnemyKind,
  TerrainKind,
  Unit,
  UpgradeStat,
} from '../../types/game';
import { HEX_DIRECTIONS, generateHexGrid, getNeighbors, hexDistance, hexKey, parseHexKey } from '../hexMath';
import { TERRAIN_CONFIG, UNIT_CONFIG, getLevelTier } from '../unitConfig';
import { UPGRADE_AMOUNT, getUnitUpgrades } from '../combatEngine';
import {
  AFFIXES,
  ARTIFACTS,
  ArtifactId,
  ArtifactRarity,
  BASE_TROOP_CAP,
  BOSS_CYCLE,
  CASTLE_KEY,
  CASTLE_Q,
  CASTLE_R,
  DEPLOY_RADIUS,
  MAX_SCHANZEN,
  MIN_RANGE,
  NO_COUNTER_KINDS,
  SIEGE_DIFFICULTIES,
  SIEGE_ENEMIES,
  SIEGE_RADIUS,
  SIEGE_RECRUITS,
  SIEGE_UPGRADES,
  SiegeDifficulty,
  SiegeUpgradeId,
  WaveEventId,
  towerDamage,
  towerRange,
  towerShots,
} from './siegeConfig';

/* =====================================================================
 * Burgverteidigung – Spiellogik (reine Funktionen, ohne React)
 * ===================================================================== */

export const PLAYER = 0 as const;
export const ENEMY = 1 as const;

export type SiegePhase = 'prep' | 'player' | 'enemy' | 'reward' | 'gameover';

export interface SpawnGroup {
  side: number; // 0..5 (Himmelsrichtung)
  enemies: { kind: SiegeEnemyKind; affix?: SiegeAffix }[];
}

export interface WavePlan {
  wave: number;
  boss: SiegeEnemyKind | null;
  groups: SpawnGroup[];
  event?: WaveEventId | null;
}

export interface SiegeStats {
  kills: number;
  bossesSlain: number;
  goldEarned: number;
  wavesCleared: number;
  quizRight: number;
  quizAsked: number;
  unitsLost: number;
  maxLevel: number;
}

export interface WaveReward {
  wave: number;
  baseGold: number;
  treasuryGold: number;
  interest: number;
  healed: number;
  castleRepaired: number;
  freeRecruit: boolean;
}

export interface SiegeState {
  version: 1;
  difficulty: SiegeDifficulty;
  rng: number;
  wave: number;
  phase: SiegePhase;
  round: number;
  tiles: Map<string, MapTile>;
  units: Unit[];
  castle: { hp: number; maxHp: number };
  gold: number;
  upgrades: Record<SiegeUpgradeId, number>;
  artifacts: ArtifactId[];
  plan: WavePlan;
  /** Noch nicht erschienene Gruppen der laufenden Welle. */
  pending: SpawnGroup[];
  offer: ArtifactId[] | null;
  rerolls: number;
  quizUsed: boolean;
  lastReward: WaveReward | null;
  stats: SiegeStats;
  idSeq: number;
}

export type SiegeEvent =
  | { type: 'fx'; q: number; r: number; text: string; tone: FloatingFX['tone']; subtext?: string }
  | { type: 'shot'; from: { q: number; r: number }; to: { q: number; r: number }; style: 'tower' | 'bullet' | 'bomb' | 'arrow' }
  | { type: 'hit'; unitId: string }
  | { type: 'castleHit'; amount: number }
  | { type: 'explosion'; q: number; r: number }
  | { type: 'sound'; name: 'attack' | 'ranged' | 'levelup' | 'capture' | 'recruit' | 'march' | 'turn' | 'select' | 'nudge' }
  | { type: 'log'; text: string }
  | { type: 'spawn'; unitId: string };

export interface ActionResult {
  state: SiegeState;
  events: SiegeEvent[];
  ok: boolean;
  message?: string;
}

// ---------------------------------------------------------------------
// Zufall (Mulberry32, Zustand liegt im Spielstand)
// ---------------------------------------------------------------------
function rand(s: SiegeState): number {
  let a = (s.rng + 0x6d2b79f5) | 0;
  s.rng = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function pick<T>(s: SiegeState, list: T[]): T {
  return list[Math.floor(rand(s) * list.length)];
}

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------
const castlePos = { q: CASTLE_Q, r: CASTLE_R };
export const distToCastle = (p: { q: number; r: number }) => hexDistance(p, castlePos);
const alive = (u: Unit) => u.hp > 0;
export const isEnemy = (u: Unit) => u.owner === ENEMY;
export const isTroop = (u: Unit) => u.owner === PLAYER && u.kind !== 'schanze';

function cloneState(s: SiegeState): SiegeState {
  return {
    ...s,
    units: s.units.map((u) => ({ ...u, siege: u.siege ? { ...u.siege } : undefined, statusEffects: [...u.statusEffects] })),
    castle: { ...s.castle },
    upgrades: { ...s.upgrades },
    artifacts: [...s.artifacts],
    pending: s.pending.map((g) => ({ ...g, enemies: [...g.enemies] })),
    stats: { ...s.stats },
    offer: s.offer ? [...s.offer] : null,
  };
}

const count = (s: SiegeState, id: ArtifactId) => s.artifacts.filter((a) => a === id).length;
export const hasArtifact = (s: SiegeState, id: ArtifactId) => s.artifacts.includes(id);

function newId(s: SiegeState, prefix: string): string {
  s.idSeq += 1;
  return `${prefix}-${s.idSeq}`;
}

export function unitAt(s: SiegeState, q: number, r: number): Unit | undefined {
  return s.units.find((u) => alive(u) && u.q === q && u.r === r);
}

function isPassable(s: SiegeState, q: number, r: number): boolean {
  const t = s.tiles.get(hexKey(q, r));
  if (!t) return false;
  if (q === CASTLE_Q && r === CASTLE_R) return false;
  return TERRAIN_CONFIG[t.terrain].passable;
}

// ---------------------------------------------------------------------
// Erfahrung: In der Burgverteidigung wird viel gekämpft, darum braucht
// jede Stufe mehr EP als in der normalen Schlacht.
// ---------------------------------------------------------------------
export const SIEGE_XP = [0, 4, 10, 18, 28, 40, 55, 75, 100, 130];

export function siegeLevelForXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < SIEGE_XP.length; i++) if (xp >= SIEGE_XP[i]) level = i + 1;
  return level;
}

export function awardSiegeXp(unit: Unit, gained: number): { updated: Unit; leveledUp: boolean; newLevel: number } {
  if (gained <= 0 || unit.hp <= 0) return { updated: unit, leveledUp: false, newLevel: unit.level };
  const xp = unit.xp + gained;
  const newLevel = Math.max(unit.level, siegeLevelForXp(xp));
  if (newLevel === unit.level) return { updated: { ...unit, xp }, leveledUp: false, newLevel };
  let heal = 0;
  for (let l = unit.level + 1; l <= newLevel; l++) heal += getLevelTier(l).healOnReach;
  const hpBonus = unit.maxHp - UNIT_CONFIG[unit.kind].baseHp - getLevelTier(unit.level).bonusMaxHp;
  const maxHp = UNIT_CONFIG[unit.kind].baseHp + getLevelTier(newLevel).bonusMaxHp + hpBonus;
  return {
    updated: {
      ...unit,
      xp,
      level: newLevel,
      maxHp,
      hp: Math.min(maxHp, unit.hp + (maxHp - unit.maxHp) + heal),
      pendingUpgrades: (unit.pendingUpgrades ?? 0) + (newLevel - unit.level),
    },
    leveledUp: true,
    newLevel,
  };
}

/** EP bis zur nächsten Stufe (für die Anzeige). */
export function siegeXpProgress(unit: Unit): { current: number; needed: number | null } {
  const next = SIEGE_XP[unit.level];
  return { current: unit.xp, needed: next ?? null };
}

// ---------------------------------------------------------------------
// Werte (Artefakte + Ausbauten)
// ---------------------------------------------------------------------
export interface SiegeMods {
  atk: number;
  def: number;
  move: number;
  rangedRange: number;
  towerShots: number;
  towerDmg: number;
  towerRange: number;
  castleArmor: number;
  castleRegen: number;
  goldPerKill: number;
  goldMul: number;
  healPerTurn: number;
  healOnKill: number;
  fullHealAfterWave: boolean;
  execute: boolean;
  explodeOnKill: boolean;
  killRefresh: boolean;
  lastStand: boolean;
  xpMul: number;
  firstRoundAtk: number;
  spawnHpCut: number;
  recruitCostDelta: number;
  upgradeCostMul: number;
  troopCap: number;
  freeSansculotte: boolean;
  castleAdjDef: number;
  interestPct: number;
  interestCap: number;
  hpBonus: number;
  goldPerRound: number;
  forestDef: number;
  forestHeal: number;
  veteranAtk: number;
  veteranDef: number;
  artilleryAtk: number;
  xpAfterWave: number;
  killGoldMul: number;
}

export function getMods(s: SiegeState): SiegeMods {
  const u = s.upgrades;
  const c = (id: ArtifactId) => count(s, id);
  const h = (id: ArtifactId) => hasArtifact(s, id);
  const inWave = s.phase === 'player' || s.phase === 'enemy';
  const ev = inWave ? s.plan.event ?? null : null;
  const shots = towerShots(u.tuerme) + (h('valmy') ? 1 : 0) + (h('grandeBatterie') ? 1 : 0);
  const range = towerRange(u.tuerme) + (h('grandeBatterie') ? 1 : 0);
  return {
    goldPerRound: h('kalender') ? 2 : 0,
    forestDef: h('freiheitsbaum') ? 2 : 0,
    forestHeal: h('freiheitsbaum') ? 2 : 0,
    veteranAtk: h('ehrensaebel') ? 3 : 0,
    veteranDef: h('ehrensaebel') ? 2 : 0,
    artilleryAtk: h('metermass') ? 2 : 0,
    xpAfterWave: h('freiwillige') ? 4 : 0,
    killGoldMul: ev === 'beute' ? 2 : 1,
    atk: u.schmiede + c('kokarde') + (h('tricolore') ? 2 : 0),
    def: c('menschenrechte') + (h('tricolore') ? 2 : 0),
    move: h('telegraf') ? 1 : 0,
    rangedRange: h('fernrohr') ? 1 : 0,
    towerShots: ev === 'regen' ? Math.max(1, shots - 1) : shots,
    towerDmg: towerDamage(u.tuerme) + 2 * c('pflastersteine') + (h('grandeBatterie') ? 4 : 0) + (h('metermass') ? 2 : 0),
    towerRange: ev === 'nacht' ? Math.max(1, range - 1) : range,
    castleArmor: u.mauern + (h('bastille') ? 3 : 0),
    castleRegen: h('vauban') ? 6 : 0,
    goldPerKill: c('kriegskasse'),
    goldMul: h('staatsschatz') ? 1.4 : 1,
    healPerTurn: c('feldflasche'),
    healOnKill: h('lazarettwagen') ? 5 : 0,
    fullHealAfterWave: h('brot'),
    execute: h('sense'),
    explodeOnKill: h('pulverfass'),
    killRefresh: h('zweispitz'),
    lastStand: h('foederation'),
    xpMul: h('akademie') ? 2 : 1,
    firstRoundAtk: 3 * c('trommel'),
    spawnHpCut: h('marseillaise') ? 0.25 : 0,
    recruitCostDelta: c('assignaten'),
    upgradeCostMul: h('jakobiner') ? 0.7 : 1,
    troopCap: BASE_TROOP_CAP + u.kaserne + (h('levee') ? 1 : 0),
    freeSansculotte: h('levee'),
    castleAdjDef: h('vauban') ? 3 : 0,
    interestPct: 0.05 * u.schatzkammer + (h('zinsbuch') ? 0.2 : 0),
    interestCap: 3 * u.schatzkammer + (h('zinsbuch') ? 12 : 0),
    hpBonus: h('tricolore') ? 5 : 0,
  };
}

export function upgradeCost(s: SiegeState, id: SiegeUpgradeId): number | null {
  const level = s.upgrades[id];
  const cfg = SIEGE_UPGRADES[id];
  if (level >= cfg.costs.length) return null;
  return Math.round(cfg.costs[level] * getMods(s).upgradeCostMul);
}

export function recruitCost(s: SiegeState, kind: AnyUnitKind): number {
  const bonnet = kind === 'sansculotte' && hasArtifact(s, 'bonnetRouge') ? 1 : 0;
  return Math.max(1, UNIT_CONFIG[kind].cost + getMods(s).recruitCostDelta - bonnet);
}

export function troopCount(s: SiegeState): number {
  return s.units.filter((u) => alive(u) && isTroop(u)).length;
}

export function schanzenCount(s: SiegeState): number {
  return s.units.filter((u) => alive(u) && u.kind === 'schanze').length;
}

export function availableRecruits(s: SiegeState): AnyUnitKind[] {
  return SIEGE_RECRUITS.filter((r) => r.tier <= s.upgrades.kaserne).map((r) => r.kind);
}

// ---------------------------------------------------------------------
// Kampfwerte
// ---------------------------------------------------------------------
export interface SiegeUnitStats {
  atk: number;
  def: number;
  move: number;
  range: number;
  minRange: number;
}

function auraBonus(s: SiegeState, u: Unit): number {
  let bonus = 0;
  const near = (kind: AnyUnitKind) =>
    s.units.some((o) => alive(o) && o.id !== u.id && o.owner === u.owner && o.kind === kind && hexDistance(o, u) <= 2);
  if (near('tambour')) bonus += 2;
  if (near('herzog')) bonus += 2;
  return bonus;
}

export function unitStats(s: SiegeState, u: Unit): SiegeUnitStats {
  const base = UNIT_CONFIG[u.kind];
  if (u.owner === ENEMY) {
    const sg = u.siege;
    return {
      atk: base.baseAtk + (sg?.atkBonus ?? 0) + auraBonus(s, u) + (base.baseAtk > 0 ? 0 : 0),
      def: base.baseDef + (sg?.defBonus ?? 0),
      move: base.move + (sg?.moveBonus ?? 0),
      range: base.range,
      minRange: MIN_RANGE[u.kind] ?? 1,
    };
  }
  if (u.kind === 'schanze') {
    return { atk: 0, def: base.baseDef + s.upgrades.mauern, move: 0, range: 0, minRange: 1 };
  }
  const m = getMods(s);
  const tier = getLevelTier(u.level);
  const ups = getUnitUpgrades(u);
  const adjCastle = distToCastle(u) === 1;
  // Stufenboni zählen hier nur halb – sonst werden Truppen in langen Partien übermächtig
  let atk = base.baseAtk + Math.ceil(tier.bonusAtk / 2) + ups.atk * UPGRADE_AMOUNT + m.atk;
  let def = base.baseDef + Math.ceil(tier.bonusDef / 2) + ups.def * UPGRADE_AMOUNT + m.def;
  if (adjCastle) def += m.castleAdjDef;
  if (u.kind === 'nationalgarde' && adjCastle) {
    atk += 2;
    def += 3;
  }
  if (s.round === 1 && s.phase === 'player') atk += m.firstRoundAtk;
  if (u.level >= 5) {
    atk += m.veteranAtk;
    def += m.veteranDef;
  }
  if (u.kind === 'kanone' || u.kind === 'moerser') atk += m.artilleryAtk;
  if (u.kind === 'sansculotte' && hasArtifact(s, 'bonnetRouge')) atk += 3;
  if (m.forestDef && s.tiles.get(hexKey(u.q, u.r))?.terrain === 'wald') def += m.forestDef;
  let range = base.range >= 2 ? base.range + m.rangedRange : base.range;
  // Heißluftballon: Fernkämpfer in der Nähe sehen weiter
  if (base.range >= 2 && u.kind !== 'ballon' && s.units.some((b) => alive(b) && b.kind === 'ballon' && b.owner === u.owner && hexDistance(b, u) <= 2)) range += 1;
  return {
    atk,
    def,
    move: base.move + m.move,
    range,
    minRange: MIN_RANGE[u.kind] ?? 1,
  };
}

function terrainDef(s: SiegeState, u: Unit): number {
  const t = s.tiles.get(hexKey(u.q, u.r));
  if (!t) return 0;
  let d = TERRAIN_CONFIG[t.terrain].defenseBonus;
  if (u.kind === 'tirailleur' && t.terrain === 'wald') d += 2;
  return d;
}

function canCounter(u: Unit): boolean {
  return !NO_COUNTER_KINDS.has(u.kind);
}

export function combatPreview(s: SiegeState, attacker: Unit, defender: Unit): CombatPreview {
  const a = { ...unitStats(s, attacker) };
  const d = unitStats(s, defender);
  if (attacker.kind === 'emigrant' && defender.hp < defender.maxHp / 2) a.atk += 3;
  const defTerrain = terrainDef(s, defender);
  const atkTerrain = terrainDef(s, attacker);
  let dmg = Math.max(2, Math.round(a.atk * 1.55 - (d.def + defTerrain) * 0.65));
  // Bauernsense: schwache Gegner sofort besiegen
  if (attacker.owner === PLAYER && defender.owner === ENEMY && getMods(s).execute) {
    const left = defender.hp - dmg;
    if (left > 0 && left <= Math.floor(defender.maxHp * 0.3)) dmg = defender.hp;
  }
  const defenderDies = defender.hp - dmg <= 0;
  const dist = hexDistance(attacker, defender);
  const counter = !defenderDies && canCounter(defender) && dist <= d.range && dist >= d.minRange && d.atk > 0;
  const counterDmg = counter
    ? Math.max(1, Math.round((d.atk * 1.2 - (a.def + atkTerrain) * 0.65) * 0.85))
    : 0;
  const xp = attacker.owner === PLAYER ? (defenderDies ? 3 : 1) * getMods(s).xpMul : 0;
  const attackerDies = attacker.hp - counterDmg <= 0;
  const projected = Math.max(attacker.level, siegeLevelForXp(attacker.xp + xp));
  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    damageToDefender: dmg,
    damageToAttacker: counterDmg,
    defenderDies,
    attackerDies,
    attackerTerrainDef: atkTerrain,
    defenderTerrainDef: defTerrain,
    attackerEmpireAtk: 0,
    defenderEmpireDef: 0,
    xpGainAttacker: attackerDies ? 0 : xp,
    attackerWillLevelUp: !attackerDies && projected > attacker.level,
    canCounter: counter,
  };
}

// ---------------------------------------------------------------------
// Karte
// ---------------------------------------------------------------------
function generateSiegeMap(s: SiegeState): Map<string, MapTile> {
  const coords = generateHexGrid(SIEGE_RADIUS);
  const tiles = new Map<string, MapTile>();
  for (const c of coords) tiles.set(hexKey(c.q, c.r), { q: c.q, r: c.r, terrain: 'ebene' });

  const connected = () => {
    // Alle begehbaren Felder müssen von der Burg aus erreichbar sein
    const passable = [...tiles.values()].filter((t) => TERRAIN_CONFIG[t.terrain].passable);
    const seen = new Set<string>([CASTLE_KEY]);
    const queue = [castlePos];
    while (queue.length) {
      const cur = queue.shift()!;
      for (const n of getNeighbors(cur.q, cur.r)) {
        const k = hexKey(n.q, n.r);
        const t = tiles.get(k);
        if (!t || seen.has(k) || !TERRAIN_CONFIG[t.terrain].passable) continue;
        seen.add(k);
        queue.push(n);
      }
    }
    return passable.every((t) => seen.has(hexKey(t.q, t.r)));
  };

  const shuffled = [...coords].sort(() => rand(s) - 0.5);
  // Hindernisse (Berge, Seen) zwischen Ring 2 und 4 – sie bilden Engpässe
  let blockers = 5 + Math.floor(rand(s) * 3);
  for (const c of shuffled) {
    if (blockers <= 0) break;
    const d = distToCastle(c);
    if (d < 2 || d > SIEGE_RADIUS - 1) continue;
    const tile = tiles.get(hexKey(c.q, c.r))!;
    if (tile.terrain !== 'ebene') continue;
    const kind: TerrainKind = rand(s) < 0.5 ? 'gebirge' : 'wasser';
    tile.terrain = kind;
    if (!connected()) {
      tile.terrain = 'ebene';
      continue;
    }
    blockers--;
    // manchmal ein zweites Feld daneben
    if (rand(s) < 0.5) {
      const n = pick(s, getNeighbors(c.q, c.r));
      const nt = tiles.get(hexKey(n.q, n.r));
      if (nt && nt.terrain === 'ebene' && distToCastle(n) >= 2 && distToCastle(n) < SIEGE_RADIUS) {
        nt.terrain = kind;
        if (!connected()) nt.terrain = 'ebene';
      }
    }
  }
  // Wälder und Hügel
  for (const t of tiles.values()) {
    if (t.terrain !== 'ebene' || distToCastle(t) < 2) continue;
    const roll = rand(s);
    if (roll < 0.22) t.terrain = 'wald';
    else if (roll > 0.9) t.terrain = 'huegel';
  }
  return tiles;
}

/** Felder am Kartenrand, an denen Gegner einer Himmelsrichtung erscheinen. */
export function spawnTilesForSide(s: SiegeState, side: number): { q: number; r: number }[] {
  const d = HEX_DIRECTIONS[side];
  const corner = { q: d.q * SIEGE_RADIUS, r: d.r * SIEGE_RADIUS };
  return [...s.tiles.values()]
    .filter((t) => distToCastle(t) === SIEGE_RADIUS && hexDistance(t, corner) <= 2 && TERRAIN_CONFIG[t.terrain].passable)
    .sort((a, b) => hexDistance(a, corner) - hexDistance(b, corner));
}

export const SIDE_NAMES = ['Osten', 'Nordosten', 'Nordwesten', 'Westen', 'Südwesten', 'Südosten'];

// ---------------------------------------------------------------------
// Neues Spiel
// ---------------------------------------------------------------------
function makeUnit(s: SiegeState, kind: AnyUnitKind, owner: 0 | 1, q: number, r: number): Unit {
  const cfg = UNIT_CONFIG[kind];
  return {
    id: newId(s, owner === PLAYER ? 'b' : 'k'),
    kind,
    owner,
    q,
    r,
    hp: cfg.baseHp,
    maxHp: cfg.baseHp,
    level: 1,
    xp: 0,
    hasMoved: false,
    hasAttacked: false,
    statusEffects: [],
    specialAbilityCooldown: 0,
  };
}

/** Freies Feld möglichst nah an der Burg (für neue Truppen). */
function freeTileNearCastle(s: SiegeState): { q: number; r: number } | null {
  for (let ring = 1; ring <= DEPLOY_RADIUS; ring++) {
    const cands = [...s.tiles.values()].filter(
      (t) => distToCastle(t) === ring && isPassable(s, t.q, t.r) && !unitAt(s, t.q, t.r)
    );
    if (cands.length) return pick(s, cands);
  }
  return null;
}

function createPlayerTroop(s: SiegeState, kind: AnyUnitKind, q: number, r: number): Unit {
  let u = makeUnit(s, kind, PLAYER, q, r);
  const m = getMods(s);
  const extraHp = m.hpBonus + (kind === 'sansculotte' && hasArtifact(s, 'bonnetRouge') ? 4 : 0);
  if (extraHp) u = { ...u, maxHp: u.maxHp + extraHp, hp: u.hp + extraHp };
  const startXp = [0, 4, 10, 18][s.upgrades.kaserne] ?? 0;
  if (startXp > 0) u = awardSiegeXp(u, startXp).updated;
  return u;
}

export function createSiegeGame(difficulty: SiegeDifficulty, seed = Math.floor(Math.random() * 1e9)): SiegeState {
  const diff = SIEGE_DIFFICULTIES[difficulty];
  const s: SiegeState = {
    version: 1,
    difficulty,
    rng: seed | 0,
    wave: 1,
    phase: 'prep',
    round: 0,
    tiles: new Map(),
    units: [],
    castle: { hp: diff.castleHp, maxHp: diff.castleHp },
    gold: diff.startGold,
    upgrades: { mauern: 0, tuerme: 0, kaserne: 0, schatzkammer: 0, lazarett: 0, schmiede: 0 },
    artifacts: [],
    plan: { wave: 1, boss: null, groups: [] },
    pending: [],
    offer: null,
    rerolls: 0,
    quizUsed: false,
    lastReward: null,
    stats: { kills: 0, bossesSlain: 0, goldEarned: 0, wavesCleared: 0, quizRight: 0, quizAsked: 0, unitsLost: 0, maxLevel: 1 },
    idSeq: 0,
  };
  s.tiles = generateSiegeMap(s);
  for (const kind of ['krieger', 'schuetze', 'pionier'] as AnyUnitKind[]) {
    const p = freeTileNearCastle(s);
    if (p) s.units.push(createPlayerTroop(s, kind, p.q, p.r));
  }
  s.plan = planWave(s, 1);
  return s;
}

// ---------------------------------------------------------------------
// Wellen planen
// ---------------------------------------------------------------------
export function planWave(s: SiegeState, wave: number): WavePlan {
  const diff = SIEGE_DIFFICULTIES[s.difficulty];
  const boss = wave % 5 === 0 ? BOSS_CYCLE[(wave / 5 - 1) % BOSS_CYCLE.length] : null;
  let budget = (2 + wave * 2 + wave * wave * 0.05) * diff.budgetMul;
  if (boss) budget *= 0.6;
  const pool = (Object.values(SIEGE_ENEMIES) as (typeof SIEGE_ENEMIES)[SiegeEnemyKind][]).filter(
    (e) => !e.boss && e.minWave <= wave
  );
  const maxCount = Math.min(32, 4 + wave);
  const enemies: { kind: SiegeEnemyKind; affix?: SiegeAffix }[] = [];
  const affixChance = wave >= 4 ? Math.min(0.5, (wave - 3) * 0.05) : 0;
  let guard = 0;
  while (budget >= 1 && enemies.length < maxCount && guard++ < 200) {
    const affordable = pool.filter((e) => e.budget <= budget);
    if (!affordable.length) break;
    const total = affordable.reduce((a, e) => a + e.weight, 0);
    let roll = rand(s) * total;
    let chosen = affordable[0];
    for (const e of affordable) {
      roll -= e.weight;
      if (roll <= 0) {
        chosen = e;
        break;
      }
    }
    budget -= chosen.budget;
    const affix = rand(s) < affixChance ? pick(s, AFFIXES) : undefined;
    enemies.push({ kind: chosen.kind, affix });
  }
  // Seiten und Gruppen
  const sideCount = wave < 3 ? 1 : wave < 8 ? 2 : wave < 15 ? 3 : 4;
  const sides = [0, 1, 2, 3, 4, 5].sort(() => rand(s) - 0.5).slice(0, sideCount);
  const groupCount = Math.min(5, 1 + Math.floor((wave + 1) / 3));
  const groups: SpawnGroup[] = Array.from({ length: groupCount }, (_, i) => ({ side: sides[i % sides.length], enemies: [] }));
  // Schnelle Gegner eher später, damit sie gemeinsam mit den Langsamen ankommen
  enemies.sort((a, b) => UNIT_CONFIG[a.kind].move - UNIT_CONFIG[b.kind].move);
  enemies.forEach((e, i) => groups[Math.min(groupCount - 1, Math.floor((i * groupCount) / enemies.length))].enemies.push(e));
  if (boss) groups[Math.min(1, groupCount - 1)].enemies.unshift({ kind: boss });
  // Ereignis
  let event: WaveEventId | null = null;
  if (!boss && wave >= 3 && rand(s) < 0.45) {
    const pool: WaveEventId[] = ['nebel', 'sturm', 'regen', 'tross', 'tross', 'beute', 'verstaerkung', 'nacht'];
    event = pick(s, pool);
  }
  if (event === 'tross') groups[0].enemies.push({ kind: 'trosswagen' });
  if (event === 'verstaerkung') {
    const extra = Array.from({ length: 2 + Math.floor(wave / 4) }, () => ({ kind: 'fuesilier' as SiegeEnemyKind }));
    groups.push({ side: pick(s, [0, 1, 2, 3, 4, 5]), enemies: extra });
  }
  return { wave, boss, groups: groups.filter((g) => g.enemies.length > 0), event };
}

/** Gegner-Werte steigen mit jeder Welle. */
function enemyScaling(s: SiegeState, wave: number) {
  const diff = SIEGE_DIFFICULTIES[s.difficulty];
  const w = wave - 1;
  return {
    hpMul: (1 + 0.15 * w + 0.016 * w * w) * diff.hpMul,
    atk: Math.floor(w * 0.8) + diff.atkPlus,
    def: Math.floor(w / 2.5),
  };
}

function createEnemy(s: SiegeState, kind: SiegeEnemyKind, affix: SiegeAffix | undefined, q: number, r: number): Unit {
  const u = makeUnit(s, kind, ENEMY, q, r);
  const sc = enemyScaling(s, s.wave);
  const cfg = SIEGE_ENEMIES[kind];
  let hpMul = sc.hpMul;
  if (cfg.boss) hpMul *= 1 + 0.3 * Math.floor((s.wave - 1) / 15);
  if (affix === 'zaeh') hpMul *= 1.5;
  const maxHp = Math.max(1, Math.round(UNIT_CONFIG[kind].baseHp * hpMul));
  const cut = kind === 'trosswagen' ? 0 : getMods(s).spawnHpCut;
  return {
    ...u,
    maxHp,
    hp: Math.max(1, Math.ceil(maxHp * (1 - cut))),
    siege: {
      atkBonus: sc.atk + (affix === 'rasend' ? 3 : 0),
      defBonus: sc.def + (affix === 'gepanzert' ? 3 : 0),
      moveBonus: (affix === 'flink' ? 1 : 0) + (s.plan.event === 'sturm' && kind !== 'trosswagen' ? 1 : 0),
      affix,
      boss: cfg.boss,
      reward: cfg.reward + (affix ? 2 : 0),
      lastSummonRound: 0,
    },
  };
}

function spawnGroup(s: SiegeState, group: SpawnGroup, events: SiegeEvent[]) {
  const tiles = spawnTilesForSide(s, group.side);
  // Reservefelder: restlicher Rand, dann weiter innen
  const fallback = [...s.tiles.values()]
    .filter((t) => distToCastle(t) >= SIEGE_RADIUS - 1 && isPassable(s, t.q, t.r))
    .sort((a, b) => hexDistance(a, tiles[0] ?? a) - hexDistance(b, tiles[0] ?? b));
  for (const e of group.enemies) {
    const spot = [...tiles, ...fallback].find((t) => isPassable(s, t.q, t.r) && !unitAt(s, t.q, t.r));
    if (!spot) continue;
    const u = createEnemy(s, e.kind, e.affix, spot.q, spot.r);
    if (e.kind === 'trosswagen' && u.siege) {
      u.siege.targetSide = (group.side + 3) % 6;
      u.siege.reward = 20 + s.wave;
    }
    s.units.push(u);
    events.push({ type: 'spawn', unitId: u.id });
  }
  if (group.enemies.length) {
    events.push({ type: 'log', text: `Feinde aus dem ${SIDE_NAMES[group.side]}: ${group.enemies.length} Truppen` });
  }
}

/** Ab Welle 12 rücken zwei Gruppen gleichzeitig an. */
export function groupsPerRound(s: SiegeState): number {
  return s.wave >= 12 ? 2 : 1;
}

/** Wo erscheinen die nächsten Gruppen? (Für die Warnung auf der Karte) */
export function nextSpawnPreview(s: SiegeState): { side: number; count: number; tiles: { q: number; r: number }[] }[] {
  if (s.plan.event === 'nebel') return [];
  const list = (s.phase === 'prep' ? s.plan.groups : s.pending).slice(0, groupsPerRound(s));
  return list.map((g) => ({ side: g.side, count: g.enemies.length, tiles: spawnTilesForSide(s, g.side) }));
}

// ---------------------------------------------------------------------
// Bewegung
// ---------------------------------------------------------------------
function moveCost(s: SiegeState, q: number, r: number): number {
  const t = s.tiles.get(hexKey(q, r));
  if (!t) return Infinity;
  return TERRAIN_CONFIG[t.terrain].moveCost;
}

/** Erreichbare Felder (Dijkstra mit Geländekosten). Eigene Einheiten dürfen durchquert werden. */
export function reachableFor(s: SiegeState, u: Unit): Set<string> {
  const res = new Set<string>();
  if (u.kind === 'schanze') return res;
  if (s.phase === 'prep' && u.owner === PLAYER) {
    for (const t of s.tiles.values()) {
      const ok = u.kind === 'ballon' ? !(t.q === CASTLE_Q && t.r === CASTLE_R) : isPassable(s, t.q, t.r);
      if (distToCastle(t) <= DEPLOY_RADIUS && ok && !unitAt(s, t.q, t.r)) res.add(hexKey(t.q, t.r));
    }
    return res;
  }
  if (u.hasMoved) return res;
  if (u.hasAttacked && u.kind !== 'husar') return res;
  const budget = unitStats(s, u).move;
  if (u.kind === 'ballon') {
    for (const t of s.tiles.values()) {
      if ((t.q === CASTLE_Q && t.r === CASTLE_R) || unitAt(s, t.q, t.r)) continue;
      const d = hexDistance(t, u);
      if (d >= 1 && d <= budget) res.add(hexKey(t.q, t.r));
    }
    return res;
  }
  const best = new Map<string, number>([[hexKey(u.q, u.r), 0]]);
  const queue: { q: number; r: number; c: number }[] = [{ q: u.q, r: u.r, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift()!;
    for (const n of getNeighbors(cur.q, cur.r)) {
      if (!isPassable(s, n.q, n.r)) continue;
      const occ = unitAt(s, n.q, n.r);
      if (occ && (occ.owner !== u.owner || occ.kind === 'schanze')) continue;
      const nc = cur.c + moveCost(s, n.q, n.r);
      const k = hexKey(n.q, n.r);
      if (nc <= budget && nc < (best.get(k) ?? Infinity)) {
        best.set(k, nc);
        queue.push({ q: n.q, r: n.r, c: nc });
      }
    }
  }
  for (const k of best.keys()) {
    const { q, r } = parseHexKey(k);
    if (!unitAt(s, q, r)) res.add(k);
  }
  return res;
}

export function attackTargetsFor(s: SiegeState, u: Unit): Set<string> {
  const res = new Set<string>();
  if (u.hasAttacked || u.kind === 'schanze' || s.phase !== 'player') return res;
  const st = unitStats(s, u);
  for (const o of s.units) {
    if (!alive(o) || o.owner === u.owner) continue;
    const d = hexDistance(u, o);
    if (d >= st.minRange && d <= st.range) res.add(o.id);
  }
  return res;
}

// ---------------------------------------------------------------------
// Schaden, Tod, Belohnungen
// ---------------------------------------------------------------------
function giveXp(s: SiegeState, unitId: string, xp: number, events: SiegeEvent[]) {
  const idx = s.units.findIndex((u) => u.id === unitId);
  if (idx < 0 || !alive(s.units[idx]) || s.units[idx].owner !== PLAYER) return;
  const res = awardSiegeXp(s.units[idx], xp * getMods(s).xpMul);
  s.units[idx] = res.updated;
  if (res.leveledUp) {
    s.stats.maxLevel = Math.max(s.stats.maxLevel, res.newLevel);
    events.push({ type: 'fx', q: res.updated.q, r: res.updated.r, text: `★ STUFE ${res.newLevel}!`, tone: 'levelup', subtext: getLevelTier(res.newLevel).title });
    events.push({ type: 'sound', name: 'levelup' });
  }
}

function earnGold(s: SiegeState, amount: number) {
  const g = Math.round(amount * getMods(s).goldMul);
  s.gold += g;
  s.stats.goldEarned += g;
  return g;
}

/** Fügt Schaden zu und kümmert sich um Tod, Explosionen, Beute. */
function damageUnit(s: SiegeState, targetId: string, dmg: number, sourceId: string | null, events: SiegeEvent[], label?: string) {
  const idx = s.units.findIndex((u) => u.id === targetId);
  if (idx < 0) return;
  const t = s.units[idx];
  if (!alive(t)) return;
  let hp = t.hp - dmg;
  events.push({ type: 'hit', unitId: t.id });
  events.push({ type: 'fx', q: t.q, r: t.r, text: `-${dmg}`, tone: 'damage', subtext: label });
  if (hp <= 0 && t.owner === PLAYER && t.kind !== 'schanze' && getMods(s).lastStand && !t.siege?.savedThisWave) {
    hp = 1;
    s.units[idx] = { ...t, hp, siege: { ...(t.siege ?? { atkBonus: 0, defBonus: 0, moveBonus: 0, reward: 0 }), savedThisWave: true } };
    events.push({ type: 'fx', q: t.q, r: t.r, text: 'Gerettet!', tone: 'heal', subtext: 'Föderationsfest' });
    return;
  }
  s.units[idx] = { ...t, hp: Math.max(0, hp) };
  if (hp > 0) return;
  onDeath(s, s.units[idx], sourceId, events);
}

function onDeath(s: SiegeState, dead: Unit, sourceId: string | null, events: SiegeEvent[]) {
  const name = UNIT_CONFIG[dead.kind].name;
  if (dead.owner === PLAYER) {
    if (dead.kind === 'schanze') {
      events.push({ type: 'log', text: 'Eine Schanze wurde zerstört.' });
    } else {
      s.stats.unitsLost++;
      events.push({ type: 'log', text: `${name} ist gefallen.` });
    }
    return;
  }
  // Gegner besiegt
  const m = getMods(s);
  s.stats.kills++;
  if (dead.siege?.boss) s.stats.bossesSlain++;
  const gold = earnGold(s, ((dead.siege?.reward ?? 1) + m.goldPerKill) * m.killGoldMul);
  events.push({ type: 'fx', q: dead.q, r: dead.r, text: `+${gold} Gold`, tone: 'capture', subtext: `${name} besiegt` });
  events.push({ type: 'log', text: `${name} besiegt (+${gold} Gold).` });
  if (sourceId) {
    const src = s.units.find((u) => u.id === sourceId);
    if (src && src.owner === PLAYER && alive(src) && m.healOnKill) {
      const healed = Math.min(src.maxHp - src.hp, m.healOnKill);
      if (healed > 0) {
        src.hp += healed;
        events.push({ type: 'fx', q: src.q, r: src.r, text: `+${healed} LP`, tone: 'heal' });
      }
    }
  }
  if (dead.kind === 'belagerungsturm') {
    // Füsiliere springen heraus
    let n = 0;
    for (const nb of getNeighbors(dead.q, dead.r)) {
      if (n >= 2) break;
      if (!isPassable(s, nb.q, nb.r) || unitAt(s, nb.q, nb.r)) continue;
      const f = createEnemy(s, 'fuesilier', undefined, nb.q, nb.r);
      f.hasMoved = true;
      f.hasAttacked = true;
      s.units.push(f);
      events.push({ type: 'spawn', unitId: f.id });
      n++;
    }
    if (n) events.push({ type: 'log', text: 'Aus dem Turm springen Füsiliere!' });
  }
  if (m.explodeOnKill) {
    events.push({ type: 'explosion', q: dead.q, r: dead.r });
    for (const nb of getNeighbors(dead.q, dead.r)) {
      const o = unitAt(s, nb.q, nb.r);
      if (o && o.owner === ENEMY) damageUnit(s, o.id, 4, null, events, 'Pulverfass');
    }
  }
}

function damageCastle(s: SiegeState, raw: number, events: SiegeEvent[], label: string, ignoreArmor = false) {
  const armor = ignoreArmor ? 0 : getMods(s).castleArmor;
  const dmg = Math.max(1, raw - armor);
  s.castle.hp = Math.max(0, s.castle.hp - dmg);
  events.push({ type: 'castleHit', amount: dmg });
  events.push({ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `-${dmg} Burg`, tone: 'damage', subtext: label });
  if (s.castle.hp <= 0) {
    s.phase = 'gameover';
    events.push({ type: 'log', text: 'Die Burg ist gefallen!' });
  }
}

/** Ein Angriff mit Gegenschlag (gilt für beide Seiten). */
function resolveAttack(s: SiegeState, attackerId: string, defenderId: string, events: SiegeEvent[]) {
  const attacker = s.units.find((u) => u.id === attackerId)!;
  const defender = s.units.find((u) => u.id === defenderId)!;
  const pv = combatPreview(s, attacker, defender);
  const dist = hexDistance(attacker, defender);
  const style = attacker.kind === 'moerser' || attacker.kind === 'haubitze' || attacker.kind === 'riesenmoerser' || attacker.kind === 'kanone' ? 'bomb' : dist > 1 ? (attacker.kind === 'schuetze' ? 'arrow' : 'bullet') : null;
  if (style) events.push({ type: 'shot', from: { q: attacker.q, r: attacker.r }, to: { q: defender.q, r: defender.r }, style });
  events.push({ type: 'sound', name: dist > 1 ? 'ranged' : 'attack' });
  const dq = defender.q;
  const dr = defender.r;
  damageUnit(s, defender.id, pv.damageToDefender, attacker.id, events);
  // Mörser: halber Schaden an allen Gegnern neben dem Ziel
  if (attacker.kind === 'moerser') {
    const splash = Math.max(1, Math.floor(pv.damageToDefender / 2));
    for (const nb of getNeighbors(dq, dr)) {
      const o = unitAt(s, nb.q, nb.r);
      if (o && o.owner !== attacker.owner) damageUnit(s, o.id, splash, attacker.id, events, 'Splitter');
    }
  }
  if (pv.canCounter && pv.damageToAttacker > 0) {
    const def = s.units.find((u) => u.id === defenderId);
    if (def && alive(def)) damageUnit(s, attacker.id, pv.damageToAttacker, defender.id, events, 'Gegenschlag');
  }
  // Erfahrung
  if (attacker.owner === PLAYER) giveXp(s, attacker.id, pv.defenderDies ? 3 : 1, events);
  else if (defender.owner === PLAYER && defender.kind !== 'schanze') {
    const attNow = s.units.find((u) => u.id === attackerId);
    giveXp(s, defender.id, attNow && !alive(attNow) ? 3 : 1, events);
  }
  return pv;
}

// ---------------------------------------------------------------------
// Aktionen der Spielerin / des Spielers
// ---------------------------------------------------------------------
const fail = (state: SiegeState, message: string): ActionResult => ({ state, events: [], ok: false, message });

export function checkWaveEnd(s: SiegeState, events: SiegeEvent[]) {
  if (s.phase !== 'player' && s.phase !== 'enemy') return;
  if (s.castle.hp <= 0) {
    s.phase = 'gameover';
    return;
  }
  const enemiesLeft = s.units.some((u) => alive(u) && isEnemy(u));
  if (enemiesLeft || s.pending.length > 0) return;
  completeWave(s, events);
}

export function moveUnit(state: SiegeState, unitId: string, q: number, r: number): ActionResult {
  const s = cloneState(state);
  const u = s.units.find((x) => x.id === unitId);
  if (!u || !alive(u) || u.owner !== PLAYER) return fail(state, 'Keine eigene Truppe.');
  if (s.phase !== 'player' && s.phase !== 'prep') return fail(state, 'Gerade nicht möglich.');
  if (!reachableFor(s, u).has(hexKey(q, r))) return fail(state, 'Dieses Feld ist nicht erreichbar.');
  u.q = q;
  u.r = r;
  if (s.phase === 'player') u.hasMoved = true;
  return { state: s, events: [{ type: 'sound', name: 'march' }], ok: true };
}

export function attackUnit(state: SiegeState, attackerId: string, targetId: string): ActionResult {
  const s = cloneState(state);
  const a = s.units.find((x) => x.id === attackerId);
  const t = s.units.find((x) => x.id === targetId);
  if (!a || !t || !alive(a) || !alive(t)) return fail(state, 'Ungültiges Ziel.');
  if (s.phase !== 'player' || a.owner !== PLAYER) return fail(state, 'Gerade nicht möglich.');
  if (!attackTargetsFor(s, a).has(t.id)) return fail(state, 'Ziel ist außer Reichweite.');
  const events: SiegeEvent[] = [];
  const pv = resolveAttack(s, a.id, t.id, events);
  const after = s.units.find((x) => x.id === attackerId)!;
  after.hasAttacked = true;
  if (after.kind !== 'husar') after.hasMoved = true;
  if (pv.defenderDies && alive(after) && getMods(s).killRefresh) {
    after.hasAttacked = false;
    events.push({ type: 'fx', q: after.q, r: after.r, text: 'Noch einmal!', tone: 'xp', subtext: 'Napoleons Zweispitz' });
  }
  checkWaveEnd(s, events);
  return { state: s, events, ok: true };
}

/** Pionier baut eine Schanze auf ein freies Nachbarfeld. */
export function buildSchanze(state: SiegeState, pionierId: string, q: number, r: number): ActionResult {
  const s = cloneState(state);
  const p = s.units.find((x) => x.id === pionierId);
  if (!p || p.kind !== 'pionier' || !alive(p)) return fail(state, 'Nur Pioniere können Schanzen bauen.');
  if (s.phase !== 'player' && s.phase !== 'prep') return fail(state, 'Gerade nicht möglich.');
  if (s.phase === 'player' && p.hasAttacked) return fail(state, 'Der Pionier hat schon gehandelt.');
  if (hexDistance(p, { q, r }) !== 1 || !isPassable(s, q, r) || unitAt(s, q, r)) return fail(state, 'Dort kann keine Schanze stehen.');
  if (schanzenCount(s) >= MAX_SCHANZEN) return fail(state, `Höchstens ${MAX_SCHANZEN} Schanzen gleichzeitig.`);
  if (s.phase === 'prep' && p.hasAttacked) return fail(state, 'Pro Pause baut jeder Pionier eine Schanze.');
  const w = makeUnit(s, 'schanze', PLAYER, q, r);
  const hp = UNIT_CONFIG.schanze.baseHp + 4 * s.upgrades.mauern;
  w.hp = hp;
  w.maxHp = hp;
  w.hasMoved = true;
  w.hasAttacked = true;
  s.units.push(w);
  p.hasAttacked = true;
  p.hasMoved = true;
  return {
    state: s,
    events: [
      { type: 'spawn', unitId: w.id },
      { type: 'fx', q, r, text: 'Schanze gebaut', tone: 'recruit' },
      { type: 'sound', name: 'recruit' },
    ],
    ok: true,
  };
}

export function repairCastle(state: SiegeState, pionierId: string): ActionResult {
  const s = cloneState(state);
  const p = s.units.find((x) => x.id === pionierId);
  if (!p || p.kind !== 'pionier' || !alive(p)) return fail(state, 'Nur Pioniere können reparieren.');
  if (s.phase !== 'player' || p.hasAttacked) return fail(state, 'Gerade nicht möglich.');
  if (distToCastle(p) !== 1) return fail(state, 'Der Pionier muss direkt neben der Burg stehen.');
  if (s.castle.hp >= s.castle.maxHp) return fail(state, 'Die Burg ist unbeschädigt.');
  const amount = Math.min(s.castle.maxHp - s.castle.hp, 5 + 2 * s.upgrades.mauern);
  s.castle.hp += amount;
  p.hasAttacked = true;
  p.hasMoved = true;
  return { state: s, events: [{ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `+${amount} Burg`, tone: 'heal', subtext: 'Repariert' }, { type: 'sound', name: 'select' }], ok: true };
}

export function restUnit(state: SiegeState, unitId: string): ActionResult {
  const s = cloneState(state);
  const u = s.units.find((x) => x.id === unitId);
  if (!u || s.phase !== 'player' || u.hasAttacked || u.hasMoved) return fail(state, 'Gerade nicht möglich.');
  const healed = Math.min(3, u.maxHp - u.hp);
  u.hp += healed;
  u.hasAttacked = true;
  u.hasMoved = true;
  return { state: s, events: healed ? [{ type: 'fx', q: u.q, r: u.r, text: `+${healed} LP`, tone: 'heal', subtext: 'Rast' }] : [], ok: true };
}

export function recruit(state: SiegeState, kind: AnyUnitKind): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'prep' && s.phase !== 'player') return fail(state, 'Gerade nicht möglich.');
  if (!availableRecruits(s).includes(kind)) return fail(state, 'Dafür brauchst du eine größere Kaserne.');
  const cost = recruitCost(s, kind);
  if (s.gold < cost) return fail(state, 'Nicht genug Gold.');
  if (troopCount(s) >= getMods(s).troopCap) return fail(state, 'Truppen-Limit erreicht – baue die Kaserne aus.');
  const spot = freeTileNearCastle(s);
  if (!spot) return fail(state, 'Kein freier Platz bei der Burg.');
  const u = createPlayerTroop(s, kind, spot.q, spot.r);
  if (s.phase === 'player') {
    u.hasMoved = true;
    u.hasAttacked = true;
  }
  s.units.push(u);
  s.gold -= cost;
  return {
    state: s,
    events: [
      { type: 'spawn', unitId: u.id },
      { type: 'fx', q: u.q, r: u.r, text: UNIT_CONFIG[kind].name, tone: 'recruit', subtext: 'angeworben' },
      { type: 'sound', name: 'recruit' },
    ],
    ok: true,
  };
}

export function buyUpgrade(state: SiegeState, id: SiegeUpgradeId): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'prep') return fail(state, 'Ausbauen geht nur zwischen den Wellen.');
  const cost = upgradeCost(s, id);
  if (cost === null) return fail(state, 'Höchste Stufe erreicht.');
  if (s.gold < cost) return fail(state, 'Nicht genug Gold.');
  s.gold -= cost;
  s.upgrades[id] += 1;
  if (id === 'mauern') {
    s.castle.maxHp += 15;
    s.castle.hp += 15;
  }
  return {
    state: s,
    events: [
      { type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `${SIEGE_UPGRADES[id].name} ${s.upgrades[id]}`, tone: 'levelup', subtext: 'ausgebaut' },
      { type: 'sound', name: 'capture' },
    ],
    ok: true,
  };
}

export function chooseUpgradeStat(state: SiegeState, unitId: string, stat: UpgradeStat): SiegeState {
  const s = cloneState(state);
  const idx = s.units.findIndex((u) => u.id === unitId);
  if (idx < 0) return state;
  const u = s.units[idx];
  if ((u.pendingUpgrades ?? 0) <= 0) return state;
  const ups = getUnitUpgrades(u);
  s.units[idx] = {
    ...u,
    upgrades: { ...ups, [stat]: ups[stat] + 1 },
    pendingUpgrades: (u.pendingUpgrades ?? 0) - 1,
    maxHp: stat === 'hp' ? u.maxHp + UPGRADE_AMOUNT : u.maxHp,
    hp: stat === 'hp' ? u.hp + UPGRADE_AMOUNT : u.hp,
  };
  return s;
}

/** Drill: Truppe in der Pause ausbilden (+5 EP, einmal pro Pause). */
export function trainCost(u: Unit): number {
  return 4 + 2 * u.level;
}

export function canTrain(s: SiegeState, u: Unit): boolean {
  return s.phase === 'prep' && isTroop(u) && alive(u) && u.level < SIEGE_XP.length && u.siege?.trainedWave !== s.wave;
}

export function trainUnit(state: SiegeState, unitId: string): ActionResult {
  const s = cloneState(state);
  const u = s.units.find((x) => x.id === unitId);
  if (!u || !canTrain(s, u)) return fail(state, 'Diese Truppe kann gerade nicht gedrillt werden.');
  const cost = trainCost(u);
  if (s.gold < cost) return fail(state, 'Nicht genug Gold.');
  s.gold -= cost;
  u.siege = { ...(u.siege ?? { atkBonus: 0, defBonus: 0, moveBonus: 0, reward: 0 }), trainedWave: s.wave };
  const events: SiegeEvent[] = [{ type: 'fx', q: u.q, r: u.r, text: '+5 EP', tone: 'xp', subtext: 'Drill' }];
  const idx = s.units.findIndex((x) => x.id === unitId);
  const res = awardSiegeXp(s.units[idx], 5);
  s.units[idx] = res.updated;
  if (res.leveledUp) {
    s.stats.maxLevel = Math.max(s.stats.maxLevel, res.newLevel);
    events.push({ type: 'fx', q: u.q, r: u.r, text: `★ STUFE ${res.newLevel}!`, tone: 'levelup', subtext: getLevelTier(res.newLevel).title });
    events.push({ type: 'sound', name: 'levelup' });
  }
  return { state: s, events, ok: true };
}

/** Burg in der Pause gegen Gold reparieren. */
export const REPAIR_COST = 5;
export const REPAIR_AMOUNT = 10;
export function repairCastleWithGold(state: SiegeState): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'prep') return fail(state, 'Nur zwischen den Wellen.');
  if (s.castle.hp >= s.castle.maxHp) return fail(state, 'Die Burg ist unbeschädigt.');
  if (s.gold < REPAIR_COST) return fail(state, 'Nicht genug Gold.');
  s.gold -= REPAIR_COST;
  const amount = Math.min(REPAIR_AMOUNT, s.castle.maxHp - s.castle.hp);
  s.castle.hp += amount;
  return { state: s, events: [{ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `+${amount} Burg`, tone: 'heal', subtext: 'Repariert' }, { type: 'sound', name: 'select' }], ok: true };
}

export function answerQuiz(state: SiegeState, correct: boolean): ActionResult {
  const s = cloneState(state);
  if (s.quizUsed) return fail(state, 'Der Kriegsrat hat schon getagt.');
  s.quizUsed = true;
  s.stats.quizAsked++;
  if (!correct) return { state: s, events: [], ok: true };
  s.stats.quizRight++;
  const g = earnGold(s, 8);
  return { state: s, events: [{ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `+${g} Gold`, tone: 'capture', subtext: 'Kriegsrat' }, { type: 'sound', name: 'capture' }], ok: true };
}

// ---------------------------------------------------------------------
// Ablauf einer Welle
// ---------------------------------------------------------------------
function refreshPlayerUnits(s: SiegeState) {
  for (const u of s.units) {
    if (u.owner !== PLAYER || u.kind === 'schanze') continue;
    u.hasMoved = false;
    u.hasAttacked = false;
  }
}

/** Heilungen zu Beginn eines Spielerzugs (Feldscher, Feldflasche, Vauban). */
function startOfPlayerTurn(s: SiegeState, events: SiegeEvent[]) {
  const m = getMods(s);
  const heal = new Map<string, number>();
  const add = (id: string, n: number) => heal.set(id, (heal.get(id) ?? 0) + n);
  for (const f of s.units) {
    if (!alive(f) || f.kind !== 'feldscher' || f.owner !== PLAYER) continue;
    for (const o of s.units) {
      if (alive(o) && isTroop(o) && hexDistance(o, f) === 1) add(o.id, 3);
    }
    add(f.id, 1);
  }
  if (m.healPerTurn) for (const o of s.units) if (alive(o) && isTroop(o)) add(o.id, m.healPerTurn);
  if (m.forestHeal) {
    for (const o of s.units) if (alive(o) && isTroop(o) && s.tiles.get(hexKey(o.q, o.r))?.terrain === 'wald') add(o.id, m.forestHeal);
  }
  if (m.goldPerRound && (s.phase === 'player' || s.phase === 'enemy')) {
    const g = earnGold(s, m.goldPerRound);
    events.push({ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `+${g} Gold`, tone: 'capture', subtext: 'Kalender' });
  }
  for (const [id, n] of heal) {
    const u = s.units.find((x) => x.id === id)!;
    const real = Math.min(n, u.maxHp - u.hp);
    if (real > 0) {
      u.hp += real;
      events.push({ type: 'fx', q: u.q, r: u.r, text: `+${real} LP`, tone: 'heal' });
    }
  }
  if (m.castleRegen && s.castle.hp < s.castle.maxHp) {
    const real = Math.min(m.castleRegen, s.castle.maxHp - s.castle.hp);
    s.castle.hp += real;
    events.push({ type: 'fx', q: CASTLE_Q, r: CASTLE_R, text: `+${real} Burg`, tone: 'heal', subtext: 'Vauban' });
  }
  refreshPlayerUnits(s);
}

export function startWave(state: SiegeState): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'prep') return fail(state, 'Die Welle läuft schon.');
  const events: SiegeEvent[] = [];
  s.pending = s.plan.groups.map((g) => ({ ...g, enemies: [...g.enemies] }));
  s.round = 1;
  s.phase = 'player';
  s.offer = null;
  for (const u of s.units) if (u.siege) u.siege.savedThisWave = false;
  for (let i = 0; i < groupsPerRound(s); i++) {
    const g = s.pending.shift();
    if (g) spawnGroup(s, g, events);
  }
  refreshPlayerUnits(s);
  events.push({ type: 'sound', name: 'turn' });
  return { state: s, events, ok: true };
}

/** Ziel der Wachtürme: zuerst Mineure, dann was sicher fällt, dann was am nächsten ist. */
function towerTarget(s: SiegeState, dmg: number, range: number): Unit | undefined {
  const cands = s.units.filter((u) => alive(u) && isEnemy(u) && distToCastle(u) <= range);
  const score = (u: Unit) =>
    (u.kind === 'mineur' ? 1000 : 0) +
    (u.hp <= dmg ? 500 + u.hp * 5 : 0) +
    (10 - distToCastle(u)) * 20 -
    u.hp;
  return cands.sort((a, b) => score(b) - score(a))[0];
}

/** Zugende: die Wachtürme feuern, danach ist der Gegner dran. */
export function endPlayerTurn(state: SiegeState): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'player') return fail(state, 'Gerade nicht möglich.');
  const events: SiegeEvent[] = [];
  const m = getMods(s);
  for (let i = 0; i < m.towerShots; i++) {
    const t = towerTarget(s, m.towerDmg, m.towerRange);
    if (!t) break;
    events.push({ type: 'shot', from: { q: CASTLE_Q, r: CASTLE_R }, to: { q: t.q, r: t.r }, style: 'tower' });
    damageUnit(s, t.id, m.towerDmg, null, events, 'Wachturm');
  }
  if (events.length) events.push({ type: 'sound', name: 'ranged' });
  s.phase = 'enemy';
  checkWaveEnd(s, events);
  return { state: s, events, ok: true };
}

// ---------------------------------------------------------------------
// Gegner-KI
// ---------------------------------------------------------------------
/** Abstand jedes Feldes zur Burg (Schanzen zählen als Umweg). */
export function castleField(s: SiegeState): Map<string, number> {
  const field = new Map<string, number>();
  const queue: { q: number; r: number; c: number }[] = [];
  for (const n of getNeighbors(CASTLE_Q, CASTLE_R)) {
    if (!isPassable(s, n.q, n.r)) continue;
    const wall = unitAt(s, n.q, n.r)?.kind === 'schanze' ? 4 : 0;
    field.set(hexKey(n.q, n.r), 1 + wall);
    queue.push({ q: n.q, r: n.r, c: 1 + wall });
  }
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift()!;
    if (cur.c > (field.get(hexKey(cur.q, cur.r)) ?? Infinity)) continue;
    for (const n of getNeighbors(cur.q, cur.r)) {
      if (!isPassable(s, n.q, n.r)) continue;
      const wall = unitAt(s, n.q, n.r)?.kind === 'schanze' ? 4 : 0;
      // Kosten des Schritts von n nach cur (Gelände von cur)
      const c = cur.c + moveCost(s, cur.q, cur.r) + wall;
      const k = hexKey(n.q, n.r);
      if (c < (field.get(k) ?? Infinity)) {
        field.set(k, c);
        queue.push({ q: n.q, r: n.r, c });
      }
    }
  }
  return field;
}

function enemyReachable(s: SiegeState, u: Unit): Map<string, number> {
  const budget = unitStats(s, u).move;
  const best = new Map<string, number>([[hexKey(u.q, u.r), 0]]);
  const queue: { q: number; r: number; c: number }[] = [{ q: u.q, r: u.r, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift()!;
    for (const n of getNeighbors(cur.q, cur.r)) {
      if (!isPassable(s, n.q, n.r)) continue;
      const occ = unitAt(s, n.q, n.r);
      if (occ && occ.owner !== ENEMY) continue;
      const nc = cur.c + moveCost(s, n.q, n.r);
      const k = hexKey(n.q, n.r);
      if (nc <= budget && nc < (best.get(k) ?? Infinity)) {
        best.set(k, nc);
        queue.push({ q: n.q, r: n.r, c: nc });
      }
    }
  }
  return best;
}

export type EnemyTarget = { kind: 'castle' } | { kind: 'unit'; id: string };

export interface EnemyPlan {
  unitId: string;
  dest: { q: number; r: number };
  target: EnemyTarget | null;
}

/** Reihenfolge: wer der Burg am nächsten ist, handelt zuerst. */
export function enemyOrder(s: SiegeState): string[] {
  const field = castleField(s);
  return s.units
    .filter((u) => alive(u) && isEnemy(u) && !u.hasMoved)
    .sort((a, b) => (field.get(hexKey(a.q, a.r)) ?? 99) - (field.get(hexKey(b.q, b.r)) ?? 99))
    .map((u) => u.id);
}

function hashNoise(id: string, key: string): number {
  let h = 2166136261;
  const str = id + '|' + key;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** Abstand zu den Feldern einer Himmelsrichtung am Rand (für den Trosswagen). */
function sideField(s: SiegeState, side: number): Map<string, number> {
  const field = new Map<string, number>();
  const queue: { q: number; r: number; c: number }[] = [];
  for (const t of spawnTilesForSide(s, side)) {
    field.set(hexKey(t.q, t.r), 0);
    queue.push({ q: t.q, r: t.r, c: 0 });
  }
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift()!;
    for (const n of getNeighbors(cur.q, cur.r)) {
      if (!isPassable(s, n.q, n.r)) continue;
      const c = cur.c + moveCost(s, cur.q, cur.r);
      const k = hexKey(n.q, n.r);
      if (c < (field.get(k) ?? Infinity)) {
        field.set(k, c);
        queue.push({ q: n.q, r: n.r, c });
      }
    }
  }
  return field;
}

export function planEnemy(s: SiegeState, unitId: string): EnemyPlan | null {
  const u = s.units.find((x) => x.id === unitId);
  if (!u || !alive(u)) return null;
  if (u.kind === 'trosswagen') {
    const field = sideField(s, u.siege?.targetSide ?? 0);
    let best = { q: u.q, r: u.r };
    let bestV = field.get(hexKey(u.q, u.r)) ?? 99;
    for (const [k] of enemyReachable(s, u)) {
      const p = parseHexKey(k);
      if (k !== hexKey(u.q, u.r) && unitAt(s, p.q, p.r)) continue;
      const v = (field.get(k) ?? 99) - distToCastle(p) * 0.3;
      if (v < bestV) {
        bestV = v;
        best = p;
      }
    }
    return { unitId, dest: best, target: null };
  }
  const st = unitStats(s, u);
  const field = castleField(s);
  const reach = enemyReachable(s, u);
  const siegeBreaker = u.kind === 'mineur' || u.kind === 'belagerungsturm';
  const artillery = u.kind === 'haubitze' || u.kind === 'riesenmoerser';
  const castleValue = siegeBreaker ? 60 : artillery ? 30 : u.kind === 'emigrant' ? 5 : 14;

  let best: { score: number; dest: { q: number; r: number }; target: EnemyTarget | null } | null = null;
  for (const [k, cost] of reach) {
    const pos = parseHexKey(k);
    if (k !== hexKey(u.q, u.r) && unitAt(s, pos.q, pos.r)) continue; // nicht auf andere Gegner stellen
    const fieldHere = field.get(k) ?? 30;
    const dCastle = distToCastle(pos);
    const canHitCastle = dCastle >= st.minRange && dCastle <= st.range;
    let tileScore = -(canHitCastle && st.range >= 2 ? fieldHere * 0.2 : fieldHere * 2);
    tileScore += TERRAIN_CONFIG[s.tiles.get(k)!.terrain].defenseBonus * 0.4;
    tileScore -= cost * 0.05;
    tileScore += hashNoise(u.id, k + s.round) * 0.6;

    let bestOpt: { v: number; t: EnemyTarget } | null = null;
    if (canHitCastle) bestOpt = { v: castleValue, t: { kind: 'castle' } };
    for (const o of s.units) {
      if (!alive(o) || o.owner !== PLAYER) continue;
      const d = hexDistance(pos, o);
      if (d < st.minRange || d > st.range) continue;
      let v: number;
      if (o.kind === 'schanze') {
        const oField = field.get(hexKey(o.q, o.r)) ?? 30;
        v = 3 + (oField - 4 < fieldHere ? 5 : 0);
        if (u.kind === 'mineur') v += 4;
      } else {
        if (siegeBreaker) {
          v = u.kind === 'mineur' ? 1 : 4;
        } else {
          const pv = combatPreview(s, { ...u, q: pos.q, r: pos.r }, o);
          v = 6 + (pv.defenderDies ? 9 : 0) + (1 - o.hp / o.maxHp) * 3 + (u.kind === 'ulan' ? 3 : 0);
          // Je länger die Welle dauert, desto weniger scheuen die Gegner den Gegenschlag
          const fear = s.round >= 6 ? 1 : 4;
          v -= Math.min(1.5, pv.damageToAttacker / Math.max(1, u.hp)) * fear;
        }
      }
      if (v > 0 && (!bestOpt || v > bestOpt.v)) bestOpt = { v, t: { kind: 'unit', id: o.id } };
    }
    const score = tileScore + (bestOpt?.v ?? 0);
    if (!best || score > best.score) best = { score, dest: pos, target: bestOpt?.t ?? null };
  }
  if (!best) return { unitId, dest: { q: u.q, r: u.r }, target: null };
  return { unitId, dest: best.dest, target: best.target };
}

export function applyEnemyMove(state: SiegeState, plan: EnemyPlan): ActionResult {
  const s = cloneState(state);
  const u = s.units.find((x) => x.id === plan.unitId);
  if (!u || !alive(u)) return { state, events: [], ok: false };
  const moved = u.q !== plan.dest.q || u.r !== plan.dest.r;
  if (moved && !unitAt(s, plan.dest.q, plan.dest.r)) {
    u.q = plan.dest.q;
    u.r = plan.dest.r;
  }
  u.hasMoved = true;
  const events: SiegeEvent[] = moved ? [{ type: 'sound', name: 'march' }] : [];
  // Trosswagen am Ziel: entkommen
  if (u.kind === 'trosswagen' && distToCastle(u) === SIEGE_RADIUS && spawnTilesForSide(s, u.siege?.targetSide ?? 0).some((t) => t.q === u.q && t.r === u.r)) {
    u.hp = 0;
    if (u.siege) u.siege.escaped = true;
    events.push({ type: 'fx', q: u.q, r: u.r, text: 'Entkommen!', tone: 'damage', subtext: 'Trosswagen' });
    events.push({ type: 'log', text: 'Der Trosswagen ist entkommen – die Beute ist weg.' });
    checkWaveEnd(s, events);
  }
  return { state: s, events, ok: moved || events.length > 0 };
}

export function applyEnemyAttack(state: SiegeState, plan: EnemyPlan): ActionResult {
  const s = cloneState(state);
  const events: SiegeEvent[] = [];
  const u = s.units.find((x) => x.id === plan.unitId);
  if (!u || !alive(u) || !plan.target || s.phase === 'gameover') return { state, events, ok: false };
  const st = unitStats(s, u);
  const name = UNIT_CONFIG[u.kind].name;
  if (plan.target.kind === 'castle') {
    const d = distToCastle(u);
    if (d < st.minRange || d > st.range) return { state, events, ok: false };
    if (u.kind === 'mineur') {
      events.push({ type: 'explosion', q: u.q, r: u.r });
      damageCastle(s, 8 + s.wave, events, 'Sprengladung!');
      u.hp = 0;
      if (u.siege) u.siege.exploded = true;
      events.push({ type: 'log', text: 'Ein Mineur sprengt sich an der Burgmauer!' });
    } else if (u.kind === 'belagerungsturm') {
      damageCastle(s, 14 + s.wave, events, 'Belagerungsturm!');
    } else {
      events.push({ type: 'shot', from: { q: u.q, r: u.r }, to: { q: CASTLE_Q, r: CASTLE_R }, style: st.range > 1 ? (u.kind === 'jaeger' ? 'bullet' : 'bomb') : 'bullet' });
      damageCastle(s, Math.round(st.atk * 1.1), events, name);
      if (u.kind === 'riesenmoerser') {
        for (const o of s.units) {
          if (alive(o) && o.owner === PLAYER && distToCastle(o) === 1) damageUnit(s, o.id, Math.max(1, Math.floor(st.atk / 3)), u.id, events, 'Bombensplitter');
        }
      }
    }
    events.push({ type: 'sound', name: st.range > 1 ? 'ranged' : 'attack' });
  } else {
    const target = s.units.find((x) => x.id === (plan.target as { id: string }).id);
    if (!target || !alive(target)) return { state, events, ok: false };
    const d = hexDistance(u, target);
    if (d < st.minRange || d > st.range) return { state, events, ok: false };
    if (u.kind === 'mineur' && target.kind === 'schanze') {
      events.push({ type: 'explosion', q: target.q, r: target.r });
      damageUnit(s, target.id, 999, u.id, events, 'Gesprengt!');
      u.hp = 0;
      if (u.siege) u.siege.exploded = true;
    } else {
      resolveAttack(s, u.id, target.id, events);
      // Suworow: zweiter Angriff
      const again = s.units.find((x) => x.id === plan.unitId);
      if (again && alive(again) && again.kind === 'suworow') {
        const second = s.units
          .filter((o) => alive(o) && o.owner === PLAYER && hexDistance(o, again) === 1)
          .sort((a, b) => a.hp - b.hp)[0];
        if (second) {
          events.push({ type: 'fx', q: again.q, r: again.r, text: 'Zweiter Angriff!', tone: 'damage', subtext: 'Suworow' });
          resolveAttack(s, again.id, second.id, events);
        } else if (distToCastle(again) === 1) {
          damageCastle(s, Math.round(unitStats(s, again).atk * 1.1), events, 'Suworow');
        }
      }
    }
  }
  const after = s.units.find((x) => x.id === plan.unitId);
  if (after) after.hasAttacked = true;
  checkWaveEnd(s, events);
  return { state: s, events, ok: true };
}

/** Herzog ruft Verstärkung (vor seinem Zug). */
export function enemyPreAction(state: SiegeState, unitId: string): ActionResult {
  const u0 = state.units.find((x) => x.id === unitId);
  if (u0 && u0.kind === 'wundarzt' && alive(u0)) {
    const s = cloneState(state);
    const events: SiegeEvent[] = [];
    for (const o of s.units) {
      if (!alive(o) || o.owner !== ENEMY || hexDistance(o, u0) > 1 || o.hp >= o.maxHp) continue;
      const amount = Math.min(o.id === u0.id ? 2 : 4, o.maxHp - o.hp);
      o.hp += amount;
      events.push({ type: 'fx', q: o.q, r: o.r, text: `+${amount} LP`, tone: 'heal', subtext: 'Wundarzt' });
    }
    return { state: s, events, ok: events.length > 0 };
  }
  if (!u0 || u0.kind !== 'herzog' || !alive(u0)) return { state, events: [], ok: false };
  if (state.round - (u0.siege?.lastSummonRound ?? 0) < 2) return { state, events: [], ok: false };
  const s = cloneState(state);
  const u = s.units.find((x) => x.id === unitId)!;
  const events: SiegeEvent[] = [];
  let n = 0;
  for (const nb of getNeighbors(u.q, u.r)) {
    if (n >= 2) break;
    if (!isPassable(s, nb.q, nb.r) || unitAt(s, nb.q, nb.r)) continue;
    const f = createEnemy(s, rand(s) < 0.5 ? 'fuesilier' : 'jaeger', undefined, nb.q, nb.r);
    f.hasMoved = true;
    f.hasAttacked = true;
    s.units.push(f);
    events.push({ type: 'spawn', unitId: f.id });
    n++;
  }
  if (u.siege) u.siege.lastSummonRound = s.round;
  if (n) {
    events.push({ type: 'fx', q: u.q, r: u.r, text: 'Verstärkung!', tone: 'damage', subtext: 'Der Herzog ruft' });
    events.push({ type: 'log', text: 'Der Herzog von Braunschweig ruft Verstärkung!' });
  }
  return { state: s, events, ok: n > 0 };
}

/** Ende des Gegnerzugs: neue Gruppe erscheint, nächste Runde beginnt. */
export function finishEnemyPhase(state: SiegeState): ActionResult {
  const s = cloneState(state);
  const events: SiegeEvent[] = [];
  if (s.phase === 'gameover') return { state: s, events, ok: true };
  // aufräumen
  s.units = s.units.filter(alive);
  // Trosswagen, der zu lange unterwegs ist, verschwindet
  for (const u of s.units) {
    if (u.kind === 'trosswagen' && u.owner === ENEMY && s.round >= 7) {
      u.hp = 0;
      if (u.siege) u.siege.escaped = true;
      events.push({ type: 'log', text: 'Der Trosswagen ist entkommen – die Beute ist weg.' });
    }
  }
  s.units = s.units.filter(alive);
  // Elite-Regeneration
  for (const u of s.units) {
    if (u.owner === ENEMY && u.siege?.affix === 'regeneration' && u.hp < u.maxHp) {
      const real = Math.min(3, u.maxHp - u.hp);
      u.hp += real;
      events.push({ type: 'fx', q: u.q, r: u.r, text: `+${real} LP`, tone: 'heal', subtext: 'Regeneration' });
    }
    if (u.owner === ENEMY) {
      u.hasMoved = false;
      u.hasAttacked = false;
    }
  }
  for (let i = 0; i < groupsPerRound(s); i++) {
    const g = s.pending.shift();
    if (g) spawnGroup(s, g, events);
  }
  s.round += 1;
  s.phase = 'player';
  startOfPlayerTurn(s, events);
  checkWaveEnd(s, events);
  events.push({ type: 'sound', name: 'turn' });
  return { state: s, events, ok: true };
}

// ---------------------------------------------------------------------
// Belohnung nach der Welle
// ---------------------------------------------------------------------
function completeWave(s: SiegeState, events: SiegeEvent[]) {
  const m = getMods(s);
  s.units = s.units.filter(alive);
  s.stats.wavesCleared = Math.max(s.stats.wavesCleared, s.wave);
  const baseGold = earnGold(s, 8 + 2 * s.wave);
  const treasuryGold = s.upgrades.schatzkammer ? earnGold(s, 3 * s.upgrades.schatzkammer) : 0;
  const interest = Math.min(m.interestCap, Math.floor(s.gold * m.interestPct));
  if (interest > 0) {
    s.gold += interest;
    s.stats.goldEarned += interest;
  }
  // Heilung
  const heal = 3 + 3 * s.upgrades.lazarett;
  let healed = 0;
  for (const u of s.units) {
    if (!isTroop(u)) continue;
    const real = m.fullHealAfterWave ? u.maxHp - u.hp : Math.min(heal, u.maxHp - u.hp);
    u.hp += real;
    healed += real;
    u.hasMoved = false;
    u.hasAttacked = false;
  }
  const castleRepaired = Math.min(s.castle.maxHp - s.castle.hp, 5 + 2 * s.upgrades.lazarett);
  s.castle.hp += castleRepaired;
  if (m.xpAfterWave) for (const u of s.units) if (isTroop(u)) giveXp(s, u.id, m.xpAfterWave, events);
  // Pioniere dürfen in der Pause wieder bauen
  for (const u of s.units) if (u.kind === 'schanze') u.hasAttacked = true;
  let freeRecruit = false;
  if (m.freeSansculotte && troopCount(s) < m.troopCap) {
    const spot = freeTileNearCastle(s);
    if (spot) {
      s.units.push(createPlayerTroop(s, 'sansculotte', spot.q, spot.r));
      freeRecruit = true;
    }
  }
  s.lastReward = { wave: s.wave, baseGold, treasuryGold, interest, healed, castleRepaired, freeRecruit };
  s.phase = 'reward';
  s.rerolls = 0;
  s.offer = rollOffer(s, s.plan.boss !== null);
  events.push({ type: 'log', text: `Welle ${s.wave} abgewehrt! +${baseGold + treasuryGold + interest} Gold.` });
  events.push({ type: 'sound', name: 'capture' });
}

function rollOffer(s: SiegeState, bossWave: boolean): ArtifactId[] {
  const owned = new Set(s.artifacts);
  const all = (Object.values(ARTIFACTS) as (typeof ARTIFACTS)[ArtifactId][]).filter(
    (a) => !a.instant && (a.stackable || !owned.has(a.id))
  );
  const byRarity = (r: ArtifactRarity) => all.filter((a) => a.rarity === r);
  const chosen: ArtifactId[] = [];
  const take = (r: ArtifactRarity) => {
    const list = byRarity(r).filter((a) => !chosen.includes(a.id));
    if (!list.length) return false;
    chosen.push(pick(s, list).id);
    return true;
  };
  if (bossWave) take('legendaer') || take('selten');
  let guard = 0;
  while (chosen.length < 3 && guard++ < 30) {
    const roll = rand(s);
    const rarity: ArtifactRarity = bossWave
      ? roll < 0.25 ? 'legendaer' : 'selten'
      : roll < 0.08 + Math.min(0.07, s.wave * 0.005) ? 'legendaer' : roll < 0.4 ? 'selten' : 'gewoehnlich';
    if (!take(rarity)) take('gewoehnlich') || take('selten') || take('legendaer');
  }
  const fillers: ArtifactId[] = ['goldsack', 'reparatur'];
  while (chosen.length < 3) chosen.push(fillers[chosen.length % 2]);
  return chosen;
}

export function rerollCost(s: SiegeState): number {
  return 4 + 3 * s.rerolls;
}

export function rerollOffer(state: SiegeState): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'reward' || !s.offer) return fail(state, 'Gerade nicht möglich.');
  const cost = rerollCost(s);
  if (s.gold < cost) return fail(state, 'Nicht genug Gold.');
  s.gold -= cost;
  s.rerolls += 1;
  s.offer = rollOffer(s, s.plan.boss !== null);
  return { state: s, events: [{ type: 'sound', name: 'select' }], ok: true };
}

export function chooseArtifact(state: SiegeState, id: ArtifactId): ActionResult {
  const s = cloneState(state);
  if (s.phase !== 'reward' || !s.offer?.includes(id)) return fail(state, 'Gerade nicht möglich.');
  const cfg = ARTIFACTS[id];
  const events: SiegeEvent[] = [];
  if (!cfg.instant) s.artifacts.push(id);
  // Sofortwirkungen
  if (id === 'goldsack') earnGold(s, 15);
  if (id === 'reparatur') s.castle.hp = s.castle.maxHp;
  if (id === 'assignaten') s.gold += 25;
  if (id === 'steinmetz') {
    s.castle.maxHp += 20;
    s.castle.hp += 20;
  }
  if (id === 'tricolore') {
    for (const u of s.units) if (isTroop(u)) {
      u.maxHp += 5;
      u.hp += 5;
    }
  }
  events.push({ type: 'sound', name: 'levelup' });
  // nächste Welle vorbereiten
  s.offer = null;
  s.wave += 1;
  s.round = 0;
  s.phase = 'prep';
  s.quizUsed = false;
  s.plan = planWave(s, s.wave);
  for (const u of s.units) {
    if (u.kind === 'pionier') u.hasAttacked = false;
  }
  return { state: s, events, ok: true };
}

// ---------------------------------------------------------------------
// Speichern / Laden
// ---------------------------------------------------------------------
export const SIEGE_SAVE_KEY = 'kronental-burg-save-v1';
export const SIEGE_BEST_KEY = 'kronental-burg-best-v1';

export function serializeSiege(s: SiegeState): string {
  return JSON.stringify({ ...s, tiles: [...s.tiles.values()] });
}

export function deserializeSiege(text: string): SiegeState | null {
  try {
    const raw = JSON.parse(text);
    if (!raw || raw.version !== 1 || !Array.isArray(raw.tiles)) return null;
    const tiles = new Map<string, MapTile>();
    for (const t of raw.tiles as MapTile[]) tiles.set(hexKey(t.q, t.r), t);
    return { ...raw, tiles } as SiegeState;
  } catch {
    return null;
  }
}

export type SiegeBest = Partial<Record<SiegeDifficulty, { wave: number; kills: number; date: string }>>;

export function loadBest(): SiegeBest {
  try {
    return JSON.parse(localStorage.getItem(SIEGE_BEST_KEY) ?? '{}') as SiegeBest;
  } catch {
    return {};
  }
}

export function recordBest(s: SiegeState): { best: SiegeBest; isNew: boolean } {
  const best = loadBest();
  const prev = best[s.difficulty];
  const reached = s.stats.wavesCleared;
  const isNew = !prev || reached > prev.wave;
  if (isNew) {
    best[s.difficulty] = { wave: reached, kills: s.stats.kills, date: new Date().toLocaleDateString('de-DE') };
    try {
      localStorage.setItem(SIEGE_BEST_KEY, JSON.stringify(best));
    } catch {
      /* Speicher voll oder gesperrt */
    }
  }
  return { best, isNew };
}
