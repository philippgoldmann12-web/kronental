import { AIDifficulty, FactionId, FactionState, MapTile, Unit, UnitKind } from '../types/game';
import { hexDistance, hexKey, parseHexKey } from './hexMath';
import {
  calculateCombatPreview,
  getAttackableTargetIds,
  getReachableHexes,
  getTileDefenseBonus,
} from './combatEngine';
import { UNIT_CONFIG } from './unitConfig';

export type AIAction =
  | { type: 'recruit'; cityKey: string; kind: UnitKind }
  | { type: 'move'; unitId: string; toQ: number; toR: number }
  | { type: 'attack'; attackerId: string; defenderId: string }
  | { type: 'end_turn' };

function getDifficultyModifiers(difficulty: AIDifficulty | undefined) {
  switch (difficulty) {
    case 'leicht':
      return {
        attackThreshold: 3,      // Higher threshold = only attacks when very favorable
        recruitThreshold: 0.8,   // Recruits less often
        randomness: 0.8,         // More random movement
        recruitPreference: 'krieger', // Prefers cheap units
      };
    case 'schwer':
      return {
        attackThreshold: -5,     // Lower threshold = attacks more often
        recruitThreshold: 1.2,   // Recruits more aggressively
        randomness: 0.1,         // Less random, more optimal
        recruitPreference: 'ritter', // Prefers strong units
      };
    case 'normal':
    default:
      return {
        attackThreshold: -1,
        recruitThreshold: 1.0,
        randomness: 0.4,
        recruitPreference: 'balanced',
      };
  }
}

export function chooseNextAIAction(
  faction: FactionState,
  tiles: Map<string, MapTile>,
  units: Unit[]
): AIAction {
  const diffMods = getDifficultyModifiers(faction.aiDifficulty);
  const factionId: FactionId = faction.id;
  const aliveUnits = units.filter((u) => u.hp > 0);
  const myUnits = aliveUnits.filter((u) => u.owner === factionId);
  const enemies = aliveUnits.filter((u) => u.owner !== factionId);
  const occupiedKeys = new Set(aliveUnits.map((u) => hexKey(u.q, u.r)));

  // 1. Check if any unit can attack right now with a strong tactical trade
  for (const unit of myUnits) {
    if (unit.hasAttacked) continue;
    const targets = Array.from(getAttackableTargetIds(unit, aliveUnits));
    if (targets.length === 0) continue;

    let bestTargetId: string | null = null;
    let bestScore = -999;

    for (const targetId of targets) {
      const target = aliveUnits.find((u) => u.id === targetId);
      if (!target) continue;
      const preview = calculateCombatPreview(unit, target, tiles);
      const targetTile = tiles.get(hexKey(target.q, target.r));

      let score = preview.damageToDefender * 3 - preview.damageToAttacker * 2.2;
      if (preview.defenderDies) score += 16;
      if (preview.attackerWillLevelUp) score += 9;
      if (preview.attackerDies) score -= 18;
      if (!preview.canCounter) score += 5;
      if (targetTile?.city) score += 6; // High priority to clear enemy city defenders
      if (target.owner === null) score += 2; // Clearing central neutral militia

      if (score > bestScore) {
        bestScore = score;
        bestTargetId = targetId;
      }
    }

    // Attack if it's a reasonable engagement (or if unit already moved and might as well strike)
    if (
      bestTargetId &&
      (bestScore >= diffMods.attackThreshold || unit.hasMoved)
    ) {
      return { type: 'attack', attackerId: unit.id, defenderId: bestTargetId };
    }
  }

  // 2. Move any unit that hasn't moved yet
  const unownedCities: MapTile[] = [];
  for (const tile of tiles.values()) {
    if (tile.city && tile.city.owner !== factionId) {
      unownedCities.push(tile);
    }
  }

  for (const unit of myUnits) {
    if (unit.hasMoved || unit.hasAttacked) continue;
    const reachable = Array.from(getReachableHexes(unit, tiles, aliveUnits));
    if (reachable.length === 0) continue;

    let bestHex: { q: number; r: number } | null = null;
    let bestMoveScore = -999;

    for (const key of reachable) {
      const { q, r } = parseHexKey(key);
      const tile = tiles.get(key);
      if (!tile) continue;

      let score = 0;

      // Top priority: immediately conquer an unguarded neutral or enemy city!
      if (tile.city && tile.city.owner !== factionId) {
        score += tile.city.owner === null ? 55 : 70;
        if (tile.city.kind === 'hauptstadt') score += 20;
      }

      // Check if moving here puts enemies into attack range
      const simulatedUnit: Unit = { ...unit, q, r, hasMoved: true };
      const simTargets = Array.from(getAttackableTargetIds(simulatedUnit, aliveUnits));
      if (simTargets.length > 0) {
        let bestAttackHere = -999;
        for (const tid of simTargets) {
          const t = aliveUnits.find((u) => u.id === tid);
          if (!t) continue;
          const prev = calculateCombatPreview(simulatedUnit, t, tiles);
          let atkScore = prev.damageToDefender * 2.5 - prev.damageToAttacker * 2;
          if (prev.defenderDies) atkScore += 14;
          if (prev.attackerWillLevelUp) atkScore += 6;
          if (prev.attackerDies) atkScore -= 16;
          if (!prev.canCounter) atkScore += 5;
          if (atkScore > bestAttackHere) bestAttackHere = atkScore;
        }
        score += Math.max(0, bestAttackHere);
      }

      // Approach nearest unowned city
      if (unownedCities.length > 0) {
        const nearestCityDist = Math.min(
          ...unownedCities.map((c) => hexDistance({ q, r }, { q: c.q, r: c.r }))
        );
        const curCityDist = Math.min(
          ...unownedCities.map((c) => hexDistance({ q: unit.q, r: unit.r }, { q: c.q, r: c.r }))
        );
        score += (curCityDist - nearestCityDist) * 7.5;
      }

      // Approach nearest enemy
      if (enemies.length > 0) {
        const nearestEnemyDist = Math.min(
          ...enemies.map((e) => hexDistance({ q, r }, { q: e.q, r: e.r }))
        );
        const curEnemyDist = Math.min(
          ...enemies.map((e) => hexDistance({ q: unit.q, r: unit.r }, { q: e.q, r: e.r }))
        );
        // Archers prefer distance 2 from enemies rather than standing right adjacent
        if (unit.kind === 'schuetze') {
          if (nearestEnemyDist === 2) score += 6;
          else if (nearestEnemyDist === 1) score -= 4;
          else score += (curEnemyDist - nearestEnemyDist) * 4;
        } else {
          score += (curEnemyDist - nearestEnemyDist) * 4.5;
        }
      }

      // Terrain defense bonus
      score += getTileDefenseBonus(tile) * 2.2;

      // Slight tie-break variety
      score += Math.random() * 0.4;

      if (score > bestMoveScore) {
        bestMoveScore = score;
        bestHex = { q, r };
      }
    }

    if (bestHex && bestMoveScore > diffMods.randomness * 3 + 0.5) {
      return {
        type: 'move',
        unitId: unit.id,
        toQ: bestHex.q,
        toR: bestHex.r,
      };
    }
  }

  // 3. Recruit new soldiers at open owned cities if affordable
  const maxUnits = faction.aiDifficulty === 'schwer' ? 12 : faction.aiDifficulty === 'leicht' ? 6 : 9;
  if (faction.gold >= UNIT_CONFIG.krieger.cost && myUnits.length < maxUnits) {
    const openOwnedCities: MapTile[] = [];
    for (const tile of tiles.values()) {
      if (tile.city && tile.city.owner === factionId && !occupiedKeys.has(hexKey(tile.q, tile.r))) {
        openOwnedCities.push(tile);
      }
    }

    if (openOwnedCities.length > 0) {
      // Pick the city closest to enemies or neutral cities (frontline reinforcement!)
      openOwnedCities.sort((a, b) => {
        const distA =
          enemies.length > 0
            ? Math.min(...enemies.map((e) => hexDistance({ q: a.q, r: a.r }, { q: e.q, r: e.r })))
            : 0;
        const distB =
          enemies.length > 0
            ? Math.min(...enemies.map((e) => hexDistance({ q: b.q, r: b.r }, { q: e.q, r: e.r })))
            : 0;
        return distA - distB;
      });

      const chosenCity = openOwnedCities[0];
      const archerCount = myUnits.filter((u) => u.kind === 'schuetze').length;
      const knightCount = myUnits.filter((u) => u.kind === 'ritter').length;

      let chosenKind: UnitKind = 'krieger';
      const pref = diffMods.recruitPreference;

      if (pref === 'ritter' && faction.gold >= UNIT_CONFIG.ritter.cost && myUnits.length >= 2) {
        chosenKind = 'ritter';
      } else if (pref === 'krieger' && faction.gold >= UNIT_CONFIG.krieger.cost) {
        chosenKind = 'krieger';
      } else if (
        faction.gold >= UNIT_CONFIG.schuetze.cost &&
        archerCount < Math.ceil(myUnits.length / 2)
      ) {
        chosenKind = 'schuetze';
      } else if (faction.gold >= UNIT_CONFIG.ritter.cost && knightCount < 2) {
        chosenKind = 'ritter';
      } else if (faction.gold >= UNIT_CONFIG.musketier.cost) {
        chosenKind = 'musketier';
      } else if (faction.gold >= UNIT_CONFIG.reiter.cost) {
        chosenKind = 'reiter';
      } else if (faction.gold >= UNIT_CONFIG.schwereKavallerie.cost) {
        chosenKind = 'schwereKavallerie';
      } else if (faction.gold >= UNIT_CONFIG.krieger.cost) {
        chosenKind = 'krieger';
      }

      return {
        type: 'recruit',
        cityKey: hexKey(chosenCity.q, chosenCity.r),
        kind: chosenKind,
      };
    }
  }

  return { type: 'end_turn' };
}
