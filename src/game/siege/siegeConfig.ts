import type { AnyUnitKind, SiegeAffix, SiegeEnemyKind } from '../../types/game';

/* =====================================================================
 * Burgverteidigung – Spielwerte (Ausbauten, Truppen, Gegner, Artefakte)
 * ===================================================================== */

export const SIEGE_RADIUS = 5;
export const CASTLE_Q = 0;
export const CASTLE_R = 0;
export const CASTLE_KEY = '0,0';
/** Grenze für Schanzen gleichzeitig auf dem Feld. */
export const MAX_SCHANZEN = 8;
/** Bis zu dieser Entfernung von der Burg darf man Truppen vor der Welle aufstellen. */
export const DEPLOY_RADIUS = 3;

// ---------------------------------------------------------------------
// Schwierigkeit
// ---------------------------------------------------------------------
export type SiegeDifficulty = 'leicht' | 'normal' | 'schwer';

export interface SiegeDifficultyConfig {
  id: SiegeDifficulty;
  label: string;
  title: string;
  description: string;
  hpMul: number;
  budgetMul: number;
  atkPlus: number;
  startGold: number;
  castleHp: number;
}

export const SIEGE_DIFFICULTIES: Record<SiegeDifficulty, SiegeDifficultyConfig> = {
  leicht: {
    id: 'leicht',
    label: 'Rekrut',
    title: 'Leicht',
    description: 'Weniger und schwächere Gegner, mehr Startgold. Gut zum Kennenlernen.',
    hpMul: 0.8,
    budgetMul: 0.8,
    atkPlus: 0,
    startGold: 20,
    castleHp: 60,
  },
  normal: {
    id: 'normal',
    label: 'Soldat',
    title: 'Normal',
    description: 'Die ausgewogene Herausforderung. Wie viele Wellen schaffst du?',
    hpMul: 1,
    budgetMul: 1,
    atkPlus: 0,
    startGold: 14,
    castleHp: 50,
  },
  schwer: {
    id: 'schwer',
    label: 'Marschall',
    title: 'Schwer',
    description: 'Mehr, zähere und stärkere Gegner. Nur für erfahrene Feldherren!',
    hpMul: 1.2,
    budgetMul: 1.25,
    atkPlus: 0,
    startGold: 10,
    castleHp: 40,
  },
};

// ---------------------------------------------------------------------
// Burg-Ausbauten
// ---------------------------------------------------------------------
export type SiegeUpgradeId = 'mauern' | 'tuerme' | 'kaserne' | 'schatzkammer' | 'lazarett' | 'schmiede';

export interface SiegeUpgradeConfig {
  id: SiegeUpgradeId;
  name: string;
  costs: number[]; // Kosten für Stufe 1, 2, …
  /** Was die Stufe `level` bewirkt (0 = noch nicht gebaut). */
  effect: (level: number) => string;
  short: string;
}

export const SIEGE_UPGRADE_ORDER: SiegeUpgradeId[] = ['mauern', 'tuerme', 'kaserne', 'schmiede', 'lazarett', 'schatzkammer'];

export const towerShots = (level: number) => 1 + Math.floor((level + 1) / 2);
export const towerDamage = (level: number) => 3 + 2 * level;
export const towerRange = (level: number) => 2 + (level >= 2 ? 1 : 0) + (level >= 5 ? 1 : 0);

export const SIEGE_UPGRADES: Record<SiegeUpgradeId, SiegeUpgradeConfig> = {
  mauern: {
    id: 'mauern',
    name: 'Mauern',
    costs: [8, 12, 16, 22, 28],
    short: '+15 Burg-LP · Panzerung',
    effect: (l) => `Burg +${15 * l} LP · jeder Treffer −${l} Schaden · Schanzen +${4 * l} LP`,
  },
  tuerme: {
    id: 'tuerme',
    name: 'Wachtürme',
    costs: [10, 14, 18, 24, 30],
    short: 'Burg schießt mehr & stärker',
    effect: (l) => `${towerShots(l)} Schuss pro Runde · ${towerDamage(l)} Schaden · Reichweite ${towerRange(l)}`,
  },
  kaserne: {
    id: 'kaserne',
    name: 'Kaserne',
    costs: [8, 14, 20],
    short: 'Mehr & bessere Truppen',
    effect: (l) =>
      `Truppen-Limit +${l} · Rekruten starten auf Stufe ${l + 1} · ${['Grundtruppen', '+ Reiterei & Spezialisten', '+ Elite-Infanterie', '+ Artillerie'][l]}`,
  },
  schmiede: {
    id: 'schmiede',
    name: 'Waffenschmiede',
    costs: [10, 14, 18, 24, 30],
    short: '+1 Angriff für alle',
    effect: (l) => `Alle Truppen +${l} Angriff`,
  },
  lazarett: {
    id: 'lazarett',
    name: 'Lazarett',
    costs: [6, 10, 14, 18, 22],
    short: 'Heilung nach jeder Welle',
    effect: (l) => `Nach jeder Welle: Truppen +${3 + 3 * l} LP, Burg +${5 + 2 * l} LP`,
  },
  schatzkammer: {
    id: 'schatzkammer',
    name: 'Schatzkammer',
    costs: [6, 10, 14, 18, 22],
    short: 'Mehr Gold & Zinsen',
    effect: (l) => `+${3 * l} Gold pro Welle · ${5 * l} % Zinsen auf gespartes Gold (max. ${3 * l})`,
  },
};

// ---------------------------------------------------------------------
// Anwerbbare Truppen (nach Kasernen-Stufe)
// ---------------------------------------------------------------------
export const SIEGE_RECRUITS: { kind: AnyUnitKind; tier: number }[] = [
  { kind: 'sansculotte', tier: 0 },
  { kind: 'krieger', tier: 0 },
  { kind: 'schuetze', tier: 0 },
  { kind: 'pionier', tier: 0 },
  { kind: 'nationalgarde', tier: 0 },
  { kind: 'feldscher', tier: 1 },
  { kind: 'tirailleur', tier: 1 },
  { kind: 'reiter', tier: 1 },
  { kind: 'husar', tier: 1 },
  { kind: 'grenadier', tier: 2 },
  { kind: 'musketier', tier: 2 },
  { kind: 'ballon', tier: 2 },
  { kind: 'kanone', tier: 3 },
  { kind: 'moerser', tier: 3 },
];

export const BASE_TROOP_CAP = 4;

// ---------------------------------------------------------------------
// Gegner
// ---------------------------------------------------------------------
export interface SiegeEnemyConfig {
  kind: SiegeEnemyKind;
  budget: number;
  reward: number;
  minWave: number;
  weight: number;
  boss?: boolean;
}

export const SIEGE_ENEMIES: Record<SiegeEnemyKind, SiegeEnemyConfig> = {
  fuesilier: { kind: 'fuesilier', budget: 1, reward: 1, minWave: 1, weight: 10 },
  jaeger: { kind: 'jaeger', budget: 1.5, reward: 2, minWave: 2, weight: 5 },
  ulan: { kind: 'ulan', budget: 1.5, reward: 2, minWave: 3, weight: 5 },
  mineur: { kind: 'mineur', budget: 2, reward: 2, minWave: 4, weight: 3 },
  tambour: { kind: 'tambour', budget: 2, reward: 3, minWave: 6, weight: 2 },
  kuerassier: { kind: 'kuerassier', budget: 3, reward: 3, minWave: 7, weight: 3 },
  haubitze: { kind: 'haubitze', budget: 3, reward: 3, minWave: 8, weight: 2 },
  wundarzt: { kind: 'wundarzt', budget: 2, reward: 3, minWave: 9, weight: 2 },
  emigrant: { kind: 'emigrant', budget: 2.5, reward: 3, minWave: 10, weight: 3 },
  trosswagen: { kind: 'trosswagen', budget: 0, reward: 20, minWave: 99, weight: 0 },
  belagerungsturm: { kind: 'belagerungsturm', budget: 0, reward: 15, minWave: 5, weight: 0, boss: true },
  suworow: { kind: 'suworow', budget: 0, reward: 25, minWave: 20, weight: 0, boss: true },
  herzog: { kind: 'herzog', budget: 0, reward: 20, minWave: 10, weight: 0, boss: true },
  riesenmoerser: { kind: 'riesenmoerser', budget: 0, reward: 20, minWave: 15, weight: 0, boss: true },
};

export const BOSS_CYCLE: SiegeEnemyKind[] = ['belagerungsturm', 'herzog', 'riesenmoerser', 'suworow'];

export const AFFIXES: SiegeAffix[] = ['gepanzert', 'rasend', 'flink', 'zaeh', 'regeneration'];

/** Einheiten, die sich im Nahkampf nicht wehren. */
export const NO_COUNTER_KINDS = new Set<AnyUnitKind>([
  'kanone',
  'moerser',
  'haubitze',
  'riesenmoerser',
  'schanze',
  'ballon',
  'trosswagen',
]);
/** Mindestentfernung für Steilfeuer. */
export const MIN_RANGE: Partial<Record<AnyUnitKind, number>> = { moerser: 2, riesenmoerser: 2 };

// ---------------------------------------------------------------------
// Artefakte
// ---------------------------------------------------------------------
export type ArtifactRarity = 'gewoehnlich' | 'selten' | 'legendaer';

export type ArtifactId =
  | 'kokarde'
  | 'pflastersteine'
  | 'feldflasche'
  | 'kriegskasse'
  | 'steinmetz'
  | 'menschenrechte'
  | 'assignaten'
  | 'trommel'
  | 'fernrohr'
  | 'brot'
  | 'sense'
  | 'pulverfass'
  | 'valmy'
  | 'bastille'
  | 'levee'
  | 'jakobiner'
  | 'telegraf'
  | 'lazarettwagen'
  | 'akademie'
  | 'zinsbuch'
  | 'tricolore'
  | 'zweispitz'
  | 'foederation'
  | 'vauban'
  | 'marseillaise'
  | 'grandeBatterie'
  | 'staatsschatz'
  | 'metermass'
  | 'kalender'
  | 'freiheitsbaum'
  | 'bonnetRouge'
  | 'ehrensaebel'
  | 'freiwillige'
  // Sofort-Belohnungen (werden nicht gesammelt)
  | 'goldsack'
  | 'reparatur';

export type ArtifactIcon =
  | 'flag'
  | 'brick'
  | 'flask'
  | 'coins'
  | 'hammer'
  | 'scroll'
  | 'banknote'
  | 'drum'
  | 'telescope'
  | 'wheat'
  | 'sword'
  | 'bomb'
  | 'crosshair'
  | 'castle'
  | 'users'
  | 'landmark'
  | 'radio'
  | 'heart'
  | 'cap'
  | 'piggy'
  | 'crown'
  | 'star'
  | 'sparkles'
  | 'shield'
  | 'music'
  | 'tower'
  | 'gem'
  | 'wallet'
  | 'ruler'
  | 'calendar'
  | 'tree'
  | 'medal'
  | 'flame';

export interface ArtifactConfig {
  id: ArtifactId;
  name: string;
  rarity: ArtifactRarity;
  /** Darf mehrfach genommen werden (Wirkung addiert sich). */
  stackable: boolean;
  /** Nur Sofort-Belohnung, wird nicht gesammelt. */
  instant?: boolean;
  effect: string;
  history: string;
  icon: ArtifactIcon;
}

export const ARTIFACTS: Record<ArtifactId, ArtifactConfig> = {
  // ---------------- Gewöhnlich ----------------
  kokarde: {
    id: 'kokarde',
    name: 'Trikolore-Kokarde',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Alle Truppen +1 Angriff.',
    history: 'Ab Juli 1789 trugen Revolutionäre die blau-weiß-rote Kokarde am Hut – Blau und Rot für Paris, Weiß für den König.',
    icon: 'flag',
  },
  pflastersteine: {
    id: 'pflastersteine',
    name: 'Pariser Pflastersteine',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Wachtürme +2 Schaden.',
    history: 'Bei Aufständen rissen die Pariser Pflastersteine aus den Straßen und bauten daraus Barrikaden.',
    icon: 'brick',
  },
  feldflasche: {
    id: 'feldflasche',
    name: 'Feldflasche',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Alle Truppen heilen zu Beginn jedes Zuges 1 LP.',
    history: 'Soldaten marschierten oft 30 Kilometer am Tag – die Feldflasche war ihr wichtigster Begleiter.',
    icon: 'flask',
  },
  kriegskasse: {
    id: 'kriegskasse',
    name: 'Kriegskasse',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: '+1 Gold für jeden besiegten Gegner.',
    history: 'Kriege kosteten Unsummen. Die Republik beschlagnahmte dafür auch die Güter von Kirche und Adel.',
    icon: 'coins',
  },
  steinmetz: {
    id: 'steinmetz',
    name: 'Steinmetz-Werkzeug',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Burg +20 max. LP und sofort +20 LP.',
    history: 'Festungen mussten ständig ausgebessert werden. Steinmetze waren deshalb gefragte Handwerker.',
    icon: 'hammer',
  },
  menschenrechte: {
    id: 'menschenrechte',
    name: 'Menschenrechte',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Alle Truppen +1 Verteidigung.',
    history: 'Am 26. August 1789 erklärte die Nationalversammlung: „Die Menschen sind frei und gleich an Rechten geboren.“',
    icon: 'scroll',
  },
  assignaten: {
    id: 'assignaten',
    name: 'Assignaten',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'Sofort +25 Gold – aber Truppen kosten ab jetzt 1 Gold mehr.',
    history: 'Die Assignaten waren das Papiergeld der Revolution. Es wurde so viel gedruckt, dass es fast wertlos wurde (Inflation).',
    icon: 'banknote',
  },
  trommel: {
    id: 'trommel',
    name: 'Sturmtrommel',
    rarity: 'gewoehnlich',
    stackable: true,
    effect: 'In der ersten Runde jeder Welle: alle Truppen +3 Angriff.',
    history: 'Der Trommelwirbel „Pas de charge“ war das Zeichen zum Sturmangriff.',
    icon: 'drum',
  },
  fernrohr: {
    id: 'fernrohr',
    name: 'Fernrohr',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: 'Fernkämpfer (Reichweite 2 oder mehr) +1 Reichweite.',
    history: 'Mit dem Fernrohr beobachteten Offiziere den Feind auf dem Schlachtfeld aus sicherer Entfernung.',
    icon: 'telescope',
  },
  brot: {
    id: 'brot',
    name: 'Brot für Paris',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: 'Nach jeder Welle heilen alle Truppen vollständig.',
    history: 'Im Oktober 1789 zogen tausende Pariser Frauen nach Versailles und forderten Brot. Der König musste nach Paris ziehen.',
    icon: 'wheat',
  },

  kalender: {
    id: 'kalender',
    name: 'Revolutionskalender',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: '+2 Gold zu Beginn jeder Runde während der Wellen.',
    history: 'Ab 1793 galt ein neuer Kalender: Das Jahr 1 begann mit der Republik, eine Woche hatte 10 Tage, die Monate hießen z. B. „Thermidor“.',
    icon: 'calendar',
  },
  freiheitsbaum: {
    id: 'freiheitsbaum',
    name: 'Freiheitsbaum',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: 'Truppen im Wald: +2 Verteidigung und +2 LP Heilung pro Runde.',
    history: 'In vielen Dörfern pflanzten die Menschen „Freiheitsbäume“ als Zeichen der Revolution und tanzten um sie herum.',
    icon: 'tree',
  },
  bonnetRouge: {
    id: 'bonnetRouge',
    name: 'Rote Jakobinermütze',
    rarity: 'gewoehnlich',
    stackable: false,
    effect: 'Sansculotten: +3 Angriff, +4 LP und 1 Gold billiger.',
    history: 'Die rote phrygische Mütze war das Erkennungszeichen der Sansculotten. Sie steht bis heute für die Freiheit.',
    icon: 'flame',
  },

  // ---------------- Selten ----------------
  metermass: {
    id: 'metermass',
    name: 'Urmeter',
    rarity: 'selten',
    stackable: false,
    effect: 'Kanonen, Mörser und Wachtürme +2 Schaden.',
    history: 'Die Revolution führte das Meter und das Kilogramm ein. Endlich wurde überall gleich gemessen – auch beim Zielen.',
    icon: 'ruler',
  },
  ehrensaebel: {
    id: 'ehrensaebel',
    name: 'Ehrensäbel',
    rarity: 'selten',
    stackable: false,
    effect: 'Truppen ab Stufe 5: +3 Angriff und +2 Verteidigung.',
    history: 'Besonders tapfere Soldaten erhielten einen Ehrensäbel. Später ersetzte Napoleon ihn durch die Ehrenlegion.',
    icon: 'medal',
  },
  freiwillige: {
    id: 'freiwillige',
    name: 'Freiwillige von 1792',
    rarity: 'selten',
    stackable: false,
    effect: 'Nach jeder Welle erhalten alle Truppen +4 EP.',
    history: 'Als „das Vaterland in Gefahr“ war, meldeten sich 1792 zehntausende Freiwillige für die Armee.',
    icon: 'users',
  },
  sense: {
    id: 'sense',
    name: 'Bauernsense',
    rarity: 'selten',
    stackable: false,
    effect: 'Gegner mit höchstens 30 % LP werden von deinen Angriffen sofort besiegt.',
    history: 'In der „Großen Furcht“ 1789 bewaffneten sich Bauern mit Sensen und stürmten die Schlösser ihrer Grundherren.',
    icon: 'sword',
  },
  pulverfass: {
    id: 'pulverfass',
    name: 'Pulverfass',
    rarity: 'selten',
    stackable: false,
    effect: 'Besiegte Gegner explodieren: 4 Schaden an allen Gegnern daneben (Kettenreaktion!).',
    history: 'Schießpulver wurde in Fässern gelagert. Ein Funke genügte für eine gewaltige Explosion.',
    icon: 'bomb',
  },
  valmy: {
    id: 'valmy',
    name: 'Kanonade von Valmy',
    rarity: 'selten',
    stackable: false,
    effect: 'Wachtürme feuern 1 zusätzlichen Schuss pro Runde.',
    history: 'Am 20. September 1792 stoppte die französische Artillerie bei Valmy die preußische Armee.',
    icon: 'crosshair',
  },
  bastille: {
    id: 'bastille',
    name: 'Stein der Bastille',
    rarity: 'selten',
    stackable: false,
    effect: 'Die Burg nimmt pro Treffer 3 Schaden weniger.',
    history: 'Nach dem Sturm am 14. Juli 1789 wurde die Bastille abgerissen. Ihre Steine wurden als Andenken verkauft.',
    icon: 'castle',
  },
  levee: {
    id: 'levee',
    name: 'Levée en masse',
    rarity: 'selten',
    stackable: false,
    effect: 'Truppen-Limit +1. Nach jeder Welle kommt ein kostenloser Sansculotte dazu.',
    history: 'Im August 1793 rief die Republik alle unverheirateten Männer von 18 bis 25 Jahren zu den Waffen.',
    icon: 'users',
  },
  jakobiner: {
    id: 'jakobiner',
    name: 'Jakobinerclub',
    rarity: 'selten',
    stackable: false,
    effect: 'Burg-Ausbauten kosten 30 % weniger.',
    history: 'Im Jakobinerclub trafen sich die radikalen Revolutionäre um Robespierre. Er wurde sehr mächtig.',
    icon: 'landmark',
  },
  telegraf: {
    id: 'telegraf',
    name: 'Chappe-Telegraf',
    rarity: 'selten',
    stackable: false,
    effect: 'Alle Truppen +1 Bewegung.',
    history: 'Ab 1794 schickte der optische Telegraf von Claude Chappe Nachrichten in Minuten von Turm zu Turm quer durch Frankreich.',
    icon: 'radio',
  },
  lazarettwagen: {
    id: 'lazarettwagen',
    name: 'Fliegendes Lazarett',
    rarity: 'selten',
    stackable: false,
    effect: 'Wer einen Gegner besiegt, heilt sofort 5 LP.',
    history: 'Der Militärarzt Dominique Larrey erfand die „fliegenden Ambulanzen“, die Verwundete schon während der Schlacht bargen.',
    icon: 'heart',
  },
  akademie: {
    id: 'akademie',
    name: 'Kriegsschule',
    rarity: 'selten',
    stackable: false,
    effect: 'Alle Truppen erhalten doppelte Erfahrung (EP).',
    history: 'In der Revolution konnten auch einfache Soldaten schnell Offiziere werden – entscheidend war Können, nicht Adel.',
    icon: 'cap',
  },
  zinsbuch: {
    id: 'zinsbuch',
    name: 'Zinsbuch',
    rarity: 'selten',
    stackable: false,
    effect: 'Nach jeder Welle 20 % Zinsen auf dein Gold (max. 12).',
    history: 'Der Staat war hoch verschuldet. Allein die Zinsen fraßen fast die Hälfte aller Einnahmen – ein Grund für die Revolution.',
    icon: 'piggy',
  },

  // ---------------- Legendär ----------------
  tricolore: {
    id: 'tricolore',
    name: 'Banner der Trikolore',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Alle Truppen +2 Angriff, +2 Verteidigung und +5 max. LP.',
    history: 'Die blau-weiß-rote Trikolore wurde 1794 zur Nationalflagge Frankreichs – bis heute.',
    icon: 'flag',
  },
  zweispitz: {
    id: 'zweispitz',
    name: 'Napoleons Zweispitz',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Besiegt eine Truppe einen Gegner, darf sie sofort noch einmal angreifen.',
    history: 'Napoleon Bonaparte stieg in den Revolutionskriegen vom Artillerieoffizier zum General auf. Sein Zweispitz wurde berühmt.',
    icon: 'crown',
  },
  foederation: {
    id: 'foederation',
    name: 'Föderationsfest',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Würde eine Truppe fallen, überlebt sie mit 1 LP (einmal pro Truppe und Welle).',
    history: 'Am 14. Juli 1790 feierten 300.000 Menschen auf dem Pariser Marsfeld die Einheit der Nation.',
    icon: 'star',
  },
  vauban: {
    id: 'vauban',
    name: 'Vaubans Festungsplan',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Burg heilt 6 LP pro Runde. Truppen direkt neben der Burg +3 Verteidigung.',
    history: 'Festungsbaumeister Vauban baute für Ludwig XIV. sternförmige Festungen, die als fast uneinnehmbar galten.',
    icon: 'shield',
  },
  marseillaise: {
    id: 'marseillaise',
    name: 'Die Marseillaise',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Gegner erscheinen mit 25 % weniger LP.',
    history: 'Freiwillige aus Marseille sangen 1792 beim Einmarsch in Paris ein Kriegslied – heute ist es Frankreichs Nationalhymne.',
    icon: 'music',
  },
  grandeBatterie: {
    id: 'grandeBatterie',
    name: 'Große Batterie',
    rarity: 'legendaer',
    stackable: false,
    effect: 'Wachtürme: +1 Schuss, +4 Schaden und +1 Reichweite.',
    history: 'Viele Kanonen an einer Stelle zusammenzuziehen („große Batterie“) wurde zu Napoleons bekanntester Taktik.',
    icon: 'tower',
  },
  staatsschatz: {
    id: 'staatsschatz',
    name: 'Schatz von Versailles',
    rarity: 'legendaer',
    stackable: false,
    effect: '+40 % Gold aus allen Quellen.',
    history: 'Das Schloss von Versailles war voller Kunstschätze. Nach dem Ende der Monarchie wurden viele davon versteigert.',
    icon: 'gem',
  },

  // ---------------- Sofort-Belohnungen ----------------
  goldsack: {
    id: 'goldsack',
    name: 'Beutesack',
    rarity: 'gewoehnlich',
    stackable: true,
    instant: true,
    effect: 'Sofort +15 Gold.',
    history: 'Erbeutete Kriegskassen waren eine willkommene Hilfe für jede Armee.',
    icon: 'wallet',
  },
  reparatur: {
    id: 'reparatur',
    name: 'Bautrupp',
    rarity: 'gewoehnlich',
    stackable: true,
    instant: true,
    effect: 'Burg sofort vollständig reparieren.',
    history: 'Nach jedem Angriff mussten Bürger und Soldaten gemeinsam die Mauern flicken.',
    icon: 'hammer',
  },
};

export const RARITY_STYLE: Record<ArtifactRarity, { label: string; color: string; glow: string; bg: string }> = {
  gewoehnlich: { label: 'Gewöhnlich', color: '#8C6A3E', glow: 'rgba(140,106,62,0.35)', bg: '#F6EEDD' },
  selten: { label: 'Selten', color: '#2F5FA8', glow: 'rgba(47,95,168,0.45)', bg: '#E9F0FB' },
  legendaer: { label: 'Legendär', color: '#C88A12', glow: 'rgba(240,172,36,0.6)', bg: '#FFF6DA' },
};

/** Kurze Lage-Texte für Bosswellen. */
export const BOSS_INTRO: Partial<Record<SiegeEnemyKind, string>> = {
  belagerungsturm: 'Ein gewaltiger Belagerungsturm rollt heran! Haltet ihn auf, bevor er die Mauern erreicht.',
  herzog: 'Der Herzog von Braunschweig führt die Koalition persönlich an – und ruft ständig Verstärkung!',
  suworow: 'Feldmarschall Suworow stürmt heran – er greift zweimal pro Runde an!',
  riesenmoerser: 'Ein Riesenmörser beschießt die Burg aus großer Entfernung. Stoßt schnell zu ihm vor!',
};

// ---------------------------------------------------------------------
// Wellen-Ereignisse (sorgen für Abwechslung)
// ---------------------------------------------------------------------
export type WaveEventId = 'nebel' | 'sturm' | 'regen' | 'tross' | 'beute' | 'verstaerkung' | 'nacht';

export const WAVE_EVENTS: Record<WaveEventId, { name: string; text: string; good: boolean }> = {
  nebel: { name: 'Dichter Nebel', text: 'Man sieht nicht, wo die Feinde auftauchen.', good: false },
  sturm: { name: 'Sturmangriff', text: 'Alle Gegner ziehen 1 Feld weiter.', good: false },
  regen: { name: 'Regen', text: 'Nasses Pulver: Die Wachtürme feuern 1 Schuss weniger.', good: false },
  tross: { name: 'Trosswagen!', text: 'Ein Wagen voller Gold will über die Karte entkommen. Erbeute ihn für viel Gold!', good: true },
  beute: { name: 'Kriegsbeute', text: 'Besiegte Gegner bringen doppelt so viel Gold.', good: true },
  verstaerkung: { name: 'Verstärkung', text: 'Eine zusätzliche Gruppe Füsiliere greift an.', good: false },
  nacht: { name: 'Nachtangriff', text: 'Im Dunkeln haben die Wachtürme 1 Feld weniger Reichweite.', good: false },
};
