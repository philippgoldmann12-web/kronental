import React from 'react';
import { Heart, Shield, Swords } from 'lucide-react';
import type { MapTile, Unit, UpgradeStat } from '../types/game';
import { getLevelTier, UNIT_CONFIG } from '../game/unitConfig';
import { getEffectiveUnitStats, getUnitUpgrades, UPGRADE_AMOUNT } from '../game/combatEngine';
import { MiniUnitBadge } from './UnitToken';

interface LevelUpChoiceModalProps {
  unit: Unit;
  tiles: Map<string, MapTile>;
  onChoose: (stat: UpgradeStat) => void;
  /** Eigene Werte (Burgverteidigung rechnet anders). */
  statsOverride?: { atk: number; def: number };
}

const OPTIONS: {
  stat: UpgradeStat;
  label: string;
  hint: string;
  Icon: typeof Heart;
  color: string;
  bg: string;
}[] = [
  {
    stat: 'hp',
    label: 'Leben',
    hint: 'Dauerhaft +2 Lebenspunkte – heilt sofort um 2.',
    Icon: Heart,
    color: '#B0262E',
    bg: '#FBEDEA',
  },
  {
    stat: 'atk',
    label: 'Angriff',
    hint: 'Dauerhaft +2 Schaden bei Angriffen und Gegenschlägen.',
    Icon: Swords,
    color: '#8A611B',
    bg: '#FBF3E2',
  },
  {
    stat: 'def',
    label: 'Verteidigung',
    hint: 'Dauerhaft +2 Verteidigung – weniger Schaden, wenn die Truppe getroffen wird.',
    Icon: Shield,
    color: '#1F3A7A',
    bg: '#EAF0FA',
  },
];

/** Auswahl des Stufenbonus nach einem Aufstieg (+2 Leben, Angriff oder Verteidigung). */
export const LevelUpChoiceModal: React.FC<LevelUpChoiceModalProps> = ({ unit, tiles, onChoose, statsOverride }) => {
  const stats = statsOverride ?? getEffectiveUnitStats(unit, tiles);
  const ups = getUnitUpgrades(unit);
  const pending = unit.pendingUpgrades ?? 0;
  const current: Record<UpgradeStat, string> = {
    hp: `${unit.maxHp}`,
    atk: `${stats.atk}`,
    def: `${stats.def}`,
  };
  const after: Record<UpgradeStat, string> = {
    hp: `${unit.maxHp + UPGRADE_AMOUNT}`,
    atk: `${stats.atk + UPGRADE_AMOUNT}`,
    def: `${stats.def + UPGRADE_AMOUNT}`,
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="Stufenaufstieg"
    >
      <div className="max-h-[calc(100svh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] shadow-2xl">
        <div className="flex h-1.5 overflow-hidden rounded-t-3xl">
          <div className="flex-1 bg-[#1F3A7A]" />
          <div className="flex-1 bg-[#FBF7EC]" />
          <div className="flex-1 bg-[#B0262E]" />
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            {unit.owner !== null && <MiniUnitBadge kind={unit.kind} owner={unit.owner} size={52} />}
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-wider text-[#B8892E] uppercase">
                ★ Stufenaufstieg
              </p>
              <h3 className="font-display text-lg leading-tight font-bold text-[#2B231B]">
                {UNIT_CONFIG[unit.kind].name} erreicht Stufe {unit.level}
              </h3>
              <p className="text-xs text-[#6A5A45]">{getLevelTier(unit.level).title}</p>
            </div>
          </div>

          <p className="mt-4 text-sm font-semibold text-[#4B3F31]">
            Wähle einen dauerhaften Bonus für diese Truppe:
            {pending > 1 && (
              <span className="ml-1 font-normal text-[#7A6B56]">(noch {pending} Boni offen)</span>
            )}
          </p>

          <div className="mt-3 space-y-2">
            {OPTIONS.map(({ stat, label, hint, Icon, color, bg }) => (
              <button
                key={stat}
                type="button"
                onClick={() => onChoose(stat)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                style={{ borderColor: color, background: bg }}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ background: color }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-[#2B231B]">
                    +{UPGRADE_AMOUNT} {label}
                  </span>
                  <span className="block text-xs leading-snug text-[#6A5A45]">{hint}</span>
                </span>
                <span className="shrink-0 text-right text-sm font-bold tabular-nums" style={{ color }}>
                  {current[stat]} → {after[stat]}
                </span>
              </button>
            ))}
          </div>

          {ups.hp + ups.atk + ups.def > 0 && (
            <p className="mt-3 text-center text-[11px] text-[#7A6B56]">
              Bisher gewählt: {ups.hp}× Leben · {ups.atk}× Angriff · {ups.def}× Verteidigung
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
