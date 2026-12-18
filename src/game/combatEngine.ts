import {
  AnyUnitKind,
  CombatPreview,
  EmpireBonuses,
  FactionId,
  FloatingFX,
  MapTile,
  Unit,
  UnitKind,
  UpgradeStat,
} from '../types/game';
import { getNeighbors, hexDistance, hexKey, parseHexKey } from './hexMath';
import { CITY_CONFIG, UNIT_CONFIG, TERRAIN_CONFIG, LEVEL_TIERS, getLevelTier } from './unitConfig';
import { nextUnitId } from './mapGenerator';

export type SpecialAbilityResult = {
  units: Unit[];
  logMessages: string[];
  fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[];
  attackerDies: boolean;
  targetDies: boolean;
};

export function getEmpireBonuses(
  tiles: Map<string, MapTile>,
  factionId: FactionId | null
): EmpireBonuses {
  const bonuses: EmpireBonuses = {
    goldPerTurn: 0,
    bonusAtk: 0,
    bonusDef: 0,
    bonusStartXp: 0,
    bonusCombatXp: 0,
    cityCount: 0,
    schmiedeCount: 0,
    festungCount: 0,
    kaserneCount: 0,
    handelCount: 0,
  };

  if (factionId === null) return bonuses;

  for (const tile of tiles.values()) {
    if (!tile.city || tile.city.owner !== factionId) continue;
    const cfg = CITY_CONFIG[tile.city.kind];
    bonuses.cityCount++;
    bonuses.goldPerTurn += cfg.goldIncome;
    bonuses.bonusAtk += cfg.atkBonus;
    bonuses.bonusDef += cfg.defBonus;
    bonuses.bonusStartXp += cfg.startXpBonus;
    bonuses.bonusCombatXp += cfg.combatXpBonus;
    if (tile.city.kind === 'schmiede') bonuses.schmiedeCount++;
    if (tile.city.kind === 'festung') bonuses.festungCount++;
    if (tile.city.kind === 'kaserne') bonuses.kaserneCount++;
    if (tile.city.kind === 'handel') bonuses.handelCount++;
  }

  bonuses.bonusAtk = Math.min(3, bonuses.bonusAtk);
  bonuses.bonusDef = Math.min(3, bonuses.bonusDef);

  return bonuses;
}

/** Jeder gewählte Stufenbonus gibt +2 auf den gewählten Wert. */
export const UPGRADE_AMOUNT = 2;

export function getUnitUpgrades(unit: Unit): { hp: number; atk: number; def: number } {
  return unit.upgrades ?? { hp: 0, atk: 0, def: 0 };
}

/** Wendet einen gewählten Stufenbonus an (+2 Leben, Angriff oder Verteidigung). */
export function applyUnitUpgrade(unit: Unit, stat: UpgradeStat): Unit {
  if ((unit.pendingUpgrades ?? 0) <= 0) return unit;
  const ups = getUnitUpgrades(unit);
  const next = { ...ups, [stat]: ups[stat] + 1 };
  return {
    ...unit,
    upgrades: next,
    pendingUpgrades: (unit.pendingUpgrades ?? 0) - 1,
    maxHp: stat === 'hp' ? unit.maxHp + UPGRADE_AMOUNT : unit.maxHp,
    hp: stat === 'hp' && unit.hp > 0 ? unit.hp + UPGRADE_AMOUNT : unit.hp,
  };
}

export interface EffectiveUnitStats {
  atk: number;
  def: number;
  move: number;
  range: number;
  maxHp: number;
  levelTitle: string;
}

export function getEffectiveUnitStats(
  unit: Unit,
  tiles: Map<string, MapTile>
): EffectiveUnitStats {
  const base = UNIT_CONFIG[unit.kind];
  const tier = getLevelTier(unit.level);
  const empire = getEmpireBonuses(tiles, unit.owner);
  const ups = getUnitUpgrades(unit);

  return {
    atk: base.baseAtk + tier.bonusAtk + empire.bonusAtk + ups.atk * UPGRADE_AMOUNT,
    def: base.baseDef + tier.bonusDef + empire.bonusDef + ups.def * UPGRADE_AMOUNT,
    move: base.move,
    range: base.range,
    maxHp: base.baseHp + tier.bonusMaxHp + ups.hp * UPGRADE_AMOUNT,
    levelTitle: tier.title,
  };
}

/** Zusatzschaden gegen Städte (Grenadiere stürmen Städte). */
export const CITY_ASSAULT_BONUS: Partial<Record<AnyUnitKind, number>> = { grenadier: 3 };

/** Schaden, den eine Einheit einer Stadt zufügt. */
export function getCityAttackDamage(unit: Unit, tiles: Map<string, MapTile>): number {
  return Math.max(1, getEffectiveUnitStats(unit, tiles).atk + (CITY_ASSAULT_BONUS[unit.kind] ?? 0));
}

/** Truppen-Eigenschaften auf bestimmten Feldern (Tirailleur im Wald, Sansculotte in eigener Stadt). */
export function getUnitTerrainBonus(unit: Unit, tile: MapTile | undefined): number {
  if (!tile) return 0;
  if (unit.kind === 'tirailleur' && tile.terrain === 'wald') return 2;
  if (unit.kind === 'sansculotte' && tile.city && tile.city.owner === unit.owner) return 2;
  return 0;
}

/** Einheiten, die keinen Gegenschlag ausführen können. */
export function canUnitCounter(unit: Unit): boolean {
  return unit.kind !== 'kanone';
}

export function getTileDefenseBonus(tile: MapTile | undefined): number {
  if (!tile) return 0;
  const terrainDef = TERRAIN_CONFIG[tile.terrain].defenseBonus;
  const cityDef = tile.city ? CITY_CONFIG[tile.city.kind].defenseBonus : 0;
  return Math.max(terrainDef, cityDef);
}

export function getReachableHexes(
  unit: Unit,
  tiles: Map<string, MapTile>,
  units: Unit[]
): Set<string> {
  if (unit.hasMoved || unit.hasAttacked) return new Set();

  const maxMove = UNIT_CONFIG[unit.kind].move;
  const startKey = hexKey(unit.q, unit.r);

  const unitAtKey = new Map<string, Unit>();
  for (const u of units) {
    if (u.hp > 0) unitAtKey.set(hexKey(u.q, u.r), u);
  }

  const bestCost = new Map<string, number>();
  bestCost.set(startKey, 0);
  const queue: { key: string; cost: number }[] = [{ key: startKey, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    if (current.cost > (bestCost.get(current.key) ?? Infinity)) continue;

    const { q, r } = parseHexKey(current.key);
    for (const n of getNeighbors(q, r)) {
      const nk = hexKey(n.q, n.r);
      const tile = tiles.get(nk);
      if (!tile) continue;

      const tCfg = TERRAIN_CONFIG[tile.terrain];
      if (!tCfg.passable) continue;

      const occupant = unitAtKey.get(nk);
      if (occupant && occupant.owner !== unit.owner) continue;

      const stepCost = tile.city ? 1 : tCfg.moveCost;
      const newCost = current.cost + stepCost;

      if (newCost <= maxMove && newCost < (bestCost.get(nk) ?? Infinity)) {
        bestCost.set(nk, newCost);
        queue.push({ key: nk, cost: newCost });
      }
    }
  }

  const reachable = new Set<string>();
  for (const key of bestCost.keys()) {
    if (key === startKey) continue;
    if (!unitAtKey.has(key)) {
      reachable.add(key);
    }
  }
  return reachable;
}

export function getAttackableTargetIds(unit: Unit, units: Unit[]): Set<string> {
  if (unit.hasAttacked) return new Set();
  const range = UNIT_CONFIG[unit.kind].range;
  const targets = new Set<string>();

  for (const other of units) {
    if (other.hp <= 0) continue;
    if (other.owner === unit.owner) continue;
    const dist = hexDistance({ q: unit.q, r: unit.r }, { q: other.q, r: other.r });
    if (dist <= range && dist >= 1) {
      targets.add(other.id);
    }
  }
  return targets;
}

export function calculateCombatPreview(
  attacker: Unit,
  defender: Unit,
  tiles: Map<string, MapTile>
): CombatPreview {
  const atkStats = getEffectiveUnitStats(attacker, tiles);
  const defStats = getEffectiveUnitStats(defender, tiles);

  const atkEmpire = getEmpireBonuses(tiles, attacker.owner);
  const defEmpire = getEmpireBonuses(tiles, defender.owner);

  const atkTile = tiles.get(hexKey(attacker.q, attacker.r));
  const defTile = tiles.get(hexKey(defender.q, defender.r));

  const attackerTerrainDef = getTileDefenseBonus(atkTile) + getUnitTerrainBonus(attacker, atkTile);
  const defenderTerrainDef = getTileDefenseBonus(defTile) + getUnitTerrainBonus(defender, defTile);

  const rawAttack = atkStats.atk * 1.55 - (defStats.def + defenderTerrainDef) * 0.65;
  const damageToDefender = Math.max(2, Math.round(rawAttack));
  const defenderRemainingHp = defender.hp - damageToDefender;
  const defenderDies = defenderRemainingHp <= 0;

  const dist = hexDistance({ q: attacker.q, r: attacker.r }, { q: defender.q, r: defender.r });
  const defRange = UNIT_CONFIG[defender.kind].range;
  const canCounter = !defenderDies && dist <= defRange && canUnitCounter(defender);

  let damageToAttacker = 0;
  if (canCounter) {
    const rawCounter = (defStats.atk * 1.2 - (atkStats.def + attackerTerrainDef) * 0.65) * 0.85;
    damageToAttacker = Math.max(1, Math.round(rawCounter));
  }
  const attackerDies = attacker.hp - damageToAttacker <= 0;

  const baseXp = defenderDies ? 4 : 2;
  const xpGainAttacker = attackerDies ? 0 : baseXp + atkEmpire.bonusCombatXp;

  let projectedLevel = attacker.level;
  const projectedXp = attacker.xp + xpGainAttacker;
  for (const tier of LEVEL_TIERS) {
    if (projectedXp >= tier.xpRequired) {
      projectedLevel = Math.max(projectedLevel, tier.level);
    }
  }
  const attackerWillLevelUp = !attackerDies && projectedLevel > attacker.level;

  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    damageToDefender,
    damageToAttacker,
    defenderDies,
    attackerDies,
    attackerTerrainDef,
    defenderTerrainDef,
    attackerEmpireAtk: atkEmpire.bonusAtk,
    defenderEmpireDef: defEmpire.bonusDef,
    xpGainAttacker,
    attackerWillLevelUp,
    canCounter,
  };
}

export function awardUnitXp(
  unit: Unit,
  gainedXp: number
): { updated: Unit; leveledUp: boolean; newLevel: number } {
  if (gainedXp <= 0 || unit.hp <= 0) {
    return { updated: unit, leveledUp: false, newLevel: unit.level };
  }

  const nextXp = unit.xp + gainedXp;
  let newLevel = unit.level;
  let extraHeal = 0;

  for (const tier of LEVEL_TIERS) {
    if (tier.level > newLevel && nextXp >= tier.xpRequired) {
      newLevel = tier.level;
      extraHeal += tier.healOnReach;
    }
  }

  const leveledUp = newLevel > unit.level;
  const baseHp = UNIT_CONFIG[unit.kind].baseHp;
  const newMaxHp = baseHp + getLevelTier(newLevel).bonusMaxHp + getUnitUpgrades(unit).hp * UPGRADE_AMOUNT;
  const hpIncrease = newMaxHp - unit.maxHp;
  const newHp = leveledUp
    ? Math.min(newMaxHp, unit.hp + hpIncrease + extraHeal)
    : unit.hp;

  return {
    updated: {
      ...unit,
      xp: nextXp,
      level: newLevel,
      maxHp: newMaxHp,
      hp: newHp,
      pendingUpgrades: (unit.pendingUpgrades ?? 0) + (newLevel - unit.level),
    },
    leveledUp,
    newLevel,
  };
}

export function createRecruitedUnit(
  kind: UnitKind,
  owner: FactionId,
  q: number,
  r: number,
  tiles: Map<string, MapTile>,
  canActImmediately = false
): Unit {
  const cfg = UNIT_CONFIG[kind];
  const empire = getEmpireBonuses(tiles, owner);

  const initial: Unit = {
    id: nextUnitId(`p${owner}`),
    kind,
    owner,
    q,
    r,
    hp: cfg.baseHp,
    maxHp: cfg.baseHp,
    level: 1,
    xp: 0,
    hasMoved: !canActImmediately,
    hasAttacked: !canActImmediately,
    statusEffects: [],
    specialAbilityCooldown: 0,
  };

  if (empire.bonusStartXp > 0) {
    return awardUnitXp(initial, empire.bonusStartXp).updated;
  }
  return initial;
}

export function processStatusEffects(
  units: Unit[]
): { units: Unit[]; logMessages: string[]; fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[] } {
  const logMessages: string[] = [];
  const fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[] = [];
  const newUnits = [...units];

  for (const u of newUnits) {
    if (u.hp <= 0) continue;
    const poisoned = u.statusEffects.find((s) => s.type === 'poisoned');
    if (poisoned && poisoned.roundsLeft > 0 && poisoned.damagePerTurn) {
      const dmg = poisoned.damagePerTurn;
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = {
          ...newUnits[uIdx],
          hp: Math.max(0, newUnits[uIdx].hp - dmg),
          statusEffects: newUnits[uIdx].statusEffects.map((s) =>
            s.type === 'poisoned' ? { ...s, roundsLeft: s.roundsLeft - 1 } : s
          ),
        };
        logMessages.push(UNIT_CONFIG[u.kind].name + ' nimmt ' + dmg + ' Gift-Schaden!');
        fx.push({ q: u.q, r: u.r, text: '-' + dmg + ' Gift', tone: 'damage' });
      }
    }
    const slowed = u.statusEffects.find((s) => s.type === 'slowed');
    if (slowed && slowed.roundsLeft > 0) {
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = {
          ...newUnits[uIdx],
          statusEffects: newUnits[uIdx].statusEffects.map((s) =>
            s.type === 'slowed' ? { ...s, roundsLeft: s.roundsLeft - 1 } : s
          ),
        };
      }
    }
    const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
    if (uIdx >= 0) {
      newUnits[uIdx] = {
        ...newUnits[uIdx],
        statusEffects: newUnits[uIdx].statusEffects.filter((s) => s.roundsLeft > 0),
      };
    }
  }

  return { units: newUnits, logMessages, fx };
}

export function isUnitSlowed(unit: Unit): boolean {
  return unit.statusEffects.some((s) => s.type === 'slowed' && s.roundsLeft > 0);
}

export function canUseSpecialAbility(unit: Unit): boolean {
  return unit.level >= 5 && unit.specialAbilityCooldown === 0;
}

export interface SpecialAbilityInfo {
  kind: AnyUnitKind;
  name: string;
  description: string;
  range: number;
  cooldown: number;
}

export function getSpecialAbilityInfo(kind: AnyUnitKind): SpecialAbilityInfo {
  const abilities: Partial<Record<AnyUnitKind, SpecialAbilityInfo>> = {
    krieger: {
      kind: 'krieger',
      name: 'Schwerer Hieb',
      description: 'Doppelschaden auf ein Ziel',
      range: 1,
      cooldown: 2,
    },
    schuetze: {
      kind: 'schuetze',
      name: 'Pfeilhagel',
      description: 'Reichweite 6: Ziel 3x Schaden, angrenzende Felder voller Schaden',
      range: 6,
      cooldown: 2,
    },
    ritter: {
      kind: 'ritter',
      name: 'Stürmender Angriff',
      description: 'Reichweite 3, Angriff ohne Gegenschlag, 2x Schaden',
      range: 3,
      cooldown: 2,
    },
    musketier: {
      kind: 'musketier',
      name: 'Salve',
      description: 'Reichweite 4: Alle Feinde im Bereich 3 nehmen 2x Schaden',
      range: 4,
      cooldown: 2,
    },
    reiter: {
      kind: 'reiter',
      name: 'Flankenangriff',
      description: 'Reichweite 2, 3x Schaden bei 2+ freundlichen Nachbarn',
      range: 2,
      cooldown: 2,
    },
    plaquedoctor: {
      kind: 'plaquedoctor',
      name: 'Pestbringer',
      description: 'Alle Feinde in Reichweite 3 werden vergiftet (3 Runden, 4 Schaden/Runde)',
      range: 3,
      cooldown: 2,
    },
    schwereKavallerie: {
      kind: 'schwereKavallerie',
      name: 'Panzerstoß',
      description: 'Linie von 4 Feldern, 3x Schaden, Verteidigung ignoriert',
      range: 4,
      cooldown: 2,
    },
    katapult: {
      kind: 'katapult',
      name: 'Totaler Beschuss',
      description: 'Alle feindlichen Einheiten auf der Karte nehmen vollen Schaden',
      range: 999,
      cooldown: 2,
    },
    rammbock: {
      kind: 'rammbock',
      name: 'Sturmramme',
      description: '20 Schaden auf Städte, 5 auf Truppen',
      range: 1,
      cooldown: 2,
    },
    sansculotte: {
      kind: 'sansculotte',
      name: 'Ça ira!',
      description: 'Revolutionslied: Ziel nimmt 2x Schaden',
      range: 1,
      cooldown: 2,
    },
    grenadier: {
      kind: 'grenadier',
      name: 'Granatwurf',
      description: 'Ziel 2x Schaden, angrenzende Feinde voller Schaden',
      range: 1,
      cooldown: 2,
    },
    tirailleur: {
      kind: 'tirailleur',
      name: 'Gezielter Schuss',
      description: 'Ziel nimmt 3x Schaden',
      range: 2,
      cooldown: 2,
    },
    kanone: {
      kind: 'kanone',
      name: 'Kartätschen',
      description: 'Ziel 2x Schaden, angrenzende Feinde voller Schaden',
      range: 3,
      cooldown: 2,
    },
  };
  return abilities[kind] ?? { kind, name: 'Keine', description: '', range: 0, cooldown: 0 };
}

export function decrementSpecialAbilityCooldowns(units: Unit[]): Unit[] {
  return units.map((u) => ({
    ...u,
    specialAbilityCooldown: Math.max(0, u.specialAbilityCooldown - 1),
  }));
}

export function executeSpecialAbility(
  attacker: Unit,
  targetQ: number,
  targetR: number,
  units: Unit[],
): SpecialAbilityResult {
  const info = getSpecialAbilityInfo(attacker.kind);
  const newUnits = [...units];
  const logMessages: string[] = [];
  const fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[] = [];
  const attackerIdx = newUnits.findIndex((u) => u.id === attacker.id);

  const atk = UNIT_CONFIG[attacker.kind].baseAtk;

  // Mark attacker as used and set cooldown
  newUnits[attackerIdx] = {
    ...newUnits[attackerIdx],
    hasMoved: true,
    hasAttacked: true,
    specialAbilityCooldown: info.cooldown,
  };

  if (attacker.kind === 'schuetze') {
    // Pfeilhagel: Reichweite 6, Ziel 3x Schaden, angrenzende Felder voller Schaden
    const targets = getUnitsInRange(newUnits, targetQ, targetR, 6, attacker.owner);
    for (const t of targets) {
      const u = newUnits.find((uu) => uu.id === t.id);
      if (!u) continue;
      const dist = hexDistance({ q: u.q, r: u.r }, { q: targetQ, r: targetR });
      const dmg = dist === 0 ? atk * 3 : atk * 2;
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: u.q, r: u.r, text: '-' + dmg, tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' erhält ' + dmg + ' Schaden durch Pfeilhagel!');
    }
  } else if (attacker.kind === 'krieger') {
    // Schwerer Hieb: Ziel 3x Schaden
    const target = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (target) {
      const dmg = atk * 3;
      const uIdx = newUnits.findIndex((uu) => uu.id === target.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: targetQ, r: targetR, text: '-' + dmg + ' (Hieb!)', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[target.kind].name + ' erhält ' + dmg + ' Schaden durch Schweren Hieb!');
    }
  } else if (attacker.kind === 'ritter') {
    // Stürmender Angriff: Reichweite 3, 2x Schaden, kein Gegenschlag
    const target = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (target) {
      const dmg = atk * 2;
      const uIdx = newUnits.findIndex((uu) => uu.id === target.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: targetQ, r: targetR, text: '-' + dmg + ' (Sturm!)', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[target.kind].name + ' erhält ' + dmg + ' Schaden durch Stürmenden Angriff!');
    }
  } else if (attacker.kind === 'musketier') {
    // Salve: Reichweite 4, alle Feinde im Bereich 3 nehmen 2x Schaden
    const targetSelf = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (targetSelf) {
      const dmg = atk * 2;
      const uIdx = newUnits.findIndex((uu) => uu.id === targetSelf.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: targetQ, r: targetR, text: '-' + dmg + ' (Salve!)', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[targetSelf.kind].name + ' erhält ' + dmg + ' Schaden durch Salve!');
    }
    const targets = getUnitsInRange(newUnits, targetQ, targetR, 3, attacker.owner);
    for (const t of targets) {
      const u = newUnits.find((uu) => uu.id === t.id);
      if (!u) continue;
      const dist = hexDistance({ q: u.q, r: u.r }, { q: targetQ, r: targetR });
      if (dist === 0) continue; // Already handled above
      const dmg = atk * 2;
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: u.q, r: u.r, text: '-' + dmg + ' (Salve!)', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' erhält ' + dmg + ' Schaden durch Salve!');
    }
  } else if (attacker.kind === 'reiter') {
    // Flankenangriff: Reichweite 2, 3x Schaden bei 2+ freundlichen Nachbarn
    const target = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (target) {
      const friendlyNeighbors = getNeighbors(targetQ, targetR).filter((n) => {
        const u = newUnits.find((uu) => uu.q === n.q && uu.r === n.r && uu.hp > 0);
        return u && u.owner === attacker.owner;
      }).length;
      const dmg = friendlyNeighbors >= 2 ? atk * 3 : atk * 2;
      const uIdx = newUnits.findIndex((uu) => uu.id === target.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      }
      fx.push({ q: targetQ, r: targetR, text: '-' + dmg + ' (Flanke!)', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[target.kind].name + ' erhält ' + dmg + ' Schaden durch Flankenangriff!');
    }
  } else if (attacker.kind === 'plaquedoctor') {
    // Pestbringer: Alle Feinde in Reichweite 3 werden vergiftet (3 Runden, 4 Schaden/Runde)
    const targetSelf = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (targetSelf) {
      const existing = targetSelf.statusEffects.find((s) => s.type === 'poisoned');
      if (existing) {
        existing.roundsLeft = 3;
        existing.damagePerTurn = 4;
      } else {
        targetSelf.statusEffects.push({ type: 'poisoned', roundsLeft: 3, damagePerTurn: 4 });
      }
      const uIdx = newUnits.findIndex((uu) => uu.id === targetSelf.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], statusEffects: [...targetSelf.statusEffects] };
      }
      fx.push({ q: targetQ, r: targetR, text: 'Gift!', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[targetSelf.kind].name + ' ist vergiftet durch Pestbringer!');
    }
    const targets = getUnitsInRange(newUnits, targetQ, targetR, 3, attacker.owner);
    for (const t of targets) {
      const u = newUnits.find((uu) => uu.id === t.id);
      if (!u) continue;
      const dist = hexDistance({ q: u.q, r: u.r }, { q: targetQ, r: targetR });
      if (dist === 0) continue; // Already handled above
      const existing = u.statusEffects.find((s) => s.type === 'poisoned');
      if (existing) {
        existing.roundsLeft = 3;
        existing.damagePerTurn = 4;
      } else {
        u.statusEffects.push({ type: 'poisoned', roundsLeft: 3, damagePerTurn: 4 });
      }
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], statusEffects: [...u.statusEffects] };
      }
      fx.push({ q: u.q, r: u.r, text: 'Gift!', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' ist vergiftet durch Pestbringer!');
    }
  } else if (attacker.kind === 'schwereKavallerie') {
    // Panzerstoß: Linie von 4 Feldern, 3x Schaden
    const dirQ = targetQ - attacker.q;
    const dirR = targetR - attacker.r;
    const len = Math.max(Math.abs(dirQ), Math.abs(dirR));
    const stepQ = len > 0 ? dirQ / len : 0;
    const stepR = len > 0 ? dirR / len : 0;
    for (let i = 1; i <= 4; i++) {
      const checkQ = attacker.q + Math.round(stepQ * i);
      const checkR = attacker.r + Math.round(stepR * i);
      const target = newUnits.find((u) => u.q === checkQ && u.r === checkR && u.hp > 0 && u.owner !== attacker.owner);
      if (target) {
        const dmg = atk * 3;
        const uIdx = newUnits.findIndex((uu) => uu.id === target.id);
        if (uIdx >= 0) {
          newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
        }
        fx.push({ q: checkQ, r: checkR, text: '-' + dmg + ' (Panzer!)', tone: 'damage' });
        logMessages.push(UNIT_CONFIG[target.kind].name + ' erhält ' + dmg + ' Schaden durch Panzerstoß!');
      }
    }
  }


  // Neue Revolutionstruppen: Ziel mehrfacher Schaden, teils Flächenschaden
  const REVOLUTION_SPECIALS: Partial<Record<AnyUnitKind, { main: number; splash: number; label: string }>> = {
    sansculotte: { main: 2, splash: 0, label: 'Ça ira!' },
    grenadier: { main: 2, splash: 1, label: 'Granate!' },
    tirailleur: { main: 3, splash: 0, label: 'Gezielt!' },
    kanone: { main: 2, splash: 1, label: 'Kartätsche!' },
  };
  const revo = REVOLUTION_SPECIALS[attacker.kind];
  if (revo) {
    const hit = (u: Unit, dmg: number) => {
      const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
      if (uIdx < 0) return;
      newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - dmg) };
      fx.push({ q: u.q, r: u.r, text: '-' + dmg + ' (' + revo.label + ')', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' erhält ' + dmg + ' Schaden durch ' + info.name + '!');
    };
    const target = newUnits.find((u) => u.q === targetQ && u.r === targetR && u.hp > 0 && u.owner !== attacker.owner);
    if (target) hit(target, atk * revo.main);
    if (revo.splash > 0) {
      for (const u of getUnitsInRange(newUnits, targetQ, targetR, 1, attacker.owner)) {
        if (u.id !== attacker.id) hit(u, atk * revo.splash);
      }
    }
  }

  // Katapult: Totaler Beschuss - alle feindlichen Einheiten auf der Karte nehmen vollen Schaden
  if (attacker.kind === 'katapult') {
    for (const u of newUnits) {
      if (u.hp > 0 && u.owner !== attacker.owner && u.id !== attacker.id) {
        const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
        if (uIdx >= 0) {
          newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - atk) };
        }
        fx.push({ q: u.q, r: u.r, text: '-' + atk + ' (Katapult!)', tone: 'damage' });
        logMessages.push(UNIT_CONFIG[u.kind].name + ' erhält ' + atk + ' Schaden durch Totalen Beschuss!');
      }
    }
  } else if (attacker.kind === 'rammbock') {
    // Rammbock: 20 Schaden auf Städte, 5 auf Truppen
    // Deal damage to enemy units in range
    const targets = getUnitsInRange(newUnits, targetQ, targetR, 1, attacker.owner);
    for (const t of targets) {
      const u = newUnits.find((uu) => uu.id === t.id);
      if (u) {
        const uIdx = newUnits.findIndex((uu) => uu.id === u.id);
        if (uIdx >= 0) {
          newUnits[uIdx] = { ...newUnits[uIdx], hp: Math.max(0, newUnits[uIdx].hp - 5) };
        }
        fx.push({ q: u.q, r: u.r, text: '-' + 5 + ' (Rammbock!)', tone: 'damage' });
        logMessages.push(UNIT_CONFIG[u.kind].name + ' erhält ' + 5 + ' Schaden durch Rammbock!');
      }
    }
  }

  return { units: newUnits, logMessages, fx, attackerDies: false, targetDies: false };
}

function getUnitsInRange(
  units: Unit[],
  q: number,
  r: number,
  range: number,
  excludeOwner: FactionId | null
): Unit[] {
  const result: Unit[] = [];
  for (const u of units) {
    if (u.hp <= 0) continue;
    if (u.owner === excludeOwner) continue;
    const dist = hexDistance({ q: u.q, r: u.r }, { q, r });
    if (dist >= 1 && dist <= range) {
      result.push(u);
    }
  }
  return result;
}

export function applyPotionEffect(
  units: Unit[],
  potionType: 'gift' | 'verlangsamen' | 'heilung',
  targetQ: number,
  targetR: number,
  attackerOwner: FactionId | null
): { units: Unit[]; logMessages: string[]; fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[] } {
  const logMessages: string[] = [];
  const fx: { q: number; r: number; text: string; tone: FloatingFX['tone'] }[] = [];
  const newUnits = [...units];

  // Feinde im Umkreis (inklusive des Ziels selbst), nach Abstand zum Ziel sortiert
  const enemiesNear = (radius: number) =>
    newUnits
      .filter(
        (u) =>
          u.hp > 0 &&
          u.owner !== attackerOwner &&
          hexDistance({ q: u.q, r: u.r }, { q: targetQ, r: targetR }) <= radius
      )
      .sort(
        (a, b) =>
          hexDistance({ q: a.q, r: a.r }, { q: targetQ, r: targetR }) -
          hexDistance({ q: b.q, r: b.r }, { q: targetQ, r: targetR })
      );
  const setEffect = (unitId: string, effect: Unit['statusEffects'][number]) => {
    const idx = newUnits.findIndex((uu) => uu.id === unitId);
    if (idx < 0) return;
    const others = newUnits[idx].statusEffects.filter((s) => s.type !== effect.type);
    newUnits[idx] = { ...newUnits[idx], statusEffects: [...others, effect] };
  };

  if (potionType === 'gift') {
    const targets = enemiesNear(2);
    for (const u of targets) {
      setEffect(u.id, { type: 'poisoned', roundsLeft: 3, damagePerTurn: 2 });
      fx.push({ q: u.q, r: u.r, text: 'Gift!', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' ist vergiftet!');
    }
    if (targets.length === 0) logMessages.push('Kein Feind im Bereich!');
  } else if (potionType === 'verlangsamen') {
    const u = enemiesNear(2)[0];
    if (u) {
      setEffect(u.id, { type: 'slowed', roundsLeft: 2 });
      fx.push({ q: u.q, r: u.r, text: 'Langsam!', tone: 'damage' });
      logMessages.push(UNIT_CONFIG[u.kind].name + ' ist verlangsamt!');
    } else {
      logMessages.push('Kein Feind im Bereich!');
    }
  } else if (potionType === 'heilung') {
    const ownUnits = newUnits.filter((u) => u.owner === attackerOwner && u.hp > 0 && u.hp < u.maxHp);
    if (ownUnits.length > 0) {
      ownUnits.sort((a, b) =>
        hexDistance({ q: a.q, r: a.r }, { q: targetQ, r: targetR }) -
        hexDistance({ q: b.q, r: b.r }, { q: targetQ, r: targetR })
      );
      const healTarget = ownUnits[0];
      const uIdx = newUnits.findIndex((uu) => uu.id === healTarget.id);
      if (uIdx >= 0) {
        newUnits[uIdx] = { ...newUnits[uIdx], hp: newUnits[uIdx].maxHp };
      }
      fx.push({ q: healTarget.q, r: healTarget.r, text: 'Heilung!', tone: 'heal' });
      logMessages.push(UNIT_CONFIG[healTarget.kind].name + ' wurde geheilt!');
    } else {
      logMessages.push('Keine verletzte eigene Einheit im Bereich!');
    }
  }

  return { units: newUnits, logMessages, fx };
}
