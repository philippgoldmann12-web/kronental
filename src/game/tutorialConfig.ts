import { MapTile, TutorialStep, Unit } from '../types/game';
import { generateHexGrid, hexKey } from './hexMath';
import { UNIT_CONFIG } from './unitConfig';

export const TUTORIAL_MAP_RADIUS = 2;

export function createTutorialBattlefield(): {
  tiles: Map<string, MapTile>;
  units: Unit[];
} {
  const tiles = new Map<string, MapTile>();
  for (const c of generateHexGrid(TUTORIAL_MAP_RADIUS)) {
    tiles.set(hexKey(c.q, c.r), {
      q: c.q,
      r: c.r,
      terrain: 'ebene',
    });
  }

  // Hand-crafted scenic practice terrain
  tiles.get(hexKey(-1, 0))!.terrain = 'wald';
  tiles.get(hexKey(1, -1))!.terrain = 'wald';
  tiles.get(hexKey(-1, -1))!.terrain = 'huegel';
  tiles.get(hexKey(0, -1))!.terrain = 'gebirge';
  tiles.get(hexKey(1, 1))!.terrain = 'wasser';
  tiles.get(hexKey(0, 2))!.terrain = 'wasser';
  tiles.get(hexKey(-2, 2))!.terrain = 'wald';

  // Player 0 (Blau) Capital
  tiles.get(hexKey(-2, 1))!.city = {
    id: 'tut-cap-0',
    name: 'Nordwacht',
    kind: 'hauptstadt',
    owner: 0,
    hp: 60,
    maxHp: 60,
  };

  // Neutral Schmiedestadt in the center (niedrige LP für Tutorial)
  tiles.get(hexKey(0, 0))!.city = {
    id: 'tut-schmiede',
    name: 'Gluthammer',
    kind: 'schmiede',
    owner: null,
    hp: 4,
    maxHp: 4,
  };

  // Enemy (Rot) Capital
  tiles.get(hexKey(2, -1))!.city = {
    id: 'tut-cap-1',
    name: 'Eisenfeste',
    kind: 'hauptstadt',
    owner: 1,
    hp: 60,
    maxHp: 60,
  };

  const units: Unit[] = [
    {
      id: 'tut-krieger',
      kind: 'krieger',
      owner: 0,
      q: -1,
      r: 1,
      hp: UNIT_CONFIG.krieger.baseHp,
      maxHp: UNIT_CONFIG.krieger.baseHp,
      level: 1,
      xp: 0,
      hasMoved: false,
      hasAttacked: false,
      statusEffects: [],
      specialAbilityCooldown: 0,
    },
    {
      id: 'tut-enemy-1',
      kind: 'krieger',
      owner: 1,
      q: 1,
      r: 0,
      hp: 10,
      maxHp: 10,
      level: 1,
      xp: 0,
      hasMoved: false,
      hasAttacked: false,
      statusEffects: [],
      specialAbilityCooldown: 0,
    },
  ];

  return { tiles, units };
}

export function createTutorialScoutUnit(): Unit {
  return {
    id: 'tut-enemy-2',
    kind: 'krieger',
    owner: 1,
    q: 0,
    r: 1,
    hp: 6,
    maxHp: 10,
    level: 1,
    xp: 0,
    hasMoved: false,
    hasAttacked: false,
    statusEffects: [],
    specialAbilityCooldown: 0,
  };
}

/** Gegner für Schritt 7 (Geschichtsfrage): geschwächter Sansculotte im Wald neben Gluthammer. */
export function createTutorialQuizEnemy(): Unit {
  return {
    id: 'tut-enemy-3',
    kind: 'sansculotte',
    owner: 1,
    q: 1,
    r: -1,
    hp: 6,
    maxHp: UNIT_CONFIG.sansculotte.baseHp,
    level: 1,
    xp: 0,
    hasMoved: false,
    hasAttacked: false,
    statusEffects: [],
    specialAbilityCooldown: 0,
  };
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    badge: 'Schritt 1 von 9 · Bewegung & Gelände',
    title: 'Soldaten in Stellung bringen',
    instruction:
      'Klicke deinen blauen Krieger an und ziehe ihn auf das gold-markierte Waldfeld. Wälder geben +1 Verteidigung gegen Angriffe!',
    tip: 'Grüne Felder zeigen dir immer, wohin eine Einheit marschieren kann. Gebirge und Wasser blockieren Wege und bilden taktische Engpässe.',
    actionKind: 'move',
    highlightSourceHex: '-1,1',
    highlightTargetHex: '-1,0',
    spotlight: 'board',
    successToast: 'Stellung bezogen! Im Wald erhält dein Krieger +1 Verteidigung.',
  },
  {
    id: 1,
    badge: 'Schritt 2 von 9 · Städte erobern',
    title: 'Schmiedestadt einnehmen',
    instruction:
      'Marschiere jetzt mit deinem Krieger direkt in die neutrale Schmiedestadt „Gluthammer“ in der Mitte ein, um sie zu erobern!',
    tip: 'Jede eroberte Stadt liefert Gold pro Runde UND starke Reichs-Boni: Schmieden geben +1 Angriff für ALLE deine Truppen! Außerdem gibt es +2 EP.',
    actionKind: 'capture',
    highlightSourceHex: '-1,0',
    highlightTargetHex: '0,0',
    spotlight: 'board',
    successToast: 'Gluthammer erobert! +1 Angriff für alle Truppen & +2 EP!',
  },
  {
    id: 2,
    badge: 'Schritt 3 von 9 · Kampf & Aufleveln',
    title: 'Angreifen & Stufe 2 erreichen',
    instruction:
      'Greife den roten Krieger rechts an! Fahre mit der Maus über ihn, um die Kampf-Vorschau zu sehen, und klicke dann zum Angriff.',
    tip: 'Im Kampf sammeln Soldaten Erfahrung (EP). Mit 3 EP steigt dein Rekrut auf Stufe 2 (Soldat) auf — mit mehr LP, mehr Angriff und Heilung! Danach wählst du selbst einen Bonus: +2 Leben, +2 Angriff oder +2 Verteidigung.',
    actionKind: 'attack',
    highlightSourceHex: '0,0',
    highlightTargetHex: '1,0',
    spotlight: 'board',
    successToast: 'Stufenaufstieg! Dein Krieger ist jetzt ein Stufe-2-Soldat!',
  },
  {
    id: 3,
    badge: 'Schritt 4 von 9 · Veteranen-Bonus',
    title: 'Feind besiegen & Veteran werden',
    instruction:
      'Dein aufgestiegener Stufe-2-Krieger ist jetzt deutlich stärker! Klicke erneut auf den geschwächten roten Krieger, um ihn auszuschalten.',
    tip: 'Das Ausschalten eines Feindes gibt +4 EP — dein Soldat steigt direkt weiter auf Stufe 3 (Veteran) auf! Bis Stufe 4 (Kriegsheld) möglich.',
    actionKind: 'kill_levelup',
    highlightSourceHex: '0,0',
    highlightTargetHex: '1,0',
    spotlight: 'unit_stats',
    successToast: 'Feind besiegt! Dein Krieger wurde zum Stufe-3-Veteran!',
  },
  {
    id: 4,
    badge: 'Schritt 5 von 9 · Truppen ausheben',
    title: 'Bogenschützen rekrutieren',
    instruction:
      'Klicke links auf deine freie Hauptstadt „Nordwacht“ und rekrutiere unten in der Leiste einen Bogenschützen (5 Gold).',
    tip: 'Du kannst in jeder eigenen, unbesetzten Stadt neue Krieger, Bogenschützen oder schnelle Ritter ausheben, solange dein Gold reicht.',
    actionKind: 'recruit',
    highlightSourceHex: '-2,1',
    highlightTargetHex: '-2,1',
    requiredRecruitKind: 'schuetze',
    spotlight: 'recruit',
    successToast: 'Bogenschütze rekrutiert! Bereit für den Fernkampf!',
  },
  {
    id: 5,
    badge: 'Schritt 6 von 9 · Fernkampf',
    title: 'Ohne Gegenschlag angreifen',
    instruction:
      'Ein feindlicher Späher schleicht sich heran! Klicke deinen Bogenschützen an und beschieße den roten Krieger aus 2 Feldern Entfernung.',
    tip: 'Nahkämpfer können sich gegen Angriffe aus 2 Feldern Distanz nicht wehren — du erleidest 0 Gegenschlag-Schaden!',
    actionKind: 'ranged_attack',
    highlightSourceHex: '-2,1',
    highlightTargetHex: '0,1',
    spotlight: 'board',
    successToast: 'Volltreffer aus der Ferne! Kein Gegenschlag!',
  },
  {
    id: 6,
    badge: 'Schritt 7 von 9 · Geschichtswissen',
    title: 'Mit Wissen angreifen',
    instruction:
      'Ein roter Sansculotte versteckt sich im Wald neben Gluthammer! Wähle deinen Krieger, klicke den Feind an und entscheide dich dann für die Geschichtsfrage.',
    tip: 'Richtige Antwort: 1,5-facher Schaden und kein Gegenschlag. Falsche Antwort: Der Angriff geht daneben. Wissen über die Französische Revolution ist also eine echte Waffe!',
    actionKind: 'quiz_attack',
    highlightSourceHex: '0,0',
    highlightTargetHex: '1,-1',
    spotlight: 'board',
    successToast: 'Geschichtsfrage beantwortet!',
  },
  {
    id: 7,
    badge: 'Schritt 8 von 9 · Neue Runde',
    title: 'Zug beenden & Gold kassieren',
    instruction:
      'Alle deine Truppen haben gehandelt. Klicke auf den Knopf „Zug beenden“, um die nächste Runde zu starten.',
    tip: 'Zu Beginn jeder Runde bekommst du Gold aus allen eigenen Städten (Hauptstadt +4, Schmiede +2). Verwundete Truppen in oder neben eigenen Städten heilen +2 LP. Danach können alle Truppen wieder handeln.',
    actionKind: 'end_turn',
    spotlight: 'board',
    successToast: '',
  },
  {
    id: 8,
    badge: 'Schritt 9 von 9 · Belagerung',
    title: 'Feindliche Hauptstadt belagern',
    instruction:
      'Marschiere mit deinem Krieger auf die rote Hauptstadt „Eisenfeste“. Jeder Angriff zieht der Stadt so viele LP ab, wie deine Truppe Angriff hat.',
    tip: 'Hauptstädte haben 60 LP, kleine Städte 10 LP. Erst bei 0 LP gehört die Stadt dir — und dann hat sie sofort wieder volle LP. Ein Reich ist besiegt, wenn es keine Städte und keine Truppen mehr hat.',
    actionKind: 'siege',
    highlightSourceHex: '0,0',
    highlightTargetHex: '2,-1',
    spotlight: 'board',
    successToast: 'Belagerung begonnen! Tutorial abgeschlossen!',
  },
  {
    id: 9,
    badge: 'Ausbildung abgeschlossen',
    title: 'Bereit für die große Schlacht!',
    instruction:
      'Hervorragend, Feldherr! Du beherrschst Bewegung, Städte-Boni, Soldaten-Aufstiege, Rekrutierung, Fernkampf, Geschichtsfragen, neue Runden und Belagerungen. Starte jetzt eine echte Schlacht auf einer zufällig generierten Karte!',
    tip: 'Du kannst mit 2, 3 oder 4 Spielern spielen — gegen die KI oder gemeinsam gegen Freunde am selben Gerät (Hotseat).',
    actionKind: 'complete',
    successToast: '',
  },
];
