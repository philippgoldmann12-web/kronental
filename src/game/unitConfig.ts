import {
  AIDifficulty,
  CityKind,
  ControllerType,
  FactionId,
  FactionState,
  TerrainKind,
  UnitKind,
} from '../types/game';

export interface TerrainConfig {
  id: TerrainKind;
  name: string;
  moveCost: number; // Infinity = impassable
  defenseBonus: number;
  passable: boolean;
  description: string;
  topColor: string;
  sideColor: string;
  borderColor: string;
}

export const TERRAIN_CONFIG: Record<TerrainKind, TerrainConfig> = {
  ebene: {
    id: 'ebene',
    name: 'Ebene',
    moveCost: 1,
    defenseBonus: 0,
    passable: true,
    description: 'Offenes Gelände · 1 Bewegung',
    topColor: '#A9BE72',
    sideColor: '#7D9249',
    borderColor: '#697D3B',
  },
  wald: {
    id: 'wald',
    name: 'Wald',
    moveCost: 1,
    defenseBonus: 1,
    passable: true,
    description: 'Deckung (+1 Verteidigung) · 1 Bewegung',
    topColor: '#5B9263',
    sideColor: '#3B6A43',
    borderColor: '#2E5635',
  },
  huegel: {
    id: 'huegel',
    name: 'Hügel',
    moveCost: 2,
    defenseBonus: 2,
    passable: true,
    description: 'Erhöhte Stellung (+2 Verteidigung) · 2 Bewegung',
    topColor: '#C5A975',
    sideColor: '#967B4B',
    borderColor: '#7D653B',
  },
  gebirge: {
    id: 'gebirge',
    name: 'Gebirge',
    moveCost: 99,
    defenseBonus: 0,
    passable: false,
    description: 'Unpassierbare Gipfel — blockiert Marschwege',
    topColor: '#7B8793',
    sideColor: '#505B66',
    borderColor: '#414B54',
  },
  wasser: {
    id: 'wasser',
    name: 'See / Fluss',
    moveCost: 99,
    defenseBonus: 0,
    passable: false,
    description: 'Unpassierbares Gewässer — bildet Engpässe',
    topColor: '#4F9BB8',
    sideColor: '#316F88',
    borderColor: '#265A70',
  },
};

export interface CityConfig {
  id: CityKind;
  name: string;
  shortBonus: string;
  description: string;
  goldIncome: number;
  defenseBonus: number;
  atkBonus: number;
  defBonus: number;
  startXpBonus: number;
  combatXpBonus: number;
  badgeColor: string;
}

export const CITY_CONFIG: Record<CityKind, CityConfig> = {
  hauptstadt: {
    id: 'hauptstadt',
    name: 'Hauptstadt',
    shortBonus: '+4 Gold/Runde',
    description: 'Zentrum deines Reiches. Liefert +4 Gold pro Runde & +2 Stadt-Verteidigung.',
    goldIncome: 4,
    defenseBonus: 2,
    atkBonus: 0,
    defBonus: 0,
    startXpBonus: 0,
    combatXpBonus: 0,
    badgeColor: '#D99B26',
  },
  handel: {
    id: 'handel',
    name: 'Handelsstadt',
    shortBonus: '+4 Gold/Runde',
    description: 'Reiche Marktstadt. Liefert +4 Gold pro Runde für mehr Truppen!',
    goldIncome: 4,
    defenseBonus: 2,
    atkBonus: 0,
    defBonus: 0,
    startXpBonus: 0,
    combatXpBonus: 0,
    badgeColor: '#C88E1A',
  },
  schmiede: {
    id: 'schmiede',
    name: 'Schmiedestadt',
    shortBonus: '+1 Angriff (alle) · +2 Gold',
    description: 'Schmiedet Stahlwaffen: +1 Angriff für ALLE deine Soldaten & +2 Gold/Runde.',
    goldIncome: 2,
    defenseBonus: 2,
    atkBonus: 1,
    defBonus: 0,
    startXpBonus: 0,
    combatXpBonus: 0,
    badgeColor: '#C4452B',
  },
  festung: {
    id: 'festung',
    name: 'Festungsstadt',
    shortBonus: '+1 Verteidigung (alle) · +2 Gold',
    description: 'Stark befestigt: +1 Verteidigung für ALLE deine Soldaten & +2 Gold/Runde.',
    goldIncome: 2,
    defenseBonus: 3,
    atkBonus: 0,
    defBonus: 1,
    startXpBonus: 0,
    combatXpBonus: 0,
    badgeColor: '#486787',
  },
  kaserne: {
    id: 'kaserne',
    name: 'Kriegsakademie',
    shortBonus: '+2 Start-EP & +1 Kampf-EP · +2 Gold',
    description: 'Drillt Elite-Truppen: Rekruten starten mit +2 EP & +1 Extra-EP pro Kampf!',
    goldIncome: 2,
    defenseBonus: 2,
    atkBonus: 0,
    defBonus: 0,
    startXpBonus: 2,
    combatXpBonus: 1,
    badgeColor: '#6E4C9A',
  },
};

export interface UnitClassConfig {
  id: UnitKind;
  name: string;
  role: string;
  cost: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  move: number;
  range: number;
  description: string;
  /** Kurzer Geschichtstext (wird in den Spielregeln angezeigt). */
  history?: string;
}

export const UNIT_CONFIG: Record<UnitKind, UnitClassConfig> = {
  krieger: {
    id: 'krieger',
    name: 'Krieger',
    role: 'Nahkampf-Infanterie',
    cost: 4,
    baseHp: 10,
    baseAtk: 4,
    baseDef: 2,
    move: 2,
    range: 1,
    description: 'Robuster Frontsoldat. Ideal zum Halten und Erobern von Städten.',
  },
  schuetze: {
    id: 'schuetze',
    name: 'Bogenschütze',
    role: 'Fernkampf (Reichweite 2)',
    cost: 5,
    baseHp: 8,
    baseAtk: 4,
    baseDef: 1,
    move: 2,
    range: 2,
    description: 'Greift aus 2 Feldern Distanz an — ohne Nahkampf-Gegenschlag!',
  },
  ritter: {
    id: 'ritter',
    name: 'Ritter',
    role: 'Schnelle Kavallerie',
    cost: 7,
    baseHp: 12,
    baseAtk: 6,
    baseDef: 2,
    move: 3,
    range: 1,
    description: 'Hohe Geschwindigkeit (3 Felder) & gewaltiger Ansturm.',
  },
  musketier: {
    id: 'musketier',
    name: 'Musketier',
    role: 'Fernkampf (Reichweite 3)',
    cost: 10,
    baseHp: 8,
    baseAtk: 6,
    baseDef: 1,
    move: 2,
    range: 3,
    description: 'Schießt aus 3 Feldern Entfernung — höchste Reichweite, aber schwache Verteidigung.',
  },
  reiter: {
    id: 'reiter',
    name: 'Reiter',
    role: 'Leichte Kavallerie',
    cost: 6,
    baseHp: 10,
    baseAtk: 5,
    baseDef: 1,
    move: 4,
    range: 1,
    description: 'Schnellste Einheit im Spiel (4 Felder Bewegung) — perfekt für Flankenangriffe.',
  },
  plaquedoctor: {
    id: 'plaquedoctor',
    name: 'Plaque Doctor',
    role: 'Spezialist (Gift · Verlangsamen · Heilung)',
    cost: 9,
    baseHp: 9,
    baseAtk: 3,
    baseDef: 1,
    move: 2,
    range: 2,
    description: 'Alle 3 Angriffe: Spezialphiole wählen — Gift (AoE DoT), Verlangsamen oder Heilung.',
  },
  schwereKavallerie: {
    id: 'schwereKavallerie',
    name: 'Schwere Kavallerie',
    role: 'Panzerhafte Kavallerie',
    cost: 20,
    baseHp: 16,
    baseAtk: 6,
    baseDef: 4,
    move: 1,
    range: 1,
    description: 'Sehr gepanzerte Kavallerie mit viel LP und Verteidigung. Teuer und langsam.',
  },
  katapult: {
    id: 'katapult',
    name: 'Katapult',
    role: 'Belagerungswaffe',
    cost: 50,
    baseHp: 16,
    baseAtk: 6,
    baseDef: 1,
    move: 1,
    range: 999,
    description: 'Schwere Belagerungswaffe. Reichweite über das ganze Tal. Ziel takes vollen Schaden, benachbarte Felder halben Schaden.',
  },
  rammbock: {
    id: 'rammbock',
    name: 'Rammbock',
    role: 'Belagerungswaffe',
    cost: 50,
    baseHp: 16,
    baseAtk: 10,
    baseDef: 1,
    move: 1,
    range: 1,
    description: 'Ramme: Zerstörerisch gegen Städte (20 Schaden), schwach gegen Truppen (5 Schaden).',
  },
  sansculotte: {
    id: 'sansculotte',
    name: 'Sansculotte',
    role: 'Volksmiliz',
    cost: 3,
    baseHp: 8,
    baseAtk: 3,
    baseDef: 1,
    move: 2,
    range: 1,
    description: 'Billigste Truppe. Verteidigt eigene Städte entschlossen: +2 Verteidigung in eigenen Städten.',
    history:
      '„Sans-culottes“ („ohne Kniebundhosen“) nannte man die einfachen Handwerker und Arbeiter von Paris. 1793 rief die Republik mit der „Levée en masse“ alle jungen Männer zu den Waffen.',
  },
  grenadier: {
    id: 'grenadier',
    name: 'Grenadier',
    role: 'Elite-Infanterie',
    cost: 9,
    baseHp: 13,
    baseAtk: 5,
    baseDef: 3,
    move: 2,
    range: 1,
    description: 'Zähe Sturmtruppe mit Bärenfellmütze. Macht +3 Schaden gegen Städte.',
    history:
      'Grenadiere waren die größten und erfahrensten Soldaten eines Regiments. Früher warfen sie Handgranaten, zur Zeit der Revolution führten sie die Sturmangriffe an.',
  },
  tirailleur: {
    id: 'tirailleur',
    name: 'Tirailleur',
    role: 'Plänkler (Reichweite 2)',
    cost: 6,
    baseHp: 8,
    baseAtk: 4,
    baseDef: 1,
    move: 3,
    range: 2,
    description: 'Schneller Schütze, der Deckung nutzt: +2 Verteidigung im Wald.',
    history:
      'Die Revolutionsarmee schickte Tirailleure („Plänkler“) in lockerer Ordnung vor ihre Linien. Sie schossen aus der Deckung von Bäumen und Hecken – eine neue Taktik gegen die starren Reihen der Monarchien.',
  },
  kanone: {
    id: 'kanone',
    name: 'Feldkanone',
    role: 'Artillerie (Reichweite 3)',
    cost: 13,
    baseHp: 10,
    baseAtk: 7,
    baseDef: 0,
    move: 1,
    range: 3,
    description: 'Starker Beschuss aus 3 Feldern, aber langsam. Wehrt sich nicht: kein Gegenschlag, wenn sie angegriffen wird.',
    history:
      'In der Kanonade von Valmy (20. September 1792) hielt die französische Artillerie die preußische Armee auf – der erste große Sieg der Revolution. Auch Napoleon begann als Artillerieoffizier.',
  },
};

export const UNIT_ORDER: UnitKind[] = [
  'sansculotte', 'krieger', 'schuetze', 'tirailleur', 'ritter', 'reiter', 'musketier', 'grenadier',
  'plaquedoctor', 'kanone', 'schwereKavallerie', 'katapult', 'rammbock',
];

export interface LevelTier {
  level: number;
  title: string;
  xpRequired: number; // Cumulative XP needed to reach this level
  bonusMaxHp: number; // Cumulative bonus vs Level 1
  bonusAtk: number;
  bonusDef: number;
  healOnReach: number;
}

export const LEVEL_TIERS: LevelTier[] = [
  {
    level: 1,
    title: 'Rekrut',
    xpRequired: 0,
    bonusMaxHp: 0,
    bonusAtk: 0,
    bonusDef: 0,
    healOnReach: 0,
  },
  {
    level: 2,
    title: 'Soldat',
    xpRequired: 3,
    bonusMaxHp: 2,
    bonusAtk: 1,
    bonusDef: 0,
    healOnReach: 3,
  },
  {
    level: 3,
    title: 'Veteran',
    xpRequired: 7,
    bonusMaxHp: 4,
    bonusAtk: 2,
    bonusDef: 1,
    healOnReach: 4,
  },
  {
    level: 4,
    title: 'Kriegsheld',
    xpRequired: 12,
    bonusMaxHp: 7,
    bonusAtk: 4,
    bonusDef: 2,
    healOnReach: 10,
  },
  {
    level: 5,
    title: 'Elite-Krieger',
    xpRequired: 18,
    bonusMaxHp: 11,
    bonusAtk: 6,
    bonusDef: 3,
    healOnReach: 12,
  },
  {
    level: 6,
    title: 'Hauptmann',
    xpRequired: 25,
    bonusMaxHp: 16,
    bonusAtk: 8,
    bonusDef: 4,
    healOnReach: 15,
  },
  {
    level: 7,
    title: 'Oberst',
    xpRequired: 33,
    bonusMaxHp: 22,
    bonusAtk: 10,
    bonusDef: 5,
    healOnReach: 18,
  },
  {
    level: 8,
    title: 'General',
    xpRequired: 42,
    bonusMaxHp: 29,
    bonusAtk: 12,
    bonusDef: 6,
    healOnReach: 22,
  },
  {
    level: 9,
    title: 'Feldmarschall',
    xpRequired: 52,
    bonusMaxHp: 37,
    bonusAtk: 15,
    bonusDef: 7,
    healOnReach: 26,
  },
  {
    level: 10,
    title: 'Legende',
    xpRequired: 63,
    bonusMaxHp: 46,
    bonusAtk: 18,
    bonusDef: 9,
    healOnReach: 30,
  },
];

export function getLevelTier(level: number): LevelTier {
  return LEVEL_TIERS[Math.max(0, Math.min(LEVEL_TIERS.length - 1, level - 1))];
}

export function getNextLevelTier(level: number): LevelTier | null {
  if (level >= LEVEL_TIERS.length) return null;
  return LEVEL_TIERS[level];
}

export const FACTION_TEMPLATES: Record<
  FactionId,
  Omit<FactionState, 'controller' | 'gold' | 'eliminated'>
> = {
  0: {
    id: 0,
    name: 'Königreich Nordwacht',
    shortName: 'Blau',
    color: '#255CA8',
    darkColor: '#193D73',
    lightBg: '#EBF2FC',
    borderColor: '#98B8E6',
    textColor: '#1B417A',
  },
  1: {
    id: 1,
    name: 'Eisenmark',
    shortName: 'Rot',
    color: '#B83928',
    darkColor: '#7F2316',
    lightBg: '#FDEEEB',
    borderColor: '#E8A89E',
    textColor: '#8B2618',
  },
  2: {
    id: 2,
    name: 'Waldland-Bund',
    shortName: 'Grün',
    color: '#297848',
    darkColor: '#1B5230',
    lightBg: '#EBF7F0',
    borderColor: '#99D2B0',
    textColor: '#1C5733',
  },
  3: {
    id: 3,
    name: 'Sonnenkrone',
    shortName: 'Gold',
    color: '#C78814',
    darkColor: '#8A5C08',
    lightBg: '#FDF6E3',
    borderColor: '#E6C67C',
    textColor: '#7D5308',
  },
};

export function createFactionState(
  id: FactionId,
  controller: ControllerType,
  startingGold = 6,
  aiDifficulty?: AIDifficulty
): FactionState {
  const tpl = FACTION_TEMPLATES[id];
  return {
    ...tpl,
    controller,
    aiDifficulty,
    gold: startingGold,
    eliminated: false,
  };
}
