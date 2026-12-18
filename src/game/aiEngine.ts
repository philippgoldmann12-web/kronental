import { AIDifficulty, FactionId, FactionState, MapTile, Unit, UnitKind, UpgradeStat } from '../types/game';
import { hexDistance, hexKey, parseHexKey } from './hexMath';
import {
  calculateCombatPreview,
  CITY_ASSAULT_BONUS,
  getAttackableTargetIds,
  getEmpireBonuses,
  getReachableHexes,
  getTileDefenseBonus,
} from './combatEngine';
import { UNIT_CONFIG, UNIT_ORDER } from './unitConfig';

export type PotionType = 'gift' | 'verlangsamen' | 'heilung';

export type AIAction =
  | { type: 'recruit'; cityKey: string; kind: UnitKind }
  | { type: 'move'; unitId: string; toQ: number; toR: number }
  | { type: 'attack'; attackerId: string; defenderId: string }
  | { type: 'attack_city'; attackerId: string; q: number; r: number }
  | { type: 'wait'; unitId: string }
  | { type: 'potion'; casterId: string; targetId: string; potion: PotionType }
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
  /** Erfahrungspunkte, mit denen neu rekrutierte Truppen starten (3 EP = Stufe 2). */
  recruitXp: number;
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
    recruitXp: 0,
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
    recruitXp: 0,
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
    recruitXp: 0,
  },
  schwer: {
    label: 'Schwer',
    description: 'Konzentriert Angriffe, schützt Verwundete, +2 Gold pro Runde, neue Truppen starten auf Stufe 2.',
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
    recruitXp: 3,
  },
  napoleon: {
    label: 'Napoleon',
    description: 'Extrem schwer: spielt taktisch, +4 Gold pro Runde, neue Truppen starten als Veteranen (Stufe 3).',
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
    recruitXp: 7,
  },
};

export function getAIProfile(difficulty: AIDifficulty | undefined): AIProfile {
  return AI_PROFILES[difficulty ?? 'normal'] ?? AI_PROFILES.normal;
}

/* ------------------------------------------------------------------ */
/* Hilfsfunktionen                                                      */
/* ------------------------------------------------------------------ */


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

  // 1a. Plaque Doctor: Gift, Verlangsamen oder Heilen, wenn es sich lohnt
  {
    type PotionOption = { casterId: string; targetId: string; potion: PotionType; score: number };
    const potionOptions: PotionOption[] = [];
    for (const doc of myUnits) {
      if (doc.kind !== 'plaquedoctor' || doc.hasAttacked) continue;
      // Heilen: stark verwundete eigene Einheit in Reichweite 2
      for (const ally of myUnits) {
        if (hexDistance({ q: doc.q, r: doc.r }, { q: ally.q, r: ally.r }) > 2) continue;
        const missing = ally.maxHp - ally.hp;
        if (missing < 4 || ally.hp > ally.maxHp * 0.6) continue;
        potionOptions.push({
          casterId: doc.id,
          targetId: ally.id,
          potion: 'heilung',
          score: missing * 2.2 + ally.level * 2,
        });
      }
      for (const targetId of getAttackableTargetIds(doc, aliveUnits)) {
        const target = aliveUnits.find((u) => u.id === targetId);
        if (!target) continue;
        // Gift: trifft alle Gegner im Umkreis 2 um das Ziel
        const poisonable = enemies.filter(
          (e) =>
            hexDistance({ q: e.q, r: e.r }, { q: target.q, r: target.r }) <= 2 &&
            !e.statusEffects.some((st) => st.type === 'poisoned' && st.roundsLeft >= 2)
        );
        if (poisonable.length > 0) {
          const value = poisonable.reduce((sum, e) => sum + Math.min(6, e.hp), 0);
          potionOptions.push({ casterId: doc.id, targetId, potion: 'gift', score: value * 1.6 });
        }
        // Verlangsamen: gefährliche Nahkämpfer aufhalten
        const cfg = UNIT_CONFIG[target.kind];
        if (cfg.range === 1 && !target.statusEffects.some((st) => st.type === 'slowed' && st.roundsLeft > 0)) {
          potionOptions.push({
            casterId: doc.id,
            targetId,
            potion: 'verlangsamen',
            score: cfg.baseAtk * 1.2 + cfg.move * 1.5 + target.level,
          });
        }
      }
    }
    const bestPotion = chooseWithMistakes(potionOptions, profile.mistakeChance);
    if (bestPotion && bestPotion.score >= 8) {
      return {
        type: 'potion',
        casterId: bestPotion.casterId,
        targetId: bestPotion.targetId,
        potion: bestPotion.potion,
      };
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
      const damage = Math.max(1, UNIT_CONFIG[unit.kind].baseAtk + bonusAtk + (CITY_ASSAULT_BONUS[unit.kind] ?? 0));
      for (const tile of tiles.values()) {
        if (!tile.city || tile.city.owner === factionId) continue;
        const standingOn = unit.q === tile.q && unit.r === tile.r;
        if (!standingOn && occupiedKeys.has(hexKey(tile.q, tile.r))) continue;
        if (!standingOn && !profile.siege) continue;
        const dist = hexDistance({ q: unit.q, r: unit.r }, { q: tile.q, r: tile.r });
        if (!standingOn && (dist < 1 || dist > range)) continue;
        const captures = tile.city.hp - damage <= 0;
        // Nahkämpfer ziehen lieber auf die Stadt (das macht ebenfalls Schaden), solange sie noch können
        if (!captures && !standingOn && range === 1 && !unit.hasMoved) continue;
        let score = damage * 2;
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

  const wantsToRecruit = faction.gold >= UNIT_CONFIG.krieger.cost && myUnits.length < profile.maxUnits;
  const defenseWeight = profile.tactical ? 1 : profile.siege ? 0.6 : 0;

  for (const unit of myUnits) {
    if (unit.hasMoved || unit.hasAttacked) continue;
    const reachable = Array.from(getReachableHexes(unit, tiles, aliveUnits));
    if (reachable.length === 0) continue;

    const hpRatio = unit.hp / unit.maxHp;
    const wounded = profile.tactical && hpRatio < 0.4;
    const isRanged = UNIT_CONFIG[unit.kind].range > 1;
    // Katapult schießt über die ganze Karte: bleibt in Deckung nahe eigener Städte
    const isArtillery = UNIT_CONFIG[unit.kind].range >= 5;
    const isRam = unit.kind === 'rammbock';

    const scoreHex = (q: number, r: number): number => {
      const tile = tiles.get(hexKey(q, r));
      if (!tile) return -999;
      let score = 0;

      if (isArtillery) {
        score -= threatAt(q, r, enemies) * 4;
        score += getTileDefenseBonus(tile) * 3;
        if (ownCities.length > 0) {
          score -= Math.min(...ownCities.map((c) => hexDistance({ q, r }, { q: c.q, r: c.r }))) * 2;
        }
        return score + Math.random() * 0.4;
      }

      // Städte einnehmen (Ziehen auf die Stadt macht Schaden bzw. erobert sie)
      if (tile.city && tile.city.owner !== factionId) {
        score += (tile.city.owner === null ? 55 : 70) * (isRam ? 1.4 : 1);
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
        score += (cur - near) * (wounded ? 2 : isRam ? 11 : 7.5);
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

      if (tile.city && tile.city.owner === factionId) {
        const threatened = enemies.some(
          (e) => e.owner !== null && hexDistance({ q, r }, { q: e.q, r: e.r }) <= 3
        );
        if (threatened && defenseWeight > 0) {
          // Bedrohte eigene Stadt besetzen, vor allem die Hauptstadt
          score += (tile.city.kind === 'hauptstadt' ? 45 : 20) * defenseWeight;
        } else if (wantsToRecruit && !wounded) {
          // Sonst eigene Städte freihalten, damit dort neue Truppen rekrutiert werden können
          score -= 18;
        }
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

      const income = Math.max(1, getEmpireBonuses(tiles, factionId).goldPerTurn + profile.incomeBonus);
      const underThreat = ownCities.some((c) =>
        enemies.some((e) => e.owner !== null && hexDistance({ q: c.q, r: c.r }, { q: e.q, r: e.r }) <= 3)
      );
      const kind = chooseRecruit(faction.gold, myUnits, profile, income, underThreat, factionId);
      if (kind) {
        return { type: 'recruit', cityKey: hexKey(chosenCity.q, chosenCity.r), kind };
      }
    }
  }

  return { type: 'end_turn' };
}

/** Wunsch-Zusammensetzung der Armee (Anteile). Alle Truppentypen kommen vor. */
const ARMY_MIX: Partial<Record<UnitKind, number>> = {
  sansculotte: 0.07,
  krieger: 0.1,
  schuetze: 0.1,
  tirailleur: 0.09,
  ritter: 0.1,
  reiter: 0.09,
  musketier: 0.09,
  grenadier: 0.09,
  plaquedoctor: 0.07,
  kanone: 0.07,
  schwereKavallerie: 0.07,
  katapult: 0.05,
  rammbock: 0.05,
};

/**
 * Wählt die nächste Truppe. Die KI spart auch auf teure Einheiten (Katapult,
 * Rammbock, Schwere Kavallerie), solange sie nicht bedroht ist und das Sparen
 * nicht zu lange dauert. Gibt `null` zurück, wenn sie diese Runde spart.
 */
function chooseRecruit(
  gold: number,
  myUnits: Unit[],
  profile: AIProfile,
  income: number,
  underThreat: boolean,
  factionId: FactionId
): UnitKind | null {
  const n = myUnits.length;
  const count = (k: UnitKind) => myUnits.filter((u) => u.kind === k).length;
  const cost = (k: UnitKind) => UNIT_CONFIG[k].cost;
  const maxSaveTurns = profile.recruit === 'cheap' ? 2 : 3;
  // Erst eine Grundarmee aus sofort bezahlbaren Truppen, dann auch teure Spezialisten
  const coreSize = profile.recruit === 'cheap' ? 2 : profile.recruit === 'balanced' ? 4 : 5;
  const hasCore = n >= coreSize;

  const allowed = UNIT_ORDER.filter((k) => {
    if (k === 'katapult' || k === 'rammbock') return hasCore && !underThreat && count(k) < 1;
    if (k === 'plaquedoctor') return n >= 2 && count(k) < 2;
    if (k === 'schwereKavallerie') return n >= 3 && count(k) < 2;
    if (k === 'kanone') return n >= 3 && count(k) < 2;
    if (k === 'grenadier') return n >= 2;
    return true;
  });

  // Fester Zufall je Armeegröße: der Wunsch bleibt gleich, während gespart wird
  const noise = (k: UnitKind) => stableRandom(factionId, n, k, 'mix');
  const deficit = (k: UnitKind) =>
    profile.recruit === 'cheap'
      ? noise(k) // sehr leicht: bunt gemischt, ohne Plan
      : (ARMY_MIX[k] ?? 0) * (n + 1) - count(k) + noise(k) * (profile.recruit === 'balanced' ? 0.5 : 0.2);
  const byDeficit = (list: UnitKind[]) => [...list].sort((a, b) => deficit(b) - deficit(a));

  if (!hasCore) {
    return byDeficit(allowed.filter((k) => gold >= cost(k)))[0] ?? null;
  }

  // Wunsch-Truppe: die am meisten fehlende, die in absehbarer Zeit bezahlbar ist
  const feasible = allowed.filter((k) => cost(k) <= gold + income * maxSaveTurns);
  const wish = byDeficit(feasible)[0];
  if (!wish) return null;
  if (gold >= cost(wish)) return wish;

  // Nicht genug Gold: sparen, außer die Armee ist zu klein oder eine Stadt wird bedroht
  const mustBuyNow = n < 3 || underThreat;
  if (!mustBuyNow) return null;
  const affordable = byDeficit(allowed.filter((k) => gold >= cost(k)));
  return affordable[0] ?? null;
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
