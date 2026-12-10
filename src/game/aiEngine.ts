import { AIDifficulty, FactionId, FactionState, MapTile, Unit, UnitKind, UpgradeStat } from '../types/game';
import { hexDistance, hexKey, parseHexKey } from './hexMath';
import {
  calculateCombatPreview,
  getAttackableTargetIds,
  getEmpireBonuses,
  getReachableHexes,
  getTileDefenseBonus,
} from './combatEngine';
import { UNIT_CONFIG } from './unitConfig';

export type AIAction =
  | { type: 'recruit'; cityKey: string; kind: UnitKind }
  | { type: 'move'; unitId: string; toQ: number; toR: number }
  | { type: 'attack'; attackerId: string; defenderId: string }
  | { type: 'attack_city'; attackerId: string; q: number; r: number }
  | { type: 'wait'; unitId: string }
  | { type: 'end_turn' };

/* ------------------------------------------------------------------ */
/* Schwierigkeitsstufen                                                 */
/* ------------------------------------------------------------------ */

export interface AIProfile {
  label: string;
  description: string;
  /** Chance, statt der besten eine zufällige erlaubte Aktion zu wählen. */
  mistakeChance: number;
  /** Chance, dass eine Einheit in diesem Zug gar nichts tut. */
  idleChance: number;
  /** Mindestwert, ab dem ein Angriff ausgeführt wird. */
  attackThreshold: number;
  /** Wie stark eigener Schaden bei Angriffen zählt (vorsichtig = hoch). */
  lossWeight: number;
  /** Sucht unter allen Einheiten den besten Angriff (z. B. geschwächte Gegner zuerst). */
  focusFire: boolean;
  /** Meidet Felder, auf denen viele Gegner angreifen können; zieht Verwundete zurück. */
  tactical: boolean;
  /** Beschießt Städte aus der Ferne bzw. aus dem Nachbarfeld. */
  siege: boolean;
  /** Greift auch dann an, wenn es sich nicht lohnt (nur leichte Stufen). */
  recklessAfterMove: boolean;
  maxUnits: number;
  recruit: 'cheap' | 'balanced' | 'smart';
  /** Extra-Gold pro Runde (negativ = weniger). */
  incomeBonus: number;
  /** Extra-Startgold. */
  startGoldBonus: number;
}

export const AI_DIFFICULTIES: AIDifficulty[] = ['sehrLeicht', 'leicht', 'normal', 'schwer', 'napoleon'];

export const AI_PROFILES: Record<AIDifficulty, AIProfile> = {
  sehrLeicht: {
    label: 'Sehr leicht',
    description: 'Zögert oft, macht viele Fehler und bekommt weniger Gold. Ideal zum Lernen.',
    mistakeChance: 0.45,
    idleChance: 0.3,
    attackThreshold: 10,
    lossWeight: 1,
    focusFire: false,
    tactical: false,
    siege: false,
    recklessAfterMove: true,
    maxUnits: 4,
    recruit: 'cheap',
    incomeBonus: -2,
    startGoldBonus: -2,
  },
  leicht: {
    label: 'Leicht',
    description: 'Macht ab und zu Fehler und greift eher planlos an.',
    mistakeChance: 0.22,
    idleChance: 0.1,
    attackThreshold: 4,
    lossWeight: 1.6,
    focusFire: false,
    tactical: false,
    siege: false,
    recklessAfterMove: true,
    maxUnits: 6,
    recruit: 'cheap',
    incomeBonus: -1,
    startGoldBonus: 0,
  },
  normal: {
    label: 'Normal',
    description: 'Solider Gegner ohne Vorteile. Belagert Städte und wählt gute Angriffe.',
    mistakeChance: 0.06,
    idleChance: 0,
    attackThreshold: 0,
    lossWeight: 2.2,
    focusFire: false,
    tactical: false,
    siege: true,
    recklessAfterMove: false,
    maxUnits: 9,
    recruit: 'balanced',
    incomeBonus: 0,
    startGoldBonus: 0,
  },
  schwer: {
    label: 'Schwer',
    description: 'Konzentriert Angriffe, schützt Verwundete, meidet Gefahr und bekommt +2 Gold pro Runde.',
    mistakeChance: 0,
    idleChance: 0,
    attackThreshold: -2,
    lossWeight: 2,
    focusFire: true,
    tactical: true,
    siege: true,
    recklessAfterMove: false,
    maxUnits: 12,
    recruit: 'smart',
    incomeBonus: 2,
    startGoldBonus: 4,
  },
  napoleon: {
    label: 'Napoleon',
    description: 'Extrem schwer: spielt taktisch, rüstet stark auf und bekommt +4 Gold pro Runde.',
    mistakeChance: 0,
    idleChance: 0,
    attackThreshold: -3,
    lossWeight: 1.8,
    focusFire: true,
    tactical: true,
    siege: true,
    recklessAfterMove: false,
    maxUnits: 16,
    recruit: 'smart',
    incomeBonus: 4,
    startGoldBonus: 8,
  },
};

export function getAIProfile(difficulty: AIDifficulty | undefined): AIProfile {
  return AI_PROFILES[difficulty ?? 'normal'] ?? AI_PROFILES.normal;
}

/* ------------------------------------------------------------------ */
/* Hilfsfunktionen                                                      */
/* ------------------------------------------------------------------ */

const CITY_COUNTER_DAMAGE = (tile: MapTile) => (tile.city?.kind === 'hauptstadt' ? 10 : 5);

/**
 * Fester Zufallswert in [0, 1) pro Einheit und Runde. Die KI wird nach jeder Aktion neu
 * befragt; ohne festen Wert würde sich z. B. das Zögern bei jeder Abfrage aufaddieren.
 */
function stableRandom(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const ch of parts.join(':')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Wählt meist die beste Option, bei `mistakeChance` aber eine zufällige. */
function chooseWithMistakes<T extends { score: number }>(options: T[], mistakeChance: number): T | null {
  if (options.length === 0) return null;
  if (Math.random() < mistakeChance) return pick(options);
  return options.reduce((best, o) => (o.score > best.score ? o : best));
}

/** Wie viele Gegner könnten dieses Feld im nächsten Zug angreifen (grobe Schätzung)? */
function threatAt(q: number, r: number, enemies: Unit[]): number {
  let threat = 0;
  for (const e of enemies) {
    const cfg = UNIT_CONFIG[e.kind];
    const reach = cfg.move + cfg.range;
    if (hexDistance({ q, r }, { q: e.q, r: e.r }) <= Math.min(reach, 6)) {
      threat += cfg.baseAtk / 4;
    }
  }
  return threat;
}

function scoreAttack(attacker: Unit, defender: Unit, tiles: Map<string, MapTile>, profile: AIProfile): number {
  const preview = calculateCombatPreview(attacker, defender, tiles);
  let score = preview.damageToDefender * 3 - preview.damageToAttacker * profile.lossWeight;
  if (preview.defenderDies) score += 16;
  if (preview.attackerWillLevelUp) score += 8;
  if (preview.attackerDies) score -= 20;
  if (!preview.canCounter) score += 4;
  const targetTile = tiles.get(hexKey(defender.q, defender.r));
  if (targetTile?.city) score += 6;
  if (profile.focusFire) {
    // Geschwächte und gefährliche Ziele zuerst
    score += (1 - defender.hp / defender.maxHp) * 10;
    score += UNIT_CONFIG[defender.kind].baseAtk * 0.8;
    if (defender.level >= 3) score += 4;
  }
  return score;
}

/* ------------------------------------------------------------------ */
/* Hauptentscheidung                                                    */
/* ------------------------------------------------------------------ */

export function chooseNextAIAction(
  faction: FactionState,
  tiles: Map<string, MapTile>,
  units: Unit[],
  round = 0
): AIAction {
  const profile = getAIProfile(faction.aiDifficulty);
  const factionId: FactionId = faction.id;
  const aliveUnits = units.filter((u) => u.hp > 0);
  const myUnits = aliveUnits.filter((u) => u.owner === factionId);
  const enemies = aliveUnits.filter((u) => u.owner !== factionId);
  const occupiedKeys = new Set(aliveUnits.map((u) => hexKey(u.q, u.r)));
  const bonusAtk = getEmpireBonuses(tiles, factionId).bonusAtk;

  // 0. Zögern (nur leichte Stufen): Einheit tut in diesem Zug nichts
  if (profile.idleChance > 0) {
    for (const unit of myUnits) {
      if (unit.hasMoved || unit.hasAttacked) continue;
      if (stableRandom(unit.id, round, 'idle') < profile.idleChance) {
        return { type: 'wait', unitId: unit.id };
      }
    }
  }

  // 1. Angriffe auf Einheiten
  type AttackOption = { attacker: Unit; defenderId: string; score: number };
  const attackOptions: AttackOption[] = [];
  for (const unit of myUnits) {
    if (unit.hasAttacked) continue;
    for (const targetId of getAttackableTargetIds(unit, aliveUnits)) {
      const target = aliveUnits.find((u) => u.id === targetId);
      if (!target) continue;
      attackOptions.push({ attacker: unit, defenderId: targetId, score: scoreAttack(unit, target, tiles, profile) });
    }
  }

  if (attackOptions.length > 0) {
    if (profile.focusFire) {
      // Bester Angriff aller Einheiten (z. B. zuerst den Todesstoß setzen)
      const best = attackOptions.reduce((b, o) => (o.score > b.score ? o : b));
      if (best.score >= profile.attackThreshold) {
        return { type: 'attack', attackerId: best.attacker.id, defenderId: best.defenderId };
      }
    } else {
      // Einheit für Einheit, mit gelegentlichen Fehlern
      for (const unit of myUnits) {
        const own = attackOptions.filter((o) => o.attacker.id === unit.id);
        const chosen = chooseWithMistakes(own, profile.mistakeChance);
        if (!chosen) continue;
        if (chosen.score >= profile.attackThreshold || (profile.recklessAfterMove && unit.hasMoved)) {
          return { type: 'attack', attackerId: unit.id, defenderId: chosen.defenderId };
        }
      }
    }
  }

  // 2. Städte angreifen: die Stadt unter sich (alle Stufen) oder per Belagerung (ab Normal)
  {
    type SiegeOption = { attacker: Unit; q: number; r: number; score: number };
    const siegeOptions: SiegeOption[] = [];
    for (const unit of myUnits) {
      if (unit.hasAttacked) continue;
      const range = UNIT_CONFIG[unit.kind].range;
      const damage = Math.max(1, UNIT_CONFIG[unit.kind].baseAtk + bonusAtk);
      for (const tile of tiles.values()) {
        if (!tile.city || tile.city.owner === factionId) continue;
        const standingOn = unit.q === tile.q && unit.r === tile.r;
        if (!standingOn && occupiedKeys.has(hexKey(tile.q, tile.r))) continue;
        if (!standingOn && !profile.siege) continue;
        const dist = hexDistance({ q: unit.q, r: unit.r }, { q: tile.q, r: tile.r });
        if (!standingOn && (dist < 1 || dist > range)) continue;
        const counter = standingOn ? 0 : CITY_COUNTER_DAMAGE(tile);
        if (counter > 0 && unit.hp <= counter + 1) continue; // Würde den Gegenschlag nicht überleben
        const captures = tile.city.hp - damage <= 0;
        if (!captures && counter > 0) {
          // Nicht ausbluten: nur belagern, wenn die Einheit danach noch mindestens halb gesund ist
          if (unit.hp - counter < unit.maxHp * 0.5) continue;
          // Nahkämpfer ziehen lieber auf die Stadt (kein Gegenschlag), solange sie noch können
          if (range === 1 && !unit.hasMoved) continue;
        }
        let score = damage * 2 - counter * 1.2;
        if (captures) score += 40;
        if (standingOn) score += 6;
        if (tile.city.kind === 'hauptstadt') score += 8;
        if (tile.city.owner !== null) score += 4;
        siegeOptions.push({ attacker: unit, q: tile.q, r: tile.r, score });
      }
    }
    const bestSiege = chooseWithMistakes(siegeOptions, profile.mistakeChance);
    if (bestSiege && bestSiege.score > 0) {
      return { type: 'attack_city', attackerId: bestSiege.attacker.id, q: bestSiege.q, r: bestSiege.r };
    }
  }

  // 3. Bewegung
  const targetCities: MapTile[] = [];
  const ownCities: MapTile[] = [];
  for (const tile of tiles.values()) {
    if (!tile.city) continue;
    if (tile.city.owner === factionId) ownCities.push(tile);
    else targetCities.push(tile);
  }

  for (const unit of myUnits) {
    if (unit.hasMoved || unit.hasAttacked) continue;
    const reachable = Array.from(getReachableHexes(unit, tiles, aliveUnits));
    if (reachable.length === 0) continue;

    const hpRatio = unit.hp / unit.maxHp;
    const wounded = profile.tactical && hpRatio < 0.4;
    const isRanged = UNIT_CONFIG[unit.kind].range > 1;

    const scoreHex = (q: number, r: number): number => {
      const tile = tiles.get(hexKey(q, r));
      if (!tile) return -999;
      let score = 0;

      // Städte einnehmen (Ziehen auf die Stadt macht Schaden bzw. erobert sie)
      if (tile.city && tile.city.owner !== factionId) {
        score += tile.city.owner === null ? 55 : 70;
        if (tile.city.kind === 'hauptstadt') score += 20;
        if (wounded) score -= 40;
      }

      // Angriffsmöglichkeiten von hier aus
      const simulatedUnit: Unit = { ...unit, q, r, hasMoved: true };
      let bestAttackHere = 0;
      for (const tid of getAttackableTargetIds(simulatedUnit, aliveUnits)) {
        const t = aliveUnits.find((u) => u.id === tid);
        if (!t) continue;
        bestAttackHere = Math.max(bestAttackHere, scoreAttack(simulatedUnit, t, tiles, profile) * 0.8);
      }
      score += wounded ? bestAttackHere * 0.3 : bestAttackHere;

      // Auf Städte zumarschieren
      if (targetCities.length > 0) {
        const near = Math.min(...targetCities.map((c) => hexDistance({ q, r }, { q: c.q, r: c.r })));
        const cur = Math.min(...targetCities.map((c) => hexDistance({ q: unit.q, r: unit.r }, { q: c.q, r: c.r })));
        score += (cur - near) * (wounded ? 2 : 7.5);
      }

      // Auf Gegner zumarschieren (Fernkämpfer halten Abstand)
      if (enemies.length > 0) {
        const near = Math.min(...enemies.map((e) => hexDistance({ q, r }, { q: e.q, r: e.r })));
        const cur = Math.min(...enemies.map((e) => hexDistance({ q: unit.q, r: unit.r }, { q: e.q, r: e.r })));
        if (isRanged) {
          if (near === UNIT_CONFIG[unit.kind].range || near === 2) score += 6;
          else if (near === 1) score -= profile.tactical ? 10 : 4;
          else score += (cur - near) * 4;
        } else if (!wounded) {
          score += (cur - near) * 4.5;
        }
      }

      // Verwundete ziehen sich in eigene Städte zurück (dort Heilung)
      if (wounded && ownCities.length > 0) {
        const near = Math.min(...ownCities.map((c) => hexDistance({ q, r }, { q: c.q, r: c.r })));
        score += (8 - near) * 4;
        if (tile.city && tile.city.owner === factionId) score += 25;
      }

      // Gefahr meiden & Deckung nutzen
      score += getTileDefenseBonus(tile) * (profile.tactical ? 4 : 2.2);
      if (profile.tactical) {
        score -= threatAt(q, r, enemies) * (wounded ? 6 : 1.6 * (1.2 - hpRatio));
      }

      return score + Math.random() * 0.4;
    };

    const options = reachable.map((key) => {
      const { q, r } = parseHexKey(key);
      return { q, r, score: scoreHex(q, r) };
    });
    const stayScore = scoreHex(unit.q, unit.r) - (profile.tactical ? 0 : 1);
    const chosen = chooseWithMistakes(options, profile.mistakeChance);

    const wandersOff = stableRandom(unit.id, round, 'move') < profile.mistakeChance;
    if (chosen && (chosen.score > stayScore || wandersOff)) {
      return { type: 'move', unitId: unit.id, toQ: chosen.q, toR: chosen.r };
    }
  }

  // 4. Rekrutieren
  if (faction.gold >= UNIT_CONFIG.krieger.cost && myUnits.length < profile.maxUnits) {
    const openOwnedCities = ownCities.filter((t) => !occupiedKeys.has(hexKey(t.q, t.r)));
    if (openOwnedCities.length > 0) {
      // Frontstadt: am nächsten an Gegnern
      const distToEnemy = (t: MapTile) =>
        enemies.length > 0 ? Math.min(...enemies.map((e) => hexDistance({ q: t.q, r: t.r }, { q: e.q, r: e.r }))) : 0;
      openOwnedCities.sort((a, b) => distToEnemy(a) - distToEnemy(b));
      const chosenCity = Math.random() < profile.mistakeChance ? pick(openOwnedCities) : openOwnedCities[0];

      const kind = chooseRecruit(faction.gold, myUnits, profile);
      if (kind) {
        return { type: 'recruit', cityKey: hexKey(chosenCity.q, chosenCity.r), kind };
      }
    }
  }

  return { type: 'end_turn' };
}

function chooseRecruit(gold: number, myUnits: Unit[], profile: AIProfile): UnitKind | null {
  const affordable = (k: UnitKind) => gold >= UNIT_CONFIG[k].cost;
  const count = (k: UnitKind) => myUnits.filter((u) => u.kind === k).length;

  if (profile.recruit === 'cheap') {
    const options: UnitKind[] = (['krieger', 'schuetze', 'reiter'] as UnitKind[]).filter(affordable);
    return options.length > 0 ? pick(options) : null;
  }

  if (profile.recruit === 'balanced') {
    const ranged = count('schuetze') + count('musketier');
    if (affordable('schuetze') && ranged < Math.ceil(myUnits.length / 2)) return 'schuetze';
    if (affordable('ritter') && count('ritter') < 2) return 'ritter';
    if (affordable('musketier')) return 'musketier';
    if (affordable('reiter')) return 'reiter';
    return affordable('krieger') ? 'krieger' : null;
  }

  // smart: ausgewogene Armee mit starken Einheiten, bei Reichtum auch Belagerungsgerät
  const ranged = count('schuetze') + count('musketier') + count('katapult');
  const melee = myUnits.length - ranged;
  if (affordable('katapult') && count('katapult') === 0 && myUnits.length >= 5) return 'katapult';
  if (affordable('schwereKavallerie') && count('schwereKavallerie') < 2 && myUnits.length >= 4 && gold >= 26) {
    return 'schwereKavallerie';
  }
  if (ranged < melee) {
    if (affordable('musketier')) return 'musketier';
    // Lieber kurz sparen als einen schwachen Fernkämpfer kaufen, wenn die Armee schon groß ist
    if (myUnits.length >= 4 && gold >= 7) return affordable('ritter') ? 'ritter' : null;
    if (affordable('schuetze')) return 'schuetze';
  }
  if (affordable('ritter') && count('ritter') <= count('reiter') + 1) return 'ritter';
  if (affordable('reiter')) return 'reiter';
  if (myUnits.length < 3 && affordable('krieger')) return 'krieger';
  return affordable('schuetze') ? 'schuetze' : affordable('krieger') ? 'krieger' : null;
}

/**
 * Welchen Stufenbonus wählt die KI? Fernkämpfer setzen vor allem auf Angriff,
 * Nahkämpfer wechseln zwischen Angriff, Verteidigung und Leben; stark
 * verwundete Einheiten nehmen Leben (heilt sofort +2).
 */
export function chooseAIUpgrade(unit: Unit): UpgradeStat {
  const ups = unit.upgrades ?? { hp: 0, atk: 0, def: 0 };
  const total = ups.hp + ups.atk + ups.def;
  if (unit.hp < unit.maxHp * 0.35) return 'hp';
  const order: UpgradeStat[] =
    UNIT_CONFIG[unit.kind].range > 1 ? ['atk', 'atk', 'hp'] : ['atk', 'def', 'hp'];
  return order[total % order.length];
}
