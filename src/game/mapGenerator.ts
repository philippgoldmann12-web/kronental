import {
  CityKind,
  FactionId,
  HexCoord,
  HistoryQuestion,
  MapTile,
  PlayerSlotConfig,
  TerrainKind,
  Unit,
} from '../types/game';
import {
  generateHexGrid,
  getNeighbors,
  hexDistance,
  hexKey,
} from './hexMath';
import { UNIT_CONFIG } from './unitConfig';

export const BATTLE_MAP_RADIUS = 4;

/** Fast deterministic PRNG (Mulberry32) so seeds can be previewed & re-rolled cleanly */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CAPITAL_NAMES: Record<FactionId, string> = {
  0: 'Paris',
  1: 'Wien',
  2: 'Berlin',
  3: 'London',
};

const NEUTRAL_CITY_NAMES: string[] = [
  'Valmy',
  'Mainz',
  'Koblenz',
  'Straßburg',
  'Brüssel',
  'Lyon',
];

export const HISTORY_QUESTIONS: HistoryQuestion[] = [
  {
    id: 'valmy-1792',
    cityName: 'Valmy',
    question:
      'Schlacht von Valmy (20. Sept. 1792): Die französische Revolutionsarmee stoppt ein einmarschierendes preußisch-österreichisches Heer vor Paris. War das eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung der jungen Revolution gegen fremde Intervention',
      'Erster Eroberungsschritt zur Ausweitung Frankreichs',
      'Beides zugleich',
    ],
    correctIndex: 0,
    category: 'verteidigung',
    explanation:
      'Valmy war ein defensiver Sieg: Frankreich wehrte die invasionäre Koalition ab und verhinderte die Restauration von König Ludwig XVI. Die „Kanonade von Valmy“ rettete die Republik vor dem Zusammenbruch.',
    year: 1792,
    era: '1792–1793 · Verteidigung und Selbstbehauptung',
  },
  {
    id: 'mainz-1793',
    cityName: 'Mainz',
    question:
      'Mainz 1793: Französische Truppen proklamieren dort die „Mainzer Republik“. Die revolutionäre Idee wird in ein besetztes deutsches Gebiet getragen. Ist das eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung der Revolution vor Konterrevolution im Innern',
      'Eroberung / Export der Revolution in fremdes Gebiet',
      'Beides zugleich',
    ],
    correctIndex: 1,
    category: 'eroberung',
    explanation:
      'Die Mainzer Republik war ein Export der Revolution in besetztes Gebiet. Frankreich verstand sich als Missionar der Ideale (Freiheit, Gleichheit, Brüderlichkeit) – aber die Besetzung diente auch der eigenen Sicherung.',
    year: 1793,
    era: '1793/94 · Ideologischer Export und Expansion',
  },
  {
    id: 'koblenz-1792',
    cityName: 'Koblenz',
    question:
      'Koblenz: Dort haben französische Adlige (Emigranten) ihren Hof und fordern fremde Mächte zur Intervention gegen Frankreich auf. Frankreich droht mit Krieg. Ist das eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung: Präventiver Schlag gegen die Emigranten und ihre Verbündeten',
      'Eroberung: Frankreich drillt sich in fremdes Gebiet vor',
      'Beides zugleich',
    ],
    correctIndex: 0,
    category: 'verteidigung',
    explanation:
      'Die Emigranten in Koblenz forderten Österreich und Preußen zur militärischen Intervention auf. Aus Sicht der Revolution war der Krieg ein präventiver Schlag zur Selbstbehauptung.',
    year: 1792,
    era: '1792–1793 · Verteidigung und Selbstbehauptung',
  },
  {
    id: 'strassburg-1792',
    cityName: 'Straßburg',
    question:
      'Straßburg am Rhein: Die Revolutionäre fordern die „natürlichen Grenzen“ Frankreichs (Rhein, Alpen, Pyrenäen). Bedeutet die Forderung nach dem Rhein eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung: Schutz der Grenze vor äußeren Feinden',
      'Eroberung: Anspruch auf Gebiete jenseits der heutigen Grenze',
      'Beides zugleich',
    ],
    correctIndex: 2,
    category: 'debatte',
    explanation:
      'Dies ist eine offene historische Debatte: Der Rhein kann als natürliche Verteidigungsgrenze gelesen werden – oder als Eroberungsziel für Expansion.',
    year: 1792,
    era: '1793/94 · Ideologischer Export und Expansion',
  },
  {
    id: 'brüssel-1792',
    cityName: 'Brüssel',
    question:
      'Brüssel (heute Belgien) wurde 1792 von französischen Revolutionstruppen erobert. War dies eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung: Schutz der Revolution durch Vorpreschen',
      'Eroberung: Annexion fremden Territoriums',
      'Beides zugleich',
    ],
    correctIndex: 1,
    category: 'eroberung',
    explanation:
      'Die Besetzung Belgiens durch Frankreich 1792 gilt als klassischer Eroberungsschritt und Ausweitung des revolutionären Einflusses über die eigenen Grenzen hinaus.',
    year: 1792,
    era: '1793/94 · Ideologischer Export und Expansion',
  },
  {
    id: 'lyon-1793',
    cityName: 'Lyon',
    question:
      'Lyon 1793: Die Stadt erhebt sich gegen die radikale Regierung in Paris. Frankreich belagert und erobert Lyon zurück. Ist das eher Verteidigung oder Eroberung?',
    options: [
      'Verteidigung: Niederschlagung eines konterrevolutionären Aufstands',
      'Eroberung: Unterwerfung einer eigenen Stadt durch Zentralgewalt',
      'Beides zugleich',
    ],
    correctIndex: 2,
    category: 'debatte',
    explanation:
      'Hier verschwimmen die Grenzen: Verteidigung der Revolution gegen innen geht einher mit einer militärischen Unterwerfung einer eigenen Stadt.',
    year: 1793,
    era: '1793/94 · Verteidigung und Selbstbehauptung',
  },
  {
    id: 'rivoli-1797',
    cityName: 'Rivoli',
    question:
      'Schlacht von Rivoli (14. Jan. 1797): Napoleons Armee besiegt Österreich in Norditalien. War dieser Feldzug noch Verteidigung der Revolution oder schon reine Eroberung?',
    options: [
      'Verteidigung: Schutz der Schwesterrepubliken in Italien',
      'Eroberung: Napoleon schafft faktisch ein französisches Imperium',
      'Beides zugleich',
    ],
    correctIndex: 1,
    category: 'eroberung',
    explanation:
      'Unter Napoleon Bonaparte wandelten sich die Kriege zunehmend zu einer Expansions- und Hegemonialpolitik. Italien wurde besetzt, Schwesterrepubliken errichtet und Kunstwerke nach Paris geschafft.',
    year: 1797,
    era: 'Ab 1796 · Napoleon und der Übergang zum Imperium',
  },
  {
    id: 'aegypten-1798',
    cityName: 'Ägypten',
    question:
      'Ägyptenfeldzug 1798: Napoleon besetzt Kairo und will die britische Handelsroute nach Indien unterbrechen. Ist das noch Verteidigung der Revolution oder bereits kolonialer Eroberungskrieg?',
    options: [
      'Verteidigung: Schwächung Englands als Hauptfeind der Revolution',
      'Eroberung: Kolonialer Eroberungskrieg außerhalb Europas',
      'Beides zugleich',
    ],
    correctIndex: 1,
    category: 'eroberung',
    explanation:
      'Der Ägyptenfeldzug war kein Verteidigungskrieg mehr, sondern ein koloniales Unternehmen zur Schwächung Großbritanniens und zur eigenen Machtausweitung.',
    year: 1798,
    era: 'Ab 1796 · Napoleon und der Übergang zum Imperium',
  },
];

export const HISTORY_QUESTION_BY_CITY: Record<string, string> = {
  Valmy: 'valmy-1792',
  Mainz: 'mainz-1793',
  Koblenz: 'koblenz-1792',
  Straßburg: 'strassburg-1792',
  Brüssel: 'brüssel-1792',
  Lyon: 'lyon-1793',
};

function getCapitalCoords(playerCount: number, radius: number): HexCoord[] {
  const scale = radius / 4;
  const roundScale = (n: number) => Math.round(n * scale);
  if (playerCount === 2) {
    return [
      { q: roundScale(-3), r: 0 },
      { q: roundScale(3), r: 0 },
    ];
  }
  if (playerCount === 3) {
    return [
      { q: roundScale(-3), r: 0 },
      { q: roundScale(3), r: roundScale(-3) },
      { q: 0, r: roundScale(3) },
    ];
  }
  // 4 players — balanced symmetric corners
  return [
    { q: roundScale(-3), r: roundScale(-1) },
    { q: roundScale(2), r: roundScale(-4) },
    { q: roundScale(3), r: roundScale(1) },
    { q: roundScale(-2), r: roundScale(4) },
  ];
}

export interface GeneratedBattlefield {
  seed: number;
  radius: number;
  tiles: Map<string, MapTile>;
  units: Unit[];
}

let unitSeq = 1;
export function nextUnitId(prefix = 'u'): string {
  return `${prefix}-${unitSeq++}`;
}

export function generateRandomBattlefield(
  players: PlayerSlotConfig[],
  seed: number = Math.floor(Math.random() * 1_000_000),
  radius: number = BATTLE_MAP_RADIUS
): GeneratedBattlefield {
  const rng = createSeededRng(seed);
  const coords = generateHexGrid(radius);
  const tiles = new Map<string, MapTile>();

  // Step 1: Initialize all tiles as Ebene
  for (const c of coords) {
    tiles.set(hexKey(c.q, c.r), {
      q: c.q,
      r: c.r,
      terrain: 'ebene',
    });
  }

  // Step 2: Determine balanced capital positions
  const capitalCoords = getCapitalCoords(players.length, radius);
  const capitalKeys = new Set(capitalCoords.map((c) => hexKey(c.q, c.r)));

  // Step 3: Scatter organic terrain seeds (forests, hills, mountains, lakes)
  const shuffled = [...coords].sort(() => rng() - 0.5);

  const setIfFree = (q: number, r: number, terrain: TerrainKind) => {
    const key = hexKey(q, r);
    const tile = tiles.get(key);
    if (!tile || capitalKeys.has(key)) return;
    // Don't block immediate neighbors of capitals with impassable terrain
    if (terrain === 'gebirge' || terrain === 'wasser') {
      for (const cap of capitalCoords) {
        if (hexDistance({ q, r }, cap) <= 1) return;
      }
      // Keep exact center (0,0) passable for central landmark city
      if (q === 0 && r === 0) return;
    }
    tile.terrain = terrain;
  };

  // Place 2–3 small lake clusters (2–3 water hexes each)
  const lakeCount = 2 + Math.floor(rng() * 2);
  let placedLakes = 0;
  for (const c of shuffled) {
    if (placedLakes >= lakeCount) break;
    const distCenter = hexDistance(c, { q: 0, r: 0 });
    if (distCenter < 1 || distCenter > radius - 1) continue;
    if (capitalCoords.some((cap) => hexDistance(c, cap) <= 2)) continue;
    setIfFree(c.q, c.r, 'wasser');
    const neighbors = getNeighbors(c.q, c.r).sort(() => rng() - 0.5);
    if (neighbors[0]) setIfFree(neighbors[0].q, neighbors[0].r, 'wasser');
    if (rng() > 0.5 && neighbors[1]) setIfFree(neighbors[1].q, neighbors[1].r, 'wasser');
    placedLakes++;
  }

  // Place 3–4 mountain chokepoints (1–2 hexes each)
  const mountainSeeds = 3 + Math.floor(rng() * 2);
  let placedMountains = 0;
  for (const c of shuffled) {
    if (placedMountains >= mountainSeeds) break;
    const tile = tiles.get(hexKey(c.q, c.r));
    if (!tile || tile.terrain !== 'ebene') continue;
    if (capitalCoords.some((cap) => hexDistance(c, cap) <= 1)) continue;
    if (c.q === 0 && c.r === 0) continue;
    setIfFree(c.q, c.r, 'gebirge');
    if (rng() > 0.45) {
      const n = getNeighbors(c.q, c.r).find((nb) => {
        const nt = tiles.get(hexKey(nb.q, nb.r));
        return nt && nt.terrain === 'ebene';
      });
      if (n) setIfFree(n.q, n.r, 'gebirge');
    }
    placedMountains++;
  }

  // Place lush forest groves & tactical hills across the plains
  for (const c of coords) {
    const key = hexKey(c.q, c.r);
    const tile = tiles.get(key)!;
    if (tile.terrain !== 'ebene' || capitalKeys.has(key)) continue;

    const forestNeighbors = getNeighbors(c.q, c.r).filter(
      (n) => tiles.get(hexKey(n.q, n.r))?.terrain === 'wald'
    ).length;

    const roll = rng();
    if (roll < 0.25 + forestNeighbors * 0.08) {
      tile.terrain = 'wald';
    } else if (roll > 0.84) {
      tile.terrain = 'huegel';
    }
  }

  // Step 4: Ensure full land connectivity across all passable hexes & capitals
  const isPassable = (key: string) => {
    const t = tiles.get(key);
    return Boolean(t && t.terrain !== 'gebirge' && t.terrain !== 'wasser');
  };

  // Guarantee center and all capitals are ebene
  for (const cap of capitalCoords) {
    const t = tiles.get(hexKey(cap.q, cap.r));
    if (t) t.terrain = 'ebene';
  }
  const centerTile = tiles.get(hexKey(0, 0));
  if (centerTile) centerTile.terrain = 'ebene';

  // Carve guaranteed passable corridors if any capital or island is disconnected from center
  const getReachableFromCenter = (): Set<string> => {
    const visited = new Set<string>();
    const startKey = hexKey(0, 0);
    visited.add(startKey);
    const queue: HexCoord[] = [{ q: 0, r: 0 }];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const n of getNeighbors(curr.q, curr.r)) {
        const nk = hexKey(n.q, n.r);
        if (!visited.has(nk) && isPassable(nk)) {
          visited.add(nk);
          queue.push(n);
        }
      }
    }
    return visited;
  };

  let reachable = getReachableFromCenter();
  for (const cap of capitalCoords) {
    const capKey = hexKey(cap.q, cap.r);
    if (!reachable.has(capKey)) {
      // Carve a direct passable path toward center
      let cur = { ...cap };
      while (hexDistance(cur, { q: 0, r: 0 }) > 0) {
        const bestNext = getNeighbors(cur.q, cur.r)
          .filter((n) => tiles.has(hexKey(n.q, n.r)))
          .sort(
            (a, b) =>
              hexDistance(a, { q: 0, r: 0 }) - hexDistance(b, { q: 0, r: 0 })
          )[0];
        if (!bestNext) break;
        const nt = tiles.get(hexKey(bestNext.q, bestNext.r));
        if (nt && (nt.terrain === 'gebirge' || nt.terrain === 'wasser')) {
          nt.terrain = 'ebene';
        }
        cur = bestNext;
      }
      reachable = getReachableFromCenter();
    }
  }

  // Convert any isolated tiny pocket of land trapped inside mountains/water into hills/plains bridge or mountain
  for (const [key, tile] of tiles.entries()) {
    if (isPassable(key) && !reachable.has(key)) {
      tile.terrain = 'gebirge';
    }
  }

  // Step 5: Place Player Capitals
  const cityCoords: HexCoord[] = [];
  players.forEach((player, idx) => {
    const coord = capitalCoords[idx];
    const tile = tiles.get(hexKey(coord.q, coord.r))!;
    tile.terrain = 'ebene';
    tile.city = {
      id: `city-cap-${player.id}`,
      name: CAPITAL_NAMES[player.id],
      kind: 'hauptstadt',
      owner: player.id,
      hp: 60,
      maxHp: 60,
    };

    cityCoords.push(coord);
  });

  // Step 6: Place Central Neutral Prize City + 5–7 Specialized Neutral Cities
  const cityNamesPool = [...NEUTRAL_CITY_NAMES].sort(() => rng() - 0.5);
  let nameIdx = 0;

  // Central landmark city at (0,0) — always a prized Schmiede, Festung, or Kaserne
  const centerSpecialKinds: CityKind[] = ['schmiede', 'festung', 'kaserne'];
  const centerKind = centerSpecialKinds[Math.floor(rng() * centerSpecialKinds.length)];
  centerTile!.city = {
    id: 'city-center',
    name: 'Kronenstadt',
    kind: centerKind,
    owner: null,
    hp: 30,
    maxHp: 30,
  };
  cityCoords.push({ q: 0, r: 0 });

  // Desired neutral specialization mix so every bonus type appears on the map!
  const targetNeutralKinds: CityKind[] = [
    'handel',
    'schmiede',
    'festung',
    'kaserne',
    'handel',
    'schmiede',
    'festung',
  ];
  // Remove 1 matching centerKind so distribution stays rich and varied
  const idxDup = targetNeutralKinds.indexOf(centerKind);
  if (idxDup >= 0) targetNeutralKinds.splice(idxDup, 1);

  const desiredExtraCities = players.length === 2 ? 5 : players.length === 3 ? 6 : 6;
  const candidatePool = coords
    .filter((c) => {
      const k = hexKey(c.q, c.r);
      const t = tiles.get(k);
      return Boolean(t && reachable.has(k) && !t.city);
    })
    .sort(() => rng() - 0.5);

  // First try to give each player at least 1 nearby neutral town (dist 2–3) for early expansion
  const chosenNeutralCoords: HexCoord[] = [];
  for (const cap of capitalCoords) {
    const nearby = candidatePool.find((c) => {
      const dCap = hexDistance(c, cap);
      if (dCap < 2 || dCap > 3) return false;
      return cityCoords.every((cc) => hexDistance(c, cc) >= 2);
    });
    if (nearby && chosenNeutralCoords.length < desiredExtraCities) {
      chosenNeutralCoords.push(nearby);
      cityCoords.push(nearby);
    }
  }

  // Fill remaining neutral city slots spaced nicely across the battlefield
  for (const c of candidatePool) {
    if (chosenNeutralCoords.length >= desiredExtraCities) break;
    if (cityCoords.every((cc) => hexDistance(c, cc) >= 2)) {
      chosenNeutralCoords.push(c);
      cityCoords.push(c);
    }
  }

  chosenNeutralCoords.forEach((c, idx) => {
    const t = tiles.get(hexKey(c.q, c.r))!;
    t.terrain = 'ebene';
    const kind = targetNeutralKinds[idx % targetNeutralKinds.length];
    const cityName = cityNamesPool[nameIdx++ % cityNamesPool.length];
    t.city = {
      id: `city-n-${idx}`,
      name: cityName,
      kind,
      owner: null,
      historyQuestionId: HISTORY_QUESTION_BY_CITY[cityName] ?? undefined,
      hp: 10,
      maxHp: 10,
    };
  });

  // Step 7: Spawn Starting Armies for each player (1 Krieger + 1 Bogenschütze near Capital)
  // Plus 1 neutral city guard on the central Kronenstadt!
  const units: Unit[] = [];
  const occupied = new Set<string>();

  // Neutral militia guarding central Kronenstadt
  units.push({
    id: nextUnitId('miliz'),
    kind: 'krieger',
    owner: null,
    q: 0,
    r: 0,
    hp: 7, // Slightly lighter neutral garrison so players can break in
    maxHp: 8,
    level: 1,
    xp: 0,
    hasMoved: false,
    hasAttacked: false,
    statusEffects: [],
    specialAbilityCooldown: 0,
  });
  occupied.add(hexKey(0, 0));

  players.forEach((player, idx) => {
    const cap = capitalCoords[idx];
    // Find passable neighbors closest to center so starting soldiers face the battlefield
    const adjPassable = getNeighbors(cap.q, cap.r)
      .filter((n) => {
        const nk = hexKey(n.q, n.r);
        const nt = tiles.get(nk);
        return Boolean(nt && reachable.has(nk) && !nt.city && !occupied.has(nk));
      })
      .sort(
        (a, b) =>
          hexDistance(a, { q: 0, r: 0 }) - hexDistance(b, { q: 0, r: 0 })
      );

    // Ensure at least 2 adjacent passable hexes exist around capital
    if (adjPassable.length < 2) {
      for (const n of getNeighbors(cap.q, cap.r)) {
        const nk = hexKey(n.q, n.r);
        const nt = tiles.get(nk);
        if (nt && !nt.city && !occupied.has(nk) && !adjPassable.some((x) => x.q === n.q && x.r === n.r)) {
          nt.terrain = 'ebene';
          adjPassable.push(n);
        }
      }
    }

    const spawn1 = adjPassable[0] ?? cap;
    const spawn2 = adjPassable[1] ?? cap;

    const warriorCfg = UNIT_CONFIG.krieger;
    units.push({
      id: nextUnitId(`p${player.id}`),
      kind: 'krieger',
      owner: player.id,
      q: spawn1.q,
      r: spawn1.r,
      hp: warriorCfg.baseHp,
      maxHp: warriorCfg.baseHp,
      level: 1,
      xp: 0,
      hasMoved: false,
      hasAttacked: false,
      statusEffects: [],
      specialAbilityCooldown: 0,
    });
    occupied.add(hexKey(spawn1.q, spawn1.r));

    if (hexKey(spawn2.q, spawn2.r) !== hexKey(spawn1.q, spawn1.r)) {
      const archerCfg = UNIT_CONFIG.schuetze;
      units.push({
        id: nextUnitId(`p${player.id}`),
        kind: 'schuetze',
        owner: player.id,
        q: spawn2.q,
        r: spawn2.r,
        hp: archerCfg.baseHp,
        maxHp: archerCfg.baseHp,
        level: 1,
        xp: 0,
        hasMoved: false,
        hasAttacked: false,
        statusEffects: [],
        specialAbilityCooldown: 0,
      });
      occupied.add(hexKey(spawn2.q, spawn2.r));
    }
  });

  return {
    seed,
    radius,
    tiles,
    units,
  };
}
