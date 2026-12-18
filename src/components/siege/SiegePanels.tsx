import React, { useState } from 'react';
import {
  Anvil,
  CalendarDays,
  Flame,
  Medal,
  Ruler,
  TreeDeciduous,
  Banknote,
  Bomb,
  BrickWall,
  Castle,
  Coins,
  Crosshair,
  Crown,
  Drum,
  FlaskConical,
  Flag,
  Gem,
  GraduationCap,
  Hammer,
  Heart,
  Hospital,
  Landmark,
  Lock,
  Music,
  PiggyBank,
  RadioTower,
  Scroll,
  Shield,
  Sparkles,
  Star,
  Swords,
  Sword,
  Telescope,
  TowerControl,
  Users,
  Wallet,
  Wheat,
} from 'lucide-react';
import type { AnyUnitKind, SiegeEnemyKind, Unit } from '../../types/game';
import { UNIT_CONFIG, getLevelTier } from '../../game/unitConfig';
import {
  ARTIFACTS,
  ArtifactIcon as ArtifactIconId,
  ArtifactId,
  BOSS_INTRO,
  RARITY_STYLE,
  SIEGE_RECRUITS,
  SIEGE_UPGRADES,
  SIEGE_UPGRADE_ORDER,
  SiegeUpgradeId,
  WAVE_EVENTS,
} from '../../game/siege/siegeConfig';
import {
  SIDE_NAMES,
  SiegeState,
  canTrain,
  distToCastle,
  getMods,
  groupsPerRound,
  recruitCost,
  siegeXpProgress,
  trainCost,
  troopCount,
  unitStats,
  upgradeCost,
} from '../../game/siege/siegeEngine';
import { MiniUnitBadge } from '../UnitToken';
import { AFFIX_STYLE } from '../SiegeSilhouettes';

// ---------------------------------------------------------------------
// Symbole
// ---------------------------------------------------------------------
const ICONS: Record<ArtifactIconId, typeof Flag> = {
  flag: Flag,
  brick: BrickWall,
  flask: FlaskConical,
  coins: Coins,
  hammer: Hammer,
  scroll: Scroll,
  banknote: Banknote,
  drum: Drum,
  telescope: Telescope,
  wheat: Wheat,
  sword: Sword,
  bomb: Bomb,
  crosshair: Crosshair,
  castle: Castle,
  users: Users,
  landmark: Landmark,
  radio: RadioTower,
  heart: Heart,
  cap: GraduationCap,
  piggy: PiggyBank,
  crown: Crown,
  star: Star,
  sparkles: Sparkles,
  shield: Shield,
  music: Music,
  tower: TowerControl,
  gem: Gem,
  wallet: Wallet,
  ruler: Ruler,
  calendar: CalendarDays,
  tree: TreeDeciduous,
  medal: Medal,
  flame: Flame,
};

export const ArtifactGlyph: React.FC<{ id: ArtifactId; size?: number; className?: string }> = ({ id, size = 20, className }) => {
  const Icon = ICONS[ARTIFACTS[id].icon];
  return <Icon style={{ width: size, height: size }} className={className} />;
};

const UPGRADE_ICONS: Record<SiegeUpgradeId, typeof Flag> = {
  mauern: BrickWall,
  tuerme: TowerControl,
  kaserne: Users,
  schmiede: Anvil,
  lazarett: Hospital,
  schatzkammer: PiggyBank,
};

// ---------------------------------------------------------------------
// Kleine Bausteine
// ---------------------------------------------------------------------
export const PanelCard: React.FC<{ title: string; icon?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode; className?: string }> = ({
  title,
  icon,
  children,
  right,
  className = '',
}) => (
  <section className={`rounded-2xl border border-[#D8CBB3] bg-[#FAF6EC]/95 p-3 shadow-xs ${className}`}>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#2B231B]">
        {icon}
        {title}
      </h3>
      {right}
    </div>
    {children}
  </section>
);

const Pips: React.FC<{ level: number; max: number }> = ({ level, max }) => (
  <span className="inline-flex gap-0.5" aria-label={`Stufe ${level} von ${max}`}>
    {Array.from({ length: max }, (_, i) => (
      <span key={i} className={`h-1.5 w-2.5 rounded-full ${i < level ? 'bg-[#C88A12]' : 'bg-[#DCCFB6]'}`} />
    ))}
  </span>
);

// ---------------------------------------------------------------------
// Vorschau auf die nächste Welle
// ---------------------------------------------------------------------
export const WavePreview: React.FC<{ s: SiegeState }> = ({ s }) => {
  const counts = new Map<string, { kind: SiegeEnemyKind; n: number; elite: number }>();
  for (const g of s.plan.groups) {
    for (const e of g.enemies) {
      const c = counts.get(e.kind) ?? { kind: e.kind, n: 0, elite: 0 };
      c.n++;
      if (e.affix) c.elite++;
      counts.set(e.kind, c);
    }
  }
  const sides = [...new Set(s.plan.groups.map((g) => g.side))];
  const total = s.plan.groups.reduce((a, g) => a + g.enemies.length, 0);
  return (
    <div>
      {s.plan.boss && (
        <div className="mb-2 rounded-xl border-2 border-[#B0262E] bg-gradient-to-r from-[#FBE3DE] to-[#FFF4DC] p-2.5">
          <p className="text-[11px] font-extrabold tracking-wider text-[#B0262E] uppercase">⚔ Bosswelle</p>
          <p className="font-display text-sm font-bold text-[#2B231B]">{UNIT_CONFIG[s.plan.boss].name}</p>
          <p className="text-xs leading-snug text-[#5C4E3D]">{BOSS_INTRO[s.plan.boss]}</p>
        </div>
      )}
      {s.plan.event && (
        <div
          className={`mb-2 rounded-xl border-2 p-2.5 ${WAVE_EVENTS[s.plan.event].good ? 'border-[#2E6B4B] bg-[#E3F2E8]' : 'border-[#5B3E8C] bg-[#EFE8F8]'}`}
        >
          <p className={`text-[11px] font-extrabold tracking-wider uppercase ${WAVE_EVENTS[s.plan.event].good ? 'text-[#2E6B4B]' : 'text-[#5B3E8C]'}`}>
            Ereignis: {WAVE_EVENTS[s.plan.event].name}
          </p>
          <p className="text-xs leading-snug text-[#3E3226]">{WAVE_EVENTS[s.plan.event].text}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {[...counts.values()].map((c) => (
          <span
            key={c.kind}
            title={`${UNIT_CONFIG[c.kind].name}: ${UNIT_CONFIG[c.kind].description}`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2D6BE] bg-white/70 py-0.5 pr-2 pl-0.5 text-xs font-bold text-[#2B231B]"
          >
            <MiniUnitBadge kind={c.kind} owner={1} size={26} />
            {c.n}× {UNIT_CONFIG[c.kind].name}
            {c.elite > 0 && <span className="text-[10px] font-extrabold text-[#7A4FA0]">({c.elite} Elite)</span>}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-[#6A5A45]">
        {total} Gegner in {s.plan.groups.length} Gruppen aus {sides.map((x) => SIDE_NAMES[x]).join(', ')}
        {groupsPerRound(s) > 1 ? ' – jeweils zwei Gruppen gleichzeitig!' : '.'}
      </p>
    </div>
  );
};

// ---------------------------------------------------------------------
// Burg ausbauen
// ---------------------------------------------------------------------
export const UpgradePanel: React.FC<{ s: SiegeState; onBuy: (id: SiegeUpgradeId) => void }> = ({ s, onBuy }) => (
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
    {SIEGE_UPGRADE_ORDER.map((id) => {
      const cfg = SIEGE_UPGRADES[id];
      const level = s.upgrades[id];
      const cost = upgradeCost(s, id);
      const Icon = UPGRADE_ICONS[id];
      const affordable = cost !== null && s.gold >= cost;
      return (
        <div key={id} className="flex flex-col rounded-xl border border-[#E2D6BE] bg-white/70 p-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1F3A7A] text-[#F6DC94]">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center justify-between gap-x-1 text-xs font-extrabold text-[#2B231B]">
                <span className="truncate">{cfg.name}</span>
                <Pips level={level} max={cfg.costs.length} />
              </p>
              <p className="text-[10.5px] leading-tight text-[#6A5A45]">{cfg.short}</p>
            </div>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-snug text-[#4B3F31]">
            {level > 0 ? <>Jetzt: {cfg.effect(level)}</> : <>Noch nicht gebaut.</>}
          </p>
          {cost !== null ? (
            <button
              type="button"
              disabled={!affordable}
              onClick={() => onBuy(id)}
              className={[
                'mt-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] leading-snug font-bold transition-colors',
                affordable
                  ? 'cursor-pointer bg-[#2E6B4B] text-white hover:bg-[#245A3E]'
                  : 'cursor-not-allowed bg-[#E8E0D0] text-[#9A8B74]',
              ].join(' ')}
            >
              <span className="flex items-center justify-between gap-2">
                <span>Stufe {level + 1} bauen</span>
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <Coins className="h-3 w-3" /> {cost}
                </span>
              </span>
              <span className="block text-[10px] font-medium opacity-90">{cfg.effect(level + 1)}</span>
            </button>
          ) : (
            <p className="mt-1.5 rounded-lg bg-[#FFF4D6] px-2 py-1 text-center text-[11px] font-bold text-[#8A611B]">★ Höchste Stufe</p>
          )}
        </div>
      );
    })}
  </div>
);

// ---------------------------------------------------------------------
// Truppen anwerben
// ---------------------------------------------------------------------
export const RecruitPanel: React.FC<{ s: SiegeState; onRecruit: (k: AnyUnitKind) => void; compact?: boolean }> = ({ s, onRecruit, compact }) => {
  const cap = getMods(s).troopCap;
  const n = troopCount(s);
  const full = n >= cap;
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold text-[#6A5A45]">
        Truppen: {n} / {cap}
        {full && <span className="ml-1 text-[#B0262E]">– Limit erreicht (Kaserne ausbauen)</span>}
        {!compact && s.phase !== 'prep' && <span className="ml-1 font-medium">· Neue Truppen handeln erst nächste Runde</span>}
      </p>
      <div className={compact ? 'grid grid-cols-2 gap-1.5' : 'grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'}>
        {SIEGE_RECRUITS.map(({ kind, tier }) => {
          const cfg = UNIT_CONFIG[kind];
          const locked = tier > s.upgrades.kaserne;
          const cost = recruitCost(s, kind);
          const can = !locked && !full && s.gold >= cost;
          return (
            <button
              key={kind}
              type="button"
              disabled={!can}
              onClick={() => onRecruit(kind)}
              title={`${cfg.name} – ${cfg.description}`}
              className={[
                'flex items-center gap-2 rounded-xl border px-1.5 py-1 text-left transition-all',
                can
                  ? 'cursor-pointer border-[#C9B892] bg-white/80 hover:-translate-y-0.5 hover:border-[#1F3A7A] hover:shadow-sm'
                  : 'cursor-not-allowed border-[#E2D6BE] bg-[#F1EBDF] opacity-70',
              ].join(' ')}
            >
              <span className="relative">
                <MiniUnitBadge kind={kind} owner={0} size={compact ? 28 : 34} />
                {locked && (
                  <span className="absolute -right-1 -bottom-1 rounded-full bg-[#2B231B] p-0.5 text-white">
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1 text-xs font-extrabold text-[#2B231B]">
                  <span className="truncate">{cfg.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] tabular-nums text-[#8A611B]">
                    <Coins className="h-3 w-3" />
                    {cost}
                  </span>
                </span>
                {!compact && (
                  <span className="block text-[10px] leading-tight text-[#6A5A45]">
                    {locked ? `Ab Kaserne Stufe ${tier}` : `${cfg.baseHp} LP · ${cfg.baseAtk} Angr. · ${cfg.role}`}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// Gesammelte Artefakte
// ---------------------------------------------------------------------
export const ArtifactShelf: React.FC<{ s: SiegeState }> = ({ s }) => {
  const [open, setOpen] = useState<ArtifactId | null>(null);
  const grouped = new Map<ArtifactId, number>();
  for (const a of s.artifacts) grouped.set(a, (grouped.get(a) ?? 0) + 1);
  if (!grouped.size) {
    return <p className="text-xs text-[#7A6B56] italic">Noch keine Artefakte. Nach jeder abgewehrten Welle darfst du eines wählen!</p>;
  }
  const detail = open ? ARTIFACTS[open] : null;
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {[...grouped.entries()].map(([id, n]) => {
          const cfg = ARTIFACTS[id];
          const st = RARITY_STYLE[cfg.rarity];
          return (
            <button
              key={id}
              type="button"
              onClick={() => setOpen(open === id ? null : id)}
              title={`${cfg.name}: ${cfg.effect}`}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-2 transition-transform hover:-translate-y-0.5"
              style={{ borderColor: st.color, background: st.bg, color: st.color, boxShadow: open === id ? `0 0 0 3px ${st.glow}` : undefined }}
            >
              <ArtifactGlyph id={id} size={20} />
              {n > 1 && (
                <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#2B231B] px-1 text-[9px] font-extrabold text-white">×{n}</span>
              )}
            </button>
          );
        })}
      </div>
      {detail && (
        <div className="mt-2 rounded-xl border p-2 text-xs" style={{ borderColor: RARITY_STYLE[detail.rarity].color, background: RARITY_STYLE[detail.rarity].bg }}>
          <p className="font-extrabold text-[#2B231B]">
            {detail.name} <span className="font-bold" style={{ color: RARITY_STYLE[detail.rarity].color }}>· {RARITY_STYLE[detail.rarity].label}</span>
          </p>
          <p className="mt-0.5 font-semibold text-[#2B231B]">{detail.effect}</p>
          <p className="mt-1 leading-snug text-[#6A5A45] italic">{detail.history}</p>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------
// Angewählte Einheit
// ---------------------------------------------------------------------
const Stat: React.FC<{ label: string; value: React.ReactNode; color?: string }> = ({ label, value, color = '#2B231B' }) => (
  <span className="inline-flex flex-col items-center rounded-lg bg-white/70 px-1.5 py-0.5 leading-tight">
    <span className="text-[9px] font-bold tracking-wide text-[#7A6B56] uppercase">{label}</span>
    <span className="text-sm font-extrabold tabular-nums" style={{ color }}>
      {value}
    </span>
  </span>
);

export const UnitInfo: React.FC<{
  s: SiegeState;
  unit: Unit;
  buildMode: boolean;
  onBuild: () => void;
  onRepair: () => void;
  onRest: () => void;
  onTrain: () => void;
  onDeselect: () => void;
}> = ({ s, unit, buildMode, onBuild, onRepair, onRest, onTrain, onDeselect }) => {
  const cfg = UNIT_CONFIG[unit.kind];
  const st = unitStats(s, unit);
  const enemy = unit.owner === 1;
  const xp = siegeXpProgress(unit);
  const isPionier = unit.kind === 'pionier' && !enemy;
  const canAct = !enemy && (s.phase === 'player' || s.phase === 'prep') && !unit.hasAttacked;
  const btn = 'inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex min-w-0 items-center gap-2">
        <MiniUnitBadge kind={unit.kind} owner={(unit.owner ?? 0) as 0 | 1} size={40} />
        <div className="min-w-0">
          <p className="font-display text-sm leading-tight font-bold text-[#2B231B]">
            {cfg.name}
            {unit.siege?.boss && <span className="ml-1 rounded bg-[#B0262E] px-1 text-[10px] text-white">BOSS</span>}
          </p>
          <p className="text-[11px] text-[#6A5A45]">
            {unit.kind === 'schanze'
              ? cfg.role
              : enemy
                ? cfg.role
                : `Stufe ${unit.level} · ${getLevelTier(unit.level).title}${xp.needed ? ` · ${xp.current}/${xp.needed} EP` : ' · Höchststufe'}`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Stat label="LP" value={`${unit.hp}/${unit.maxHp}`} color="#2E6B4B" />
        {unit.kind !== 'schanze' && <Stat label="Angriff" value={st.atk} color="#B0262E" />}
        <Stat label="Abwehr" value={st.def} color="#1F3A7A" />
        {unit.kind !== 'schanze' && <Stat label="Zug" value={st.move} />}
        {unit.kind !== 'schanze' && <Stat label="Reichw." value={st.minRange > 1 ? `${st.minRange}–${st.range}` : st.range} />}
      </div>
      {unit.siege?.affix && (
        <span className="rounded-lg px-2 py-1 text-[11px] font-bold text-white" style={{ background: AFFIX_STYLE[unit.siege.affix].color }}>
          Elite: {AFFIX_STYLE[unit.siege.affix].label} ({AFFIX_STYLE[unit.siege.affix].hint})
        </span>
      )}
      <p className="w-full text-[11px] leading-snug text-[#5C4E3D] sm:w-auto sm:flex-1">{cfg.description}</p>
      {!enemy && unit.kind !== 'schanze' && (
        <div className="flex flex-wrap gap-1.5">
          {isPionier && (
            <button type="button" disabled={!canAct} onClick={onBuild} className={`${btn} ${buildMode ? 'bg-[#8A5A2B] text-white' : 'bg-[#F1E2C6] text-[#5A3D1E] hover:bg-[#E8D2AA]'}`}>
              <Hammer className="h-3.5 w-3.5" /> {buildMode ? 'Feld wählen…' : 'Schanze bauen'}
            </button>
          )}
          {isPionier && s.phase === 'player' && (
            <button
              type="button"
              disabled={!canAct || distToCastle(unit) !== 1 || s.castle.hp >= s.castle.maxHp}
              onClick={onRepair}
              title="Pionier muss direkt neben der Burg stehen"
              className={`${btn} bg-[#E3EEE6] text-[#245A3E] hover:bg-[#D1E5D7]`}
            >
              <Castle className="h-3.5 w-3.5" /> Burg reparieren
            </button>
          )}
          {s.phase === 'player' && (
            <button type="button" disabled={unit.hasMoved || unit.hasAttacked || unit.hp >= unit.maxHp} onClick={onRest} className={`${btn} bg-[#EFE6D4] text-[#4B3F31] hover:bg-[#E4D7BE]`}>
              <Heart className="h-3.5 w-3.5" /> Rasten (+3 LP)
            </button>
          )}
          {s.phase === 'prep' && (
            <button type="button" disabled={!canTrain(s, unit) || s.gold < trainCost(unit)} onClick={onTrain} className={`${btn} bg-[#EDE3F7] text-[#5B3E8C] hover:bg-[#E0D0F2]`}>
              <Swords className="h-3.5 w-3.5" /> Drill +5 EP ({trainCost(unit)} Gold)
            </button>
          )}
          <button type="button" onClick={onDeselect} className={`${btn} bg-transparent text-[#7A6B56] hover:bg-[#EFE6D4]`}>
            Abwählen
          </button>
        </div>
      )}
      {(enemy || unit.kind === 'schanze') && cfg.history && (
        <p className="w-full text-[11px] leading-snug text-[#7A6B56] italic">📜 {cfg.history}</p>
      )}
    </div>
  );
};

/** Kurzer Hinweis, was die Truppe kann (für die Anwerbe-Liste). */
export function kindSummary(kind: AnyUnitKind): string {
  const c = UNIT_CONFIG[kind];
  return `${c.name}: ${c.description}`;
}
